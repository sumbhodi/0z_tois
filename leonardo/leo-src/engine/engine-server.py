












import io, os, gc, sys, json, base64, random, subprocess, traceback, threading, inspect
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import torch
from PIL import Image, PngImagePlugin
from diffusers import (StableDiffusionXLPipeline, StableDiffusionXLImg2ImgPipeline, AutoencoderKL,
    EulerDiscreteScheduler, EulerAncestralDiscreteScheduler,
    DPMSolverMultistepScheduler, DDIMScheduler, LCMScheduler)

DEVICE = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
DTYPE  = torch.float16 if DEVICE != "cpu" else torch.float32
PORT   = int(os.environ.get("ENGINE_PORT", 7962))


LIB      = os.environ.get("LEO_LIB", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CKPT_DIR = os.path.join(LIB, "models", "sdxl", "checkpoints")
LORA_DIR = os.path.join(LIB, "models", "sdxl", "loras")
CONTROLNET_DIR = os.path.join(LIB, "models", "controlnet", "controlnet-union-sdxl")
IPADAPTER_DIR  = os.path.join(LIB, "models", "ipadapter")
INPAINT_SDXL_DIR = os.path.join(LIB, "models", "inpaint", "sdxl-inpaint")

SAMPLERS = {
    "euler":           (EulerDiscreteScheduler, {}),
    "euler_a":         (EulerAncestralDiscreteScheduler, {}),
    "dpmpp_2m":        (DPMSolverMultistepScheduler, {}),
    "dpmpp_2m_karras": (DPMSolverMultistepScheduler, {"use_karras_sigmas": True}),
    "ddim":            (DDIMScheduler, {}),
    "lcm":             (LCMScheduler, {}),
}




SCHEDULES = {
    "normal":      {},
    "karras":      {"use_karras_sigmas": True},
    "exponential": {"use_exponential_sigmas": True},
    "sgm_uniform": {"timestep_spacing": "trailing"},
}











from diffusers.configuration_utils import register_to_config
import numpy as np
class EulerAncestralSigmas(EulerAncestralDiscreteScheduler):
    @register_to_config
    def __init__(self, num_train_timesteps=1000, beta_start=0.0001, beta_end=0.02, beta_schedule="linear", trained_betas=None,
                 prediction_type="epsilon", timestep_spacing="linspace", steps_offset=0, rescale_betas_zero_snr=False,
                 use_karras_sigmas=False, use_exponential_sigmas=False):
        super().__init__(num_train_timesteps=num_train_timesteps, beta_start=beta_start, beta_end=beta_end, beta_schedule=beta_schedule,
                         trained_betas=trained_betas, prediction_type=prediction_type, timestep_spacing=timestep_spacing,
                         steps_offset=steps_offset, rescale_betas_zero_snr=rescale_betas_zero_snr)

    def set_timesteps(self, num_inference_steps, device=None):
        if not (self.config.use_karras_sigmas or self.config.use_exponential_sigmas):
            return super().set_timesteps(num_inference_steps, device)
        self.num_inference_steps = num_inference_steps

        if self.config.timestep_spacing == "linspace":
            timesteps = np.linspace(0, self.config.num_train_timesteps - 1, num_inference_steps, dtype=np.float32)[::-1].copy()
        elif self.config.timestep_spacing == "leading":
            step_ratio = self.config.num_train_timesteps // self.num_inference_steps
            timesteps = (np.arange(0, num_inference_steps) * step_ratio).round()[::-1].copy().astype(np.float32)
            timesteps += self.config.steps_offset
        elif self.config.timestep_spacing == "trailing":
            step_ratio = self.config.num_train_timesteps / self.num_inference_steps
            timesteps = (np.arange(self.config.num_train_timesteps, 0, -step_ratio)).round().copy().astype(np.float32)
            timesteps -= 1
        else:
            raise ValueError(f"{self.config.timestep_spacing} is not supported. Please make sure to choose one of 'linspace', 'leading' or 'trailing'.")
        sigmas = np.array(((1 - self.alphas_cumprod) / self.alphas_cumprod) ** 0.5)
        log_sigmas = np.log(sigmas)
        sigmas = np.interp(timesteps, np.arange(0, len(sigmas)), sigmas)

        if self.config.use_karras_sigmas:
            sigmas = EulerDiscreteScheduler._convert_to_karras(self, in_sigmas=sigmas, num_inference_steps=num_inference_steps)
        else:
            sigmas = EulerDiscreteScheduler._convert_to_exponential(self, in_sigmas=sigmas, num_inference_steps=num_inference_steps)
        timesteps = np.array([EulerDiscreteScheduler._sigma_to_t(self, sigma, log_sigmas) for sigma in sigmas])
        sigmas = np.concatenate([sigmas, [0.0]]).astype(np.float32)
        self.sigmas = torch.from_numpy(sigmas).to(device=device)
        self.timesteps = torch.from_numpy(timesteps.astype(np.float32)).to(device=device)
        self._step_index = None
        self._begin_index = None
        self.sigmas = self.sigmas.to("cpu")
TAUGHT = {EulerAncestralDiscreteScheduler: EulerAncestralSigmas}

_pipe = None
_pipe_i2i = None
_i2i_for = None
_cur_model = None
_base_sched_cfg = None
_base_sched_cls = None
_cur_loras = None
_cnu_model = None
_cnu_pipe = None
_cnu_for = None
_ip_loaded = False
_ip_blank = None
_inp_pipe = None
_inp_for = None
_inpsdxl_pipe = None
_prog = {"step": 0, "total": 0, "running": False}





_GEN_LOCK = threading.Lock()





_CANCEL = threading.Event()
class GenCancelled(Exception): pass
def _step(step):
    ""
    _prog["step"] = step + 1
    if _CANCEL.is_set(): raise GenCancelled("cancelled")





TRAIN_SCRIPT   = os.path.join(os.path.dirname(os.path.abspath(__file__)), "train_lora.py")
TRAIN_PROGRESS = os.path.join(LIB, "train_progress.json")
TRAIN_LOG      = os.path.join(LIB, "train.log")
_train_proc = None

def training_active():
    return _train_proc is not None and _train_proc.poll() is None

def _skip_file(req):
    ""
    skip = [os.path.basename(str(n)) for n in (req.get("skip") or []) if n]
    if not skip: return []
    path = os.path.join(LIB, "train-skip.json")
    with open(path, "w") as f: json.dump(skip, f)
    return ["--skip-file", path]

def _crops_file(req):
    ""
    c = req.get("crops") if isinstance(req.get("crops"), dict) else {}
    if not any(c.get(k) for k in ("pictures", "videos")): return []
    path = os.path.join(LIB, "train-crops.json")
    with open(path, "w") as f: json.dump(c, f)
    return ["--crops-file", path]

def start_training(req):
    ""
    global _train_proc
    if training_active():
        return {"error": "already training — cancel it first"}
    if _vid["running"]: return {"error": "A video is rendering. Start training when it finishes."}
    if _conv["running"]: return {"error": "a model is converting — train when it lands (one GPU)"}
    if str(req.get("base") or "").startswith("ltx"): return start_training_ltx(req)
    data = req.get("data_dir") or req.get("data")
    if not (data and os.path.isdir(data)):
        return {"error": f"training folder not found: {data or '(none)'}"}
    name = "".join(c for c in (req.get("name") or "").strip() if c.isalnum() or c in "-_")
    if not name:
        return {"error": "name a LoRA (letters, numbers, - or _)"}
    steps = max(1, int(req.get("steps", 1500))); rank = max(1, int(req.get("rank", 16)))
    res   = int(req.get("resolution", 1024));   lr = float(req.get("lr", 1e-4))


    base = req.get("base")
    if not (base and os.path.isfile(base)):
        cands = [os.path.join(CKPT_DIR, "RealVisXL_V4.0.safetensors")]
        if os.path.isdir(CKPT_DIR):
            cands += [os.path.join(CKPT_DIR, f) for f in sorted(os.listdir(CKPT_DIR)) if f.lower().endswith(".safetensors")]
        base = next((c for c in cands if os.path.isfile(c)), None)
    if not base:
        return {"error": "no SDXL checkpoint found to train against — add one in ⚙"}
    cmd = [sys.executable, TRAIN_SCRIPT, "--data", data, "--name", name, "--base", base,
           "--steps", str(steps), "--rank", str(rank), "--resolution", str(res),
           "--lr", str(lr), "--progress-file", TRAIN_PROGRESS] + _skip_file(req) + _crops_file(req)
    if req.get("trigger"):
        cmd += ["--trigger", str(req["trigger"]).strip()]

    try:
        with open(TRAIN_PROGRESS, "w") as f:
            json.dump({"running": True, "phase": "starting", "step": 0, "total": steps, "name": name}, f)
    except Exception: pass
    env = dict(os.environ, LEO_LIB=LIB)
    logf = open(TRAIN_LOG, "ab")
    _train_proc = subprocess.Popen(cmd, stdout=logf, stderr=subprocess.STDOUT, env=env)
    print(f"[engine] TRAINING started pid={_train_proc.pid} name={name} steps={steps} rank={rank} res={res}", flush=True)
    return {"ok": True, "pid": _train_proc.pid, "name": name}

def read_train_progress():
    ""
    p = {"running": False, "phase": "idle"}
    if os.path.isfile(TRAIN_PROGRESS):
        try:
            with open(TRAIN_PROGRESS) as f:
                p = json.load(f)
        except Exception: pass
    if _train_proc is not None:
        rc = _train_proc.poll()
        if rc is None:
            p["running"] = True
        elif p.get("phase") != "done":
            p.update({"running": False, "phase": "error",
                      "error": f"trainer exited early (code {rc}) — see train.log"})
    return p

def cancel_training():
    ""
    global _train_proc
    if training_active():
        _train_proc.terminate()
        print("[engine] TRAINING cancelled", flush=True)
        return {"ok": True, "cancelled": True}
    return {"ok": True, "cancelled": False}

def _vae():
    return AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=DTYPE)

def _free(*names):
    ""
    g = globals()
    for n in names:
        if g.get(n) is not None:
            g[n] = None
    gc.collect()
    if DEVICE == "mps":
        torch.mps.empty_cache()

def no_model(model_path=""):
    ""
    have = os.path.isdir(CKPT_DIR) and any(f.lower().endswith(".safetensors") for f in os.listdir(CKPT_DIR))
    if model_path: return f"The model {os.path.basename(model_path)} is not on this disk. Pick another in Model, or put it back in the models folder (Setup → Open models folder)."
    if have: return "No model picked. Choose one in the Local tab's Model list, then Generate."
    return "No local image model. Make pictures in the Cloud tab, or add a checkpoint in Setup → Add models and pick it in Model."

def load_model(model_path):
    ""
    global _pipe, _pipe_i2i, _cur_model, _base_sched_cfg, _base_sched_cls, _cur_loras, _cnu_for, _ip_loaded
    if _pipe is not None and model_path == _cur_model:
        return _pipe
    _free("_cnu_pipe", "_inp_pipe", "_inpsdxl_pipe", "_k2_pipe"); _cnu_for = None
    globals()["_k2_for"] = None
    _ip_loaded = False
    _pipe_i2i = None
    if model_path and os.path.isfile(model_path):
        p = StableDiffusionXLPipeline.from_single_file(model_path, vae=_vae(), torch_dtype=DTYPE, use_safetensors=True)
        tag = os.path.basename(model_path)
    else:





        raise RuntimeError(no_model(model_path))
    _pipe = p.to(DEVICE)
    _cur_model = model_path
    _base_sched_cfg = _pipe.scheduler.config
    _base_sched_cls = type(_pipe.scheduler)
    _cur_loras = None
    print(f"[engine] MODEL LOADED: {tag} on {DEVICE}", flush=True)
    return _pipe

def apply_loras(pipe, loras):
    ""
    global _cur_loras
    sig = json.dumps(loras, sort_keys=True)
    if sig == _cur_loras:
        return
    try: pipe.unload_lora_weights()
    except Exception: pass
    names, weights = [], []
    for i, lo in enumerate(loras or []):
        path = lo.get("path"); w = float(lo.get("weight", 1.0))
        if not (path and os.path.isfile(path)):
            continue
        nm = f"lora{i}"
        pipe.load_lora_weights(os.path.dirname(path), weight_name=os.path.basename(path), adapter_name=nm)
        names.append(nm); weights.append(w)
    if names:
        pipe.set_adapters(names, adapter_weights=weights)
    _cur_loras = sig
    print(f"[engine] LORAS: {names} @ {weights}", flush=True)

def apply_sampler(pipe, sampler, schedule=None):





    cls, kw = SAMPLERS.get(sampler, (None, {})) if (sampler and sampler != "auto") else (None, {})
    if cls is None:
        cls = _base_sched_cls or type(pipe.scheduler)
    else:
        print(f"[engine] SAMPLER: {sampler}", flush=True)
    kw, want = dict(kw), SCHEDULES.get(schedule or "normal") or {}
    used = "karras" if kw.get("use_karras_sigmas") else "normal"
    if want and cls is LCMScheduler:



        print("[engine] SCHEDULER: LCMScheduler takes no schedule (its ladder is the distillation's); ran normal", flush=True); want = {}
    if want:
        takes = inspect.signature(cls.__init__).parameters
        if not all(k in takes for k in want) and cls in TAUGHT:
            cls = TAUGHT[cls]; takes = inspect.signature(cls.__init__).parameters
        if all(k in takes for k in want):
            if "use_exponential_sigmas" in want: kw.pop("use_karras_sigmas", None)
            kw.update(want); used = schedule
            print(f"[engine] SCHEDULER: {schedule}", flush=True)
        else:
            print(f"[engine] SCHEDULER: {cls.__name__} cannot take {schedule}; ran {used}", flush=True)
    pipe.scheduler = cls.from_config(_base_sched_cfg, **kw)
    return used

def get_i2i(pipe):
    ""
    global _pipe_i2i, _i2i_for
    if _pipe_i2i is None or _i2i_for != _cur_model:
        _pipe_i2i = StableDiffusionXLImg2ImgPipeline.from_pipe(pipe)
        _i2i_for = _cur_model
        print("[engine] IMG2IMG twin ready (shared weights)", flush=True)
    _pipe_i2i.scheduler = pipe.scheduler
    return _pipe_i2i

def decode_init(data_url, w, h):
    ""
    raw = base64.b64decode((data_url or "").split(",")[-1])
    return Image.open(io.BytesIO(raw)).convert("RGB").resize((w, h), Image.LANCZOS)

def resolve_seed(seed):
    ""
    return random.randint(0, 2**31 - 1) if seed in (None, "", -1, "-1") else int(seed)

def png_data_url(img, recipe):
    ""
    info = PngImagePlugin.PngInfo()
    info.add_text("leo", json.dumps(recipe))
    buf = io.BytesIO(); img.save(buf, format="PNG", pnginfo=info)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def controlnet_ready():
    return os.path.isfile(os.path.join(CONTROLNET_DIR, "diffusion_pytorch_model.safetensors"))

def canny_map(img, low=100, high=200):
    import cv2, numpy as np
    a = np.array(img.convert("RGB"))
    e = cv2.Canny(a, low, high)
    return Image.fromarray(np.stack([e, e, e], axis=-1))

def get_cnu(pipe):
    ""
    global _cnu_model, _cnu_pipe, _cnu_for
    from diffusers import StableDiffusionXLControlNetUnionImg2ImgPipeline, ControlNetUnionModel
    if _cnu_model is None:
        _cnu_model = ControlNetUnionModel.from_pretrained(CONTROLNET_DIR, torch_dtype=DTYPE).to(DEVICE)
    if _cnu_pipe is None or _cnu_for != _cur_model:
        _cnu_pipe = StableDiffusionXLControlNetUnionImg2ImgPipeline.from_pipe(pipe, controlnet=_cnu_model)
        _cnu_for = _cur_model
    _cnu_pipe.scheduler = pipe.scheduler
    return _cnu_pipe



def decode_ref(data_url):
    raw = base64.b64decode((data_url or "").split(",")[-1])
    return Image.open(io.BytesIO(raw)).convert("RGB")



def cutout(pil_img, seed_mask=None):
    import cv2, numpy as np
    a = np.array(pil_img.convert("RGB")); h, w = a.shape[:2]
    gc = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    if seed_mask is not None:
        m = np.array(seed_mask.convert("L").resize((w, h)))
        gc[m > 40] = cv2.GC_PR_FGD; gc[m > 200] = cv2.GC_FGD
    else:
        mx, my = int(w * 0.08), int(h * 0.08); gc[my:h - my, mx:w - mx] = cv2.GC_PR_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    try: cv2.grabCut(a, gc, None, bgd, fgd, 5, cv2.GC_INIT_WITH_MASK)
    except Exception: traceback.print_exc()
    fg = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype("uint8")
    fg = cv2.GaussianBlur(fg, (5, 5), 0)
    out = pil_img.convert("RGBA"); out.putalpha(Image.fromarray(fg)); return out

def remove_bg(req):
    img = decode_ref(req.get("image"))
    seed = req.get("mask_image"); seed_img = decode_ref(seed) if seed else None
    out = cutout(img, seed_img)
    buf = io.BytesIO(); out.save(buf, format="PNG")
    return {"image": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()}



def get_inpaint(pipe):
    global _inp_pipe, _inp_for
    from diffusers import StableDiffusionXLInpaintPipeline
    if _inp_pipe is None or _inp_for != _cur_model:
        _inp_pipe = StableDiffusionXLInpaintPipeline.from_pipe(pipe)
        _inp_for = _cur_model
    _inp_pipe.scheduler = pipe.scheduler
    return _inp_pipe


def inpaint_sdxl_ready(): return os.path.isfile(os.path.join(INPAINT_SDXL_DIR, "model_index.json"))

def load_inpaint_sdxl():
    global _inpsdxl_pipe
    if _inpsdxl_pipe is not None:
        return _inpsdxl_pipe
    from diffusers import StableDiffusionXLInpaintPipeline
    _inpsdxl_pipe = StableDiffusionXLInpaintPipeline.from_pretrained(INPAINT_SDXL_DIR, variant="fp16", torch_dtype=DTYPE).to(DEVICE)
    print("[engine] SDXL INPAINT model loaded", flush=True)
    return _inpsdxl_pipe















CHUNK_TOKENS, CHUNK_CAP = 75, 3






import re
_W_TOKEN = re.compile(r"\\[()\[\]\\]|\(|\[|:\s*([+-]?\d*\.?\d+)\s*\)|\)|\]|[^\\()\[\]:]+|:")
def parse_weights(text):
    ""
    out, round_, square = [], [], []
    def mult(start, m):
        for i in range(start, len(out)): out[i][1] *= m
    for m in _W_TOKEN.finditer(text or ""):
        t, w = m.group(0), m.group(1)
        if t.startswith("\\"): out.append([t[1:], 1.0])
        elif t == "(": round_.append(len(out))
        elif t == "[": square.append(len(out))
        elif w is not None and round_: mult(round_.pop(), float(w))
        elif t == ")" and round_: mult(round_.pop(), 1.1)
        elif t == "]" and square: mult(square.pop(), 1 / 1.1)
        else: out.append([t, 1.0])
    for pos in round_: mult(pos, 1.1)
    for pos in square: mult(pos, 1 / 1.1)
    merged = []
    for t, w in out:
        if merged and abs(merged[-1][1] - w) < 1e-6: merged[-1][0] += t
        else: merged.append([t, w])
    return [(t, w) for t, w in merged if t]
def plain_prompt(text):
    ""
    return "".join(t for t, _ in parse_weights(text)) if text and re.search(r"[()\[\]]", text) else (text or "")
def _weight_row(tok, parts, n=77):
    ""
    row = [1.0]
    for t, w in parts: row += [w] * len(tok(t, add_special_tokens=False, verbose=False)["input_ids"])
    return (row + [1.0] * n)[:n]
def _weigh(embeds, row):
    ""
    if all(abs(w - 1.0) < 1e-6 for w in row): return embeds
    w = torch.tensor(row, dtype=embeds.dtype, device=embeds.device)[None, :, None]
    before = embeds.float().mean()
    out = embeds * w
    return out * (before / out.float().mean()).to(embeds.dtype)

def _clip_len(tok, text):
    return len(tok(text, add_special_tokens=False, truncation=False, verbose=False)["input_ids"])

def _bracket_commas(text, to):
    ""
    if not to: return text.replace("\u241f", ",")
    out, depth, esc = [], 0, False
    for c in text:
        if esc: out.append(c); esc = False; continue
        if c == "\\": esc = True
        elif c in "([": depth += 1
        elif c in ")]": depth = max(0, depth - 1)
        out.append("\u241f" if (c == "," and depth) else c)
    return "".join(out)
def plan_chunks(text, tok, limit=CHUNK_TOKENS, cap=CHUNK_CAP):
    pieces, dropped, total = _plan_chunks(_bracket_commas(text or "", True), tok, limit, cap)
    back = lambda xs: [_bracket_commas(x, False) for x in xs]
    return back(pieces), back(dropped), total
def _plan_chunks(text, tok, limit=CHUNK_TOKENS, cap=CHUNK_CAP):
    ""
    text = (text or "").strip()
    total = _clip_len(tok, text) if text else 0
    if total <= limit: return [text], [], total
    units = []
    for line in (l.strip() for l in text.splitlines()):
        if not line: continue
        if _clip_len(tok, line) <= limit: units.append(line); continue
        for ph in (p.strip() for p in line.split(",")):
            if not ph: continue
            if _clip_len(tok, ph + ",") <= limit: units.append(ph + ","); continue
            for w in ph.split():
                if _clip_len(tok, w) <= limit: units.append(w); continue
                ids = tok(w, add_special_tokens=False, verbose=False)["input_ids"]
                units += [tok.decode(ids[i:i + limit]) for i in range(0, len(ids), limit)]
    pieces, cur = [], ""
    for u in units:
        joined = (cur + " " + u).strip()
        if cur and _clip_len(tok, joined) > limit: pieces.append(cur); cur = u
        else: cur = joined
    if cur: pieces.append(cur)
    return pieces[:cap], pieces[cap:], total




_plan_tok = None
def plan_tokenizer():
    global _plan_tok
    if _pipe is not None: return _pipe.tokenizer
    if _plan_tok is None:
        from transformers import CLIPTokenizer
        _plan_tok = CLIPTokenizer.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", subfolder="tokenizer", local_files_only=True)
    return _plan_tok

def sdxl_prompt_kw(pipe, prompt, negative):
    ""
    tok = pipe.tokenizer
    pos, dropped, tokens = plan_chunks(prompt, tok)
    neg_text = (negative or "").strip()
    neg, neg_dropped, neg_tokens = plan_chunks(neg_text, tok) if neg_text else ([], [], 0)
    k = max(len(pos), len(neg), 1)
    pos = pos + [""] * (k - len(pos))
    neg = (neg + [""] * (k - len(neg))) if neg_text else [None] * k
    pe, ne, pooled, npooled = [], [], None, None
    weighted = False
    for i in range(k):
        pp = parse_weights(pos[i]); pt = "".join(t for t, _ in pp)
        nn = parse_weights(neg[i]) if neg[i] is not None else None; nt = "".join(t for t, _ in nn) if nn is not None else None
        e, n, p, q = pipe.encode_prompt(prompt=pt, prompt_2=pt, device=DEVICE, num_images_per_prompt=1,
                                        do_classifier_free_guidance=True, negative_prompt=nt, negative_prompt_2=nt)
        if any(abs(w - 1) > 1e-6 for _, w in pp): e = _weigh(e, _weight_row(tok, pp, e.shape[1])); weighted = True
        if nn and any(abs(w - 1) > 1e-6 for _, w in nn): n = _weigh(n, _weight_row(tok, nn, n.shape[1])); weighted = True
        pe.append(e); ne.append(n)
        if i == 0: pooled, npooled = p, q
    cut = " ".join(dropped) + (("  · negative: " + " ".join(neg_dropped)) if neg_dropped else "")
    note = {"tokens": tokens, "chunks": k, "dropped": cut.strip()[:240] or None}
    print(f"[prompt] {tokens} tokens" + (f" · negative {neg_tokens}" if neg_text else "") + f" → {k} chunk{'' if k == 1 else 's'}"
          + (" · weighted" if weighted else "") + (f" · past the cap, dropped: {note['dropped']}" if note["dropped"] else ""), flush=True)
    return {"prompt_embeds": torch.cat(pe, 1), "negative_prompt_embeds": torch.cat(ne, 1),
            "pooled_prompt_embeds": pooled, "negative_pooled_prompt_embeds": npooled}, note

def generate_inpaint_sdxl(req):
    if not inpaint_sdxl_ready():
        return {"error": "SDXL inpaint model not installed yet."}
    pipe = load_inpaint_sdxl()
    w = int(req.get("width", 1024)); h = int(req.get("height", 1024))
    init_img = decode_init(req.get("init_image"), w, h); mask_img = decode_init(req.get("mask_image"), w, h).convert("L")
    steps = int(req.get("steps", 26)); cfg = float(req.get("cfg", 7.0))
    strength = max(0.0, min(1.0, float(req.get("strength", 1.0))))
    seed = resolve_seed(req.get("seed")); gen = torch.Generator(device=DEVICE).manual_seed(seed)
    _prog.update({"step": 0, "total": max(1, int(steps * strength)), "running": True})
    def _cb(p, step, t, kw): _step(step); return kw
    try:
        pk, pnote = sdxl_prompt_kw(pipe, req.get("prompt", ""), req.get("negative"))
        img = pipe(**pk,
                   image=init_img, mask_image=mask_img, strength=strength, height=h, width=w,
                   num_inference_steps=steps, guidance_scale=cfg, generator=gen, callback_on_step_end=_cb).images[0]
    finally:
        _prog["running"] = False
    recipe = {"mode": "inpaint", "prompt": req.get("prompt", ""), "steps": steps, "cfg": cfg, "seed": seed, "width": w, "height": h, "engine": "sdxl-inpaint",
              **({"chunks": pnote["chunks"], "tokens": pnote["tokens"], "dropped": pnote["dropped"]} if pnote["chunks"] > 1 else {})}
    return {"image": png_data_url(img, recipe),
            "meta": {"model": "SDXL Inpaint", "steps": steps, "cfg": cfg, "sampler": "inpaint", "seed": seed, "mode": "inpaint",
                     "tokens": pnote["tokens"], "chunks": pnote["chunks"], "dropped": pnote["dropped"]}}








_ip_mode = None
def _ip_files():
    d = IPADAPTER_DIR
    return (os.path.join(d, "sdxl_models", "ip-adapter-plus_sdxl_vit-h.safetensors"),
            os.path.join(d, "sdxl_models", "ip-adapter-plus-face_sdxl_vit-h.safetensors"),
            os.path.join(d, "models", "image_encoder", "model.safetensors"))
def _blank():
    global _ip_blank
    if _ip_blank is None: _ip_blank = Image.new("RGB", (224, 224), (0, 0, 0))
    return _ip_blank
def apply_ip(pipe, style_ref, scale, style_refs=None, face_ref=None, face_scale=0.0):
    ""
    global _ip_loaded, _ip_mode
    if _ip_mode is None: _ip_mode = "pair" if all(os.path.exists(f) for f in _ip_files()) else "single"
    styles = [x for x in (style_refs or []) if x][:4] or ([style_ref] if style_ref else [])
    clamp = lambda v: max(0.0, min(1.5, float(v or 0.0)))
    if _ip_mode == "pair":
        if not styles and not face_ref:
            if not _ip_loaded: return {}
            pipe.set_ip_adapter_scale([0.0, 0.0]); return {"ip_adapter_image": [[_blank()], _blank()]}
        if not _ip_loaded:
            pipe.load_ip_adapter(IPADAPTER_DIR, subfolder=["sdxl_models", "sdxl_models"],
                                 weight_name=["ip-adapter-plus_sdxl_vit-h.safetensors", "ip-adapter-plus-face_sdxl_vit-h.safetensors"],
                                 image_encoder_folder="models/image_encoder")
            _ip_loaded = True
        pipe.set_ip_adapter_scale([clamp(scale) if styles else 0.0, clamp(face_scale) if face_ref else 0.0])
        return {"ip_adapter_image": [[decode_ref(x) for x in styles] if styles else [_blank()], decode_ref(face_ref) if face_ref else _blank()]}
    one = styles[0] if styles else face_ref
    if one:
        if not _ip_loaded:
            pipe.load_ip_adapter(IPADAPTER_DIR, subfolder="sdxl_models", weight_name="ip-adapter_sdxl.safetensors")
            _ip_loaded = True
        pipe.set_ip_adapter_scale(clamp(scale if styles else face_scale))
        return {"ip_adapter_image": decode_ref(one)}
    if _ip_loaded:
        pipe.set_ip_adapter_scale(0.0); return {"ip_adapter_image": _blank()}
    return {}



























KREA_DIR      = os.path.join(LIB, "models", "krea2")
KREA_CKPT_DIR = os.path.join(KREA_DIR, "checkpoints")
KREA_LORA_DIR = os.path.join(KREA_DIR, "loras")
KREA_TE       = os.path.join(KREA_DIR, "text_encoder")
KREA_VAE      = os.path.join(KREA_DIR, "_qwen-image", "vae")
_k2_pipe = None; _k2_for = None; _k2_loras = None
_k2_said = {}
def is_krea_model(path): return "/models/krea2/" in (path or "")
def krea_ready():
    return os.path.isfile(os.path.join(KREA_TE, "config.json")) and os.path.isfile(os.path.join(KREA_VAE, "config.json"))
K2_BLOCK = [("attn.qknorm.qnorm.scale", "attn.norm_q.weight"), ("attn.qknorm.knorm.scale", "attn.norm_k.weight"),
            ("prenorm.scale", "norm1.weight"), ("postnorm.scale", "norm2.weight"), ("mod.lin", "scale_shift_table"),
            ("attn.wq", "attn.to_q"), ("attn.wk", "attn.to_k"), ("attn.wv", "attn.to_v"), ("attn.gate", "attn.to_gate"),
            ("attn.wo", "attn.to_out.0"), ("mlp.gate", "ff.gate"), ("mlp.up", "ff.up"), ("mlp.down", "ff.down")]
K2_TOP = [("txtmlp.0.scale", "txt_in.norm.weight"), ("last.norm.scale", "final_layer.norm.weight"),
          ("last.modulation.lin", "final_layer.scale_shift_table"), ("first", "img_in"), ("tmlp.0", "time_embed.linear_1"),
          ("tmlp.2", "time_embed.linear_2"), ("tproj.1", "time_mod_proj"), ("txtmlp.1", "txt_in.linear_1"), ("txtmlp.3", "txt_in.linear_2"),
          ("txtfusion.projector", "text_fusion.projector"), ("last.linear", "final_layer.linear")]
K2_HEADS = {"blocks": "transformer_blocks", "txtfusion.layerwise_blocks": "text_fusion.layerwise_blocks", "txtfusion.refiner_blocks": "text_fusion.refiner_blocks"}
def k2_key(k):
    ""
    import re as _re
    for p in ("model.diffusion_model.", "diffusion_model.", "transformer."):
        if k.startswith(p): k = k[len(p):]
    if k.endswith((".weight_scale", ".scale_weight", ".input_scale", ".comfy_quant")): return None
    m = _re.match(r"(blocks|txtfusion\.layerwise_blocks|txtfusion\.refiner_blocks)\.(\d+)\.(.+)$", k)
    pairs, head, rest = (K2_BLOCK, f"{K2_HEADS[m.group(1)]}.{m.group(2)}.", m.group(3)) if m else (K2_TOP, "", k)
    for a, b in pairs:
        if rest == a: return head + b
        if rest.startswith(a + "."): return head + b + rest[len(a):]
    return None
def k2_state_dict(path, device):
    ""
    from safetensors import safe_open
    sd, skipped = {}, []
    with safe_open(path, framework="pt", device="cpu") as f:
        keys = set(f.keys())
        for k in sorted(keys):
            nk = k2_key(k)
            if nk is None:
                if not k.endswith((".weight_scale", ".scale_weight", ".input_scale", ".comfy_quant")): skipped.append(k)
                continue
            t = f.get_tensor(k)
            if t.dtype in (torch.float8_e4m3fn, torch.float8_e5m2):
                base = k[: -len("weight")]; t = t.to(torch.float32)
                s = next((f.get_tensor(base + n) for n in ("weight_scale", "scale_weight") if base + n in keys), None)
                if s is not None: t = t * s.to(torch.float32)
            if nk.endswith("scale_shift_table") and t.ndim == 1: t = t.reshape(6, -1)
            t = t.to(torch.float32 if ".norm" in nk or nk.startswith("norm") else torch.bfloat16)
            sd[nk] = t.to(device); del t
    if skipped: print(f"[engine] KREA2: {len(skipped)} keys not renamed, e.g. {skipped[:3]}", flush=True)
    return sd
def load_krea(model_path):
    ""
    global _k2_pipe, _k2_for, _k2_loras, _cur_model, _cnu_for, _ip_loaded
    if _k2_pipe is not None and _k2_for == model_path: return _k2_pipe
    _free("_pipe", "_pipe_i2i", "_cnu_pipe", "_inp_pipe", "_inpsdxl_pipe", "_k2_pipe"); _cur_model = None; _cnu_for = None; _ip_loaded = False; _k2_for = None; _k2_loras = None
    from accelerate import init_empty_weights
    from diffusers import Krea2Pipeline, Krea2Transformer2DModel, AutoencoderKLQwenImage, FlowMatchEulerDiscreteScheduler
    from transformers import Qwen3VLModel, AutoTokenizer
    with init_empty_weights(): tfm = Krea2Transformer2DModel()
    sd = k2_state_dict(model_path, DEVICE)
    want = set(tfm.state_dict()); got = set(sd)
    if want != got:
        raise RuntimeError(f"this file is not a Krea 2 checkpoint the engine can read: {len(want - got)} weights missing, {len(got - want)} extra"
                           f" (e.g. {sorted(want - got)[:2] or sorted(got - want)[:2]})")
    tfm.load_state_dict(sd, strict=True, assign=True); del sd



    tok = AutoTokenizer.from_pretrained(KREA_TE)
    vae = AutoencoderKLQwenImage.from_pretrained(KREA_VAE, torch_dtype=torch.bfloat16).to(DEVICE)
    sched = FlowMatchEulerDiscreteScheduler(use_dynamic_shifting=True, base_shift=0.5, max_shift=1.15, base_image_seq_len=256, max_image_seq_len=6400)
    _k2_pipe = Krea2Pipeline(scheduler=sched, vae=vae, text_encoder=None, tokenizer=tok, transformer=tfm.to(DEVICE))
    _k2_for = model_path
    print(f"[engine] KREA2 loaded from {os.path.basename(model_path)} on {DEVICE}", flush=True)
    return _k2_pipe
def krea_read(pipe, texts):
    ""
    out = {t: _k2_said[t] for t in texts if t in _k2_said}
    todo = [t for t in texts if t not in out]
    if todo:
        if pipe.text_encoder is None:
            from transformers import Qwen3VLModel
            pipe.text_encoder = Qwen3VLModel.from_pretrained(KREA_TE, dtype=torch.bfloat16).to(DEVICE)
            print("[engine] KREA2 text encoder loaded (kept with the pipe)", flush=True)
        with torch.no_grad():
            for t in todo: out[t] = pipe.encode_prompt(t, device=DEVICE)
        for t in todo:
            _k2_said[t] = out[t]
        while len(_k2_said) > 4: _k2_said.pop(next(iter(_k2_said)))
    return out
def apply_krea_loras(pipe, loras):
    import re
    """Krea 2 LoRAs in the original names (ai-toolkit's, his Mystic): renamed by k2_key, handed to diffusers' Krea 2 LoRA loader"""
    global _k2_loras
    sig = json.dumps(loras, sort_keys=True)
    if sig == _k2_loras: return
    try: pipe.unload_lora_weights()
    except Exception: pass
    names, weights = [], []
    for i, lo in enumerate(loras or []):
        path = lo.get("path")
        if not (path and os.path.isfile(path)): continue
        from safetensors.torch import load_file
        raw = load_file(path); sd = {}
        for k, v in raw.items():
            m = re.match(r"(.+?)\.(lora_A|lora_B|lora_down|lora_up)\.weight$", k)
            if not m: continue
            mod = k2_key(m.group(1) + ".weight")
            if mod is None: continue
            sd["transformer." + mod[: -len(".weight")] + (".lora_A.weight" if m.group(2) in ("lora_A", "lora_down") else ".lora_B.weight")] = v
        if not sd: print(f"[engine] KREA2 LORA {os.path.basename(path)}: no Krea 2 layers in it", flush=True); continue
        pipe.load_lora_weights(sd, adapter_name=f"k2l{i}"); names.append(f"k2l{i}"); weights.append(float(lo.get("weight", 1.0)))
    if names: pipe.set_adapters(names, adapter_weights=weights)
    _k2_loras = sig
    print(f"[engine] KREA2 LORAS: {names} @ {weights}", flush=True)
def generate_krea(req, model_path):
    if not krea_ready(): return {"error": "Krea 2 is not whole yet — models/krea2 needs text_encoder (Qwen3-VL-4B) and _qwen-image/vae"}
    if not os.path.isfile(model_path): return {"error": f"the Krea 2 model {os.path.basename(model_path)} is not on the disk — put it back in ⚙ → add models"}
    pipe = load_krea(model_path)
    apply_krea_loras(pipe, req.get("loras") or [])
    cfg = max(0.0, float(req.get("cfg", 0)))
    steps = max(1, min(60, int(req.get("steps") or (8 if cfg == 0 else 28))))
    pipe.register_to_config(is_distilled=(cfg == 0))
    seed = resolve_seed(req.get("seed")); gen = torch.Generator(device=DEVICE).manual_seed(seed)
    w = (int(req.get("width", 1024)) // 16) * 16; h = (int(req.get("height", 1024)) // 16) * 16
    neg = plain_prompt(req.get("negative") or "") if cfg > 0 else None
    said = krea_read(pipe, [plain_prompt(req.get("prompt", ""))] + ([neg] if neg is not None else []))
    pe, pm = said[plain_prompt(req.get("prompt", ""))]; ne, nm = said[neg] if neg is not None else (None, None)
    _prog.update({"step": 0, "total": steps, "running": True})
    def _cb(p, step, t, kw): _step(step); return kw
    try:
        img = pipe(prompt_embeds=pe, prompt_embeds_mask=pm, negative_prompt_embeds=ne, negative_prompt_embeds_mask=nm, height=h, width=w,
                   num_inference_steps=steps, guidance_scale=cfg, generator=gen, callback_on_step_end=_cb).images[0]
    finally:
        _prog["running"] = False
    recipe = {"mode": "krea2", "model": model_path, "prompt": req.get("prompt", ""), "negative": neg or "", "sampler": "flow-match",
              "steps": steps, "cfg": cfg, "seed": seed, "width": w, "height": h, "loras": req.get("loras") or []}
    return {"image": png_data_url(img, recipe),
            "meta": {"model": os.path.basename(model_path), "steps": steps, "cfg": cfg, "sampler": "flow-match", "seed": seed, "mode": "krea2"}}






KREA_MLX_DIR = os.path.join(KREA_DIR, "mlx")
def is_krea_mlx(path): return "/models/krea2/mlx/" in (path or "")
def krea_mlx_packs():
    if not os.path.isdir(KREA_MLX_DIR): return []
    return [d for d in sorted(os.listdir(KREA_MLX_DIR)) if not d.startswith((".", "_")) and os.path.isfile(os.path.join(KREA_MLX_DIR, d, "model.safetensors.index.json"))]
def _mflux_cli():
    import shutil as _sh
    cands = [os.environ.get("MFLUX_KREA2") or "", os.path.join(LIB, "engine", "mflux", ".venv", "bin", "mflux-generate-krea2"),
             os.path.expanduser("~/Documents/mywei/0z-leo/engine/mflux/.venv/bin/mflux-generate-krea2"), _sh.which("mflux-generate-krea2") or ""]
    return next((c for c in cands if c and os.path.exists(c)), None)
def generate_krea_mlx(req, pack):
    import re as _re, tempfile as _tf, time as _t
    cli = _mflux_cli()
    if not cli: return {"error": "Krea 2 MLX is not installed. Run Setup → install / repair."}
    if not os.path.isfile(os.path.join(pack, "model.safetensors.index.json")): return {"error": f"the MLX pack {os.path.basename(pack)} is not on the disk — put it back in models/krea2/mlx"}
    global _cur_model, _cnu_for, _ip_loaded, _k2_for
    _free("_pipe", "_pipe_i2i", "_cnu_pipe", "_inp_pipe", "_inpsdxl_pipe", "_k2_pipe"); _cur_model = None; _cnu_for = None; _ip_loaded = False; _k2_for = None
    cfg = max(0.0, float(req.get("cfg", 0)))
    steps = max(1, min(60, int(req.get("steps") or (8 if cfg == 0 else 28))))
    seed = resolve_seed(req.get("seed"))
    w = (int(req.get("width", 1024)) // 16) * 16; h = (int(req.get("height", 1024)) // 16) * 16
    out = os.path.join(_tf.gettempdir(), f"leo-krea-mlx-{os.getpid()}.png")
    cmd = [cli, "--model", pack, "--base-model", "krea-2", "--prompt", plain_prompt(req.get("prompt", "")), "--width", str(w), "--height", str(h),
           "--seed", str(seed), "--steps", str(steps), "--guidance", f"{1 + cfg:g}", "--output", out, "--no-metadata"]



    if cfg > 0 and (req.get("negative") or "").strip(): cmd += ["--negative-prompt", plain_prompt(req["negative"])]
    for lo in (req.get("loras") or [])[:3]:
        if lo.get("path") and os.path.isfile(lo["path"]): cmd += ["--lora", lo["path"], f"{float(lo.get('weight', 1.0)):g}"]
    _prog.update({"step": 0, "total": steps, "running": True}); t0 = _t.time(); tail = ""
    try:
        if os.path.exists(out): os.remove(out)
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=_sub_env(), preexec_fn=_yield_ui)
        buf = b""
        while True:
            ch = p.stdout.read(256)
            if not ch: break
            buf = (buf + ch)[-4000:]
            m = _re.findall(rb"(\d+)/(\d+) \[", buf)
            if m and int(m[-1][1]) == steps: _prog["step"] = int(m[-1][0])
            if _CANCEL.is_set(): p.terminate(); p.wait(); raise GenCancelled("cancelled")
        rc = p.wait(); tail = buf.decode("utf-8", "replace").strip().splitlines()[-1:] if buf else []
        if rc != 0 or not os.path.exists(out): return {"error": "mflux: " + (" ".join(tail) or f"exit {rc}")}
        img = Image.open(out).convert("RGB")
    finally:
        _prog["running"] = False
    secs = round(_t.time() - t0, 1)
    print(f"[engine] KREA2 MLX {os.path.basename(pack)} · {w}×{h} · {steps} steps · {secs}s (load included)", flush=True)
    recipe = {"mode": "krea2-mlx", "model": pack, "prompt": req.get("prompt", ""), "negative": (req.get("negative") or "") if cfg > 0 else "",
              "sampler": "flow-match", "steps": steps, "cfg": cfg, "seed": seed, "width": w, "height": h, "loras": req.get("loras") or [], "secs": secs}
    return {"image": png_data_url(img, recipe),
            "meta": {"model": os.path.basename(pack) + " · MLX", "steps": steps, "cfg": cfg, "sampler": "flow-match", "seed": seed, "mode": "krea2-mlx"}}

def generate(req):
    if req.get("mask_image") and req.get("inpaint_engine", "sdxl") == "sdxl" and inpaint_sdxl_ready():
        return generate_inpaint_sdxl(req)
    if is_krea_mlx(req.get("model") or ""): return generate_krea_mlx(req, req.get("model"))
    if is_krea_model(req.get("model") or ""): return generate_krea(req, req.get("model"))
    if not os.path.isfile(req.get("model") or ""): return {"error": no_model(req.get("model") or "")}
    pipe = load_model(req.get("model") or "")
    apply_loras(pipe, req.get("loras") or [])
    sched = apply_sampler(pipe, req.get("sampler"), req.get("scheduler"))
    steps = int(req.get("steps", 28))
    cfg   = float(req.get("cfg", 6.0))
    seed  = resolve_seed(req.get("seed"))
    gen = torch.Generator(device=DEVICE).manual_seed(seed)
    w = int(req.get("width", 1024)); h = int(req.get("height", 1024))


    init = req.get("init_image")
    strength = max(0.0, min(1.0, float(req.get("strength", 0.55))))
    def _cb(p, step, timestep, kw):
        _step(step)
        return kw
    control = req.get("control")
    pose_ref = req.get("pose_ref")
    mask = req.get("mask_image")
    style_ref = req.get("style_ref"); style_scale = float(req.get("style_scale", 0.6))

    ip_kw = apply_ip(pipe, style_ref, style_scale, style_refs=req.get("style_refs"), face_ref=req.get("face_ref"), face_scale=float(req.get("face_scale", 0.0) or 0.0))
    try:


        pk, pnote = sdxl_prompt_kw(pipe, req.get("prompt", ""), req.get("negative"))
        if init and mask:
            init_img = decode_init(init, w, h)
            mask_img = decode_init(mask, w, h).convert("L")
            inp = get_inpaint(pipe)
            _prog.update({"step": 0, "total": max(1, int(steps * strength)), "running": True})
            img = inp(**pk,
                      image=init_img, mask_image=mask_img, strength=strength,
                      num_inference_steps=steps, guidance_scale=cfg, generator=gen,
                      callback_on_step_end=_cb, **ip_kw).images[0]
        elif init:
            init_img = decode_init(init, w, h)
            _prog.update({"step": 0, "total": max(1, int(steps * strength)), "running": True})
            if control and controlnet_ready():
                cnu = get_cnu(pipe)
                cscale = float(req.get("control_scale", 0.6))
                img = cnu(**pk,
                          image=init_img, control_image=[canny_map(init_img)], control_mode=[3],
                          controlnet_conditioning_scale=cscale, strength=strength,
                          num_inference_steps=steps, guidance_scale=cfg, generator=gen,
                          callback_on_step_end=_cb, **ip_kw).images[0]
            else:
                i2i = get_i2i(pipe)
                img = i2i(**pk,
                          image=init_img, strength=strength,
                          num_inference_steps=steps, guidance_scale=cfg,
                          generator=gen, callback_on_step_end=_cb, **ip_kw).images[0]
        elif pose_ref and control and controlnet_ready():


            cnu = get_cnu(pipe)
            cscale = float(req.get("control_scale", 0.6))
            grey = Image.new("RGB", (w, h), (127, 127, 127))
            _prog.update({"step": 0, "total": max(1, int(steps * 0.99)), "running": True})
            img = cnu(**pk,
                      image=grey, control_image=[canny_map(decode_ref(pose_ref))], control_mode=[3],
                      controlnet_conditioning_scale=cscale, strength=0.99,
                      num_inference_steps=steps, guidance_scale=cfg, generator=gen,
                      callback_on_step_end=_cb, **ip_kw).images[0]
        else:
            _prog.update({"step": 0, "total": steps, "running": True})
            img = pipe(**pk,
                       num_inference_steps=steps, guidance_scale=cfg,
                       width=w, height=h, generator=gen,
                       callback_on_step_end=_cb, **ip_kw).images[0]
    finally:
        _prog["running"] = False
    styled = round(style_scale, 2) if (style_ref or req.get("style_refs")) else None
    faced = bool(req.get("face_ref"))
    mode = "inpaint" if (init and mask) else ("img2img" if init else ("pose-lock" if pose_ref else "txt2img"))
    recipe = {"mode": mode, "model": _cur_model or "", "prompt": req.get("prompt", ""),
              "negative": req.get("negative", ""), "sampler": req.get("sampler", "auto"), "scheduler": sched, "steps": steps, "cfg": cfg,
              "scheduler_asked": req.get("scheduler") or "normal",
              "seed": seed, "width": w, "height": h, "loras": req.get("loras") or [],
              "denoise": round(strength, 2) if init else None, "control": (control if (init or pose_ref) else None), "style": styled, "face": faced,
              **({"chunks": pnote["chunks"], "tokens": pnote["tokens"], "dropped": pnote["dropped"]} if pnote["chunks"] > 1 else {})}
    return {"image": png_data_url(img, recipe),
            "meta": {"model": os.path.basename(_cur_model or "") or "base-sdxl", "steps": steps,
                     "cfg": cfg, "sampler": req.get("sampler", "auto"), "scheduler": sched, "scheduler_asked": req.get("scheduler") or "normal", "seed": seed, "mode": mode,
                     "denoise": round(strength, 2) if init else None,
                     "control": (control if init else None), "style": styled, "face": faced,
                     "tokens": pnote["tokens"], "chunks": pnote["chunks"], "dropped": pnote["dropped"]}}









VIDEO_DIR = os.path.join(LIB, "generated", "moves")



VIDEO_LORA_DIR = os.path.join(LIB, "models", "ltx-loras")





VIDEO_ENC_DIR = os.path.join(LIB, "models", "ltx-encoders")






VIDEO_ENC_DEFAULT = "gemma-3-12b-it-4bit"
def _enc_default():
    ""
    if _enc_ready(os.path.join(VIDEO_ENC_DIR, VIDEO_ENC_DEFAULT)): return VIDEO_ENC_DEFAULT
    try: return next(d for d in sorted(os.listdir(VIDEO_ENC_DIR)) if not d.startswith(".") and _enc_ready(os.path.join(VIDEO_ENC_DIR, d)))
    except Exception: return VIDEO_ENC_DEFAULT
def _enc_ready(p):
    ""
    if not os.path.isfile(os.path.join(p, "config.json")): return False
    if not any(os.path.isfile(os.path.join(p, t)) for t in ("tokenizer.json", "tokenizer.model")): return False
    idx = os.path.join(p, "model.safetensors.index.json")
    if os.path.isfile(idx):
        try: shards = set(json.load(open(idx)).get("weight_map", {}).values())
        except Exception: return False
        if shards and all(os.path.isfile(os.path.join(p, f)) for f in shards): return True


        import re as _re
        got = [m for m in (_re.fullmatch(r"model-(\d+)-of-(\d+)\.safetensors", f) for f in os.listdir(p)) if m]
        return bool(got) and len(got) == int(got[0].group(2))
    return any(f.endswith(".safetensors") for f in os.listdir(p))
def _enc_f16(p):
    ""
    import struct
    for f in os.listdir(p):
        if not f.endswith(".safetensors"): continue
        try:
            with open(os.path.join(p, f), "rb") as fh:
                n = struct.unpack("<Q", fh.read(8))[0]; hdr = json.loads(fh.read(n))
            if any(isinstance(v, dict) and v.get("dtype") == "F16" for k, v in hdr.items() if k != "__metadata__"): return True
        except Exception: pass
    return False
def _enc_cast_cmd(p):
    ""
    cli = _ltx_cli() or ""
    py = os.path.join(os.path.dirname(cli), "python") if cli else "python3"
    eng = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(cli)))) if cli else os.path.dirname(os.path.abspath(__file__))
    return f'"{py}" "{os.path.join(eng, "cast-encoder-bf16.py")}" "{p}"'
def video_encoders():
    os.makedirs(VIDEO_ENC_DIR, exist_ok=True)
    out = []
    for d in sorted(os.listdir(VIDEO_ENC_DIR)):
        p = os.path.join(VIDEO_ENC_DIR, d)
        if d.startswith(".") or not os.path.isdir(p) or not _enc_ready(p): continue
        mb = sum(os.path.getsize(os.path.join(p, f)) for f in os.listdir(p) if f.endswith(".safetensors")) // 1_000_000
        out.append({"name": d, "mb": mb, "f16": _enc_f16(p)})
    return {"encoders": out, "dir": VIDEO_ENC_DIR, "default": _enc_default()}
def lora_strip(req):
    ""
    f = os.path.basename(str(req.get("file") or "")); src = os.path.join(VIDEO_LORA_DIR, f)
    if not (f and os.path.isfile(src)): return {"error": f"no LoRA {f or '(none)'} in models/ltx-loras"}
    out = os.path.join(VIDEO_LORA_DIR, os.path.splitext(f)[0] + "-nosound.safetensors")
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lora_sound
        if not any(lora_sound.is_sound(k) for k in lora_sound._read(src)[0]): return {"error": f"{f} has no sound parts — nothing to strip"}
        r = lora_sound.strip(src, out)
    except Exception as e: return {"error": f"could not strip {f}: {e}"}
    return {"ok": True, "file": os.path.basename(out), **r}

def video_loras():
    os.makedirs(VIDEO_LORA_DIR, exist_ok=True)
    out = []
    for f in sorted(os.listdir(VIDEO_LORA_DIR)):
        if f.lower().endswith(".safetensors") and not f.startswith("."):
            out.append({"file": f, "name": os.path.splitext(f)[0], "mb": round(os.path.getsize(os.path.join(VIDEO_LORA_DIR, f)) / 1e6)})
    return {"loras": out, "dir": VIDEO_LORA_DIR}



_BIN_DIRS = ("/opt/homebrew/bin", "/usr/local/bin")




def _yield_ui():
    try: os.nice(5)
    except Exception: pass
def _sub_env():
    env = dict(os.environ); env["PATH"] = ":".join(_BIN_DIRS) + ":" + env.get("PATH", "/usr/bin:/bin"); return env
def _ffmpeg():
    import shutil as _sh
    return next((os.path.join(d, "ffmpeg") for d in _BIN_DIRS if os.path.exists(os.path.join(d, "ffmpeg"))), _sh.which("ffmpeg") or "ffmpeg")
def _ltx_cli():
    import shutil as _sh
    c = os.environ.get("LTX_CLI")
    cands = ([c] if c else []) + [os.path.join(LIB, "engine", "ltx-2-mlx", ".venv", "bin", "ltx-2-mlx"),
             os.path.expanduser("~/Documents/mywei/0z-leo/engine/ltx-2-mlx/.venv/bin/ltx-2-mlx"), _sh.which("ltx-2-mlx") or ""]
    return next((x for x in cands if x and os.path.exists(x)), None)









VIDEO_PACK_DIR = os.path.join(LIB, "models", "ltx-packs")
VIDEO_ROADS = {
    "distilled": {"flag": "--distilled", "dit": "transformer-distilled.safetensors", "cfg": False, "label": "distilled · fast (8 steps, no CFG)"},
    "dev":       {"flag": "--two-stage", "dit": "transformer-dev.safetensors", "cfg": True, "label": "dev · two-stage (CFG + negative prompt)"},
    "dev-hq":    {"flag": "--two-stages-hq", "dit": "transformer-dev.safetensors", "cfg": True, "label": "dev · HQ (sharper, slower)"},
}
VIDEO_PACK_DEFAULT = "LTX-2.3"
VIDEO_DEV_LORA = "ltx-2.3-22b-distilled-lora-384.safetensors"
_VIDEO_BASE_FILES = ("vae_encoder.safetensors", "vae_decoder.safetensors", "connector.safetensors", "config.json", "spatial_upscaler_x2_v1_1.safetensors")
def _video_packs():
    ""
    if not os.path.isdir(VIDEO_PACK_DIR): return []
    return [d for d in sorted(os.listdir(VIDEO_PACK_DIR)) if not d.startswith((".", "_")) and os.path.isdir(os.path.join(VIDEO_PACK_DIR, d))]
def _video_pack(name=""):
    ""
    packs = _video_packs()
    if name: name = os.path.basename(str(name))
    else: name = VIDEO_PACK_DEFAULT if VIDEO_PACK_DEFAULT in packs else (packs[0] if packs else "")
    return os.path.join(VIDEO_PACK_DIR, name) if name in packs else None
def no_video_model(name=""):
    ""
    if name: return f"the video model {name} is not on the disk (archived?) — pick another in Video model, or put it back with ⚙ → add models"
    return "no local video model — make clips in the Cloud tab, or load an LTX pack with ⚙ → Add models and pick it in Video model"
def _road_missing(model, road):
    ""
    r = VIDEO_ROADS.get(road)
    if not r: return [f"no such road '{road}'"]
    if not model or not os.path.isdir(model): return [str(model)]
    need = _VIDEO_BASE_FILES + (r["dit"],) + ((VIDEO_DEV_LORA,) if r["cfg"] else ())
    return [f for f in need if not os.path.exists(os.path.join(model, f))]
def video_models():
    ""
    out = []
    for pack in _video_packs():
        m = os.path.join(VIDEO_PACK_DIR, pack)
        for road, r in VIDEO_ROADS.items():
            if not _road_missing(m, road):
                out.append({"id": pack + "|" + road, "pack": pack, "road": road, "engine": "ltx", "label": f"{pack} · {r['label']}", "ready": True, "cfg": r["cfg"]})
    return {"models": out, "dir": VIDEO_PACK_DIR, "default": VIDEO_PACK_DEFAULT, "empty": "" if out else no_video_model()}






def _video_anchors(req, stamp, frames, fps):
    ""
    args, rec = [], []
    for i, a in enumerate((req.get("anchors") or [])[:12]):
        a = a or {}
        if not a.get("image"): continue
        fr = int(a["frame"]) if a.get("frame") is not None else round(float(a.get("sec") or 0) * fps)
        fr = max(0, min(frames - 1, fr)); st = max(0.0, min(1.0, float(a.get("strength", 1.0))))
        f = f"video-{stamp}-k{i + 1}.png"; decode_ref(a["image"]).save(os.path.join(VIDEO_DIR, f))
        args += ["--image", os.path.join(VIDEO_DIR, f), str(fr), f"{st:g}"]
        rec.append({"file": f, "frame": fr, "sec": round(fr / fps, 2), "strength": st, "label": str(a.get("label") or "")[:80]})
    return args, rec
def _video_segments(req, frames, fps):
    ""
    segs = [s for s in (req.get("segments") or []) if str((s or {}).get("text") or "").strip()][:12]
    if not segs: return [], []
    total = (frames - 1) // 8 + 1
    secs = [float(s.get("sec") or 0) for s in segs]
    if not any(secs):
        return sum((["--segment", str(s["text"]).strip()] for s in segs), []), [{"text": str(s["text"]).strip()} for s in segs]
    lens = [max(1, round(x * fps / 8)) if x > 0 else 1 for x in secs]
    over = sum(lens) - total
    while over > 0 and max(lens) > 1:
        lens[lens.index(max(lens))] -= 1; over -= 1
    args, rec = [], []
    for s, n in zip(segs, lens):
        args += ["--segment", str(s["text"]).strip(), str(n)]; rec.append({"text": str(s["text"]).strip(), "latent": n, "sec": round(n * 8 / fps, 2)})
    return args, rec
def video_anchor(name):
    ""
    import re as _re
    name = os.path.basename(name or "")
    p = os.path.join(VIDEO_DIR, name)
    if not _re.match(r"^video-\d{8}-\d{6}-k\d{1,2}\.png$", name) or not os.path.exists(p): return {"error": "no such picture"}
    return {"image": png_data_url(Image.open(p).convert("RGB"), {"mode": "video-anchor", "file": name})}
_vid = {"running": False, "log": [], "out": None, "name": None, "error": None, "t0": 0, "secs": 0, "cmd": "", "cancel": False}
_vid_proc = None
def video_start(req):
    import time as _t
    if _vid["running"]: return {"error": "A video is already rendering. Wait for it, or stop it."}
    if training_active(): return {"error": "training in progress — the video waits (one GPU)"}
    if _conv["running"]: return {"error": "a model is converting — the video waits (one GPU)"}
    cli = _ltx_cli()
    if not cli: return {"error": "The video engine (ltx-2-mlx) is not installed in the library's engine folder."}

    road = req.get("road") or ("distilled" if req.get("mode", "distilled") == "distilled" else "dev")
    if road not in VIDEO_ROADS: return {"error": f"Unknown video mode '{road}'"}
    model = _video_pack(req.get("pack") or "")
    if model is None: return {"error": no_video_model(req.get("pack") or "")}
    miss = _road_missing(model, road)
    if miss: return {"error": f"The files for {road} mode are missing: " + ", ".join(miss)}
    R = VIDEO_ROADS[road]
    os.makedirs(VIDEO_DIR, exist_ok=True)
    stamp = _t.strftime("%Y%m%d-%H%M%S"); name = f"video-{stamp}.mp4"; out = os.path.join(VIDEO_DIR, name)
    frames = max(9, ((int(req.get("frames", 97)) - 1) // 8) * 8 + 1)
    fps = int(req.get("fps", 24)); w = int(req.get("width", 704)); h = int(req.get("height", 480)); seed = int(req.get("seed", -1))
    if seed < 0:
        import random as _rnd; seed = _rnd.randint(0, 2**31 - 1)
    mode = "distilled" if road == "distilled" else "two-stage"
    eng_prompt = compose_soundtrack(plain_prompt(req.get("prompt") or ""), req)
    enc = os.path.basename(str(req.get("encoder") or ""))
    enc = enc or _enc_default()
    enc_path = os.path.join(VIDEO_ENC_DIR, enc) if enc else ""
    if enc and not (os.path.isdir(enc_path) and _enc_ready(enc_path)): return {"error": f"the text encoder '{enc}' is not whole in models/ltx-encoders"}
    if enc and _enc_f16(enc_path): return {"error": f"the text encoder '{enc}' is saved in float16 and LTX's Gemma needs bfloat16 — cast it once: {_enc_cast_cmd(enc_path)}"}
    cmd = [cli, "generate", "--prompt", eng_prompt, "-m", model, "-f", str(frames), "--frame-rate", str(fps),
           "-H", str(h), "-W", str(w), "--seed", str(seed), "-o", out, R["flag"]]

    if R["cfg"]:
        if req.get("negative"): cmd += ["--negative-prompt", plain_prompt(req["negative"])]
        if req.get("cfg") not in (None, ""): cmd += ["--cfg-scale", f"{float(req['cfg']):g}"]
        if req.get("steps"): cmd += ["--stage1-steps", str(max(4, min(60, int(req["steps"]))))]
        if req.get("teacache"): cmd.append("--enable-teacache")




    if enc_path: cmd += ["--gemma", enc_path]
    if req.get("no_audio"): cmd.append("--no-audio")
    loras = []
    for l in (req.get("loras") or [])[:3]:
        f = os.path.basename(str((l or {}).get("file") or "")); lp = os.path.join(VIDEO_LORA_DIR, f)
        if f and os.path.exists(lp):
            wt = float((l or {}).get("strength", 1.0)); cmd += ["--lora", lp, str(wt)]; loras.append({"file": f, "strength": wt})
    anchor_args, anchors = _video_anchors(req, stamp, frames, fps)
    pics = []
    if req.get("image"):
        start = os.path.join(VIDEO_DIR, f"video-{stamp}-start.png"); decode_ref(req["image"]).save(start)


        if any(a["frame"] == 0 for a in anchors): pass
        elif req.get("loop"): pics += ["--image", start, "0", "1.0", "--image", start, str(frames - 1), "1.0"]
        else: pics += ["--image", start]
    elif anchors:
        import shutil as _sh; _sh.copyfile(os.path.join(VIDEO_DIR, anchors[0]["file"]), os.path.join(VIDEO_DIR, f"video-{stamp}-start.png"))
    pics += anchor_args
    cmd += pics




    audio = str(req.get("audio") or "")
    if audio:
        if not os.path.isfile(audio): return {"error": "the sound file is not on disk: " + audio}
        need = [f for f in ("transformer-dev.safetensors", VIDEO_DEV_LORA) if not os.path.exists(os.path.join(model, f))]
        if need: return {"error": "Sound-to-video needs the dev model (" + ", ".join(need) + " missing in " + os.path.basename(model) + ")"}
        cmd = [cli, "a2v", "--prompt", eng_prompt, "-m", model, "-f", str(frames), "--frame-rate", str(fps), "-H", str(h), "-W", str(w),
               "--seed", str(seed), "-o", out, "--audio", audio, "--audio-start", f"{float(req.get('audio_start') or 0):g}"] + pics
        if enc_path: cmd += ["--gemma", enc_path]
        if req.get("negative"): cmd += ["--negative-prompt", plain_prompt(req["negative"])]
        mode, loras = "a2v", []
    seg_args, segments = _video_segments(req, frames, fps)
    if audio: segments = []
    cmd += seg_args if not audio else []
    if segments and req.get("relay_strength") not in (None, ""): cmd += ["--relay-strength", f"{float(req['relay_strength']):g}"]



    tool = req.get("tool")
    if tool in ("extend", "retake"):
        src = str(req.get("video") or ""); src = src if os.path.isabs(src) else os.path.join(VIDEO_DIR, os.path.basename(src))
        if not (src.endswith(".mp4") and os.path.isfile(src)): return {"error": "no such clip to " + tool + ": " + os.path.basename(src)}
        if not os.path.exists(os.path.join(model, "transformer-dev.safetensors")): return {"error": tool + " needs a dev pack (transformer-dev.safetensors missing in " + os.path.basename(model) + ")"}
        lat = lambda sec: max(0, int(round(float(sec or 0) * fps / 8)))
        cmd = [cli, tool, "--prompt", eng_prompt, "-m", model, "--video", src, "--seed", str(seed), "-o", out]
        if tool == "extend": cmd += ["--extend-frames", str(max(1, lat(req.get("seconds") or 2))), "--direction", "before" if req.get("direction") == "before" else "after"]
        else:
            a, b = lat(req.get("from")), lat(req.get("to"))
            if b <= a: return {"error": "retake: the stretch's end must come after its start"}
            cmd += ["--start", str(a), "--end", str(b)] + (["--no-regen-audio"] if req.get("keep_sound") else [])
        if enc_path: cmd += ["--gemma", enc_path]
        if req.get("negative"): cmd += ["--negative-prompt", plain_prompt(req["negative"])]
        mode, loras, anchors, segments = tool, [], [], []
    def run():
        global _vid_proc
        got = _GEN_LOCK.acquire(timeout=600)
        _vid.update(running=True, log=[], out=None, name=name, error=None, t0=_t.time(), secs=0, cmd=" ".join(cmd), cancel=False)
        try:







            _vid_proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, cwd=VIDEO_DIR, env=_sub_env(), preexec_fn=_yield_ui)
            for line in _vid_proc.stdout:
                if line.strip(): _vid["log"] = (_vid["log"] + [line.rstrip()[:200]])[-60:]
                _vid["secs"] = round(_t.time() - _vid["t0"])
            rc = _vid_proc.wait()
            if rc == 0 and os.path.exists(out):
                _vid["out"] = out
                json.dump({"prompt": req.get("prompt") or "", "soundtrack": req.get("soundtrack"), "engine_prompt": eng_prompt, "encoder": enc, "negative": req.get("negative") or "", "seed": seed, "frames": frames, "fps": fps, "width": w, "height": h,
                           "mode": mode, "model": model, "image": bool(req.get("image")), "audio": not bool(req.get("no_audio")), "loras": loras, "loop": bool(req.get("loop") and req.get("image")), "secs": round(_t.time() - _vid["t0"]),

                           "engine": "ltx", "road": road, "pack": os.path.basename(model), "cfg": req.get("cfg") if R["cfg"] else None, "steps": req.get("steps") if R["cfg"] else None,
                           "teacache": bool(req.get("teacache")) if R["cfg"] else None, "anchors": anchors, "segments": segments, "relay_strength": req.get("relay_strength"), "shot": req.get("shot") or "simple"}, open(out[:-4] + ".json", "w"), indent=1)
            else: _vid["error"] = ("stopped" if _vid["cancel"] else f"ltx-2-mlx exited {rc}: " + " · ".join(_vid["log"][-3:]))
        except Exception as e: _vid["error"] = str(e)
        finally:
            _vid["running"] = False; _vid["secs"] = round(_t.time() - _vid["t0"]); _vid_proc = None
            if got: _GEN_LOCK.release()
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True, "name": name, "frames": frames, "cmd": " ".join(cmd)}






import shutil as _msh
_FF = _msh.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
_FP = _msh.which("ffprobe") or "/opt/homebrew/bin/ffprobe"
_media = {"running": False, "pct": 0, "out": None, "error": None, "log": [], "cancel": False}
_media_proc = None
def _media_ok(path):
    path = os.path.realpath(os.path.expanduser(str(path or "")))
    return path if (path.startswith(os.path.expanduser("~") + os.sep) or path.startswith("/Volumes/")) and os.path.isfile(path) else None
SOUNDS_DIR = os.path.join(LIB, "generated", "sounds")
def media_sounds():
    if not os.path.isdir(SOUNDS_DIR): return {"dir": SOUNDS_DIR, "files": []}
    fs = [f for f in os.listdir(SOUNDS_DIR) if f.lower().endswith((".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".aif", ".aiff", ".caf")) and not f.startswith(".")]
    fs.sort(key=lambda f: os.path.getmtime(os.path.join(SOUNDS_DIR, f)), reverse=True)
    return {"dir": SOUNDS_DIR, "files": [{"name": f, "path": os.path.join(SOUNDS_DIR, f), "size": os.path.getsize(os.path.join(SOUNDS_DIR, f))} for f in fs[:500]]}
def media_probe(path):
    path = _media_ok(path)
    if not path: return {"error": "no such file"}
    r = subprocess.run([_FP, "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate",
                        "-of", "json", path], capture_output=True, text=True, timeout=30)
    try: j = json.loads(r.stdout or "{}")
    except Exception: return {"error": "ffprobe could not read it"}
    v = next((x for x in j.get("streams", []) if x.get("codec_type") == "video" and x.get("width")), None)
    a = any(x.get("codec_type") == "audio" for x in j.get("streams", []))
    def rate(t):
        try: n, d = str(t or "0/1").split("/"); return float(n) / float(d) if float(d) else 0.0
        except Exception: return 0.0
    fps = (rate(v.get("avg_frame_rate")) or rate(v.get("r_frame_rate"))) if v else 0.0
    if fps > 240 or fps <= 0: fps = 30.0 if v else 0.0
    return {"path": path, "name": os.path.basename(path), "duration": float((j.get("format") or {}).get("duration") or 0),
            "video": bool(v), "audio": a, "width": (v or {}).get("width") or 0, "height": (v or {}).get("height") or 0, "fps": round(fps, 3)}
def media_peaks(path, n=1600):
    ""
    path = _media_ok(path)
    if not path: return {"error": "no such file"}
    n = max(50, min(20000, int(n or 1600)))
    r = subprocess.run([_FF, "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "4000", "-f", "s16le", "-"], capture_output=True, timeout=600)
    raw = r.stdout or b""
    if not raw: return {"peaks": [], "audio": False}
    try:
        import numpy as _np
        a = _np.abs(_np.frombuffer(raw[:len(raw) // 2 * 2], dtype=_np.int16).astype(_np.float32)) / 32768.0
        edges = _np.linspace(0, len(a), n + 1).astype(int)
        peaks = [float(a[edges[i]:max(edges[i] + 1, edges[i + 1])].max()) if edges[i] < len(a) else 0.0 for i in range(n)]
    except Exception:
        from array import array as _arr
        a = _arr("h"); a.frombytes(raw[:len(raw) // 2 * 2]); step = max(1, len(a) // n)
        peaks = [max((abs(x) for x in a[i:i + step]), default=0) / 32768.0 for i in range(0, step * n, step)]
    return {"peaks": [round(x, 3) for x in peaks], "audio": True}
def media_thumbs(path, n=10, h=72):
    ""
    import base64 as _b
    info = media_probe(path)
    if info.get("error") or not info.get("video"): return {"thumbs": [], "times": []}
    d = info["duration"] or 0; n = max(1, min(60, int(n or 10))); out, times = [], []
    for i in range(n):
        t = d * (i + 0.5) / n
        r = subprocess.run([_FF, "-v", "error", "-ss", f"{t:.3f}", "-i", info["path"], "-frames:v", "1", "-vf", f"scale=-2:{int(h)}",
                            "-f", "image2pipe", "-vcodec", "mjpeg", "-q:v", "6", "-"], capture_output=True, timeout=60)
        if r.stdout: out.append("data:image/jpeg;base64," + _b.b64encode(r.stdout).decode()); times.append(round(t, 3))
    return {"thumbs": out, "times": times}




def media_sheet(path, n=16, cols=4, w=360, a=None, b=None):
    import io as _io
    from PIL import Image, ImageDraw, ImageFont
    info = media_probe(path)
    if info.get("error") or not info.get("video"): return {"error": info.get("error") or "no picture in that file"}
    d = info["duration"] or 0
    try: a = max(0.0, float(a)) if a not in (None, "") else 0.0
    except Exception: a = 0.0
    try: b = min(d, float(b)) if b not in (None, "") else d
    except Exception: b = d
    if b <= a: a, b = 0.0, d
    n = max(1, min(64, int(n or 16))); cols = max(1, min(12, int(cols or 4))); w = max(120, min(960, int(w or 360)))
    frames, times = [], []
    for i in range(n):
        t = a + (b - a) * (i + 0.5) / n
        r = subprocess.run([_FF, "-v", "error", "-ss", f"{t:.3f}", "-i", info["path"], "-frames:v", "1", "-vf", f"scale={w}:-2",
                            "-f", "image2pipe", "-vcodec", "mjpeg", "-q:v", "4", "-"], capture_output=True, timeout=60)
        if r.stdout:
            try: frames.append(Image.open(_io.BytesIO(r.stdout)).convert("RGB")); times.append(round(t, 2))
            except Exception: pass
    if not frames: return {"error": "no frames came out"}
    fw, fh = frames[0].size; lab = max(18, fw // 14); pad = 6
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (fw + pad) + pad, rows * (fh + lab + pad) + pad), (16, 14, 22))
    try: font = ImageFont.load_default(size=int(lab * 0.75))
    except Exception: font = ImageFont.load_default()
    dr = ImageDraw.Draw(sheet)
    for k, (im, t) in enumerate(zip(frames, times)):
        x = pad + (k % cols) * (fw + pad); y = pad + (k // cols) * (fh + lab + pad)
        sheet.paste(im.resize((fw, fh)), (x, y))
        m, sec = divmod(t, 60); dr.text((x + 4, y + fh + 2), f"{k + 1} · {int(m)}:{sec:05.2f}", fill=(235, 200, 120), font=font)
    out_dir = os.path.join(LIB, "generated", "sheets"); os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, os.path.splitext(os.path.basename(info["path"]))[0] + "-sheet.jpg")
    sheet.save(out, quality=88)
    return {"path": out, "times": times, "cols": cols, "rows": rows, "duration": d}
def _atempo(x):
    st = []
    while x > 2.0: st.append("atempo=2.0"); x /= 2.0
    while x < 0.5: st.append("atempo=0.5"); x /= 0.5
    st.append(f"atempo={x:.4f}"); return ",".join(st)

EQ_BANDS = (20, 80, 200, 600, 1000, 2000, 5000, 10000)
def _eq8(v):
    try: return [max(-12.0, min(12.0, float(x or 0))) for x in list(v or [])[:8]] + [0.0] * (8 - len(list(v or [])[:8]))
    except Exception: return [0.0] * 8
def _tone(i):
    ""


    st = []
    if i.get("gain"): st.append(f"volume={i['gain']:.2f}dB")
    eq = _eq8(i.get("eq"))
    for k, (f, g) in enumerate(zip(EQ_BANDS, eq)):
        if not g: continue
        st.append(f"bass=g={g:.2f}:f={f}" if k == 0 else f"treble=g={g:.2f}:f={f}" if k == 7 else f"equalizer=f={f}:t=o:w=1.2:g={g:.2f}")
    c = i.get("comp") or 0
    if c > 0:
        thr = 10 ** ((-6 - c / 100 * 24) / 20); ratio = 1 + c / 100 * 7
        st.append(f"acompressor=threshold={thr:.4f}:ratio={ratio:.2f}:attack=5:release=80:knee=2.8")
    if st and (i.get("gain", 0) > 0 or c > 0 or max(eq) > 0): st.append("alimiter=limit=0.97")
    return ",".join(st) + ("," if st else "")
def _cube(text, tag):
    text = str(text or "")
    if not text.strip(): return ""
    os.makedirs(VIDEO_DIR, exist_ok=True); f = os.path.join(VIDEO_DIR, f".look-{tag}.cube"); open(f, "w").write(text)
    return f",lut3d=file='{f}'"
def media_dead(path, a, b, noise, dmin):
    ""
    info = media_probe(path)
    if info.get("error") or not info.get("video"): return {"error": "a clip with a picture, please"}
    a = max(0.0, float(a or 0)); b = min(float(b or info["duration"]), info["duration"]); noise = max(-90.0, min(-10.0, float(noise or -50))); dmin = max(0.1, min(30.0, float(dmin or 1)))
    r = subprocess.run([_FF, "-hide_banner", "-nostats", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", info["path"], "-an", "-vf", f"scale=320:-2,freezedetect=n={noise:g}dB:d={dmin:g}", "-f", "null", "-"],
                       capture_output=True, text=True, timeout=1800)
    spans, st = [], None
    for line in (r.stderr or "").splitlines():
        if "freeze_start" in line: st = float(line.rsplit(":", 1)[1].strip())
        elif "freeze_end" in line and st is not None: spans.append([round(a + st, 3), round(a + float(line.rsplit(":", 1)[1].strip()), 3)]); st = None
    if st is not None: spans.append([round(a + st, 3), round(b, 3)])
    return {"spans": spans}
def media_changes(path, rect=None, a=None, b=None, thr=None, fps=None):
    ""
    import numpy as np
    info = media_probe(path)
    if info.get("error") or not info.get("video"): return {"error": info.get("error") or "a clip with a picture, please"}
    W, H, d = info["width"], info["height"], info["duration"] or 0
    a = max(0.0, float(a or 0)); b = min(float(b or d), d) if d else float(b or 0)
    try: r = [float(v) for v in str(rect or "").replace(" ", "").split(",")] if rect else [0, 0, 1, 1]
    except Exception: return {"error": "rect is x,y,w,h"}
    if len(r) != 4: return {"error": "rect is x,y,w,h"}
    if max(r) <= 1.0: r = [r[0] * W, r[1] * H, r[2] * W, r[3] * H]
    x, y, w, h = (int(round(v)) for v in r); w -= w % 2; h -= h % 2
    if w < 8 or h < 8: return {"error": "the box is too small"}
    rate = max(1.0, min(30.0, float(fps or 10))); thr = float(thr or 0.3)
    sw = 400; sh = max(2, int(round(sw * h / w / 2)) * 2)
    p = subprocess.run([_FF, "-v", "error", "-ss", f"{a:.3f}", "-t", f"{max(0.1, b - a):.3f}", "-i", info["path"], "-an", "-vf",
                        f"fps={rate:g},crop={w}:{h}:{x}:{y},scale={sw}:{sh},format=gray", "-f", "rawvideo", "-"], capture_output=True, timeout=1800)
    if not p.stdout: return {"error": (p.stderr or b"").decode(errors="replace")[-200:] or "no frames"}
    f = np.frombuffer(p.stdout, np.uint8); f = f[: len(f) // (sw * sh) * sw * sh].reshape(-1, sh, sw).astype(np.float32)
    ch = [round(a + i / rate, 2) for i in range(1, len(f)) if float(np.abs(f[i] - f[i - 1]).mean()) > thr]
    spans, st, prev = [], None, None
    for t in ch:
        if prev is not None and t - prev <= 0.35: prev = t; continue
        if st is not None: spans.append([st, prev])
        st = prev = t
    if st is not None: spans.append([st, prev])
    return {"changes": ch[:2000], "spans": spans, "size": [W, H], "rect_px": [x, y, w, h], "fps": rate}
def _alpha_of(x):
    ""
    a = x.get("alpha") if isinstance(x.get("alpha"), dict) else None
    if not a or not a.get("on", True) or not _media_ok(a.get("path")): return None
    return {"kind": "depth" if a.get("kind") == "depth" else "matte", "path": _media_ok(a.get("path")), "invert": bool(a.get("invert")),
            "cut": max(0.0, min(1.0, float(a.get("cut") if a.get("cut") is not None else 0.5))), "soft": max(0.01, min(1.0, float(a.get("soft") if a.get("soft") is not None else 0.08)))}
def _alpha_chain(al):
    st = ["format=gray"]
    if al["kind"] == "depth":
        c, s = al["cut"] * 255, al["soft"] * 255
        st.append(f"lut=y='clip((val-{c:.1f})*255/{s:.2f}+128,0,255)'")
    if al["invert"]: st.append("negate")
    return ",".join(st)
def _crop_vf(c):
    try:
        x, y, w, h = (max(0.0, min(1.0, float(c[k]))) for k in ("x", "y", "w", "h"))
        if w >= 0.999 and h >= 0.999: return ""
        return f"crop=trunc(iw*{w:.5f}/2)*2:trunc(ih*{h:.5f}/2)*2:iw*{x:.5f}:ih*{y:.5f},"
    except Exception: return ""
def _cam_vf(cam, iw, ih, fps):
    ""
    def px(bx):
        if isinstance(bx, dict): v = [float(bx.get(k) or 0) for k in ("x", "y", "w", "h")]
        elif isinstance(bx, (list, tuple)) and len(bx) == 4: v = [float(t) for t in bx]
        else: return None
        if max(v) <= 1.0: v = [v[0] * iw, v[1] * ih, v[2] * iw, v[3] * ih]
        v[2] = max(16.0, min(v[2], iw)); v[3] = max(16.0, min(v[3], ih)); v[0] = max(0.0, min(v[0], iw - v[2])); v[1] = max(0.0, min(v[1], ih - v[3]))
        return v
    if not isinstance(cam, dict): return ""
    to = px(cam.get("to")); fr = px(cam.get("from")) if cam.get("from") is not None else None
    if not to: return ""
    secs = max(0.0, float(cam.get("secs") or 0))
    if not fr or secs < 0.02 or fr == to:
        if to[2] >= iw - 1 and to[3] >= ih - 1: return ""
        w, h = int(to[2]) // 2 * 2, int(to[3]) // 2 * 2
        return f"crop={w}:{h}:{int(round(to[0]))}:{int(round(to[1]))},"
    pp = f"clip(on/{max(1.0, secs * fps):.4f},0,1)"; e = f"({pp}*{pp}*(3-2*{pp}))"
    lerp = lambda a_, b_: f"({a_:.3f}+({b_:.3f}-{a_:.3f})*{e})"
    x0 = lerp(fr[0], to[0]); y0 = lerp(fr[1], to[1]); x1 = lerp(fr[0] + fr[2], to[0] + to[2]); y2 = lerp(fr[1] + fr[3], to[1] + to[3])
    return (f"perspective=x0='{x0}':y0='{y0}':x1='{x1}':y1='{y0}':x2='{x0}':y2='{y2}':x3='{x1}':y3='{y2}'"
            f":sense=source:eval=frame:interpolation=cubic,")
def media_export(req):
    ""
    global _media_proc
    if _media["running"]: return {"error": "an export is already running"}
    pieces = [x for x in (req.get("pieces") or []) if isinstance(x, dict)][:200]
    if not pieces: return {"error": "nothing to export"}
    kind = "audio" if req.get("kind") == "audio" else "video"
    fmt = str(req.get("fmt") or ("mp4" if kind == "video" else "m4a")).lower()
    out = os.path.realpath(os.path.expanduser(str(req.get("out") or "")))
    if not out or not (out.startswith(os.path.expanduser("~") + os.sep) or out.startswith("/Volumes/")): return {"error": "save where?"}
    if not out.lower().endswith("." + fmt): out = os.path.splitext(out)[0] + "." + fmt
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if req.get("unique"):
        root, ext = os.path.splitext(out); k = 0
        while os.path.exists(out): k += 1; out = f"{root}-{k}{ext}"
    infos = []
    for x in pieces:
        info = media_probe(x.get("path"))
        if info.get("error"): return {"error": "cannot read " + str(x.get("path"))}
        a, b = max(0.0, float(x.get("in") or 0)), float(x.get("out") or info["duration"])
        b = min(b, info["duration"] or b)
        if b - a < 0.02: continue
        num = lambda k, lo, hi: max(lo, min(hi, float(x.get(k) or 0)))
        infos.append(dict(info, a=a, b=b, speed=max(0.1, min(64.0, float(x.get("speed") or 1))), smooth=bool(x.get("smooth")), cube=str(x.get("cube") or ""), vol=max(0.0, float(x.get("volume", 1) if x.get("volume") is not None else 1)), mute=bool(x.get("mute")),
                          gain=num("gain", -12, 24), comp=num("comp", 0, 100), eq=_eq8(x.get("eq")),
                          snd=x.get("sound") if isinstance(x.get("sound"), dict) and _media_ok((x.get("sound") or {}).get("path")) else None,
                          alpha=_alpha_of(x),
                          tin=x.get("tin") if isinstance(x.get("tin"), dict) else None,
                          crop=_crop_vf(x.get("crop")), cbox=x.get("crop") if isinstance(x.get("crop"), dict) else None,
                          cam=x.get("cam") if isinstance(x.get("cam"), dict) else None))
    if not infos: return {"error": "every piece is empty"}
    au = req.get("audio") if isinstance(req.get("audio"), dict) else {}
    tr = req.get("trans") if isinstance(req.get("trans"), dict) else {}
    XF = {"fade": "fade", "black": "fadeblack", "white": "fadewhite", "dissolve": "dissolve", "wipeleft": "wipeleft", "wiperight": "wiperight", "wipeup": "wipeup",
          "wipedown": "wipedown", "slideleft": "slideleft", "slideright": "slideright", "circleopen": "circleopen", "circleclose": "circleclose", "radial": "radial",
          "smoothleft": "smoothleft", "pixelize": "pixelize", "zoomin": "zoomin", "hblur": "hblur"}
    tk = tr.get("kind") if tr.get("kind") in XF else "none"


    def _cut(k):
        t_ = infos[k].get("tin") or tr
        kk = t_.get("kind") if t_.get("kind") in XF else "none"
        return kk, (max(0.04, min(float(t_.get("dur") or 0.5), durs[k - 1] / 2.01, durs[k] / 2.01)) if kk != "none" else 0.0)
    vids = [i for i in infos if i["video"]]
    if kind == "video" and not vids: return {"error": "these pieces have no picture — save the sound instead"}
    W = H = 0; F = 30.0
    if kind == "video":
        W, H = vids[0]["width"], vids[0]["height"]; W -= W % 2; H -= H % 2; F = vids[0]["fps"] or 30.0
        fr = str(req.get("frame") or "")


        if fr in ("1:1", "16:9", "9:16", "4:5", "4:3"):
            a_, b_ = (int(v) for v in fr.split(":")); r_ = a_ / b_
            H = int(round((W * H / r_) ** 0.5 / 2)) * 2; W = int(round(H * r_ / 2)) * 2
    durs = [(i["b"] - i["a"]) / i["speed"] for i in infos]
    cuts = {k: _cut(k) for k in range(1, len(infos))}
    total = sum(durs) - sum(d for _, d in cuts.values())
    cmd = [_FF, "-y", "-hide_banner", "-loglevel", "error", "-progress", "pipe:1", "-nostats"]
    for i in infos: cmd += ["-ss", f"{i['a']:.4f}", "-t", f"{i['b'] - i['a']:.4f}", "-i", i["path"]]


    ext_in = {}
    for k, i in enumerate(infos):
        if i.get("snd"):
            ext_in[k] = len(infos) + len(ext_in)
            cmd += ["-ss", f"{max(0.0, float(i['snd'].get('offset') or 0)):.4f}", "-t", f"{(i['b'] - i['a']) / i['speed']:.4f}", "-i", _media_ok(i["snd"]["path"])]
    for k, i in enumerate(infos):
        if i.get("alpha") and kind == "video" and i["video"]:
            ext_in[("m", k)] = len(infos) + len(ext_in)
            cmd += ["-ss", f"{i['a']:.4f}", "-t", f"{i['b'] - i['a']:.4f}", "-i", i["alpha"]["path"]]
    nin = len(infos) + len(ext_in)
    fc, vl, al = [], [], []
    for k, i in enumerate(infos):
        d = durs[k]
        if kind == "video":
            if i["video"] and i.get("alpha"):
                mi = ext_in[("m", k)]
                fc.append(f"[{k}:v]{i.get('crop', '')}setpts=(PTS-STARTPTS)/{i['speed']:.4f},fps={F:g},scale={W}:{H}:force_original_aspect_ratio=decrease,setsar=1,format=rgba[c{k}]")
                fc.append(f"[{mi}:v]{i.get('crop', '')}setpts=(PTS-STARTPTS)/{i['speed']:.4f},fps={F:g},{_alpha_chain(i['alpha'])}[m{k}]")
                fc.append(f"[m{k}][c{k}]scale2ref[m2{k}][c2{k}];[c2{k}][m2{k}]alphamerge[ca{k}]")
                fc.append(f"color=c=black:s={W}x{H}:r={F:g}:d={d:.4f}[bk{k}];[bk{k}][ca{k}]overlay=x=(W-w)/2:y=(H-h)/2:shortest=1,format=yuv420p[v{k}]")
            elif i["video"]:

                mi = f",minterpolate=fps={F:g}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" if i.get("smooth") and i["speed"] < 1 else ""
                cv = _cam_vf(i["cam"], i["width"], i["height"], F) if i.get("cam") else ""
                fc.append(f"[{k}:v]{'' if cv else i.get('crop', '')}setpts=(PTS-STARTPTS)/{i['speed']:.4f}{mi},fps={F:g},{cv}scale={W}:{H}:force_original_aspect_ratio=decrease,"
                          f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1{_cube(i.get('cube'), f'p{k}')},format=yuv420p[v{k}]")
            else: fc.append(f"color=c=black:s={W}x{H}:r={F:g}:d={d:.4f},format=yuv420p[v{k}]")
            vl.append(f"[v{k}]")
        prep = "aresample=48000:async=1,aformat=sample_rates=48000:channel_layouts=stereo,asetpts=PTS-STARTPTS"
        own = f"[{k}:a]{prep},{_atempo(i['speed'])}" if i["audio"] else None
        laid = f"[{ext_in[k]}:a]{prep}" if k in ext_in else None
        if i["mute"]: fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{d:.4f}[a{k}]")
        elif laid and (i["snd"].get("mode") != "mix" or not own):
            fc.append(f"{laid},{_tone(i)}volume={i['vol']:.3f},apad,atrim=0:{d:.4f}[a{k}]")
        elif laid:
            fc.append(f"{own},apad,atrim=0:{d:.4f}[ao{k}]"); fc.append(f"{laid},apad,atrim=0:{d:.4f}[al{k}]")
            fc.append(f"[ao{k}][al{k}]amix=inputs=2:normalize=0,{_tone(i)}volume={i['vol']:.3f},atrim=0:{d:.4f}[a{k}]")
        elif own: fc.append(f"{own},{_tone(i)}volume={i['vol']:.3f},apad,atrim=0:{d:.4f}[a{k}]")
        else: fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{d:.4f}[a{k}]")
        al.append(f"[a{k}]")
    n = len(infos)
    if n == 1:
        vcur, acur = (vl[0] if vl else None), al[0]
    elif all(kk == "none" for kk, _ in cuts.values()):
        fc.append("".join(x for pair in zip(vl or [""] * n, al) for x in pair) + f"concat=n={n}:v={1 if vl else 0}:a=1" + ("[vc]" if vl else "") + "[ac]")
        vcur, acur = ("[vc]" if vl else None), "[ac]"
    else:
        vcur, acur, t = (vl[0] if vl else None), al[0], durs[0]
        for k in range(1, n):
            kk, td = cuts[k]
            if kk == "none":
                if vl: fc.append(f"{vcur}{acur}{vl[k]}{al[k]}concat=n=2:v=1:a=1[vx{k}][ax{k}]"); vcur = f"[vx{k}]"
                else: fc.append(f"{acur}{al[k]}concat=n=2:v=0:a=1[ax{k}]")
                acur = f"[ax{k}]"; t = t + durs[k]; continue
            off = t - td
            if vl: fc.append(f"{vcur}{vl[k]}xfade=transition={XF[kk]}:duration={td:.4f}:offset={off:.4f}[vx{k}]"); vcur = f"[vx{k}]"
            fc.append(f"{acur}{al[k]}acrossfade=d={td:.4f}[ax{k}]"); acur = f"[ax{k}]"
            t = off + durs[k]

    if vcur and kind == "video" and str(req.get("main_cube") or "").strip(): fc.append(f"{vcur}{_cube(req['main_cube'], 'main').lstrip(',')}[vmain]"); vcur = "[vmain]"
    mt = req.get("main_tone") if isinstance(req.get("main_tone"), dict) else None
    if mt:
        t_ = _tone({"gain": float(mt.get("gain") or 0), "comp": float(mt.get("comp") or 0), "eq": mt.get("eq")}); mv_ = max(0.0, float(mt.get("volume") if mt.get("volume") is not None else 1))
        if t_ or abs(mv_ - 1) > 1e-3: fc.append(f"{acur}{t_}volume={mv_:.3f}[amt]"); acur = "[amt]"






    lanes = [l for l in (req.get("lanes") or []) if isinstance(l, dict) and not l.get("mute")][:12]
    keys = []
    lane_out = []
    for li, ln in enumerate(lanes):
        lk = ln.get("kind")
        clips = [c for c in (ln.get("clips") or []) if isinstance(c, dict)][:100]
        parts = []
        for ci, c in enumerate(clips):
            info = media_probe(c.get("path"))
            if info.get("error"): continue
            a, b = max(0.0, float(c.get("in") or 0)), min(float(c.get("out") or info["duration"]), info["duration"] or 1e9)
            at = max(0.0, float(c.get("at") or 0)); sp = max(0.1, min(64.0, float(c.get("speed") or 1))); dd = (b - a) / sp
            if b - a < 0.02 or at >= total: continue
            dd = min(dd, total - at)
            cmd += ["-ss", f"{a:.4f}", "-t", f"{dd * sp:.4f}", "-i", info["path"]]; ix = nin; nin += 1
            if lk == "audio":
                if not info["audio"]: continue
                cv = max(0.0, float(c.get("volume") if c.get("volume") is not None else 1))
                fc.append(f"[{ix}:a]aresample=48000:async=1,aformat=sample_rates=48000:channel_layouts=stereo,asetpts=PTS-STARTPTS,{_atempo(sp)},volume={cv:.3f},adelay=delays={int(at * 1000)}:all=1[l{li}c{ci}]")
                parts.append(f"[l{li}c{ci}]")
            elif lk == "video" and kind == "video" and info["video"]:
                al_ = _alpha_of(c); mx = None
                if al_:
                    cmd += ["-ss", f"{a:.4f}", "-t", f"{dd * sp:.4f}", "-i", al_["path"]]; mx = nin; nin += 1
                sc = max(0.05, min(4.0, float(c.get("scale") or 1))); op = max(0.0, min(1.0, float(c.get("opacity") if c.get("opacity") is not None else 1)))
                x, y = float(c.get("x") or 0), float(c.get("y") or 0)
                lw, lh = max(2, int(W * sc) // 2 * 2), max(2, int(H * sc) // 2 * 2)
                fc.append(f"[{ix}:v]setpts=(PTS-STARTPTS)/{sp:.4f},fps={F:g},scale={lw}:{lh}:force_original_aspect_ratio=decrease,setsar=1{_cube(c.get('cube'), f'l{li}c{ci}')}{_cube(ln.get('cube'), f'l{li}')},format=rgba[l{li}c{ci}v]")
                lay = f"[l{li}c{ci}v]"
                if mx is not None:
                    fc.append(f"[{mx}:v]setpts=(PTS-STARTPTS)/{sp:.4f},fps={F:g},{_alpha_chain(al_)}[l{li}c{ci}m];[l{li}c{ci}m]{lay}scale2ref[l{li}c{ci}m2][l{li}c{ci}v2];[l{li}c{ci}v2][l{li}c{ci}m2]alphamerge[l{li}c{ci}a]")
                    lay = f"[l{li}c{ci}a]"
                if op < 0.999: fc.append(f"{lay}colorchannelmixer=aa={op:.3f}[l{li}c{ci}o]"); lay = f"[l{li}c{ci}o]"
                fc.append(f"{lay}setpts=PTS+{at:.4f}/TB[l{li}c{ci}t]"); lay = f"[l{li}c{ci}t]"
                pos = f"x=(W-w)/2+{x:.4f}*W:y=(H-h)/2+{y:.4f}*H"
                mode = c.get("blend") if c.get("blend") in ("screen", "lighten", "multiply", "overlay", "difference", "addition") else "normal"
                if mode == "normal":
                    fc.append(f"{vcur}{lay}overlay={pos}:eof_action=pass:format=auto[vl{li}c{ci}]")
                else:
                    neutral = {"multiply": "white", "overlay": "gray"}.get(mode, "black")
                    fc.append(f"color=c={neutral}:s={W}x{H}:r={F:g}:d={total:.4f},format=rgba[l{li}c{ci}n];[l{li}c{ci}n]{lay}overlay={pos}:eof_action=pass,format=gbrp[l{li}c{ci}f]")
                    fc.append(f"{vcur}format=gbrp[l{li}c{ci}b];[l{li}c{ci}b][l{li}c{ci}f]blend=all_mode={mode},format=yuv420p[vl{li}c{ci}]")
                vcur = f"[vl{li}c{ci}]"
        if lk == "audio" and parts:
            t = _tone({"gain": float(ln.get("gain") or 0), "comp": float(ln.get("comp") or 0), "eq": ln.get("eq")})
            lv = max(0.0, float(ln.get("volume") if ln.get("volume") is not None else 1))
            mix = "".join(parts) + (f"amix=inputs={len(parts)}:normalize=0:duration=longest," if len(parts) > 1 else "")
            fc.append(f"{mix}{t}volume={lv:.3f},apad,atrim=0:{total:.4f}[lane{li}]")
            lane_out.append({"label": f"[lane{li}]", "duck": bool(ln.get("duck")), "role": ln.get("role")})
    if lane_out:
        need_keys = any(l["duck"] for l in lane_out)
        if need_keys:
            fc.append(f"{acur}asplit=2[amain][akey0]"); acur = "[amain]"; keys.append("[akey0]")
            for n_, l in enumerate(lane_out):
                if l["role"] == "dialogue": fc.append(f"{l['label']}asplit=2[ld{n_}][lk{n_}]"); l["label"] = f"[ld{n_}]"; keys.append(f"[lk{n_}]")
            key = keys[0] if len(keys) == 1 else None
            if key is None: fc.append("".join(keys) + f"amix=inputs={len(keys)}:normalize=0[akey]"); key = "[akey]"
            ducked = [l for l in lane_out if l["duck"]]
            if len(ducked) > 1: fc.append(f"{key}asplit={len(ducked)}" + "".join(f"[dk{n_}]" for n_ in range(len(ducked)))); kl = [f"[dk{n_}]" for n_ in range(len(ducked))]
            else: kl = [key]
            for n_, l in enumerate(ducked):
                fc.append(f"{l['label']}{kl[n_]}sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400:makeup=1[du{n_}]"); l["label"] = f"[du{n_}]"
        fc.append(acur + "".join(l["label"] for l in lane_out) + f"amix=inputs={1 + len(lane_out)}:normalize=0:duration=first[amixed]"); acur = "[amixed]"

    if vcur and kind == "video":
        for n_, sl in enumerate([x for x in (req.get("span_looks") or []) if isinstance(x, dict)][:24]):
            a_, b_ = float(sl.get("a") or 0), float(sl.get("b") or 0)
            if b_ - a_ > 0.02 and str(sl.get("cube") or "").strip():
                fc.append(f"{vcur}{_cube(sl['cube'], f'span{n_}').lstrip(',')}:enable='between(t,{a_:.3f},{b_:.3f})'[vspan{n_}]"); vcur = f"[vspan{n_}]"

    if vcur and kind == "video":
        cube = str(req.get("cube") or "")
        if cube.strip():
            cf = os.path.join(VIDEO_DIR, ".edit-look.cube"); os.makedirs(VIDEO_DIR, exist_ok=True); open(cf, "w").write(cube)
            fc.append(f"{vcur}lut3d=file='{cf}'[vlook]"); vcur = "[vlook]"
    chain = []


    lvl = lambda v: {"light": 1, "medium": 2, "strong": 3}.get(v, 2 if v is True else 0)
    dn = lvl(au.get("denoise"))
    if dn: chain += [f"highpass=f={(60, 80, 100)[dn - 1]}", f"afftdn=nr={(6, 12, 20)[dn - 1]}"]
    wt = _tone({"gain": max(-12.0, min(24.0, float(au.get("gain") or 0))), "comp": max(0.0, min(100.0, float(au.get("comp") or 0))), "eq": au.get("eq")}).rstrip(",")
    if wt: chain.append(wt)
    vol = float(au.get("volume", 100) if au.get("volume") is not None else 100) / 100.0
    if abs(vol - 1) > 1e-3: chain.append(f"volume={vol:.3f}")
    nl = lvl(au.get("normalize"))
    if nl: chain.append(("loudnorm=I=-23:TP=-2:LRA=15", "loudnorm=I=-16:TP=-1.5:LRA=11", "loudnorm=I=-14:TP=-1:LRA=7")[nl - 1])
    fi, fo = float(au.get("fade_in") or 0), float(au.get("fade_out") or 0)
    if fi > 0: chain.append(f"afade=t=in:st=0:d={fi:.3f}")
    if fo > 0: chain.append(f"afade=t=out:st={max(0, total - fo):.3f}:d={fo:.3f}")
    if chain: fc.append(f"{acur}{','.join(chain)}[afin]"); acur = "[afin]"
    if vcur and kind == "video" and (float(req.get("vfade_in") or 0) > 0 or float(req.get("vfade_out") or 0) > 0):
        vfi, vfo, vch = float(req.get("vfade_in") or 0), float(req.get("vfade_out") or 0), []
        if vfi > 0: vch.append(f"fade=t=in:st=0:d={vfi:.3f}")
        if vfo > 0: vch.append(f"fade=t=out:st={max(0, total - vfo):.3f}:d={vfo:.3f}")
        fc.append(f"{vcur}{','.join(vch)}[vfin]"); vcur = "[vfin]"
    mute_all = bool(au.get("mute"))
    if mute_all and kind == "video": fc.append(f"{acur}anullsink")
    cmd += ["-filter_complex", ";".join(fc)]
    if kind == "video":
        cmd += ["-map", vcur] + ([] if mute_all else ["-map", acur])
        cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", f"{F:g}"]
        cmd += (["-an"] if mute_all else ["-c:a", "aac", "-b:a", "192k"]) + ["-movflags", "+faststart"]
    else:
        cmd += ["-map", acur, "-vn"] + {"wav": ["-c:a", "pcm_s16le"], "mp3": ["-c:a", "libmp3lame", "-q:a", "2"], "flac": ["-c:a", "flac"]}.get(fmt, ["-c:a", "aac", "-b:a", "192k"])
    cmd += [out]
    os.makedirs(os.path.dirname(out), exist_ok=True)
    def run():
        global _media_proc
        _media.update(running=True, pct=0, out=None, error=None, log=[], cancel=False)
        try:
            _media_proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            for line in _media_proc.stdout:
                if line.startswith("out_time_us=") or line.startswith("out_time_ms="):
                    try: _media["pct"] = max(0, min(99, int(int(line.split("=")[1]) / 1e6 / max(total, 0.01) * 100)))
                    except Exception: pass
            err = _media_proc.stderr.read(); rc = _media_proc.wait()
            if rc == 0 and os.path.exists(out): _media.update(out=out, pct=100)
            else: _media["error"] = "stopped" if _media["cancel"] else ("ffmpeg: " + (err or f"exit {rc}").strip().splitlines()[-1][:300] if (err or "").strip() else f"ffmpeg exit {rc}")
        except Exception as e: _media["error"] = str(e)
        finally: _media["running"] = False; _media_proc = None
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True, "out": out, "seconds": round(total, 3)}
MATTES_DIR = os.path.join(LIB, "generated", "moves", "mattes")
VISION_SWIFT = r"""
import Foundation
import AVFoundation
import Vision
import CoreImage
// vision-matte <video> <subject|person> <W> <H> — writes W×H 8-bit gray frames to stdout, one per video frame (Leo's cutting room).
let a = CommandLine.arguments
guard a.count >= 5, let W = Int(a[3]), let H = Int(a[4]) else { FileHandle.standardError.write("usage: vision-matte video mode W H\n".data(using: .utf8)!); exit(2) }
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1])), mode = a[2]
let sem = DispatchSemaphore(value: 0); var track: AVAssetTrack? = nil
Task { track = try? await asset.loadTracks(withMediaType: .video).first; sem.signal() }; sem.wait()
guard let tr = track, let reader = try? AVAssetReader(asset: asset) else { FileHandle.standardError.write("no video track\n".data(using: .utf8)!); exit(3) }
let out = AVAssetReaderTrackOutput(track: tr, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
out.alwaysCopiesSampleData = false; reader.add(out); reader.startReading()
let ctx = CIContext(options: [.workingColorSpace: NSNull()]), cs = CGColorSpaceCreateDeviceGray()
var buf = [UInt8](repeating: 0, count: W * H); let stdout = FileHandle.standardOutput
// person: ONE request on a sequence handler for the whole clip, so Vision carries its memory frame to frame (less flicker; the recon's note)
let seq = VNSequenceRequestHandler(), pr = VNGeneratePersonSegmentationRequest(); pr.qualityLevel = .balanced; pr.outputPixelFormat = kCVPixelFormatType_OneComponent8
while let sb = out.copyNextSampleBuffer() {
  guard let px = CMSampleBufferGetImageBuffer(sb) else { continue }
  var mask: CIImage? = nil
  let h = VNImageRequestHandler(cvPixelBuffer: px, options: [:])
  if mode == "person" {
    try? seq.perform([pr], on: px); if let m = pr.results?.first?.pixelBuffer { mask = CIImage(cvPixelBuffer: m) }
  } else {
    let r = VNGenerateForegroundInstanceMaskRequest(); try? h.perform([r])
    if let o = r.results?.first, let m = try? o.generateScaledMaskForImage(forInstances: o.allInstances, from: h) { mask = CIImage(cvPixelBuffer: m) }
  }
  if let m = mask {
    let sx = CGFloat(W) / m.extent.width, sy = CGFloat(H) / m.extent.height
    ctx.render(m.transformed(by: CGAffineTransform(scaleX: sx, y: sy)), toBitmap: &buf, rowBytes: W, bounds: CGRect(x: 0, y: 0, width: W, height: H), format: .L8, colorSpace: cs)
  } else { for i in 0..<buf.count { buf[i] = 0 } }
  stdout.write(Data(buf))
}
"""
def _vision_tool():
    d = os.path.join(LIB, "engine", "bin"); os.makedirs(d, exist_ok=True)
    exe, src = os.path.join(d, "vision-matte"), os.path.join(d, "vision-matte.swift")
    if os.path.exists(exe) and os.path.exists(src) and open(src).read() == VISION_SWIFT: return exe
    open(src, "w").write(VISION_SWIFT)
    r = subprocess.run(["/usr/bin/swiftc", "-O", src, "-o", exe], capture_output=True, text=True, timeout=600)
    if r.returncode != 0: raise RuntimeError("swiftc: " + (r.stderr or r.stdout)[-400:])
    return exe
DEPTH_MODEL = "depth-anything/Depth-Anything-V2-Small-hf"
def depth_ready():
    try:
        from huggingface_hub import snapshot_download
        snapshot_download(DEPTH_MODEL, local_files_only=True); return True
    except Exception: return False
def media_matte(req):
    ""
    global _media_proc
    if _media["running"]: return {"error": "something else is running — wait for it"}
    info = media_probe(req.get("path")); mode = req.get("mode")
    if info.get("error") or not info.get("video"): return {"error": "a clip with a picture, please"}
    if mode not in ("subject", "person", "depth"): return {"error": "subject, person or depth?"}
    if mode == "depth" and not depth_ready(): return {"error": "depth-model", "need": DEPTH_MODEL}
    os.makedirs(MATTES_DIR, exist_ok=True)
    stem = os.path.splitext(os.path.basename(info["path"]))[0]; out = os.path.join(MATTES_DIR, f"{stem}-{mode}.mp4"); k = 0
    while os.path.exists(out): k += 1; out = os.path.join(MATTES_DIR, f"{stem}-{mode}-{k}.mp4")
    w0, h0 = info["width"], info["height"]; s_ = min(1.0, 768.0 / max(w0, h0)); W, H = max(2, int(w0 * s_) // 2 * 2), max(2, int(h0 * s_) // 2 * 2)
    fps = info["fps"] or 30.0; total = info["duration"] or 1
    enc = [_FF, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-r", f"{fps:g}", "-i", "-",
           "-vf", "tmix=frames=3:weights='1 2 1'", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", out]
    def run():
        global _media_proc
        _media.update(running=True, pct=0, out=None, error=None, log=[], cancel=False)
        try:
            n_total = max(1, int(total * fps)); done = 0
            if mode in ("subject", "person"):
                tool = _vision_tool()
                src = subprocess.Popen([tool, info["path"], mode, str(W), str(H)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                _media_proc = src
                sink = subprocess.Popen(enc, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
                while True:
                    fr = src.stdout.read(W * H)
                    if not fr or len(fr) < W * H or _media["cancel"]: break
                    sink.stdin.write(fr); done += 1; _media["pct"] = min(99, int(done / n_total * 100))
                sink.stdin.close(); sink.wait(); src.wait()
            else:
                import numpy as _np, torch as _t
                from transformers import pipeline as _pl
                dev = "mps" if _t.backends.mps.is_available() else "cpu"
                pipe = _pl("depth-estimation", model=DEPTH_MODEL, device=dev)
                from PIL import Image as _I
                rd = subprocess.Popen([_FF, "-v", "error", "-i", info["path"], "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
                _media_proc = rd; maps = []
                while True:
                    fr = rd.stdout.read(W * H * 3)
                    if not fr or len(fr) < W * H * 3 or _media["cancel"]: break
                    d = pipe(_I.frombytes("RGB", (W, H), fr))["predicted_depth"]
                    d = _t.nn.functional.interpolate(d[None] if d.dim() == 3 else d[None, None], size=(H, W), mode="bilinear")[0, 0].float().cpu().numpy()
                    maps.append(d); done += 1; _media["pct"] = min(90, int(done / n_total * 90))
                rd.wait()
                if maps:
                    allv = _np.concatenate([m.ravel()[::97] for m in maps]); lo, hi = _np.percentile(allv, 1), _np.percentile(allv, 99)
                    sink = subprocess.Popen(enc, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
                    for m in maps: sink.stdin.write((_np.clip((m - lo) / max(hi - lo, 1e-6), 0, 1) * 255).astype(_np.uint8).tobytes())
                    sink.stdin.close(); sink.wait()
            if _media["cancel"]: _media["error"] = "stopped"
            elif os.path.exists(out) and os.path.getsize(out) > 0: _media.update(out=out, pct=100)
            else: _media["error"] = "no matte came out"
        except Exception as e: _media["error"] = str(e)[:400]
        finally: _media["running"] = False; _media_proc = None
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True, "out": out}
def media_depth_fetch():
    if depth_ready(): return {"ok": True, "ready": True}
    def run():
        _media.update(running=True, pct=0, out=None, error=None, cancel=False)
        try:
            env = {k: v for k, v in os.environ.items() if k not in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE")}
            r = subprocess.run([sys.executable, "-c", f"from huggingface_hub import snapshot_download as s; s('{DEPTH_MODEL}')"], env=env, capture_output=True, text=True, timeout=1800)
            if r.returncode == 0: _media.update(out="depth-ready", pct=100)
            else: _media["error"] = "download: " + (r.stderr or "")[-300:]
        except Exception as e: _media["error"] = str(e)
        finally: _media["running"] = False
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True, "fetching": True}
def media_cancel():
    _media["cancel"] = True
    try:
        if _media_proc: _media_proc.terminate()
    except Exception: pass
    return {"ok": True}
def video_cancel():
    _vid["cancel"] = True
    try:
        if _vid_proc: _vid_proc.terminate()
    except Exception: pass
    return {"ok": True, "running": _vid["running"]}
def video_status():
    model = _video_pack()
    return {**{k: v for k, v in _vid.items() if k != "cancel"}, "log": _vid["log"][-12:], "out": bool(_vid["out"]), "model": model, "cli": bool(_ltx_cli()),
            "ready": bool(model), "empty": "" if model else no_video_model()}
def _video_path(name):
    name = os.path.basename(name or "")
    return os.path.join(VIDEO_DIR, name) if (name.startswith("video-") and name.endswith(".mp4")) else None





NO_MUSIC = "(((no music:1.5)))"
def compose_soundtrack(prompt, req):
    st = req.get("soundtrack")
    if req.get("no_audio") or not isinstance(st, dict): return prompt
    base = (prompt or "").rstrip(" ,.;")
    if st.get("on"):
        text = (st.get("text") or "").strip().strip(" ,.;")
        return f"{base}, {text}" if text else prompt
    return f"{base}, {NO_MUSIC}"
def video_recipe(name):
    ""
    path = _video_path(name)
    if not path or not os.path.exists(path): return {"error": "no such video"}
    side = path[:-4] + ".json"
    try: rec = json.load(open(side)) if os.path.exists(side) else {}
    except Exception: rec = {}
    return {"name": os.path.basename(path), "recipe": rec, "start": os.path.exists(path[:-4] + "-start.png")}
def video_start_image(name):
    ""
    path = _video_path(name)
    if not path or not os.path.exists(path): return {"error": "no such video"}
    png = path[:-4] + "-start.png"
    if os.path.exists(png): return {"image": png_data_url(Image.open(png).convert("RGB"), {"mode": "video-start", "video": os.path.basename(path)})}
    return video_frame(name, "first")
def video_frame(name, which, path=None):
    ""
    import tempfile as _tf
    path = path if (path and os.path.isabs(path) and path.lower().endswith((".mp4", ".mov", ".webm", ".m4v", ".mkv"))) else _video_path(name)
    if not path or not os.path.exists(path): return {"error": "no such video"}
    png = os.path.join(_tf.gettempdir(), f"leo-frame-{os.getpid()}.png")
    cmd = [_ffmpeg(), "-y", "-loglevel", "error"] + (["-sseof", "-0.05"] if which == "last" else []) + ["-i", path, "-frames:v", "1", "-update", "1", png]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(png): return {"error": "ffmpeg could not read the frame: " + (r.stderr or "").strip()[:200]}
    return {"image": png_data_url(Image.open(png).convert("RGB"), {"mode": "video-frame", "video": os.path.basename(path), "frame": which})}





LTX_TRAIN_SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "train_ltx.py")
def start_training_ltx(req):
    global _train_proc


    learn = req.get("learn") if req.get("learn") in ("voice", "both") else "look"
    data = req.get("data_dir") or req.get("data")
    videos = [v for v in (req.get("videos") or []) if v and os.path.isfile(v)]
    if learn == "look" and not videos and not (data and os.path.isdir(data)): return {"error": f"training folder not found: {data or '(none)'}"}
    if learn == "look" and data and not os.path.isdir(data): data = None
    if learn != "look": data = None
    if learn != "look" and not videos: return {"error": "pick a video to learn from"}
    add_to = ""
    if learn == "voice" and req.get("add_to"):
        add_to = os.path.join(VIDEO_LORA_DIR, os.path.basename(str(req["add_to"])))
        if not os.path.isfile(add_to): return {"error": f"the LoRA {os.path.basename(add_to)} is not in models/ltx-loras"}
    name = "".join(c for c in (req.get("name") or "").strip() if c.isalnum() or c in "-_")
    if not name: return {"error": "name a LoRA (letters, numbers, - or _)"}

    _, road, pack = (str(req.get("base")) + "::").split(":")[:3]
    road = "dev" if road == "dev" else "distilled"
    model = _video_pack(pack); dit = VIDEO_ROADS[road]["dit"]
    if model is None: return {"error": no_video_model(pack)}
    if not os.path.exists(os.path.join(model, dit)): return {"error": f"the LTX {road} transformer is not in {os.path.basename(model)} ({dit})"}
    cli = _ltx_cli()
    if not cli: return {"error": "The video engine (ltx-2-mlx) is not installed in the library's engine folder."}
    enc = os.path.join(VIDEO_ENC_DIR, _enc_default())
    if not _enc_ready(enc): return {"error": f"the text encoder {_enc_default()} is not whole in models/ltx-encoders"}
    steps = max(10, int(req.get("steps", 1000))); rank = max(2, int(req.get("rank", 32))); res = int(req.get("resolution", 768))
    lr = float(req.get("lr") or (1.5e-4 if learn == "voice" else 1e-4))
    if not os.path.exists(LTX_TRAIN_SCRIPT): return {"error": "engine/train_ltx.py is missing from the library — press ⚙ install once"}
    cmd = [sys.executable, LTX_TRAIN_SCRIPT, "--data", data or LIB, "--name", name, "--learn", learn, "--steps", str(steps), "--rank", str(rank), "--res", str(res), "--lr", str(lr),
           "--progress-file", TRAIN_PROGRESS, "--cli", cli, "--model", model, "--transformer", dit, "--gemma", enc, "--out-dir", VIDEO_LORA_DIR,
           "--work", os.path.join(LIB, "ltx-train", name), "--ffmpeg", _ffmpeg()]
    if req.get("trigger"): cmd += ["--trigger", str(req["trigger"]).strip()]
    if learn == "look": cmd += _skip_file(req)
    cmd += _crops_file(req) + ["--aspect", req.get("aspect") if req.get("aspect") in ("auto", "1:1", "16:9", "9:16") else "auto"]
    if videos: cmd += ["--voice-caption", str(req.get("voice_caption") or "").strip()] + (["--add-to", add_to] if add_to else []) + ["--videos", *videos]
    try:
        with open(TRAIN_PROGRESS, "w") as f: json.dump({"running": True, "phase": "starting", "step": 0, "total": steps, "name": name}, f)
    except Exception: pass
    env = dict(_sub_env(), LEO_LIB=LIB)
    _train_proc = subprocess.Popen(cmd, stdout=open(TRAIN_LOG, "ab"), stderr=subprocess.STDOUT, env=env)
    print(f"[engine] LTX TRAINING started pid={_train_proc.pid} name={name} learn={learn} pack={os.path.basename(model)} road={road} steps={steps} rank={rank} res={res}", flush=True)
    return {"ok": True, "pid": _train_proc.pid, "name": name, "engine": "ltx"}






BRAINS_DIR = os.path.join(LIB, "models", "brains")
def _st_header(path):
    import struct
    with open(path, "rb") as fh:
        n = struct.unpack("<Q", fh.read(8))[0]
        if n <= 0 or n > 200_000_000: raise ValueError("not a safetensors header")
        return json.loads(fh.read(n))
def _gb(n): return round(n / 1e9, 2)
def _tree_bytes(p):
    if os.path.isfile(p): return os.path.getsize(p)
    t = 0
    for root, _, files in os.walk(p):
        for f in files:
            fp = os.path.join(root, f)
            if not os.path.islink(fp): t += os.path.getsize(fp)
    return t
def sniff_model(path):
    ""
    base = os.path.basename(path.rstrip("/")); low = base.lower()


    import re as _re
    hub = os.path.realpath(os.path.expanduser("~/.cache/huggingface/hub"))
    m = _re.search(r"^(.*/models--[^/]+)(/snapshots/[^/]+)?/?$", path)
    if m and os.path.isdir(m.group(1)):
        repo_dir = m.group(1); repo = os.path.basename(repo_dir); rid = repo.split("--", 1)[1].replace("--", "/")
        if os.path.realpath(repo_dir).startswith(hub + "/"):
            return {"kind": "hf-cached", "what": f"{rid}, already in the Hugging Face cache", "dest": "", "note": "nothing to do: 0z and Leo's brain picker read it there"}
        return {"kind": "hf-repo", "what": f"{rid}, a Hugging Face cache folder", "dest": os.path.join(hub, repo), "note": "back into the Hugging Face cache, whole: 0z and Leo read it there", "src": repo_dir}
    if os.path.isdir(path):
        cfg = os.path.join(path, "config.json")
        tag = _ollama_folder_tag(path)
        if tag:
            return {"kind": "ollama-brain", "what": f"a language model for Ollama ({tag}), a brain folder", "dest": os.path.join(BRAINS_DIR, base),
                    "note": f"filed in models/brains and imported into Ollama as {tag}: it shows in Leo's brain picker"}

        if any(os.path.exists(os.path.join(path, t)) for t in ("transformer-distilled.safetensors", "transformer-dev.safetensors")) and os.path.isfile(cfg):
            return {"kind": "ltx-pack", "what": "an LTX video model (MLX pack)", "dest": os.path.join(VIDEO_PACK_DIR, base), "note": "shows in the clapboard's Video model"}
        if os.path.isfile(cfg):
            try: c = json.load(open(cfg))
            except Exception: c = {}
            tc = c.get("text_config") or {}
            mt = c.get("model_type") or tc.get("model_type") or ""
            wide = c.get("hidden_size") or tc.get("hidden_size"); deep = c.get("num_hidden_layers") or tc.get("num_hidden_layers")
            weights = any(f.endswith((".safetensors", ".npz")) for f in os.listdir(path))
            if mt.startswith("gemma3") and wide == 3840 and deep == 48 and weights:
                return {"kind": "ltx-encoder", "what": "a Gemma 3 12B (an LTX text encoder, and a brain)", "dest": os.path.join(VIDEO_ENC_DIR, base), "note": "shows in the clapboard's Text encoder and Leo's brain picker"}
            if mt and weights:
                return {"kind": "brain", "what": f"a language model ({mt}), MLX folder", "dest": os.path.join(BRAINS_DIR, base), "note": "shows in Leo's brain picker as mlx:"}
        return {"kind": "unknown", "what": "a folder I do not recognise", "dest": "", "note": "left where it is"}
    if low.endswith(".gguf"):
        return {"kind": "gguf", "what": "a language model (GGUF) for Ollama", "dest": "ollama", "note": "imported into Ollama; it shows in Leo's brain picker"}
    if not low.endswith(".safetensors"):
        return {"kind": "unknown", "what": "not a model file I know (.safetensors, .gguf, or a model folder)", "dest": "", "note": "left where it is"}
    try: h = _st_header(path)
    except Exception as e: return {"kind": "unknown", "what": f"unreadable header ({e})", "dest": "", "note": "left where it is"}
    meta = h.pop("__metadata__", None) or {}
    keys = list(h); arch = str(meta.get("modelspec.architecture", "")).lower(); basev = str(meta.get("ss_base_model_version", "")).lower()
    has = lambda *subs: any(any(sub in k for sub in subs) for k in keys)
    is_lora = has("lora_A", "lora_B", "lora_down", "lora_up", ".alpha") or arch.endswith("/lora")
    if has("txtfusion."):
        if is_lora: return {"kind": "krea2-lora", "what": "a Krea 2 LoRA", "dest": os.path.join(KREA_LORA_DIR, base), "note": "shows in the Still's LoRA rows on a Krea 2 model"}
        return {"kind": "krea2", "what": "a Krea 2 image model (12B)", "dest": os.path.join(KREA_CKPT_DIR, base), "note": "shows in the Still's Model list under Krea 2"}
    ltx = "ltx" in arch or "lightricks" in arch or "ss_ltx_version" in meta or basev.startswith("ltx") or has("audio_attn1", "audio_ff", "video_to_audio_attn")
    if ltx and is_lora:
        return {"kind": "ltx-lora", "what": "an LTX-2.3 video LoRA", "dest": os.path.join(VIDEO_LORA_DIR, base), "note": "shows in the clapboard's LoRA rows"}







    if ltx:
        if not has("to_gate_logits"):
            return {"kind": "ltx2-checkpoint", "what": "an LTX-2 video model (19B), not 2.3", "dest": "", "note": "left where it is: Leo's video engine runs LTX-2.3 only"}
        stem = "".join(c if (c.isalnum() or c in "-_.") else "-" for c in os.path.splitext(base)[0]).strip("-.")[:80] or "ltx-pack"
        road = "dev" if (_re.search(r"(^|[^a-z])dev([^a-z]|$)", low) and "distill" not in low) else "distilled"
        return {"kind": "ltx-checkpoint", "what": "an LTX-2.3 video model in ComfyUI's single file — it converts into an MLX pack (about 22 GB here, a few minutes)",
                "dest": os.path.join(VIDEO_PACK_DIR, stem), "note": "converted once, then it shows in the clapboard's Video model; the original stays where it is", "road": road}
    sdxl = has("conditioner.embedders.1", "lora_te2_", "text_encoder_2") or "sdxl" in basev or "xl" in arch
    if is_lora:
        if sdxl or has("lora_unet_input_blocks", "lora_unet_down_blocks", "lora_unet_mid_block", "unet.down_blocks"):
            if has("lora_te_") and not has("lora_te2_", "lora_te1_") and "sdxl" not in basev:
                return {"kind": "sd15-lora", "what": "a Stable Diffusion 1.5 LoRA", "dest": os.path.join(LIB, "models", "sd15", "loras", base), "note": "parked: no SD 1.5 road"}
            return {"kind": "sdxl-lora", "what": "an SDXL LoRA", "dest": os.path.join(LORA_DIR, base), "note": "shows in the camera's LoRA rows"}
        return {"kind": "unknown-lora", "what": "a LoRA for a model I cannot tell", "dest": "", "note": "left where it is"}
    if has("model.diffusion_model.input_blocks", "model.diffusion_model.label_emb") and sdxl:
        return {"kind": "sdxl-checkpoint", "what": "an SDXL model", "dest": os.path.join(CKPT_DIR, base), "note": "shows in the camera's Model list"}
    if has("model.diffusion_model.input_blocks"):
        return {"kind": "sd15-checkpoint", "what": "a Stable Diffusion 1.5 model", "dest": os.path.join(LIB, "models", "sd15", "checkpoints", base), "note": "parked: no SD 1.5 road"}
    return {"kind": "unknown", "what": "a .safetensors I do not recognise", "dest": "", "note": "left where it is"}
def models_sniff(paths):
    out = []
    for p in (paths or [])[:60]:
        p = os.path.expanduser(str(p))
        if not os.path.exists(p): out.append({"path": p, "kind": "missing", "what": "not on the disk", "dest": "", "note": "", "gb": 0}); continue
        r = sniff_model(p); p = r.pop("src", p); r["path"] = p; r["gb"] = _gb(_tree_bytes(p))
        r["mode"] = "copy" if p.startswith("/Volumes/") else "move"
        if r.get("kind") == "ltx-checkpoint": r["mode"] = r.pop("road", "distilled")
        if r.get("kind") == "krea2": r["mode"] = "both-" + r["mode"]
        r["exists"] = bool(r["dest"]) and r["dest"] != "ollama" and os.path.exists(r["dest"])
        if r["kind"] == "ollama-brain" and r["exists"] and os.path.realpath(p) == os.path.realpath(r["dest"]): r["exists"] = False
        if r["kind"] == "krea2":
            stem = "".join(c if (c.isalnum() or c in "-_.") else "-" for c in os.path.splitext(os.path.basename(p))[0]).strip("-.") or "krea2"
            r["mlx_exists"] = os.path.exists(os.path.join(KREA_MLX_DIR, stem + "-q8")); r["exists"] = r["exists"] and r["mlx_exists"]
            if os.path.realpath(p) == os.path.realpath(r["dest"]): r["mode"] = "mlx"
        out.append(r)
    return {"items": out}
_place = {"running": False, "done": 0, "total": 0, "now": "", "log": [], "error": None}




def _ollama_folder_tag(path):
    ""
    try: names = os.listdir(path)
    except Exception: return None
    if "Modelfile" not in names or not any(f.lower().endswith(".gguf") for f in names): return None
    try: tag = str(json.load(open(os.path.join(path, "pack.json"))).get("ollama") or "").strip()
    except Exception: tag = ""
    return tag or os.path.basename(path.rstrip("/")).lower()
def _ollama_bin():
    import shutil as _sh
    return next((os.path.join(d, "ollama") for d in _BIN_DIRS if os.path.exists(os.path.join(d, "ollama"))), _sh.which("ollama"))
def _to_trash(p):
    ""
    import shutil as _sh, time as _t
    dst = os.path.join(os.path.expanduser("~/.Trash"), f"{os.path.basename(p.rstrip('/'))}-{_t.strftime('%Y%m%d-%H%M%S')}")
    _sh.move(p, dst); return dst



CONVERT_LTX_SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "convert_ltx.py")
_conv = {"running": False}
def _forge_src():
    ""
    cli = _ltx_cli() or ""
    eng = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(cli)))) if cli else os.path.dirname(os.path.abspath(__file__))
    cands = [os.environ.get("MLX_FORGE_SRC") or "", os.path.join(eng, "mlx-forge", "src"), os.path.join(LIB, "engine", "mlx-forge", "src")]
    return next((c for c in cands if c and os.path.isdir(os.path.join(c, "mlx_forge"))), None)
def _convert_ltx(src, dest, road):
    cli = _ltx_cli(); forge = _forge_src()
    if not cli: raise RuntimeError("The video engine (ltx-2-mlx) is not installed in the library's engine folder.")
    if not forge: raise RuntimeError("mlx-forge is not beside the engine — git clone https://github.com/dgrauet/mlx-forge into leo/engine")
    if not os.path.exists(CONVERT_LTX_SCRIPT): raise RuntimeError("engine/convert_ltx.py is missing from the library — press ⚙ install once")
    if _vid["running"] or training_active(): raise RuntimeError("the GPU is busy (a video or a training run) — convert when it lands")
    stock = _video_pack()
    if stock is None: raise RuntimeError("converting needs one LTX-2.3 pack in models/ltx-packs to check against — put LTX-2.3 back first")
    cmd = [os.path.join(os.path.dirname(cli), "python"), "-u", CONVERT_LTX_SCRIPT, "--src", src, "--out", dest, "--stock", stock, "--variant", road]
    _conv["running"] = True; last = ""
    try:
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1, env={**_sub_env(), "PYTHONPATH": forge, "TQDM_DISABLE": "1"})
        for ln in p.stdout:
            ln = ln.rstrip()
            if ln: _place["log"] = (_place["log"] + ["  " + ln])[-80:]; last = ln
        rc = p.wait()
    finally: _conv["running"] = False
    if rc != 0: raise RuntimeError(last.lstrip("✗ ") or f"convert_ltx.py exited {rc}")
    return f"✓ {os.path.basename(src)} → {dest.replace(LIB, 'the library')} (converted for {road} mode). Pick it under Video model."





K2_DEQUANT = """
import sys, mlx.core as mx
W = mx.load(sys.argv[1]); out = {}
for k in W:
    if k.endswith(('.weight_scale', '.scale_weight', '.input_scale', '.comfy_quant')): continue
    v = W[k]; b = k[: -len('weight')]
    if v.dtype == mx.uint8 and b + 'weight_scale' in W:
        v = (mx.from_fp8(v, mx.float32) * W[b + 'weight_scale'].astype(mx.float32)).astype(mx.bfloat16)
    nk = k
    for p in ('model.diffusion_model.', 'diffusion_model.'):
        if nk.startswith(p): nk = nk[len(p):]
    out[nk] = v
mx.save_safetensors(sys.argv[2], out, metadata={'format': 'mlx'})
print(f'{len(out)} tensors staged')
"""
def _convert_krea_mlx(src, out):
    import shutil as _sh
    cli = _mflux_cli()
    if not cli: raise RuntimeError("Krea 2 MLX is not installed. Run Setup → install / repair.")
    if not krea_ready(): raise RuntimeError("Krea 2 is not whole — models/krea2 needs text_encoder and _qwen-image/vae first")
    if os.path.exists(out): raise FileExistsError(f"already there: {out}")
    if _vid["running"] or training_active() or _conv["running"]: raise RuntimeError("the GPU is busy (a video, a training run or a conversion) — convert when it lands")
    bindir = os.path.dirname(cli); st = os.path.join(KREA_MLX_DIR, f"_staging-{os.path.basename(out)}-{os.getpid()}")
    say = lambda s: _place.__setitem__("log", (_place["log"] + ["  " + s])[-80:])
    got = _GEN_LOCK.acquire(timeout=600); _conv["running"] = True
    try:
        _free("_pipe", "_pipe_i2i", "_cnu_pipe", "_inp_pipe", "_inpsdxl_pipe", "_k2_pipe"); globals().update(_cur_model=None, _k2_for=None)
        for d in ("tokenizer", "text_encoder", "vae"): os.makedirs(os.path.join(st, d), exist_ok=True)
        say("staging the transformer (fp8 → bf16)…")
        r = subprocess.run([os.path.join(bindir, "python"), "-c", K2_DEQUANT, src, os.path.join(st, "turbo.safetensors")], capture_output=True, text=True, env=_sub_env())
        if r.returncode != 0: raise RuntimeError("staging: " + (r.stderr or r.stdout).strip()[-300:])
        say(r.stdout.strip() or "staged")
        for f in os.listdir(KREA_TE):
            if f.endswith((".safetensors", ".json")): _sh.copyfile(os.path.join(KREA_TE, f), os.path.join(st, "text_encoder", f))
        for f in ("tokenizer.json", "tokenizer_config.json", "vocab.json", "merges.txt", "chat_template.json"):
            if os.path.exists(os.path.join(KREA_TE, f)): _sh.copyfile(os.path.join(KREA_TE, f), os.path.join(st, "tokenizer", f))
        for f in os.listdir(KREA_VAE): _sh.copyfile(os.path.join(KREA_VAE, f), os.path.join(st, "vae", f))
        say("mflux-save, 8-bit…")
        r = subprocess.run([os.path.join(bindir, "mflux-save"), "--model", st, "--base-model", "krea-2", "--quantize", "8", "--path", out],
                           capture_output=True, text=True, env=_sub_env())
        if r.returncode != 0 or not os.path.isfile(os.path.join(out, "model.safetensors.index.json")):
            raise RuntimeError("mflux-save: " + ((r.stderr or r.stdout) or "").strip()[-300:])
    finally:
        _conv["running"] = False
        if got: _GEN_LOCK.release()
        if os.path.isdir(st): _to_trash(st)
    gb = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(out) for f in fs) / 1e9
    return f"✓ {os.path.basename(src)} → MLX 8-bit pack {os.path.basename(out)} ({gb:.0f} GB) — pick it under Krea 2 · MLX"

def models_place(items):
    ""
    if _place["running"]: return {"error": "already filing models — wait for it"}
    todo = [i for i in (items or []) if (i or {}).get("dest") and (i or {}).get("path")]
    if not todo: return {"error": "nothing to file"}
    def run():
        import shutil as _sh
        _place.update(running=True, done=0, total=len(todo), now="", log=[], error=None)
        try:
            for it in todo:
                src = it["path"]; dest = it["dest"]; mode = it.get("mode") or "copy"; nm = os.path.basename(src.rstrip("/"))
                _place["now"] = nm
                try:
                    if not os.path.exists(src): raise FileNotFoundError(src)
                    if dest == "ollama":
                        ob = _ollama_bin()
                        if not ob: raise RuntimeError("ollama is not installed")
                        tag = "".join(c if (c.isalnum() or c in "-_.") else "-" for c in os.path.splitext(nm)[0].lower()).strip("-.")[:60] or "brain"
                        mf = os.path.join(os.path.dirname(src), f".{tag}.Modelfile")
                        open(mf, "w").write(f"FROM {src}\n")
                        r = subprocess.run([ob, "create", tag, "-f", mf], capture_output=True, text=True, env=_sub_env(), timeout=3600)
                        try: os.remove(mf)
                        except Exception: pass
                        if r.returncode != 0: raise RuntimeError("ollama create: " + ((r.stderr or r.stdout or "").strip()[-300:] or f"exit {r.returncode}") + " — is ollama up (⚙ ▶)?")
                        line = f"✓ {nm} → Ollama as {tag}"
                        if mode == "move": line += f" · the original is in the Trash ({os.path.basename(_to_trash(src))})"
                    elif it.get("kind") == "krea2":
                        pt, ml = mode.startswith(("pytorch", "both")), mode.startswith(("mlx", "both"))
                        lines, mlx_src = [], src
                        if pt:
                            if os.path.exists(dest): lines.append(f"✓ {nm}: the PyTorch file is already in models/krea2")
                            else:
                                os.makedirs(os.path.dirname(dest), exist_ok=True)
                                (_sh.move if mode.endswith("move") else _sh.copy2)(src, dest)
                                lines.append(f"✓ {nm} → models/krea2/checkpoints ({'move' if mode.endswith('move') else 'copy'}) — pick it under Krea 2")
                            mlx_src = dest
                        if ml:
                            stem = "".join(c if (c.isalnum() or c in "-_.") else "-" for c in os.path.splitext(nm)[0]).strip("-.") or "krea2"
                            lines.append(_convert_krea_mlx(mlx_src, os.path.join(KREA_MLX_DIR, stem + "-q8")))
                        line = " · ".join(lines)
                    elif it.get("kind") == "ltx-checkpoint":


                        if mode == "both": line = _convert_ltx(src, dest + "_Dev", "dev") + " · " + _convert_ltx(src, dest + "_Dis", "distilled")
                        else: line = _convert_ltx(src, dest, mode if mode in ("distilled", "dev") else "distilled")
                    else:
                        same = it.get("kind") == "ollama-brain" and os.path.realpath(src) == os.path.realpath(dest)
                        if not same:
                            if os.path.exists(dest): raise FileExistsError(f"already there: {dest}")
                            os.makedirs(os.path.dirname(dest), exist_ok=True)
                            if mode == "move": _sh.move(src, dest)
                            elif os.path.isdir(src): _sh.copytree(src, dest, symlinks=it.get("kind") == "hf-repo")
                            else: _sh.copy2(src, dest)
                        line = f"✓ {nm} → {dest.replace(LIB, 'the library')} ({mode})"
                        if it.get("kind") == "ollama-brain":
                            ob = _ollama_bin(); tag = _ollama_folder_tag(dest)
                            if not ob: raise RuntimeError("ollama is not installed")
                            r = subprocess.run([ob, "create", tag, "-f", os.path.join(dest, "Modelfile")], cwd=dest, capture_output=True, text=True, env=_sub_env(), timeout=3600)
                            if r.returncode != 0: raise RuntimeError("ollama create: " + ((r.stderr or r.stdout or "").strip()[-300:] or f"exit {r.returncode}") + " — is ollama up (⚙ ▶)?")
                            line = (f"✓ {nm} → Ollama as {tag}" if same else line + f" · in Ollama as {tag}")
                except Exception as e:
                    line = f"✗ {nm}: {e}"
                _place["log"] = (_place["log"] + [line])[-80:]; _place["done"] += 1
        except Exception as e: _place["error"] = str(e)
        finally: _place["running"] = False; _place["now"] = ""
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True, "total": len(todo)}

import importlib.util as _ilu
_cs = _ilu.spec_from_file_location("cloud", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cloud.py")); cloud = _ilu.module_from_spec(_cs); _cs.loader.exec_module(cloud)
class H(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("access-control-allow-origin", "*")
        self.send_header("access-control-allow-headers", "content-type")
        self.send_header("access-control-allow-methods", "POST, GET, OPTIONS")
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def do_GET(self):
        if self.path.startswith("/cloud/"):
            from urllib.parse import urlparse, parse_qs
            u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
            out = cloud.tools() if u.path == "/cloud/tools" else cloud.status() if u.path == "/cloud/status" else cloud.schema(q) if u.path == "/cloud/schema" else {"error": "no such cloud door"}
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(out).encode()); return
        if self.path.startswith("/health"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps({"ok": True, "warm": _pipe is not None or _k2_pipe is not None,
                "model": os.path.basename((_cur_model or _k2_for or "").rstrip('/')) or None, "device": DEVICE,
                "resident": [n for n, p in (("sdxl", _pipe), ("inpaint-sdxl", _inpsdxl_pipe), ("krea2", _k2_pipe)) if p is not None]}).encode())
        elif self.path.startswith("/progress"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(_prog).encode())
        elif self.path.startswith("/cancel"):



            _CANCEL.set()
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps({"ok": True, "running": bool(_prog.get("running"))}).encode())
        elif self.path.startswith("/train_progress"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(read_train_progress()).encode())
        elif self.path.startswith("/video/status"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_status()).encode())
        elif self.path.startswith("/video/file"):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(self.path).query); path = _video_path((q.get("name") or [""])[0])
            if not path or not os.path.exists(path):
                self.send_response(404); self._cors(); self.end_headers(); return
            size = os.path.getsize(path); rng = self.headers.get("Range"); start, end = 0, size - 1
            if rng and rng.startswith("bytes="):
                a, _, b = rng[6:].partition("-"); start = int(a or 0); end = min(int(b) if b else size - 1, size - 1)
            self.send_response(206 if rng else 200); self._cors(); self.send_header("content-type", "video/mp4"); self.send_header("accept-ranges", "bytes")
            self.send_header("content-length", str(end - start + 1))
            if rng: self.send_header("content-range", f"bytes {start}-{end}/{size}")
            self.end_headers()
            with open(path, "rb") as f:
                f.seek(start); left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 20, left))
                    if not chunk: break
                    self.wfile.write(chunk); left -= len(chunk)
        elif self.path.startswith("/media/"):
            from urllib.parse import urlparse, parse_qs
            u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
            if u.path == "/media/file":
                path = _media_ok(q.get("path"))
                if not path: self.send_response(404); self._cors(); self.end_headers(); return
                ext = path.lower().rsplit(".", 1)[-1]
                ctype = {"mp4": "video/mp4", "m4v": "video/mp4", "mov": "video/quicktime", "webm": "video/webm", "mp3": "audio/mpeg", "m4a": "audio/mp4",
                         "aac": "audio/aac", "wav": "audio/wav", "flac": "audio/flac", "ogg": "audio/ogg", "aiff": "audio/aiff", "aif": "audio/aiff"}.get(ext, "application/octet-stream")
                size = os.path.getsize(path); rng = self.headers.get("Range"); start, end = 0, size - 1
                if rng and rng.startswith("bytes="):
                    a, _, b = rng[6:].partition("-"); start = int(a or 0); end = min(int(b) if b else size - 1, size - 1)
                self.send_response(206 if rng else 200); self._cors(); self.send_header("content-type", ctype); self.send_header("accept-ranges", "bytes")
                self.send_header("content-length", str(end - start + 1))
                if rng: self.send_header("content-range", f"bytes {start}-{end}/{size}")
                self.end_headers()
                with open(path, "rb") as f:
                    f.seek(start); left = end - start + 1
                    while left > 0:
                        chunk = f.read(min(1 << 20, left))
                        if not chunk: break
                        try: self.wfile.write(chunk)
                        except (BrokenPipeError, ConnectionResetError): return
                        left -= len(chunk)
                return
            out = (media_probe(q.get("path")) if u.path == "/media/probe" else media_peaks(q.get("path"), q.get("n")) if u.path == "/media/peaks"
                   else media_thumbs(q.get("path"), q.get("n"), q.get("h") or 72) if u.path == "/media/thumbs" else dict(_media, log=[]) if u.path == "/media/status" else media_sounds() if u.path == "/media/sounds" else media_dead(q.get("path"), q.get("a"), q.get("b"), q.get("noise"), q.get("d")) if u.path == "/media/dead" else media_sheet(q.get("path"), q.get("n"), q.get("cols"), q.get("w"), q.get("a"), q.get("b")) if u.path == "/media/sheet" else media_changes(q.get("path"), q.get("rect"), q.get("a"), q.get("b"), q.get("thr"), q.get("fps")) if u.path == "/media/changes" else {"error": "no such media door"})
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(out).encode())
        elif self.path.startswith("/video/models"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_models()).encode())
        elif self.path.startswith("/video/anchor"):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(self.path).query)
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_anchor((q.get("name") or [""])[0])).encode())
        elif self.path.startswith("/models/place/status"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(_place).encode())
        elif self.path.startswith("/video/encoders"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_encoders()).encode())
        elif self.path.startswith("/video/loras"):
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_loras()).encode())
        elif self.path.startswith("/video/recipe"):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(self.path).query)
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_recipe((q.get("name") or [""])[0])).encode())
        elif self.path.startswith("/video/startpic"):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(self.path).query)
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_start_image((q.get("name") or [""])[0])).encode())
        elif self.path.startswith("/video/frame"):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(self.path).query)
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(video_frame((q.get("name") or [""])[0], (q.get("which") or ["last"])[0], (q.get("path") or [""])[0] or None)).encode())
        elif self.path.startswith("/models"):
            def _list(d, typ, prefix=""):
                out = []
                if os.path.isdir(d):
                    for f in sorted(os.listdir(d)):
                        if f.lower().endswith((".safetensors", ".ckpt")):
                            out.append({"name": prefix + f, "path": os.path.join(d, f), "type": typ})
                return out
            ck = _list(CKPT_DIR, "sdxl") + _list(KREA_CKPT_DIR, "krea2")
            ck += [{"name": d, "path": os.path.join(KREA_MLX_DIR, d), "type": "krea2-mlx"} for d in krea_mlx_packs()]
            if inpaint_sdxl_ready():
                ck += [{"name": "✨ SDXL Inpaint", "path": "INPAINT_SDXL", "type": "inpaint"}]
            loras = _list(LORA_DIR, "sdxl") + _list(KREA_LORA_DIR, "krea2")
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps({"checkpoints": ck, "loras": loras}).encode())
        else:
            self.send_response(404); self._cors(); self.end_headers()
    def do_POST(self):
        try:
            n = int(self.headers.get("content-length", 0))
            req = json.loads(self.rfile.read(n) or b"{}")
            if self.path.startswith("/prompt/plan"):
                pieces, dropped, total = plan_chunks(req.get("prompt", ""), plan_tokenizer(), cap=99)
                out = {"tokens": total, "chunks": len(pieces) + len(dropped)}
            elif self.path.startswith("/cloud/run"):


                inp = req.get("input")
                if isinstance(inp, dict):
                    req["input"] = {k: (plain_prompt(v) if isinstance(v, str) and "prompt" in k.lower() else v) for k, v in inp.items()}
                out = cloud.run(req)
            elif self.path.startswith("/media/export"):
                out = media_export(req)
            elif self.path.startswith("/media/matte"):
                out = media_matte(req)
            elif self.path.startswith("/media/depth-fetch"):
                out = media_depth_fetch()
            elif self.path.startswith("/media/cancel"):
                out = media_cancel()
            elif self.path.startswith("/video/cancel"):
                out = video_cancel()
            elif self.path.startswith("/video"):
                out = video_start(req)
            elif self.path.startswith("/models/sniff"):
                out = models_sniff(req.get("paths"))
            elif self.path.startswith("/models/place"):
                out = models_place(req.get("items"))
            elif self.path.startswith("/lora/strip"):
                out = lora_strip(req)
            elif self.path.startswith("/train_cancel"):
                out = cancel_training()
            elif self.path.startswith("/train"):
                out = start_training(req)
            elif training_active():


                out = {"error": "training in progress — cancel it to generate (one GPU)"}
            elif not _GEN_LOCK.acquire(timeout=300):



                print("[engine] ERROR: gen lock timeout >300s — a gen wedged?", flush=True)
                out = {"error": "engine busy — a gen has been running over 5 min"}
            else:
                try:
                    _CANCEL.clear()
                    out = remove_bg(req) if self.path.startswith("/remove_bg") else generate(req)
                except GenCancelled:
                    out = {"error": "cancelled", "cancelled": True}
                finally:
                    _GEN_LOCK.release()
            if isinstance(out, dict) and out.get("error"):
                print(f"[engine] ERROR RESPONSE ({self.path}): {out['error']}", flush=True)
            self.send_response(200); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps(out).encode())
        except Exception as e:
            traceback.print_exc()
            self.send_response(500); self._cors(); self.send_header("content-type", "application/json"); self.end_headers()
            self.wfile.write(json.dumps({"error": str(e)}).encode())
    def log_message(self, *a): pass

if __name__ == "__main__":
    os.makedirs(CKPT_DIR, exist_ok=True); os.makedirs(LORA_DIR, exist_ok=True)
    os.makedirs(KREA_CKPT_DIR, exist_ok=True); os.makedirs(KREA_LORA_DIR, exist_ok=True)
    print(f"[engine] serving 127.0.0.1:{PORT} · device={DEVICE} · lib={LIB}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
