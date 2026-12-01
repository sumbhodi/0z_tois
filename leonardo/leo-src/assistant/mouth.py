















import json, os, sys, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LIB = os.environ.get("LEO_LIB") or os.path.expanduser("~/Library/Application Support/0z Leonardo beta")
PACKS = os.path.join(LIB, "models", "mouths")
ENGINES = {"chatterbox": "chatterbox-turbo", "qwen3": "qwen3-tts", "csm": "csm", "design": "qwen3-tts-design",
           "chatterbox-emo": "chatterbox", "qwen3-preset": "qwen3-tts-voices"}
PORT = int(os.environ.get("MOUTH_PORT", 7972))
_lock = threading.Lock(); _loaded = {"engine": None, "model": None}

def engines_on_disk():
    return [e for e, d in ENGINES.items() if os.path.isfile(os.path.join(PACKS, d, "config.json"))]

def model_for(engine):
    if _loaded["engine"] == engine: return _loaded["model"]
    from mlx_audio.tts.utils import load_model
    import mlx.core as mx
    _loaded["model"] = None; _loaded["engine"] = None; _voices.clear(); mx.clear_cache()
    _loaded["model"] = load_model(model_path=os.path.join(PACKS, ENGINES[engine])); _loaded["engine"] = engine
    print(f"[mouth] {engine} loaded", flush=True)
    return _loaded["model"]







_voices = {}
def _ref_key(path): return (path, os.path.getmtime(path))
def _sample(model, path):
    from mlx_audio.utils import load_audio
    k = ("wav",) + _ref_key(path)
    if k not in _voices: _voices[k] = load_audio(path, sample_rate=model.sample_rate, volume_normalize=False)
    return _voices[k]

def speak(req):
    from mlx_audio.tts.generate import generate_audio
    engine = req.get("engine")
    if engine not in ENGINES: raise ValueError(f"no engine {engine!r}")
    if engine not in engines_on_disk(): raise ValueError(f"the {ENGINES[engine]} pack is not in models/mouths (archived?)")
    text = str(req.get("text") or "").strip()[:1200]
    if not text: return b""
    with _lock:
        model = model_for(engine)
        with tempfile.TemporaryDirectory() as tmp:
            kw = dict(text=text, model=model, output_path=tmp, file_prefix="line", audio_format="wav", join_audio=True, play=False, verbose=False,
                      speed=float(req.get("speed") or 1.0), voice=req.get("voice") or None)
            ref = req.get("ref_audio") if engine != "design" and req.get("ref_audio") and os.path.exists(req["ref_audio"]) else None
            if engine == "chatterbox":
                if not hasattr(model, "_moon_own"): model._moon_own = model._conds
                if ref:
                    k = ("turbo",) + _ref_key(ref)
                    if k not in _voices: model.prepare_conditionals(_sample(model, ref), sample_rate=model.sample_rate); _voices[k] = model._conds
                    model._conds = _voices[k]
                else: model._conds = model._moon_own
            elif engine == "chatterbox-emo":
                if ref:
                    k = ("emo",) + _ref_key(ref)
                    if k not in _voices: _voices[k] = model.prepare_conditionals(_sample(model, ref), model.sample_rate)
                    kw["conds"] = _voices[k]
            elif ref:
                kw["ref_audio"] = _sample(model, ref)
                if req.get("ref_text"): kw["ref_text"] = req["ref_text"]
            if req.get("instruct"): kw["instruct"] = req["instruct"]
            if engine == "chatterbox-emo": kw["exaggeration"] = max(0.0, min(1.0, float(req.get("emotion") if req.get("emotion") is not None else 0.5)))
            generate_audio(**kw)
            out = os.path.join(tmp, "line.wav")
            return open(out, "rb").read() if os.path.exists(out) else b""

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, body, mime="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code); self.send_header("Content-Type", mime); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)
    def do_GET(self):
        if self.path.startswith("/health"): return self._send(200, {"ok": True, "engines": engines_on_disk(), "loaded": _loaded["engine"]})
        self._send(404, {"error": "no"})
    def do_POST(self):
        try: req = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
        except Exception: req = {}
        if self.path.startswith("/speak"):
            try: return self._send(200, speak(req), "audio/wav")
            except Exception as e:
                print("[mouth] speak failed:", e, flush=True); return self._send(500, {"error": str(e)[:300]})
        self._send(404, {"error": "no"})

if __name__ == "__main__":
    print(f"[mouth] on :{PORT} · engines on disk: {engines_on_disk()}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
