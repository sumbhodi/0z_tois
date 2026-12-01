









import os, sys, json, time, base64, threading, mimetypes, urllib.request, urllib.error

LIB = os.environ.get("LEO_LIB", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEYS = os.path.join(LIB, "keys.json")
OUT = {"image": os.path.join(LIB, "generated", "stills"), "video": os.path.join(LIB, "generated", "moves"), "audio": os.path.join(LIB, "generated", "sounds")}
UA = "0z-Leo/0.1 (desktop; bring-your-own-key)"

class CloudError(Exception): pass
















import subprocess, re as _re
_SEAT = bool(os.environ.get("OZ_SEAT"))






SECRET_SVC = os.environ.get("OZ_SECRET_SVC") or ("0z secrets" + (" (seat)" if _SEAT else ""))
SECRET_DIR = os.environ.get("OZ_SECRET_DIR") or os.path.join(os.path.expanduser("~"), "Library", "Application Support", "0z-secrets" + ("-seat" if _SEAT else ""))
SECRET_LABEL = _re.compile(r"^[a-z0-9][a-z0-9_.-]{0,39}$", _re.I)
SECURITY = "/usr/bin/security"
def _sec_q(v): return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'
def _idx():
    try: return json.load(open(os.path.join(SECRET_DIR, "index.json"), encoding="utf-8")) or {}
    except Exception: return {}
def _idx_save(o):
    os.makedirs(SECRET_DIR, mode=0o700, exist_ok=True); p = os.path.join(SECRET_DIR, "index.json")
    fd = os.open(p + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f: f.write(json.dumps(o, indent=1))
    os.replace(p + ".tmp", p)
def _kc_set(label, value):
    if "\n" in value or "\r" in value: raise CloudError(f"refused: a key is one line ({label})")
    r = subprocess.run([SECURITY, "-i"], input=f"add-generic-password -U -s {_sec_q(SECRET_SVC)} -a {_sec_q(label)} -w {_sec_q(value)}\n",
                       capture_output=True, text=True, timeout=15)
    if r.returncode: raise CloudError(f"the Keychain refused to save {label}")
def _kc_get(label):
    r = subprocess.run([SECURITY, "find-generic-password", "-s", SECRET_SVC, "-a", label, "-w"], capture_output=True, text=True, timeout=15)
    return None if r.returncode else r.stdout.rstrip("\n")
def _kc_del(label):
    return subprocess.run([SECURITY, "delete-generic-password", "-s", SECRET_SVC, "-a", label], capture_output=True, timeout=15).returncode == 0
_moved = False
def _keys_move_old():
    ""
    global _moved
    if _moved: return
    _moved = True
    try: old = json.load(open(KEYS, encoding="utf-8"))
    except Exception: return
    idx, ok = _idx(), True
    for prov, v in (old or {}).items():
        if not isinstance(v, str) or not v.strip() or not SECRET_LABEL.match("key." + str(prov)): continue
        try: _kc_set("key." + prov, v.strip()); idx["key." + prov] = {"tier": "key", "at": int(time.time() * 1000)}
        except Exception: ok = False
    _idx_save(idx)
    if ok:
        rec = os.path.join(LIB, "_recycle"); os.makedirs(rec, exist_ok=True)
        dest = os.path.join(rec, time.strftime("%Y-%m-%d-%H%M%S") + "-keys.json")
        try: os.replace(KEYS, dest); os.chmod(dest, 0o600); print(f"[keys] moved into the Keychain ({SECRET_SVC}); the old file is in _recycle", flush=True)
        except FileNotFoundError: pass
_KC = {"t": 0, "v": {}}
def keys():
    ""
    _keys_move_old()
    if time.time() - _KC["t"] < 10: return dict(_KC["v"])
    out = {}
    for label, e in _idx().items():
        if not label.startswith("key.") or (e or {}).get("tier") != "key": continue
        v = _kc_get(label)
        if v and v.strip(): out[label[4:]] = v.strip()
    _KC["t"], _KC["v"] = time.time(), out
    return dict(out)
def keys_set(new):
    ""
    _keys_move_old(); idx = _idx()
    for prov, v in (new or {}).items():
        prov = str(prov or "")
        if not prov or len(prov) > 32 or not all(c.isalnum() or c in "_-" for c in prov) or not isinstance(v, str): continue
        label = "key." + prov
        if v.strip(): _kc_set(label, v.strip()); idx[label] = {"tier": "key", "at": int(time.time() * 1000)}
        else: _kc_del(label); idx.pop(label, None)
    _idx_save(idx); _KC["t"] = 0
    return {"have": sorted(keys())}
def key_for(provider):
    k = keys().get(provider)
    if not k: raise CloudError(f"No {provider} key on file. Add it in Setup → Cloud keys.")
    return k

def http(url, data=None, headers=None, method=None, timeout=600):
    ""
    hdr = {"User-Agent": UA, **(headers or {})}
    body = None
    if data is not None:
        body = data if isinstance(data, (bytes, bytearray)) else json.dumps(data).encode()
        hdr.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=body, headers=hdr, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return json.loads(raw) if "json" in (r.headers.get_content_type() or "") else raw
    except urllib.error.HTTPError as e:
        text = e.read()[:600].decode(errors="replace")
        try: text = json.dumps(json.loads(text).get("error", json.loads(text)))[:600]
        except Exception: pass
        raise CloudError(f"{e.code} from {url.split('?')[0].split('/')[2]}: {text}")
    except urllib.error.URLError as e:
        raise CloudError(f"Could not reach {url.split('/')[2]}: {e.reason}")


def file_b64(path):
    ""
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    with open(path, "rb") as f: head = f.read(12); f.seek(0); raw = f.read()
    if head[:3] == b"\xff\xd8\xff": mime = "image/jpeg"
    elif head[:8] == b"\x89PNG\r\n\x1a\n": mime = "image/png"
    elif head[:4] == b"RIFF" and head[8:12] == b"WEBP": mime = "image/webp"
    return mime, base64.b64encode(raw).decode()
def data_uri(path):
    mime, b = file_b64(path); return f"data:{mime};base64,{b}"
def save(kind, provider, ext, data, recipe):
    ""
    os.makedirs(OUT[kind], exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S"); base = os.path.join(OUT[kind], f"cloud-{provider}-{stamp}"); path, n = f"{base}.{ext}", 2
    while os.path.exists(path): path = f"{base}-{n}.{ext}"; n += 1
    open(path, "wb").write(data)
    try: open(os.path.splitext(path)[0] + ".json", "w").write(json.dumps(recipe, indent=2))
    except Exception: pass



    try: subprocess.Popen([sys.executable, os.path.expanduser("~/Documents/0z/commons/gallery/gallery.py"), "sweep", os.path.dirname(OUT[kind])], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True) if os.path.exists(os.path.expanduser("~/Documents/0z/commons/gallery/gallery.py")) else None
    except Exception: pass
    return path
def fetch(url, headers=None):
    return http(url, None, headers) if not url.startswith("data:") else base64.b64decode(url.split(",", 1)[1])
EXT = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/mp3": "mp3"}
def ext_of(url_or_mime, default):
    if url_or_mime in EXT: return EXT[url_or_mime]
    tail = url_or_mime.split("?")[0].rsplit(".", 1)[-1].lower()

    return tail if tail in ("png", "jpg", "jpeg", "webp", "gif", "svg", "mp4", "webm", "mov", "mp3", "wav", "flac", "ogg") else default
def sniff(data):
    ""
    h = bytes(data[:16])
    if h[:8] == b"\x89PNG\r\n\x1a\n": return "png"
    if h[:3] == b"\xff\xd8\xff": return "jpg"
    if h[:4] == b"RIFF" and h[8:12] == b"WEBP": return "webp"
    if h[:4] == b"RIFF" and h[8:12] == b"WAVE": return "wav"
    if h[:3] == b"GIF": return "gif"
    if h[4:8] == b"ftyp": return "mov" if h[8:10] == b"qt" else "mp4"
    if h[:4] == b"\x1aE\xdf\xa3": return "webm"
    if h[:3] == b"ID3" or h[:2] in (b"\xff\xfb", b"\xff\xf3"): return "mp3"
    if h[:4] == b"fLaC": return "flac"
    if h[:4] == b"OggS": return "ogg"
    return ""
def kind_of(ext): return "video" if ext in ("mp4", "webm", "mov") else "audio" if ext in ("mp3", "wav", "flac", "ogg") else "image"


REPLICATE = "https://api.replicate.com/v1"
def replicate_schema(model):
    ""
    m = http(f"{REPLICATE}/models/{model.partition(':')[0]}", None, {"Authorization": f"Bearer {key_for('replicate')}"})
    try: schema = m["latest_version"]["openapi_schema"]["components"]["schemas"]
    except Exception: raise CloudError(f"{model} has no published input schema")
    inp = schema.get("Input") or {}
    for name, p in (inp.get("properties") or {}).items():
        for ref in [p] + list(p.get("allOf") or []):
            target = (ref.get("$ref") or "").rsplit("/", 1)[-1]
            if target and target in schema: p.update({k: v for k, v in schema[target].items() if k in ("enum", "type", "description") and k not in p})
    return {"schema": inp, "description": m.get("description") or "", "name": model, "runs": m.get("run_count")}
def replicate(model, inputs, say):
    token = key_for("replicate")
    hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json", "Prefer": "wait=10"}
    owner_name, _, version = model.partition(":")
    url = f"{REPLICATE}/models/{owner_name}/predictions" if not version else f"{REPLICATE}/predictions"
    body = {"input": inputs} if not version else {"version": version, "input": inputs}
    pred = http(url, body, hdr, "POST")
    while pred.get("status") in ("starting", "processing"):
        say(pred.get("status")); time.sleep(2); pred = http(pred["urls"]["get"], None, {"Authorization": f"Bearer {token}"})
    if pred.get("status") != "succeeded": raise CloudError(f"{pred.get('status')}: {pred.get('error')}")
    output = pred["output"]; urls = output if isinstance(output, list) else [output]
    urls = [u for u in urls if isinstance(u, str) and u.startswith(("http", "data:"))]
    if not urls: raise CloudError("The model returned no file: " + json.dumps(output)[:300])
    def grab(u):
        try: return fetch(u)
        except CloudError: return fetch(u, {"Authorization": f"Bearer {token}"})
    return [(u, grab(u)) for u in urls]



def P(type_, title, **kw): return {"type": type_, "title": title, **kw}
PROMPT = P("string", "Prompt", format="textarea")
def IMG(title, **kw): return P("string", title, format="uri", accept="image", **kw)
def IMGS(title, n, **kw): return P("array", title, items={"type": "string", "format": "uri"}, maxItems=n, accept="image", **kw)
TOOLS = [
    {"id": "replicate", "provider": "replicate", "name": "Replicate", "kind": "any", "dynamic": True,
     "note": "Any model on Replicate. Leo reads the model's own controls and builds the form from them.",
     "models": ["google/nano-banana-2", "black-forest-labs/flux-2-pro", "alibaba/wan-3", "kwaivgi/kling-v3-omni-video", "xai/grok-imagine-video-1.5"]},
]
RUNNERS = {}
def tool(spec, runner): TOOLS.append(spec); RUNNERS[spec["id"]] = runner

def prepared(schema, inputs, as_uri=True):
    ""
    out, props = {}, (schema or {}).get("properties") or {}
    for k, v in (inputs or {}).items():
        if v is None or v == "" or v == []: continue
        p = props.get(k) or {}
        if p.get("type") == "integer": v = int(float(v))
        elif p.get("type") == "number": v = float(v)
        elif p.get("type") == "boolean": v = bool(v) if not isinstance(v, str) else v.lower() in ("1", "true", "on", "yes")
        if as_uri:
            if isinstance(v, str) and os.path.isfile(v): v = data_uri(v)
            elif isinstance(v, list): v = [data_uri(x) if isinstance(x, str) and os.path.isfile(x) else x for x in v]
        out[k] = v
    return out


JOBS = []; _lock = threading.Lock()
def run(req):
    tid = req.get("tool"); spec = next((t for t in TOOLS if t["id"] == tid), None)
    if not spec: return {"error": "No such cloud tool"}
    model = (req.get("model") or (spec.get("models") or [""])[0]).strip()
    if not model: return {"error": "Choose a model"}
    try: key_for(spec["provider"])
    except CloudError as e: return {"error": str(e)}
    job = {"id": f"{int(time.time() * 1000)}", "tool": tid, "provider": spec["provider"], "model": model, "state": "running", "log": "starting", "files": [], "error": "", "text": "",
           "started": time.time(), "prompt": str((req.get("input") or {}).get("prompt") or "")[:200],



           "by": str(req.get("by") or "you")[:24], "kind": spec.get("kind"),
           "input": {k: (["(file)" if isinstance(x, str) and x.startswith("data:") else x for x in v] if isinstance(v, list) else ("(file)" if isinstance(v, str) and v.startswith("data:") else v))
                     for k, v in (req.get("input") or {}).items()}}
    with _lock: JOBS.insert(0, job); del JOBS[40:]
    def work():
        def say(msg): job["log"] = str(msg)
        try:
            if spec.get("dynamic"):
                schema = replicate_schema(model)["schema"]; inputs = prepared(schema, req.get("input"))
                results = replicate(model, inputs, say)
            else:
                inputs = prepared(spec["schema"], req.get("input"), as_uri=False)
                results = RUNNERS[tid](model, inputs, say)
            shown = {k: (v if not (isinstance(v, str) and v.startswith("data:")) else "(file)") for k, v in inputs.items()}
            shown = {k: (["(file)" if isinstance(x, str) and x.startswith("data:") else x for x in v] if isinstance(v, list) else v) for k, v in shown.items()}
            for name, data in results:


                if name == "text/plain": job["text"] = (job["text"] + "\n" + bytes(data).decode("utf-8", "replace")).strip()[:8000]; continue
                ext = sniff(data) or ext_of(name, "png" if spec["kind"] == "image" else "mp4" if spec["kind"] == "video" else "bin")
                job["files"].append(save(kind_of(ext), spec["provider"], ext, data, {"provider": spec["provider"], "tool": tid, "model": model, "input": shown, "made": time.strftime("%Y-%m-%d %H:%M:%S"), **({"text": job["text"]} if job["text"] else {})}))
            job["state"] = "done"; job["log"] = f"done in {time.time() - job['started']:.0f} s"
        except CloudError as e: job["state"] = "error"; job["error"] = str(e)
        except Exception as e:
            import traceback; traceback.print_exc(); job["state"] = "error"; job["error"] = f"{type(e).__name__}: {e}"
        job["seconds"] = round(time.time() - job["started"], 1)
    threading.Thread(target=work, daemon=True).start()
    return {"ok": True, "id": job["id"]}
def status(): return {"jobs": JOBS}





def forget(req):
    jid, path = (req or {}).get("id"), (req or {}).get("path")
    with _lock:
        for j in list(JOBS):
            if jid and j["id"] != jid: continue
            if path: j["files"] = [f for f in j["files"] if f != path]
            if not path or (not j["files"] and j["state"] != "running"): JOBS.remove(j)
    return {"ok": True}
MADE, REMOVE = {}, {}



def remove(req):
    fn = REMOVE.get((req or {}).get("tool")); thing = str((req or {}).get("id") or "").strip()
    if not fn or not thing: return {"error": "Nothing to remove"}
    try: fn(thing); return {"ok": True}
    except CloudError as e: return {"error": str(e)}
def tools():
    have = sorted(keys())


    out = []
    for t in TOOLS:
        t2 = dict(_gem_tts_spec(t) if t["id"] == "gemini-tts" else t, ready=t["provider"] in have)
        if t["id"] in MADE and t2["ready"]: t2["made"] = MADE[t["id"]]()
        out.append(t2)
    return {"keys": have, "tools": out}
def schema(q):
    try: return replicate_schema((q.get("model") or "").strip())
    except CloudError as e: return {"error": str(e)}




GEM = "https://generativelanguage.googleapis.com/v1beta"
def _gem_hdr(): return {"x-goog-api-key": key_for("gemini")}
def _block(path, kind="image"):
    mime, b = file_b64(path); return {"type": kind, "mime_type": mime, "data": b}
def _paths(v): return [v] if isinstance(v, str) else list(v or [])

def _gem_outputs(resp, want, words=False):
    ""
    if resp.get("status") == "failed": raise CloudError("The provider reported the job failed: " + json.dumps(resp.get("error") or resp)[:300])
    out = []
    for step in resp.get("steps") or []:
        if step.get("type") != "model_output": continue
        for c in step.get("content") or []:
            if c.get("type") != want: continue
            if c.get("data"): out.append((c.get("mime_type") or "", base64.b64decode(c["data"])))
            elif c.get("uri"): out.append((c.get("mime_type") or "", _gem_file(c["uri"])))
    if not out:
        said = " ".join(c.get("text", "") for s in resp.get("steps") or [] if s.get("type") == "model_output" for c in s.get("content") or [] if c.get("type") == "text")
        raise CloudError(("The model returned no " + want + ". It said: " + said[:300]) if said else "The model returned no " + want + ".")
    if words:
        said = "\n".join(c.get("text", "") for s in resp.get("steps") or [] if s.get("type") == "model_output" for c in s.get("content") or [] if c.get("type") == "text").strip()
        if said: out.insert(0, ("text/plain", said.encode("utf-8")))
    return out
def _gem_file(uri):
    ""
    last = None
    for _ in range(90):
        try: return http(uri, None, _gem_hdr())
        except CloudError as e: last = e; time.sleep(4)
    raise last

def _gem_interact(body, say, want, words=False):
    say("waiting for Google")
    resp = http(f"{GEM}/interactions", body, _gem_hdr(), "POST", timeout=1200)
    while resp.get("status") == "in_progress" and resp.get("id"):
        say("in progress"); time.sleep(5); resp = http(f"{GEM}/interactions/{resp['id']}", None, _gem_hdr())
    out = _gem_outputs(resp, want, words)
    if resp.get("id"): GEM_LAST[want] = resp["id"]

    return out
GEM_LAST = {}

def gemini_image(model, i, say):
    inp = [{"type": "text", "text": i.get("prompt", "")}] + [_block(p) for p in _paths(i.get("reference_images"))]
    body = {"model": model, "input": inp}

    fmt = {k2: i[k] for k, k2 in (("aspect_ratio", "aspect_ratio"), ("image_size", "image_size"), ("format", "mime_type")) if i.get(k)}
    if fmt: body["response_format"] = {"type": "image", **fmt}

    if i.get("video_link"): inp.append({"type": "video", "uri": str(i["video_link"]).strip(), "mime_type": "video/mp4"})
    if i.get("thinking_level"): body["generation_config"] = {"thinking_level": i["thinking_level"]}





    if i.get("continue_last"):
        if not GEM_LAST.get("image"): raise CloudError("Nothing to keep going from yet: make a picture with this tool first (Leo's server forgets the last one when it restarts).")
        body["previous_interaction_id"] = GEM_LAST["image"]


    if i.get("image_search"): body["tools"] = [{"type": "google_search", "search_types": ["web_search", "image_search"]}]
    elif i.get("google_search"): body["tools"] = [{"type": "google_search"}]

    return _gem_interact(body, say, "image", words=True)
tool({"id": "gemini-image", "provider": "gemini", "name": "Google · Images (Nano Banana)", "kind": "image",


      "note": "Text to image, or edit and combine up to 14 pictures by describing the change. Nano Banana 2 and 2.1 hold up to 4 people and 10 objects true; Pro holds 5 people, 6 objects and 3 style pictures; Lite is for one picture at a time. Every image carries a SynthID watermark.",
      "models": ["gemini-3.1-flash-image", "gemini-nano-banana-2.1", "gemini-3-pro-image", "gemini-3.1-flash-lite-image"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, **{"x-order": 0}),



          "reference_images": IMGS("Reference images", 14, description="Optional. People, objects, a style, or a picture to edit: say in the prompt what each one is (the first picture is the character, the second is the room). Several views of one person hold a face better.", **{"x-order": 1}),
          "continue_last": P("boolean", "Keep going from the last picture", default=False, description="The same conversation with the model: it remembers the character and the scene, so the prompt only says what changes. The last picture this tool made, yours or chat's.", **{"x-order": 2}),
          "aspect_ratio": P("string", "Aspect ratio", enum=["1:1", "3:2", "2:3", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9", "1:4", "4:1", "1:8", "8:1"], description="The last four (strips and banners) are Nano Banana 2 and 2.1 only.", **{"x-order": 3}),



          "image_size": P("string", "Size", enum=["512", "1K", "2K", "4K"], description="512 is the small, quick size (Nano Banana 2 only). Lite is 1K only.", **{"x-order": 4}),
          "thinking_level": P("string", "Thinking", enum=["minimal", "medium", "high"], description="medium is Nano Banana 2.1 only.", **{"x-order": 5}),

          "google_search": P("boolean", "Look it up first (Google Search)", default=False, description="For real places, things and current facts. Not on Lite.", **{"x-order": 6}),
          "image_search": P("boolean", "Look at pictures too (image search)", default=False, description="It also looks at pictures on the web to learn what a thing looks like. Nano Banana 2 and 2.1 only; not for real people.", **{"x-order": 7}),
          "format": P("string", "File type", enum=["image/png", "image/jpeg"], description="default is the model's own choice. JPEG files are smaller.", **{"x-order": 8, "x-labels": {"image/png": "PNG", "image/jpeg": "JPEG"}}),
          "video_link": P("string", "A YouTube link to draw from", description="Optional. The model watches it and draws from what it saw. Nano Banana 2, 2.1 and Lite.", **{"x-order": 9})}}}, gemini_image)

def gemini_omni(model, i, say):
    inp = []
    if i.get("video"): inp.append(_block(i["video"], "video"))
    for k in ("first_frame", "last_frame"):
        if i.get(k): inp.append(_block(i[k]))
    inp += [_block(p) for p in _paths(i.get("reference_images"))]





    refs = _paths(i.get("reference_videos")); task = i.get("task") or ("reference_to_video" if refs else "")
    if refs and (i.get("video") or i.get("continue_last")): raise CloudError("Reference clips are for a new clip only: take off the clip to edit, or untick Keep going.")
    inp += [_block(p, "video") for p in refs]
    inp.append({"type": "text", "text": i.get("prompt", "")})
    fmt = {"type": "video", **{k: i[k] for k in ("aspect_ratio", "resolution") if i.get(k)}}
    if i.get("resolution") in ("1080p", "4k"): fmt["delivery"] = "uri"




    if i.get("duration") not in (None, ""): fmt["duration"] = f"{max(3, min(15, int(float(i['duration']))))}s"
    body = {"model": model, "input": inp, "response_format": fmt}
    if task: body["generation_config"] = {"video_config": {"task": task}}
    if i.get("continue_last"):
        if not GEM_LAST.get("video"): raise CloudError("Nothing to keep going from yet: make a clip with this tool first (Leo's server forgets the last one when it restarts).")
        body["previous_interaction_id"] = GEM_LAST["video"]

    return _gem_interact(body, say, "video")
tool({"id": "gemini-omni", "provider": "gemini", "name": "Google · Video with sound (Omni)", "kind": "video",

      "note": "Clips of 3 to 15 seconds with sound (3 to 10 with a start and an end picture). Give a start picture, a start and an end picture, subject pictures, or a clip to edit or continue. Sound and speech are steered in the prompt: say what is heard, or \"no dialogue\".",


      "models": ["gemini-omni-1.2-flash", "gemini-omni-1.1-flash"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, description="What happens, how it sounds, and how long. To continue a clip, say so.", **{"x-order": 0}),
          "first_frame": IMG("First frame", **{"x-order": 1}), "last_frame": IMG("Last frame", **{"x-order": 2}),



          "reference_images": IMGS("Subject references", 6, description="Up to 6: three each for two characters. Name them in the prompt in plain words (the woman in the red coat, the orange cat).", **{"x-order": 3}),
          "reference_videos": P("array", "Reference clips", items={"type": "string", "format": "uri"}, maxItems=3, accept="video", description="Optional, for a new clip: up to 3 short clips (3 seconds or less each) to borrow motion or a look from; 1 if the result is longer than 10 seconds. Their sound is ignored.", **{"x-order": 4.5}),
          "video": P("string", "Clip to edit or continue", format="uri", accept="video", description="Up to 15 seconds. Not available in the EEA, Switzerland or the UK.", **{"x-order": 4}),
          "continue_last": P("boolean", "Keep going from the last clip", default=False, description="The same conversation with the model, with no clip to send: say what to change, or say \"continue the clip\" to make it longer (3 to 10 seconds more each time, 30 in all). The last clip this tool made, yours or chat's.", **{"x-order": 5}),
          "duration": P("integer", "Seconds", minimum=3, maximum=15, description="3 to 15; empty is 10. With a start and an end picture, 3 to 10.", **{"x-order": 6}),
          "aspect_ratio": P("string", "Aspect ratio", enum=["16:9", "9:16"], **{"x-order": 7}),

          "resolution": P("string", "Resolution", enum=["360p", "720p", "1080p", "4k"], default="720p", description="1080p and 4k are upscaled.", **{"x-order": 8}),
          "task": P("string", "If it misreads the job, name it", enum=["text_to_video", "image_to_video", "reference_to_video", "edit", "extend"], description="Leave on default: the prompt usually says it. Naming the job makes the model strict about it.",
                    **{"x-order": 9, "x-labels": {"text_to_video": "from words", "image_to_video": "from a start picture", "reference_to_video": "from references", "edit": "edit the clip", "extend": "make the clip longer"}})}}}, gemini_omni)





def gemini_music(model, i, say):
    inp = [{"type": "text", "text": i.get("prompt", "")}] + [_block(p) for p in _paths(i.get("images"))]

    return _gem_interact({"model": model, "input": inp}, say, "audio", words=True)
tool({"id": "gemini-music", "provider": "gemini", "name": "Google · Music (Lyria)", "kind": "audio",
      "note": "A 30-second clip, or a full song with lyria-3.5. Put lyrics in the prompt with tags like [Verse] and [Chorus]. Length is set by the prompt.",

      "models": ["lyria-3-clip-preview", "lyria-3.5", "lyria-3-pro-preview"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, description="Style, instruments, mood, tempo, and lyrics if you want vocals.", **{"x-order": 0}),
          "images": IMGS("Images to score", 10, description="Optional. The music follows their mood.", **{"x-order": 1})}}}, gemini_music)



GEM_VOICES = ["Kore", "Puck", "Zephyr", "Charon", "Fenrir", "Leda", "Orus", "Aoede", "Callirrhoe", "Autonoe", "Enceladus", "Iapetus", "Umbriel", "Algieba", "Despina",
              "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar", "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi", "Vindemiatrix",
              "Sadachbia", "Sadaltager", "Sulafat"]



GEM_MINE = {"t": 0.0, "voices": [], "busy": False}
def gemini_my_voices(fresh=False):
    def pull():
        try:
            got = []
            for kind in ("prompted", "replicated"):
                r = http(f"{GEM}/voices?type={kind}&page_size=200", None, _gem_hdr(), timeout=30)
                got += [{"id": v["id"], "name": v.get("display_name") or v["id"]} for v in (r.get("voices") or []) if v.get("id")]
            GEM_MINE["voices"] = got; GEM_MINE["t"] = time.time()
        except Exception: GEM_MINE["t"] = time.time() - 540
        finally: GEM_MINE["busy"] = False
    if "gemini" in keys() and not GEM_MINE["busy"] and (fresh or time.time() - GEM_MINE["t"] > 600):
        GEM_MINE["busy"] = True; threading.Thread(target=pull, daemon=True).start()
    return list(GEM_MINE["voices"])



GEM_LIB = {"t": 0.0, "items": []}
def gemini_voice_library():
    if GEM_LIB["items"] and time.time() - GEM_LIB["t"] < 6 * 3600: return GEM_LIB["items"]
    items, token = [], ""
    for _ in range(12):
        r = http(f"{GEM}/voices?page_size=1000" + (f"&page_token={token}" if token else ""), None, _gem_hdr(), timeout=60)
        for v in r.get("voices") or []:
            if v.get("id"): items.append({"id": v["id"], "name": v.get("display_name") or v["id"], "mine": v.get("type") != "prebuilt",
                                           **{k: v.get(k) or "" for k in ("language_code", "gender", "pitch", "accent", "persona", "description")}})
        token = r.get("next_page_token") or ""
        if not token: break
    GEM_LIB["items"], GEM_LIB["t"] = items, time.time()
    return items
BROWSE = {"gemini-voices": gemini_voice_library}
def browse(q):
    fn = BROWSE.get((q or {}).get("list"))
    if not fn: return {"error": "No such list"}
    try: return {"items": fn()}
    except CloudError as e: return {"error": str(e)}
def _gem_tts_spec(t):
    ""
    mine = gemini_my_voices()
    if not mine: return t
    sch = json.loads(json.dumps(t["schema"])); v = sch["properties"]["voice"]
    v["enum"] = [m["id"] for m in mine] + list(v["enum"]); v["x-labels"] = {m["id"]: m["name"] + " (yours)" for m in mine}
    return dict(t, schema=sch)
def _gem_turns(text, names):
    ""
    import re
    lead = re.compile(r"^\s*(" + "|".join(re.escape(n) for n in names) + r")\s*:\s*(.*)$", re.I)
    turns = []
    for line in str(text or "").splitlines():
        m = lead.match(line)
        if m: turns.append([next(n for n in names if n.lower() == m.group(1).lower()), m.group(2).strip()])
        elif line.strip():
            if turns: turns[-1][1] = (turns[-1][1] + " " + line.strip()).strip()
            else: turns.append([names[0], line.strip()])
    return [(w, t) for w, t in turns if t]
def gemini_tts(model, i, say):








    def item(words, speaker=None):
        meta = {k: v for k, v in (("speaker", speaker), ("style", i.get("style"))) if v}
        return {"type": "text", "text": words, **({"annotations": [{"type": "speech_metadata", **meta}]} if meta else {})}

    v1 = (i.get("voice_other") or "").strip() or i.get("voice") or "Kore"
    if i.get("voice_2"):
        if v1.startswith(("voice_", "voicekey_")): raise CloudError("Two voices in one take works with Google's own voices only. For a voice you designed, make each speaker's lines as their own take.")
        names = [(i.get("speaker_1") or "A").strip() or "A", (i.get("speaker_2") or "B").strip() or "B"]
        if names[0].lower() == names[1].lower(): raise CloudError("The two speakers need different names.")
        turns = _gem_turns(i.get("text"), names)
        if not turns: raise CloudError("No words to say.")
        content = [item(t, w) for w, t in turns]
        speech = {"speakers": [{"speaker": names[0], "voice": v1}, {"speaker": names[1], "voice": i["voice_2"]}]}
    else: content = [item(i.get("text", ""))]; speech = [{"voice": v1}]
    body = {"model": model, "input": [{"type": "user_input", "content": content}], "response_format": {"type": "audio"}, "generation_config": {"speech_config": speech}}
    return _gem_interact(body, say, "audio")[-1:]
tool({"id": "gemini-tts", "provider": "gemini", "name": "Google · Speech", "kind": "audio",

      "note": "One voice reading your text, or two voices in a dialogue, as a WAV file. Sounds can go in the text: <laugh> <sigh> <gasp> <whispers> <short pause> <long pause>. CAPITALS stress a word.",
      "models": ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"],
      "schema": {"required": ["text"], "properties": {



          "text": P("string", "Text", format="textarea", description="The words exactly as spoken. For two voices, start a line with the speaker's name and a colon (A: Hello there. / B: Hi!).", **{"x-order": 0}),
          "voice": P("string", "Voice", enum=GEM_VOICES, default="Kore", description="Google's 30, and any voice you designed (Google · Voice design).", **{"x-order": 1}),
          "voice_other": P("string", "Another voice (ID)", description="Optional. Any voice from Google's bigger library (217 English ones on 9 Nov): Browse to find one and hear it. It wins over the list.", **{"x-order": 1.5, "x-browse": "gemini-voices"}),
          "style": P("string", "Style", description="How it is said: cheerful and friendly, whispered urgently, slow and tired.", **{"x-order": 2}),
          "voice_2": P("string", "Second voice", enum=GEM_VOICES, description="Pick one to make it a dialogue. Leave empty for one voice.", **{"x-order": 3}),
          "speaker_1": P("string", "First speaker's name", default="A", description="The name that starts their lines in the text.", **{"x-order": 4}),
          "speaker_2": P("string", "Second speaker's name", default="B", **{"x-order": 5})}}}, gemini_tts)









def gemini_voice(model, i, say):
    voice = {"type": "prompted", "prompted": {"input": i.get("prompt", "")}}
    if (i.get("name") or "").strip(): voice["display_name"] = i["name"].strip()[:80]
    if (i.get("base_voice") or "").strip(): voice["prompted"]["base_voice"] = i["base_voice"].strip()
    if (i.get("language_code") or "").strip(): voice["language_code"] = i["language_code"].strip()
    say("designing the voice…")
    r = http(f"{GEM}/voices", {"store": True, "voice": voice}, _gem_hdr(), "POST", timeout=300)
    v = r.get("voice") if isinstance(r.get("voice"), dict) else r
    vid = v.get("id") or ""
    if not vid: raise CloudError("No voice came back: " + json.dumps({k: x for k, x in v.items() if k != "sample_audio"})[:400])
    name = v.get("display_name") or voice.get("display_name") or vid
    GEM_MINE["voices"] = [{"id": vid, "name": name}] + [m for m in GEM_MINE["voices"] if m["id"] != vid]
    out = [("text/plain", f"Voice ID: {vid}\nName: {name}\nIt is in Google · Speech now, at the top of the Voice list, marked (yours).".encode("utf-8"))]
    smp = v.get("sample_audio") or {}
    if smp.get("data"): out.append((smp.get("mime_type") or "audio/wav", base64.b64decode(smp["data"])))
    else: out.append(("text/plain", b"Google sent no sample with it; say a line with it in Google \xc2\xb7 Speech to hear it."))
    return out
def gemini_voice_delete(vid):
    ""
    if not vid.startswith("voice_"): raise CloudError("Only a voice you made can be removed.")
    try: http(f"{GEM}/voices/{vid}", None, _gem_hdr(), "DELETE", timeout=60)
    except ValueError: pass
    GEM_MINE["voices"] = [m for m in GEM_MINE["voices"] if m["id"] != vid]
MADE["gemini-voice"] = gemini_my_voices; REMOVE["gemini-voice"] = gemini_voice_delete
tool({"id": "gemini-voice", "provider": "gemini", "name": "Google · Voice design", "kind": "audio",
      "note": "A new voice from a description, kept in your Google project and usable in Google · Speech (the 3.8 models). You get a short sample to hear. Each design is billed by Google; up to 200 are kept, and one unused for a year is removed.",
      "models": ["latest"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, title="Describe the voice", description="Who is speaking and how: age, depth, pace, accent, mood. With a voice to start from, say only what to change.", **{"x-order": 0}),
          "name": P("string", "Name it", description="The name you will see in the Voice list.", **{"x-order": 1}),
          "base_voice": P("string", "Start from a voice (optional)", description="A Google voice name (Puck) or one of your voice IDs, to change an existing voice instead of making one from nothing.", **{"x-order": 2}),
          "language_code": P("string", "Language (optional)", description="e.g. en-US, es-MX.", **{"x-order": 3})}}}, gemini_voice)








GEM_CONSENT = "I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model."
def _wav24(path):
    ""
    import subprocess, tempfile
    try:
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "v.wav")
            subprocess.run(["/usr/bin/afconvert", "-f", "WAVE", "-d", "LEI16@24000", "-c", "1", path, out], check=True, capture_output=True, timeout=120)
            return "audio/wav", base64.b64encode(open(out, "rb").read()).decode()
    except Exception: return file_b64(path)
def _wav_seconds(path):
    try:
        import subprocess
        out = subprocess.run(["/usr/bin/afinfo", path], capture_output=True, text=True, timeout=30).stdout
        return float(next(l for l in out.splitlines() if "estimated duration" in l).split(":")[1].split()[0])
    except Exception: return None
def gemini_voice_copy(model, i, say):
    if not i.get("mine"): raise CloudError("Tick the box first: both recordings are your own voice, and the second is you reading the consent line.")
    src, con = i.get("source_audio"), i.get("consent_audio")
    if not (src and os.path.isfile(src)) or not (con and os.path.isfile(con)): raise CloudError("Two recordings are needed: your voice sample, and you reading the consent line.")
    secs = _wav_seconds(src)
    if secs is not None and not (9.5 <= secs <= 31): raise CloudError(f"The voice sample is {secs:.0f} seconds; Google asks for 10 to 30.")
    name = (i.get("name") or "My voice").strip()[:80]
    sm, sd = _wav24(src); cm, cd = _wav24(con)
    say("sending your recordings…")
    r = http(f"{GEM}/voices", {"store": True, "voice": {"model": model, "type": "replicated", "display_name": name,
             "replicated": {"source_audio": {"mime_type": sm, "data": sd}, "consent_audio": {"mime_type": cm, "data": cd}}}}, _gem_hdr(), "POST", timeout=600)
    v = next((r[k] for k in ("voice", "replicated_voice") if isinstance(r.get(k), dict)), r)
    vid = v.get("id") or ""
    if not vid: raise CloudError("No voice came back: " + json.dumps({k: x for k, x in v.items() if k != "sample_audio"})[:400])
    GEM_MINE["voices"] = [{"id": vid, "name": name}] + [m for m in GEM_MINE["voices"] if m["id"] != vid]
    out = [("text/plain", f"Voice ID: {vid}\nName: {name}\nIt is in Google · Speech now, at the top of the Voice list, marked (yours), and in Leo's own voice list.".encode("utf-8"))]
    line = (i.get("test_line") or "").strip()
    if line:
        say("saying a line in your voice…")
        try: out += _gem_interact({"model": model, "input": [{"type": "user_input", "content": [{"type": "text", "text": line}]}], "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": vid}]}}, say, "audio")[-1:]
        except CloudError as e: out.append(("text/plain", ("The voice was made, but the test line did not come back: " + str(e)).encode("utf-8")))
    return out
MADE["gemini-voice-copy"] = gemini_my_voices; REMOVE["gemini-voice-copy"] = gemini_voice_delete
tool({"id": "gemini-voice-copy", "provider": "gemini", "name": "Google · Copy my voice", "kind": "audio",
      "note": "Your own voice, from two recordings made on the same microphone in the same quiet room. It is kept in your Google project and works in Google · Speech and as Leo's voice. Google checks the consent recording against the sample; made or watermarked audio is refused.",
      "models": ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"],
      "schema": {"required": ["source_audio", "consent_audio", "mine"], "properties": {
          "source_audio": P("string", "1 · Your voice sample", format="uri", accept="audio", description="10 to 30 seconds of you speaking naturally: read a paragraph of your own book. No music, no echo, nobody else.", **{"x-order": 0}),
          "consent_audio": P("string", "2 · You reading the consent line", format="uri", accept="audio", description="Read exactly this, clearly: \"" + GEM_CONSENT + "\"", **{"x-order": 1, "x-copy": GEM_CONSENT}),
          "name": P("string", "Name it", default="My voice", **{"x-order": 2}),
          "test_line": P("string", "A line to hear it say", default="This is my voice, made in Leo.", description="Said once in the new voice when it is ready. Empty skips it.", **{"x-order": 3}),
          "mine": P("boolean", "Both recordings are my own voice", default=False, description="The voice you copy must be yours.", **{"x-order": 4})}}}, gemini_voice_copy)

XAI = "https://api.x.ai/v1"
def _xai_hdr(): return {"Authorization": f"Bearer {key_for('xai')}"}
def xai_image(model, i, say):

    body = {"model": model, "prompt": i.get("prompt", ""), "response_format": "b64_json", **{k: i[k] for k in ("aspect_ratio", "resolution", "n", "quality") if i.get(k)}}
    imgs = _paths(i.get("images"))
    if len(imgs) == 1: body["image"] = {"url": data_uri(imgs[0]), "type": "image_url"}
    elif imgs: body["images"] = [{"url": data_uri(p)} for p in imgs]
    say("waiting for xAI")
    r = http(f"{XAI}/images/{'edits' if imgs else 'generations'}", body, _xai_hdr(), "POST")
    out = [(d.get("mime_type") or "image/jpeg", base64.b64decode(d["b64_json"])) if d.get("b64_json") else (d["url"], fetch(d["url"])) for d in r.get("data") or []]
    if not out: raise CloudError("No image came back: " + json.dumps(r)[:300])
    return out
tool({"id": "xai-image", "provider": "xai", "name": "xAI · Images (Grok Imagine)", "kind": "image",
      "note": "Text to image, or edit up to 5 pictures by instruction (refer to them as <IMAGE_0>, <IMAGE_1>).",

      "models": ["grok-imagine-image-2.0", "grok-imagine-image"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, **{"x-order": 0}),
          "images": IMGS("Pictures to edit", 5, **{"x-order": 1}),

          "aspect_ratio": P("string", "Aspect ratio", enum=["auto", "1:1", "3:4", "4:3", "9:16", "16:9", "2:3", "3:2", "21:9", "5:2", "1:2", "2:1", "19.5:9", "9:19.5", "20:9", "9:20"], description="The last four are phone screens.", **{"x-order": 2}),
          "resolution": P("string", "Resolution", enum=["1k", "2k"], **{"x-order": 3}),
          "quality": P("string", "Quality", enum=["low", "medium"], description="2.0 only. default lets xAI choose (low for a new picture). You are billed for the quality that is served.", **{"x-order": 3.5}),
          "n": P("integer", "How many", minimum=1, maximum=10, default=1, **{"x-order": 4})}}}, xai_image)

def xai_video(model, i, say):
    body = {"model": model, "prompt": i.get("prompt", ""), **{k: i[k] for k in ("duration", "aspect_ratio", "resolution") if i.get(k)}}
    if "generate_audio" in i: body["generate_audio"] = bool(i["generate_audio"])
    if i.get("first_frame"): body["image"] = {"url": data_uri(i["first_frame"])}
    if i.get("last_frame"): body["last_frame"] = {"url": data_uri(i["last_frame"])}
    refs = _paths(i.get("reference_images"))
    if refs: body["reference_images"] = [{"url": data_uri(p)} for p in refs]







    def listed(v): return [x.strip() for x in str(v or "").replace(";", ",").split(",") if x.strip()]
    voices = listed(i.get("voices"))[:3]
    if voices: body["reference_audios"] = [{"voice_id": v} for v in voices]
    frames, times = _paths(i.get("keyframes")), listed(i.get("keyframe_times"))
    if frames:
        if len(times) != len(frames): raise CloudError(f"Give one time in seconds for each keyframe picture, with commas between ({len(frames)} pictures, {len(times)} times).")
        try: body["keyframes"] = [{"image": {"url": data_uri(p)}, "timestamp_s": float(t)} for p, t in zip(frames, times)]
        except ValueError: raise CloudError("The keyframe times are seconds, as numbers: 2, 4.5")



    rid = None
    if i.get("video"):
        longer = (i.get("video_job") or "edit") == "extend"
        vb = {"model": "grok-imagine-video", "prompt": i.get("prompt", ""), "video": {"url": data_uri(i["video"])}}
        if longer: vb["duration"] = max(2, min(10, int(float(i.get("duration") or 6))))
        rid = http(f"{XAI}/videos/{'extensions' if longer else 'edits'}", vb, _xai_hdr(), "POST").get("request_id")

    else: rid = http(f"{XAI}/videos/generations", body, _xai_hdr(), "POST").get("request_id")
    if not rid: raise CloudError("xAI did not return a request id")
    while True:
        r = http(f"{XAI}/videos/{rid}", None, _xai_hdr()); st = r.get("status")
        if st == "done": break
        if st in ("failed", "expired"): raise CloudError(f"{st}: " + json.dumps(r.get("error") or r)[:300])
        say(f"rendering at xAI · {r.get('progress', 0)}%"); time.sleep(5)
    url = (r.get("video") or {}).get("url")
    if not url: raise CloudError("The clip was withheld by xAI's moderation.")
    say("downloading"); return [("video/mp4", fetch(url))]
tool({"id": "xai-video", "provider": "xai", "name": "xAI · Video (Grok Imagine)", "kind": "video",

      "note": "1 to 15 seconds, with sound unless switched off. 1080p is for text or a first frame only; references are capped at 720p. Voices, keyframes and a last frame are the 1.5 model's. A clip to edit or make longer always goes to the classic model.",
      "models": ["grok-imagine-video-1.5", "grok-imagine-video-1.5-lite", "grok-imagine-video"],
      "schema": {"properties": {
          "prompt": dict(PROMPT, **{"x-order": 0}),
          "first_frame": IMG("First frame", **{"x-order": 1}), "last_frame": IMG("Last frame", **{"x-order": 2}),

          "reference_images": IMGS("Reference images", 14, description="Up to 14 on 1.5, 7 on the classic model. Refer to them as <IMAGE_0>, <IMAGE_1>; with a first frame set, that one is <IMAGE_0> and these start at <IMAGE_1>.", **{"x-order": 3}),
          "voices": P("string", "Voices", description="1.5 only. Up to 3 of xAI's own voice names, commas between (eve, leo). In the prompt say who speaks: \"…speaking with the voice from <AUDIO_0>\". A name it does not know is refused with the list of real ones.", **{"x-order": 3.2}),
          "keyframes": IMGS("Keyframe pictures", 4, description="1.5 only. Pictures the clip must pass through, in order.", **{"x-order": 3.4}),
          "keyframe_times": P("string", "Keyframe times", description="One time in seconds for each keyframe picture, commas between: 2, 4.5. Inside the clip, a third of a second apart at least.", **{"x-order": 3.5}),
          "video": P("string", "Clip to edit or make longer", format="uri", accept="video", description="An mp4. To edit: up to 8.7 seconds, and the result keeps its length and shape (say what must stay the same). To make longer: 2 to 15 seconds.", **{"x-order": 3.7}),
          "video_job": P("string", "With that clip", enum=["edit", "extend"], description="default edits it. Make it longer adds Seconds (2 to 10) to the end and gives back the whole clip.", **{"x-order": 3.8, "x-labels": {"edit": "edit it", "extend": "make it longer"}}),
          "duration": P("integer", "Seconds", minimum=1, maximum=15, default=8, **{"x-order": 4}),

          "aspect_ratio": P("string", "Aspect ratio", enum=["16:9", "9:16", "1:1", "4:3", "3:4", "3:2", "2:3", "21:9", "5:2"], description="Not used with a first frame (it follows the picture) or a clip.", **{"x-order": 5}),
          "resolution": P("string", "Resolution", enum=["480p", "720p", "1080p"], **{"x-order": 6}),
          "generate_audio": P("boolean", "Sound", default=True, **{"x-order": 7})}}}, xai_video)

def _multipart(fields, files):
    ""
    import uuid
    bd = uuid.uuid4().hex; out = []
    for n, v in fields: out.append(f'--{bd}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode())
    for n, p in files:
        mime, b = file_b64(p)
        out.append(f'--{bd}\r\nContent-Disposition: form-data; name="{n}"; filename="{os.path.basename(p)}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + base64.b64decode(b) + b"\r\n")
    out.append(f"--{bd}--\r\n".encode())
    return b"".join(out), f"multipart/form-data; boundary={bd}"
def openai_image(model, i, say):
    hdr = {"Authorization": f"Bearer {key_for('openai')}"}












    opts = {k: i[k] for k in ("size", "quality", "background", "n", "output_format", "output_compression", "moderation", "complexity", "frame_count", "frame_duration_ms") if i.get(k) not in (None, "") and i[k] != "auto"}
    if (i.get("size_custom") or "").strip(): opts["size"] = i["size_custom"].strip().lower().replace(" ", "").replace("×", "x")
    fmt = opts.get("output_format") or "png"



    if fmt == "svg": opts["svg"] = {"model": (i.get("svg_model") or "").strip() or "gpt-5.4-mini"}; opts["n"] = 1
    if fmt != "gif": opts.pop("frame_count", None); opts.pop("frame_duration_ms", None)
    if fmt not in ("jpeg", "webp"): opts.pop("output_compression", None)
    imgs = _paths(i.get("images")); say("waiting for OpenAI")
    if imgs:
        body, ctype = _multipart([("model", model), ("prompt", i.get("prompt", ""))] + [(k, str(v)) for k, v in opts.items()],
                                 [("image[]", p) for p in imgs] + ([("mask", i["mask"])] if i.get("mask") else []))
        r = http("https://api.openai.com/v1/images/edits", body, {**hdr, "Content-Type": ctype}, "POST")
    else:
        r = http("https://api.openai.com/v1/images/generations", {"model": model, "prompt": i.get("prompt", ""), **opts}, hdr, "POST")

    out = [("picture." + ("jpg" if fmt == "jpeg" else fmt), base64.b64decode(d["b64_json"])) for d in r.get("data") or [] if d.get("b64_json")]
    if not out: raise CloudError("No image came back: " + json.dumps(r)[:300])
    return out
tool({"id": "openai-image", "provider": "openai", "name": "OpenAI · Images", "kind": "image",
      "note": "Text to image, or edit pictures. A mask (transparent where the change goes) repaints only that area. OpenAI has no video API.",

      "models": ["gpt-image-2.5-sunburst", "gpt-image-2.5-flare", "gpt-image-2.6-sunburst", "gpt-image-2.6-flare"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, **{"x-order": 0}),
          "images": IMGS("Pictures to edit", 8, **{"x-order": 1}),
          "mask": IMG("Mask", description="Optional, with pictures to edit. Same size as the first picture.", **{"x-order": 2}),
          "size": P("string", "Size", enum=["auto", "1024x1024", "1536x1024", "1024x1536"], **{"x-order": 3}),
          "quality": P("string", "Quality", enum=["auto", "low", "medium", "high", "xhigh", "max"], **{"x-order": 4}),
          "background": P("string", "Background", enum=["auto", "transparent"], **{"x-order": 5}),

          "n": P("integer", "How many", minimum=1, maximum=4, default=1, description="A drawing (SVG) is one at a time.", **{"x-order": 6}),
          "size_custom": P("string", "A size of your own", description="Optional, it wins over Size. WIDTHxHEIGHT, each a multiple of 16, no side over 3840, between 1:3 and 3:1, and at least 655,360 pixels in all (1024x416 is refused, 1280x528 passes): 1536x864.", **{"x-order": 3.5}),
          "output_format": P("string", "File type", enum=["png", "jpeg", "webp", "svg", "gif"], description="default is PNG. A drawing (SVG) is for new pictures only. An animation (GIF) is the 2.6 models' and uses the two settings below; its frames are laid on one sheet, so keep frames at 512 or leave Size on auto.",
                             **{"x-order": 7, "x-labels": {"png": "PNG", "jpeg": "JPEG (smaller, quicker)", "webp": "WebP", "svg": "a drawing (SVG)", "gif": "an animation (GIF)"}}),
          "svg_model": P("string", "Drawing writer", description="For a drawing (SVG): the OpenAI language model that writes it from the picture. default is gpt-5.4-mini; gpt-5-mini is known to work.", **{"x-order": 7.5}),
          "output_compression": P("integer", "Squeeze", minimum=0, maximum=100, description="JPEG and WebP only: 0 to 100.", **{"x-order": 8}),
          "frame_count": P("integer", "Animation: frames", minimum=2, maximum=16, description="GIF only: 2 to 16; empty is 9. More frames need smaller frames: the sheet they sit on may not pass 3840 on a side.", **{"x-order": 9}),
          "frame_duration_ms": P("integer", "Animation: each frame, in thousandths of a second", minimum=20, maximum=2000, description="GIF only: 20 to 2000; empty is 200.", **{"x-order": 10}),
          "complexity": P("string", "Complexity", enum=["low", "medium", "high"], description="How much the model works the picture. default is high; lower is quicker and changes less.", **{"x-order": 11}),
          "moderation": P("string", "Filtering", enum=["auto", "low"], description="low is OpenAI's less strict setting.", **{"x-order": 12})}}}, openai_image)
TOOLS.append(TOOLS.pop(0))





ELEVEN = "https://api.elevenlabs.io/v1"
def _el_hdr(): return {"xi-api-key": key_for("elevenlabs")}
def eleven_sfx(model, i, say):
    body = {"text": i.get("prompt", ""), "model_id": model, "loop": bool(i.get("loop"))}
    if i.get("seconds") not in (None, ""): body["duration_seconds"] = max(0.5, min(30.0, float(i["seconds"])))
    if i.get("prompt_influence") not in (None, ""): body["prompt_influence"] = max(0.0, min(1.0, float(i["prompt_influence"])))
    say("making the sound…")
    return [("sound.mp3", http(f"{ELEVEN}/sound-generation", body, _el_hdr(), "POST"))]
tool({"id": "eleven-sfx", "provider": "elevenlabs", "name": "ElevenLabs · Sound effects", "kind": "audio",
      "note": "A sound from words: a door slam, rain on a tent, a crowd cheering. Up to 30 seconds; leave the length empty and it picks one.",

      "models": ["eleven_text_to_sound_v3", "eleven_text_to_sound_v2"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, description="What it sounds like.", **{"x-order": 0}),
          "seconds": P("number", "Seconds", minimum=0.5, maximum=30, description="Optional, 0.5–30.", **{"x-order": 1}),
          "prompt_influence": P("number", "Follow the words", minimum=0, maximum=1, default=0.3, description="Higher follows the prompt more closely.", **{"x-order": 2}),
          "loop": P("boolean", "Seamless loop", default=False, **{"x-order": 3})}}}, eleven_sfx)
def eleven_music(model, i, say):
    body = {"prompt": i.get("prompt", ""), "model_id": model, "force_instrumental": bool(i.get("instrumental"))}

    if i.get("seconds") not in (None, ""): body["music_length_ms"] = int(max(3, min(300, float(i["seconds"]))) * 1000)
    say("composing…")
    return [("music.mp3", http(f"{ELEVEN}/music", body, _el_hdr(), "POST", timeout=900))]
tool({"id": "eleven-music", "provider": "elevenlabs", "name": "ElevenLabs · Music", "kind": "audio",

      "note": "A song or a score from a prompt: style, instruments, mood, tempo, and lyrics if you want vocals. 3 seconds to 5 minutes. music_v1 leaves on 31 Jan 2027.",
      "models": ["music_v2_5", "music_v2", "music_v1"],
      "schema": {"required": ["prompt"], "properties": {
          "prompt": dict(PROMPT, description="Style, instruments, mood, tempo; lyrics for vocals.", **{"x-order": 0}),
          "seconds": P("number", "Seconds", minimum=3, maximum=300, description="Optional, up to 300; it picks a length from the prompt.", **{"x-order": 1}),
          "instrumental": P("boolean", "Instrumental only", default=False, **{"x-order": 2})}}}, eleven_music)
def eleven_tts(model, i, say):
    vid = (i.get("voice_id") or "JBFqnCBsd6RMkjVDRZzb").strip()
    say("speaking…")



    body = {"text": i.get("text", ""), "model_id": model}
    dials = {}
    for k, lo, hi in (("stability", 0.0, 1.0), ("similarity_boost", 0.0, 1.0), ("style", 0.0, 1.0), ("speed", 0.7, 1.2)):
        if i.get(k) not in (None, ""): dials[k] = max(lo, min(hi, float(i[k])))
    if dials: body["voice_settings"] = dials
    return [("speech.mp3", http(f"{ELEVEN}/text-to-speech/{vid}", body, _el_hdr(), "POST"))]
tool({"id": "eleven-tts", "provider": "elevenlabs", "name": "ElevenLabs · Speech", "kind": "audio",


      "note": "Your text in an ElevenLabs voice. The voice ID is on each voice's page in your ElevenLabs Voice Library. With v3 and v4, feelings and sounds go in the text in square brackets: [whispers] [laughs] [sighs] [sad]. v2 is the steadiest for long reads.",
      "models": ["eleven_multilingual_v2", "eleven_v4", "eleven_v3", "eleven_flash_v2_5", "eleven_turbo_v2_5"],
      "schema": {"required": ["text"], "properties": {
          "text": P("string", "Text", format="textarea", **{"x-order": 0}),
          "voice_id": P("string", "Voice ID", default="JBFqnCBsd6RMkjVDRZzb", description="From your ElevenLabs Voice Library.", **{"x-order": 1}),
          "stability": P("number", "Stability", minimum=0, maximum=1, description="0 to 1. Lower is more feeling and more surprise; higher is steadier. Empty keeps the voice's own (0.5).", **{"x-order": 2}),
          "similarity_boost": P("number", "Similarity", minimum=0, maximum=1, description="0 to 1. How closely it keeps to the original voice. Empty keeps the voice's own (0.75).", **{"x-order": 3}),
          "style": P("number", "Style", minimum=0, maximum=1, description="0 to 1. Pushes the speaker's own manner; above 0 is slower to make. Empty keeps the voice's own (0).", **{"x-order": 4}),
          "speed": P("number", "Speed", minimum=0.7, maximum=1.2, description="0.7 slow to 1.2 fast. Empty is 1. ElevenLabs' pages disagree on whether v3 takes this.", **{"x-order": 5})}}}, eleven_tts)
def openai_tts(model, i, say):
    body = {"model": model, "input": i.get("text", ""), "voice": i.get("voice") or "coral", "response_format": "mp3"}
    if i.get("instructions") and model != "tts-1" and model != "tts-1-hd": body["instructions"] = i["instructions"]
    say("speaking…")
    return [("speech.mp3", http("https://api.openai.com/v1/audio/speech", body, {"Authorization": f"Bearer {key_for('openai')}"}, "POST"))]
tool({"id": "openai-tts", "provider": "openai", "name": "OpenAI · Speech", "kind": "audio",
      "note": "Your text read aloud. With gpt-4o-mini-tts, say how: an accent, a mood, a pace, a whisper.",
      "models": ["gpt-4o-mini-tts", "tts-1-hd", "tts-1"],
      "schema": {"required": ["text"], "properties": {
          "text": P("string", "Text", format="textarea", **{"x-order": 0}),
          "voice": P("string", "Voice", default="coral", description="e.g. alloy, coral, sage, verse.", **{"x-order": 1}),
          "instructions": P("string", "How to say it", description="e.g. warm and slow, like a bedtime story.", **{"x-order": 2})}}}, openai_tts)
