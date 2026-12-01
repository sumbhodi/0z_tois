























import json, os, re, shutil, subprocess, sys, threading, time, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LEO_LIB') or os.path.expanduser('~/Library/Application Support/0z Leonardo beta')
OUT_ROOT = lambda: os.path.join(LIB, 'generated', 'grip')
LOG = lambda: os.path.join(OUT_ROOT(), 'runs.jsonl')
SEED = os.path.join(HERE, 'grip-seed.jsonl')
FF = shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg'
FP = shutil.which('ffprobe') or '/opt/homebrew/bin/ffprobe'
SHARP = os.path.expanduser('~/Local/sharp')
HOOKS = {}


REQ = object()
def _home_ok(p):
    p = os.path.realpath(os.path.expanduser(str(p or '')))
    return p if (p.startswith(os.path.expanduser('~') + os.sep) or p.startswith('/Volumes/')) else None
def _t_file(v):
    p = _home_ok(v)
    if not p or not os.path.isfile(p): raise ValueError(f'no such file (under your home or a drive): {v}')
    return p
def _t_files(v):
    if isinstance(v, str): v = [v]
    if not isinstance(v, list) or not v: raise ValueError('a list of files')
    return [_t_file(x) for x in v]
def _t_sec(v):
    x = float(v)
    if x < 0: raise ValueError('seconds are 0 or more')
    return x
def _t_num(v): return float(v)
def _t_int(v): return int(round(float(v)))
def _t_bool(v): return v if isinstance(v, bool) else str(v).lower() in ('1', 'true', 'yes', 'on')
def _t_spans(v):
    if isinstance(v, str): v = json.loads(v)
    out = []
    for s in v or []:
        a, b = float(s[0]), float(s[1])
        if b > a >= 0: out.append([a, b])
    return out
def _t_times(v):
    if isinstance(v, str): v = [x for x in re.split(r'[\s,]+', v) if x]
    return sorted(float(x) for x in (v or []))
def _t_box(v):
    if isinstance(v, str): v = [float(x) for x in re.split(r'[\s,]+', v.strip()) if x]
    if isinstance(v, dict): v = [v.get(k) for k in ('x', 'y', 'w', 'h')]
    v = [float(x) for x in v]
    if len(v) != 4 or v[2] <= 0 or v[3] <= 0: raise ValueError('a box is x, y, w, h (fractions of the frame, 0 to 1)')
    return v
def _t_color(v):
    s = str(v).strip().lstrip('#')
    if not re.fullmatch(r'[0-9a-fA-F]{6}', s): raise ValueError('a colour is #rrggbb')
    return '#' + s.lower()
TYPES = {'file': _t_file, 'files': _t_files, 'sec': _t_sec, 'num': _t_num, 'int': _t_int, 'bool': _t_bool, 'str': str,
         'spans': _t_spans, 'times': _t_times, 'box': _t_box, 'color': _t_color}

RECIPES = {}
def recipe(verb, *, label, icon, klass, blurb, params, row=None, ai=False, kind='utility'):
    ""
    def wrap(fn):
        RECIPES[verb] = dict(verb=verb, label=label, icon=icon, klass=klass, blurb=blurb, params=params, row=row, ai=ai, kind=kind, fn=fn)
        return fn
    return wrap

def check(verb, raw):
    ""
    r = RECIPES.get(verb)
    if not r: raise ValueError(f'no recipe named {verb!r}. The recipes: ' + ' · '.join(RECIPES))
    raw = raw if isinstance(raw, dict) else {}
    extra = [k for k in raw if k not in r['params'] and not k.startswith('_')]
    if extra: raise ValueError(f'{verb} takes no {", ".join(extra)}. It takes: {", ".join(r["params"])}')
    out = {}
    for k, spec in r['params'].items():
        typ, dflt = spec[0], spec[1]; choices = spec[3] if len(spec) > 3 else None
        v = raw.get(k)
        if v in (None, '') or (isinstance(v, list) and not v and typ not in ('spans', 'times')):
            if dflt is REQ: raise ValueError(f'{verb} needs {k}: {spec[2]}')
            out[k] = dflt; continue
        try: v = TYPES[typ](v)
        except Exception as e: raise ValueError(f'{verb}: {k} — {e}')
        if choices and v not in choices: raise ValueError(f'{verb}: {k} is one of {", ".join(map(str, choices))}')
        out[k] = v
    return verb, out


def probe(path):
    r = subprocess.run([FP, '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,avg_frame_rate,r_frame_rate',
                        '-of', 'json', path], capture_output=True, text=True, timeout=60)
    j = json.loads(r.stdout or '{}'); st = j.get('streams', [])
    v = next((s for s in st if s.get('codec_type') == 'video' and s.get('width')), None)
    def rate(t):
        try: n, d = str(t or '0/1').split('/'); return float(n) / float(d) if float(d) else 0.0
        except Exception: return 0.0
    fps = (rate(v.get('avg_frame_rate')) or rate(v.get('r_frame_rate'))) if v else 0.0
    if fps > 240 or fps <= 0: fps = 30.0 if v else 0.0
    return {'duration': float((j.get('format') or {}).get('duration') or 0), 'video': bool(v), 'audio': any(s.get('codec_type') == 'audio' for s in st),
            'width': (v or {}).get('width') or 0, 'height': (v or {}).get('height') or 0, 'fps': round(fps, 3)}

class Ctx:
    def __init__(self, verb, ai):
        self.verb, self.ai, self.made = verb, ai, []
    def out(self, stem, ext):
        ""
        d = os.path.join(OUT_ROOT(), self.verb); os.makedirs(d, exist_ok=True)
        stem = re.sub(r'[^\w .,()+-]+', '-', stem).strip(' -')[:70] or self.verb
        if self.ai and not stem.endswith('-AI'): stem += '-AI'
        p = os.path.join(d, f'{stem}.{ext}'); k = 0
        while os.path.exists(p): k += 1; p = os.path.join(d, f'{stem}-{k}.{ext}')
        return p
    def ff(self, args, timeout=7200):
        r = subprocess.run([FF, '-y', '-hide_banner', '-loglevel', 'error'] + [str(a) for a in args], capture_output=True, text=True, timeout=timeout)
        if r.returncode: raise RuntimeError('ffmpeg: ' + (r.stderr or '').strip().splitlines()[-1:][0] if (r.stderr or '').strip() else 'ffmpeg failed')
        return r
def stem_of(p): return os.path.splitext(os.path.basename(p))[0]
AV = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']



@recipe('contact_sheet', label='contact sheet', icon='🎞', klass='write', row=1,
        blurb='a frame every N seconds over a stretch of a video, the time printed under each, on one JPG',
        params={'path': ('file', REQ, 'the video'), 'a': ('sec', 0.0, 'from (seconds)'), 'b': ('sec', None, 'to (seconds; default the end)'),
                'step': ('sec', 5.0, 'seconds between frames'), 'cols': ('int', 4, 'columns'), 'w': ('int', 360, 'width of each frame')})
def contact_sheet(P, c):

    import io
    from PIL import Image, ImageDraw, ImageFont
    info = probe(P['path'])
    if not info['video']: raise ValueError('that file has no picture')
    d = info['duration']; a = min(P['a'], d); b = min(P['b'] if P['b'] is not None else d, d)
    if b <= a: a, b = 0.0, d
    step = max(0.04, P['step']); times = []; t = a
    while t < b and len(times) < 64: times.append(round(t, 2)); t += step
    w = max(120, min(960, P['w'])); cols = max(1, min(12, P['cols'])); frames = []
    for t in times:
        r = subprocess.run([FF, '-v', 'error', '-ss', f'{t:.3f}', '-i', P['path'], '-frames:v', '1', '-vf', f'scale={w}:-2', '-f', 'image2pipe',
                            '-vcodec', 'mjpeg', '-q:v', '4', '-'], capture_output=True, timeout=60)
        if r.stdout: frames.append((Image.open(io.BytesIO(r.stdout)).convert('RGB'), t))
    if not frames: raise RuntimeError('no frames came out')
    fw, fh = frames[0][0].size; lab = max(18, fw // 14); pad = 6; rows = (len(frames) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (fw + pad) + pad, rows * (fh + lab + pad) + pad), (16, 14, 22))
    try: font = ImageFont.load_default(size=int(lab * 0.75))
    except Exception: font = ImageFont.load_default()
    dr = ImageDraw.Draw(sheet)
    for k, (im, t) in enumerate(frames):
        x = pad + (k % cols) * (fw + pad); y = pad + (k // cols) * (fh + lab + pad)
        sheet.paste(im.resize((fw, fh)), (x, y)); m, s = divmod(t, 60)
        dr.text((x + 4, y + fh + 2), f'{k + 1} · {int(m)}:{s:05.2f}', fill=(235, 200, 120), font=font)
    out = c.out(f'{stem_of(P["path"])} sheet {a:.0f}-{b:.0f}s every {step:g}s', 'jpg'); sheet.save(out, quality=88)
    return {'out': out, 'data': {'times': [t for _, t in frames]}}

@recipe('stitch', label='stitch', icon='🧵', klass='write', row=2,
        blurb='join clips end to end into one MP4, re-encoded to one size and fps so mixed 24/25/30 fps clips do not scramble',
        params={'paths': ('files', REQ, 'the clips, in order'), 'fps': ('num', 0, 'frames per second (0 = the first clip\'s)'),
                'name': ('str', '', 'a name for the result (optional)')})
def stitch(P, c):
    infos = [probe(p) for p in P['paths']]
    v0 = next((i for i in infos if i['video']), None)
    if not v0: raise ValueError('none of these has a picture')
    W, H = v0['width'] // 2 * 2, v0['height'] // 2 * 2; F = P['fps'] or v0['fps'] or 30
    args, fl, n = [], [], len(P['paths'])
    for p in P['paths']: args += ['-i', p]
    for k, i in enumerate(infos):
        if not i['audio']: args += ['-f', 'lavfi', '-t', f'{i["duration"]:.3f}', '-i', 'anullsrc=r=48000:cl=stereo']
    extra = n
    for k, i in enumerate(infos):
        fl.append(f'[{k}:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps={F},format=yuv420p[v{k}]')
        if i['audio']: fl.append(f'[{k}:a]aresample=48000,aformat=channel_layouts=stereo[a{k}]')
        else: fl.append(f'[{extra}:a]aresample=48000[a{k}]'); extra += 1
    fl.append(''.join(f'[v{k}][a{k}]' for k in range(n)) + f'concat=n={n}:v=1:a=1[v][a]')
    out = c.out(P['name'] or f'{stem_of(P["paths"][0])} + {n - 1} stitched', 'mp4')
    c.ff(args + ['-filter_complex', ';'.join(fl), '-map', '[v]', '-map', '[a]'] + AV + [out])
    return {'out': out}

@recipe('side_by_side', label='side by side', icon='◫', klass='write', row=3,
        blurb='two or three takes playing side by side, cut to the shortest, with one of their sounds',
        params={'paths': ('files', REQ, '2 or 3 clips'), 'sound': ('int', 1, 'whose sound: 1, 2 or 3 (0 = silent)'), 'h': ('int', 540, 'height of each')})
def side_by_side(P, c):
    ps = P['paths']
    if not 2 <= len(ps) <= 3: raise ValueError('side_by_side takes 2 or 3 clips')
    infos = [probe(p) for p in ps]; F = infos[0]['fps'] or 30; H = max(120, P['h']) // 2 * 2
    args = sum((['-i', p] for p in ps), [])
    fl = [f'[{k}:v]scale=-2:{H},setsar=1,fps={F}[v{k}]' for k in range(len(ps))]
    fl.append(''.join(f'[v{k}]' for k in range(len(ps))) + f'hstack=inputs={len(ps)}:shortest=1[v]')
    s = P['sound'] - 1; amap = []
    if 0 <= s < len(ps) and infos[s]['audio']: amap = ['-map', f'{s}:a']
    out = c.out(' vs '.join(stem_of(p)[:24] for p in ps), 'mp4')
    c.ff(args + ['-filter_complex', ';'.join(fl), '-map', '[v]'] + amap + ['-shortest'] + AV + [out])
    return {'out': out}

@recipe('sharpen', label='sharpen', icon='✨', klass='write', row=13, ai=True,
        blurb="Apple's on-Mac super-resolution: standard (x4) · crisp (x2 then x4, down to 2K) · x2 · x4. Its output is marked -AI",
        params={'path': ('file', REQ, 'the clip'), 'preset': ('str', 'standard', 'standard · crisp · x2 · x4', ['standard', 'crisp', 'x2', 'x4'])})
def sharpen(P, c):
    out = c.out(f'{stem_of(P["path"])} sharp {P["preset"]}', 'mp4')
    if P['preset'] in ('standard', 'crisp'): cmd = ['zsh', os.path.join(SHARP, 'polish.sh'), P['preset'], P['path'], out]
    else: cmd = [os.path.join(SHARP, 'apple'), P['preset'], P['path'], out]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=7200)
    if r.returncode or not os.path.isfile(out): raise RuntimeError(((r.stdout or '') + (r.stderr or '')).strip()[-300:] or 'the sharpener made nothing')
    return {'out': out, 'note': (r.stdout or '').strip().splitlines()[-1:][0] if (r.stdout or '').strip() else ''}

@recipe('shutter_blur', label='shutter blur', icon='💨', klass='write', row=14,
        blurb='motion blur like a slower shutter: in-betweens to 100 fps, blend 4, back to 25 (his first try read as the wrong direction)',
        params={'path': ('file', REQ, 'the clip'), 'blend': ('int', 4, 'frames blended'), 'fps': ('num', 25, 'frames per second out')})
def shutter_blur(P, c):
    out = c.out(f'{stem_of(P["path"])} shutter {P["blend"]}', 'mp4')
    c.ff(['-i', P['path'], '-vf', f'minterpolate=fps=100:mi_mode=mci,tmix=frames={max(2, P["blend"])},fps={P["fps"]}'] + AV + [out])
    return {'out': out}

@recipe('word_times', label='word times', icon='📝', klass='write', row=19,
        blurb="every spoken word with its start and end, on this Mac (Leonardo's own ear, free): words.json + transcript.txt",
        params={'path': ('file', REQ, 'the clip or sound')})
def word_times(P, c):
    if 'transcribe' in HOOKS: r = HOOKS['transcribe'](P['path'], 'local', '')
    else:
        import urllib.request
        req = urllib.request.Request('http://127.0.0.1:7970/media/transcribe', data=json.dumps({'path': P['path'], 'ear': 'local'}).encode(),
                                     headers={'content-type': 'application/json'})
        r = json.loads(urllib.request.urlopen(req, timeout=3600).read())
    if r.get('error'): raise RuntimeError(r['error'])
    return {'out': r['words_json'], 'data': {'words': r.get('words'), 'ear': r.get('ear')}, 'note': (r.get('text') or '')[:160]}

@recipe('phone_copy', label='phone copy', icon='📱', klass='write', row=20,
        blurb='a small copy (30 MB or less by default) so it reaches his phone',
        params={'path': ('file', REQ, 'the clip'), 'mb': ('num', 30, 'the most it may weigh, in MB'), 'h': ('int', 720, 'height')})
def phone_copy(P, c):
    info = probe(P['path']); d = max(0.5, info['duration'])
    out = c.out(f'{stem_of(P["path"])} phone', 'mp4'); k = 0.92
    for _ in range(3):
        vbit = max(200, int(P['mb'] * 8 * 1024 * k / d) - 128)
        c.ff(['-i', P['path'], '-vf', f'scale=-2:{min(P["h"], info["height"] or P["h"]) // 2 * 2}', '-c:v', 'libx264', '-preset', 'medium',
              '-b:v', f'{vbit}k', '-maxrate', f'{int(vbit * 1.3)}k', '-bufsize', f'{vbit * 2}k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
              '-movflags', '+faststart', out])
        if os.path.getsize(out) <= P['mb'] * 1024 * 1024: break
        k *= 0.8
    return {'out': out, 'note': f'{os.path.getsize(out) / 1048576:.1f} MB'}

@recipe('find_frozen_silent', label='find frozen + silent', icon='🧊', klass='read', row=6,
        blurb='the stretches where the picture is frozen AND nothing is said (freezedetect ∩ silencedetect). Makes no file: a list of [start, end]',
        params={'path': ('file', REQ, 'the video'), 'min': ('sec', 0.5, 'the shortest stretch that counts'),
                'noise': ('num', -50, 'picture: dB of change still called frozen'), 'quiet': ('num', -35, 'sound: dB still called silent')})
def find_frozen_silent(P, c):

    info = probe(P['path'])
    if not info['video']: raise ValueError('that file has no picture')
    def spans(args, key_s, key_e):
        r = subprocess.run([FF, '-hide_banner', '-nostats', '-i', P['path']] + args + ['-f', 'null', '-'], capture_output=True, text=True, timeout=3600)
        out, st = [], None
        for line in (r.stderr or '').splitlines():
            m = re.search(key_s + r'\s*:\s*([\d.]+)', line)
            if m: st = float(m.group(1)); continue
            m = re.search(key_e + r'\s*:\s*([\d.]+)', line)
            if m and st is not None: out.append([st, float(m.group(1))]); st = None
        if st is not None: out.append([st, info['duration']])
        return out
    fz = spans(['-an', '-vf', f'scale=320:-2,freezedetect=n={P["noise"]:g}dB:d={P["min"]:g}'], 'freeze_start', 'freeze_end')
    if info['audio']: sl = spans(['-vn', '-af', f'silencedetect=noise={P["quiet"]:g}dB:d={P["min"]:g}'], 'silence_start', 'silence_end')
    else: sl = [[0.0, info['duration']]]
    both = []
    for a, b in fz:
        for x, y in sl:
            lo, hi = max(a, x), min(b, y)
            if hi - lo >= P['min']: both.append([round(lo, 3), round(hi, 3)])
    return {'out': None, 'data': {'spans': both, 'frozen': len(fz), 'silent': len(sl)},
            'note': f'{len(both)} frozen+silent stretch(es), {sum(b - a for a, b in both):.1f} s in all'}



def readback(path):
    ""
    if not path: return None
    if not os.path.isfile(path): return {'path': path, 'exists': False}
    rb = {'path': path, 'exists': True, 'mb': round(os.path.getsize(path) / 1048576, 2)}
    ext = path.lower().rsplit('.', 1)[-1]
    if ext in ('mp4', 'mov', 'm4v', 'webm', 'wav', 'm4a', 'mp3'):
        i = probe(path); rb.update(duration=round(i['duration'], 3), width=i['width'], height=i['height'], fps=i['fps'], sound=i['audio'])
    td = os.path.join(OUT_ROOT(), '.thumbs'); os.makedirs(td, exist_ok=True)
    th = os.path.join(td, re.sub(r'[^\w.-]+', '-', os.path.splitext(os.path.relpath(path, OUT_ROOT()) if path.startswith(OUT_ROOT()) else os.path.basename(path))[0]) + '.jpg')
    if ext in ('mp4', 'mov', 'm4v', 'webm', 'jpg', 'jpeg', 'png', 'webp'):
        at = ['-ss', f'{min(1.0, rb.get("duration", 0) * 0.1):.2f}'] if rb.get('duration') else []
        subprocess.run([FF, '-y', '-v', 'error'] + at + ['-i', path, '-frames:v', '1', '-vf', 'scale=320:-2', th], capture_output=True, timeout=60)
        if os.path.isfile(th): rb['thumb'] = th
    return rb

def short(v):
    home = os.path.expanduser('~')
    if isinstance(v, str): return '~' + v[len(home):] if v.startswith(home + os.sep) else v
    if isinstance(v, list): return [short(x) for x in v]
    if isinstance(v, dict): return {k: short(x) for k, x in v.items()}
    return v
def log_line(row):
    os.makedirs(OUT_ROOT(), exist_ok=True)
    with open(LOG(), 'a', encoding='utf-8') as f: f.write(json.dumps(row, ensure_ascii=False) + '\n')
def log_read(n=50):
    seed = [json.loads(l) for l in open(SEED, encoding='utf-8') if l.strip()] if os.path.isfile(SEED) else []
    runs = [json.loads(l) for l in open(LOG(), encoding='utf-8') if l.strip()] if os.path.isfile(LOG()) else []
    return {'seed': seed, 'runs': runs[-int(n):], 'count': len(runs), 'log': LOG()}

def run(verb, params, by='hand'):
    ""
    t0 = time.time(); when = time.strftime('%Y-%m-%dT%H:%M:%S')
    try: verb, P = check(verb, params)
    except Exception as e:
        log_line({'t': when, 'verb': verb, 'in': short(params), 'ok': False, 'error': str(e), 'secs': 0, 'by': by}); return {'ok': False, 'verb': verb, 'error': str(e)}
    R = RECIPES[verb]; c = Ctx(verb, R['ai'])
    try:
        res = R['fn'](P, c) or {}
        rb = readback(res.get('out'))
        if res.get('out') and not (rb and rb.get('exists')): raise RuntimeError('the recipe said it made ' + str(res.get('out')) + ' and it is not there')
        out = {'ok': True, 'verb': verb, 'out': res.get('out'), 'readback': rb, 'data': res.get('data'), 'note': res.get('note', ''), 'secs': round(time.time() - t0, 2)}
    except Exception as e:
        out = {'ok': False, 'verb': verb, 'error': str(e), 'secs': round(time.time() - t0, 2)}
    log_line({'t': when, 'verb': verb, 'in': short(P), 'out': short(out.get('out')), 'secs': out['secs'], 'ok': out['ok'], 'by': by,
              **({'error': out['error']} if not out['ok'] else {'note': out.get('note') or ''}), **({'ai': True} if R['ai'] else {})})
    return out

JOBS = {}; _ONE = threading.Lock()
def run_async(verb, params, by='hand'):
    try: check(verb, params)
    except Exception as e: return {'ok': False, 'error': str(e)}
    jid = time.strftime('%H%M%S-') + uuid.uuid4().hex[:6]; JOBS[jid] = {'id': jid, 'verb': verb, 'state': 'queued', 'by': by, 't': time.time()}
    def go():
        with _ONE:
            JOBS[jid]['state'] = 'running'; JOBS[jid]['started'] = time.time()
            r = run(verb, params, by); JOBS[jid].update(r, state='done' if r.get('ok') else 'error')
    threading.Thread(target=go, daemon=True).start()
    return {'ok': True, 'id': jid, 'state': 'queued'}
def status(jid=''):
    if jid: return JOBS.get(jid) or {'error': 'no such job: ' + jid}
    return {'jobs': sorted(JOBS.values(), key=lambda j: j['t'])[-20:]}

def listing():
    ""
    def p(k, s): return {'name': k, 'type': s[0], 'required': s[1] is REQ, 'default': None if s[1] is REQ else s[1], 'help': s[2], **({'choices': s[3]} if len(s) > 3 else {})}
    return {'recipes': [{'verb': r['verb'], 'label': r['label'], 'icon': r['icon'], 'klass': r['klass'], 'blurb': r['blurb'], 'kind': r['kind'],
                         'ai': r['ai'], 'row': r['row'], 'params': [p(k, s) for k, s in r['params'].items()]} for r in RECIPES.values()]}

def beans():
    ""
    L = listing()['recipes']
    def clue(r):
        ex = {'tool': 'grip_' + r['verb']}
        for p in r['params']:
            if p['required']: ex[p['name']] = {'file': '/Users/…/take.mp4', 'files': ['/Users/…/a.mp4', '/Users/…/b.mp4']}.get(p['type'], p['default'] if p['default'] is not None else '…')
        lines = [r['blurb'] + '.', 'template: ' + json.dumps(ex, ensure_ascii=False)]
        lines += [f"- \"{p['name']}\": {'required' if p['required'] else 'optional'} ({p['type']}{', one of ' + ' · '.join(map(str, p['choices'])) if p.get('choices') else ''}): {p['help']}" + ('' if p['required'] or p['default'] is None else f" (default {p['default']})") for p in r['params']]
        lines += ['- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.']
        if r['ai']: lines += ['- its output is made by a model and its name ends -AI.']
        return '\n'.join(lines)
    beans_js = []
    for r in L:
        need = ', '.join(p['name'] for p in r['params'] if p['required'])
        beans_js.append(f"  MT({{ id: {json.dumps('grip_' + r['verb'])}, card: 'tree', klass: {json.dumps(r['klass'])}, readback: back({json.dumps(r['verb'])}),{' need: ' + json.dumps('required: ' + need) + ',' if need else ''}\n"
                        f"    blurb: {json.dumps(r['icon'] + ' ' + r['blurb'], ensure_ascii=False)},\n    clue: {json.dumps(clue(r), ensure_ascii=False)},\n"
                        f"    strike: call => grip({json.dumps(r['verb'])}, {json.dumps([p['name'] for p in r['params']])}, call) }})")
    return ("// leo-grip.gen.js — GENERATED by 0z-leo/engine/grip.py (`python3 engine/grip.py beans <this file>`). Do not edit by hand: edit a recipe in\n"
            "//   grip.py and run it again. 0z's Leonardo's grip (1 Dec 2026, his: \"give hil buttons and leo a grip to call tools\"): one makeTool bean per\n"
            "//   recipe, card 'tree' (Leonardo alone navigates there; leo-tools.js is the same road). Each strike posts /grip/run to 0z Leonardo's own server\n"
            "//   (:7970; a seat's :8970), waits on /grip/status, and answers with what the server READ BACK off the file it made. Local, free, nothing outbound.\n"
            ";(function () {\n  'use strict'\n"
            "  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null\n"
            "  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app')); return c.invoke(cmd, args || {}) }\n"
            "  const HEARTH = () => 'http://127.0.0.1:' + (window.ozSeat ? 8970 : 7970)\n"
            "  const sleep = ms => new Promise(r => setTimeout(r, ms))\n"
            "  const home = p => String(p || '').replace(/^\\/Users\\/[^/]+/, '~')\n"
            "  async function grip (verb, names, call) {\n"
            "    const params = {}; for (const k of names) if (call && call[k] != null && call[k] !== '') params[k] = call[k]\n"
            "    let j; try { j = JSON.parse(await inv('fetch_post', { url: HEARTH() + '/grip/run', body: JSON.stringify({ verb, params, by: 'leonardo' }) })) }\n"
            "    catch (e) { return 'grip_' + verb + ': 0z Leonardo did not answer (' + ((e && e.message) || e) + '). Nothing ran. The human opens 0z Leonardo.' }\n"
            "    if (!j.ok) return 'grip_' + verb + ': ' + j.error + '. Nothing ran: fix the call.'\n"
            "    for (let i = 0; i < 7200; i++) {\n"
            "      await sleep(1000)\n"
            "      let s; try { s = JSON.parse(await inv('fetch_page', { url: HEARTH() + '/grip/status?id=' + encodeURIComponent(j.id) })) } catch (_) { continue }\n"
            "      if (s.state === 'queued' || s.state === 'running') continue\n"
            "      if (s.state !== 'done') return '✗ grip_' + verb + ': ' + (s.error || 'it failed') + '. Nothing was made.'\n"
            "      const rb = s.readback\n"
            "      const made = rb && rb.exists ? home(rb.path) + ' (' + [rb.duration != null ? rb.duration + ' s' : '', rb.width ? rb.width + 'x' + rb.height : '', rb.mb + ' MB'].filter(Boolean).join(' · ') + ')' : 'no file (a reading)'\n"
            "      return '✓ grip_' + verb + ' · ' + s.secs + ' s · ' + made + (s.data ? ' · ' + JSON.stringify(s.data).slice(0, 1500) : '') + (s.note ? ' · ' + s.note : '')\n"
            "    }\n    return 'grip_' + verb + ': still running after two hours; it is in the log (generated/grip/runs.jsonl)'\n  }\n"
            "  const back = verb => () => 'grip: what was made is in 0z Leonardo\\'s library, generated/grip/' + verb + '/; every run is a line in generated/grip/runs.jsonl'\n"
            "  const MT = window.makeTool; if (!MT) return\n" + '\n'.join(beans_js) + "\n})()\n")

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help', 'help'):
        print('grip.py list · run <verb> \'<json params>\' [--by who] · log [n] · beans'); sys.exit(0)
    if a[0] == 'list': print(json.dumps(listing(), indent=1))
    elif a[0] == 'run':
        by = a[a.index('--by') + 1] if '--by' in a else 'main'
        r = run(a[1], json.loads(a[2]) if len(a) > 2 and not a[2].startswith('--') else {}, by); print(json.dumps(r, indent=1)); sys.exit(0 if r.get('ok') else 1)
    elif a[0] == 'beans':
        js = beans()
        if len(a) > 1: open(a[1], 'w', encoding='utf-8').write(js); print(f'{len(RECIPES)} beans → {a[1]}')
        else: print(js)
    elif a[0] == 'log': print(json.dumps(log_read(int(a[1]) if len(a) > 1 else 50), indent=1, ensure_ascii=False))
    else: print('unknown: ' + a[0]); sys.exit(2)
