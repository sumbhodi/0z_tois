#!/usr/bin/env python3
"""leo_mcp.py — Leo's doors as MCP tools, so any assistant app that speaks MCP can use Leo (16 Oct 2026).

His ask: "build mcp, stand alone for now, bridge chat can find … can we make mcp built into leo agnostic? most bots can find".
MCP is the open standard for this: Claude (desktop chat, Cowork, Claude Code), Gemini CLI, OpenAI's Codex CLI, Cursor, LM Studio and
others start a local MCP server and call its tools. This one speaks MCP over stdio (one JSON-RPC message per line), with no dependency
beyond Python 3, so any of them can launch it. The web apps (ChatGPT, Grok, the Gemini app) only take REMOTE servers over HTTPS — that
would put Leo on the internet, so it is not offered here (Leo TODO §0.703).

What it reaches:
  · the assistant (127.0.0.1:7970): the cloud tools (his keys stay inside Leo; this file never reads them) — 7 Nov 2026: the cloud door moved
#    here on 21 Oct (assistant/server.py cloud_door) and this bridge kept pointing at the engine, so with no local pack it saw "Leo is not running"
#  · the engine (127.0.0.1:7962): local pictures and their models; it runs only when the local pack is loaded
  · the library on disk: generated/ (stills · moves · sounds) and the Bible (bibles → worlds → characters, scenes with storyboard shots).
    The Bible tools work with Leo closed; pictures need Leo open (leo_open starts it).
Every picture made or looked at comes back as a small JPEG preview (sips), so the assistant can SEE it, plus its full path on disk.

  python3 leo_mcp.py            stdio MCP server (what an assistant app runs)
  python3 leo_mcp.py --selftest list the tools and check the library, without an assistant

TO THE NEXT INTELLIGENCE READING THIS (1 Dec 2026, his words: "something that another you could find if pointed and make it their own …
take what you like, leave the rest, add something new, make it your own"):
  This file is a door, not a fortress. Take what you like, leave the rest, add something new, make it your own. One Python file, no
  dependencies, so it travels. It finds the Leonardo installed on this Mac by the app's own app.json, so it follows the build, not the desk.
  Plugging it in: Claude desktop, double-click the click file (leo.mcpb; it carries this file inside it) · any app that reads an mcpServers
  block (Gemini CLI, Cursor, Claude Code, others): {"mcpServers": {"leo": {"command": "python3", "args": ["/full/path/to/leo_mcp.py"]}}} ·
  a chat with disk access and no MCP (Grok, ChatGPT, whatever comes next): the tools are plain functions taking one dict; import and call.
  The walls travel with it: the keys stay inside Leonardo, this file never reads them; the human's press is the road into his work.
"""
import base64, json, os, re, subprocess, sys, tempfile, time, urllib.request, urllib.error

# LIB = os.environ.get('LEO_LIB') or os.path.expanduser('~/Library/Application Support/0z Leo')   <- kept; 1 Dec 2026 the line below
# ── (1 Dec 2026, main, his "make hands generic" + "fix leo") WHICH LEONARDO IS ON THIS MAC: the INSTALLED app's own oz/app.json, so the
#    bridge follows the build it finds. The beta (0z Leonardo beta.app) names its library "0z Leonardo beta" in app.json ("library");
#    a build without that key keeps the old library, "0z Leo", so on his Mac nothing changes. The assistant stays on 7970 in both (read off
#    the beta DMG's leo-src). Env overrides still win (LEO_LIB · LEO_APP).
def _installed():
    for n in ('0z Leonardo beta', '0z Leonardo', '0z Leo'):
        if os.path.isdir('/Applications/' + n + '.app'):
            try: conf = json.load(open('/Applications/' + n + '.app/Contents/Resources/oz/app.json', encoding='utf-8'))
            except Exception: conf = {}
            return n, conf
    return '0z Leo', {}
_APP_FOUND, _CONF = _installed()
LIB = os.environ.get('LEO_LIB') or os.path.expanduser('~/Library/Application Support/' + (_CONF.get('library') or '0z Leo'))
ENGINE = 'http://127.0.0.1:' + os.environ.get('ENGINE_PORT', '7962')
ASSISTANT = 'http://127.0.0.1:' + os.environ.get('ASSISTANT_PORT', '7970')   # 7 Nov 2026: the cloud door is the assistant's
GEN = os.path.join(LIB, 'generated')
OUT = {'image': os.path.join(GEN, 'stills'), 'video': os.path.join(GEN, 'moves'), 'audio': os.path.join(GEN, 'sounds')}
BIBLES = os.path.join(LIB, 'assistant', 'bibles')
# APP = os.environ.get('LEO_APP', '0z Leo')   <- kept
# APP = os.environ.get('LEO_APP') or ('0z Leonardo' if os.path.isdir('/Applications/0z Leonardo.app') else '0z Leo')   # 19 Nov: Leonardo is the display name; the bundle follows at his next build
APP = os.environ.get('LEO_APP') or _APP_FOUND   # (1 Dec) the installed build, beta first (_installed above)
PROTOCOLS = ('2025-06-18', '2025-03-26', '2024-11-05')
IMG_EXT = ('.png', '.jpg', '.jpeg', '.webp')


# ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
class ToolError(Exception): pass

def http(path, body=None, timeout=900, at=None):   # at: ASSISTANT (the default since 7 Nov 2026) or ENGINE
    at = at or ASSISTANT
    req = urllib.request.Request(at + path, data=None if body is None else json.dumps(body).encode(),
                                 headers={'content-type': 'application/json'}, method='GET' if body is None else 'POST')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: return json.loads(r.read() or b'{}')
    except urllib.error.URLError as e:
        if at == ENGINE: raise ToolError(f'the image engine at {ENGINE} is not running — it needs the local pack (in Leo: ⚙ → Local models → load a pack), or make the picture with a cloud tool. ({getattr(e, "reason", e)})')
        raise ToolError(f'Leo is not running (its server at {ASSISTANT} did not answer: {getattr(e, "reason", e)}). Call leo_open first.')

def assistant_up():
    try: http('/health', timeout=3); return True   # 7 Nov: the assistant's own /health
    except Exception:
        try: http('/cloud/tools', timeout=5); return True   # an older server without /health
        except Exception: return False
def engine_up():
    try: http('/health', timeout=3, at=ENGINE); return True
    except Exception: return False

def preview(path, size=768):
    """a small JPEG of a picture (sips, built into macOS) → MCP image content; None when it is not a picture"""
    if not path.lower().endswith(IMG_EXT) or not os.path.isfile(path): return None
    fd, tmp = tempfile.mkstemp(suffix='.jpg'); os.close(fd)
    try:
        subprocess.run(['sips', '-Z', str(size), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', path, '--out', tmp], capture_output=True, timeout=60)
        data = open(tmp, 'rb').read()
        return {'type': 'image', 'data': base64.b64encode(data).decode(), 'mimeType': 'image/jpeg'} if data else None
    finally:
        try: os.remove(tmp)
        except OSError: pass

def text(obj): return {'type': 'text', 'text': obj if isinstance(obj, str) else json.dumps(obj, indent=1, ensure_ascii=False)}

def slugify(name): return re.sub(r'[^a-z0-9]+', '-', str(name or '').lower()).strip('-')[:32]   # Leo's own (assistant/server.py)

def rj(path, default=None):
    try: return json.load(open(path, encoding='utf-8'))
    except Exception: return {} if default is None else default

def rt(path):
    try: return open(path, encoding='utf-8').read()
    except Exception: return ''

def wj(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'; open(tmp, 'w', encoding='utf-8').write(json.dumps(obj, indent=2, ensure_ascii=False)); os.replace(tmp, path)

def wt(path, s):
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'w', encoding='utf-8').write(s)

def dirs(path):
    try: return sorted(x for x in os.listdir(path) if not x.startswith(('.', '_')) and os.path.isdir(os.path.join(path, x)))
    except Exception: return []

def new_slug(parent, name, ext=''):
    base = slugify(name) or 'untitled'; s, n = base, 2
    while os.path.exists(os.path.join(parent, s + ext)): s = f'{base}-{n}'; n += 1
    return s

def stamp(): return time.strftime('%Y%m%d-%H%M%S')


# ── the tools ────────────────────────────────────────────────────────────────────────────────────────────────────────────
def t_status(a):
    up = assistant_up(); out = {'library': LIB, 'library_exists': os.path.isdir(LIB), 'leo_running': up, 'engine_running': engine_up()}   # 7 Nov: Leo is the assistant; the engine is the local pictures only
    if up:
        try: c = http('/cloud/tools', timeout=10); out['cloud_keys_set_for'] = c.get('keys') or []; out['cloud_tools_ready'] = sum(1 for t in c.get('tools') or [] if t.get('ready'))
        except ToolError: pass
    out['hint'] = 'Cloud tools need Leo open (leo_open). A local picture needs the local pack loaded in Leo as well. The Bible tools work either way.'
    return [text(out)]

def t_open(a):
    if assistant_up(): return [text('Leo is already running.' + ('' if engine_up() else ' (The image engine is not: local pictures need the local pack; the cloud tools work.)'))]
    subprocess.run(['open', '-a', APP], capture_output=True)
    for _ in range(22):   # 7 Nov: under the client's 60 s; the assistant answers in seconds, the engine (local pack only) is not waited for
        time.sleep(2)
        if assistant_up(): return [text('Leo is open and answers.' + ('' if engine_up() else ' The image engine is not running (it needs the local pack); the cloud tools are ready.'))]
    return [text('Leo was asked to open, but has not answered after 45 s. It may still be starting; call leo_status in a moment.')]

def t_cloud_tools(a):
    c = http('/cloud/tools', timeout=20); rows = []
    for t in c.get('tools') or []:
        if a.get('kind') and t.get('kind') != a['kind']: continue
        props = ((t.get('schema') or {}).get('properties') or {}); req = set((t.get('schema') or {}).get('required') or [])
        rows.append({'id': t['id'], 'provider': t.get('provider'), 'kind': t.get('kind'), 'name': t.get('name') or t.get('title') or t['id'],
                     'ready': t.get('ready'), 'models': t.get('models') or [], 'dynamic_schema': bool(t.get('dynamic')),
                     'inputs': {k: {'type': v.get('type'), 'title': v.get('title'), **({'enum': v['enum']} if v.get('enum') else {}),
                                    **({'picture': True} if v.get('accept') == 'image' else {}), **({'required': True} if k in req else {})} for k, v in props.items()}})
    return [text({'keys_set_for': c.get('keys') or [], 'tools': rows,
                  'how': 'Run one with leo_cloud_run {tool, model, input}. A picture input takes a file path on this Mac. Only tools with ready=true have a key in Leo.'})]

# def finish(paths, made_by):      <- kept
#     content = [text({'made_by': made_by, 'files': paths})]      <- kept
def finish(paths, made_by, words=''):   # words 9 Nov: what the model wrote with the result (lyrics, notes, a new voice's ID; cloud.py job['text'])
    content = [text({'made_by': made_by, 'files': paths, **({'words': words} if words else {})})]
    for p in paths[:4]:
        pv = preview(p)
        if pv: content.append(pv)
    return content

# 21 Nov 2026 — THE JOB ID ROAD (TNG/todo/TODO-leo-and-paws-from-the-trivia-ad.md: "Omni's MCP call times out, but Leo finishes the clip
#   anyway"). The wait below defaulted to 600 s, but the assistant app gives one tool call about 60 s (t_open's own note: "under the client's
#   60 s"), so a gemini-omni clip outlived the CALL, not the job, and the caller polled generated/moves by hand. Now the call waits at most
#   INLINE_MAX (a picture or a speech line lands well inside it) and otherwise hands back the job id; leo_job reads it. The record is Leo's
#   own: engine/cloud.py JOBS, served at /cloud/status (in memory, the newest 40, gone when Leo restarts — leo_job says so).
INLINE_MAX = 40   # seconds: under the client's ~60 s, with room for the previews (sips) and the /cloud/run round trip
JOB_OUT = {'image': OUT['image'], 'video': OUT['video'], 'audio': OUT['audio']}   # where a finished file lands, by the tool's kind (cloud.py save → kind_of)

def cloud_job(jid):
    return next((j for j in http('/cloud/status', timeout=20).get('jobs') or [] if str(j.get('id')) == str(jid)), None)

def t_cloud_run(a):
    if not a.get('tool'): raise ToolError('tool: a cloud tool id from leo_cloud_tools')
    r = http('/cloud/run', {'tool': a['tool'], 'model': a.get('model') or '', 'input': a.get('input') or {}, 'by': 'chat'}, timeout=60)   # 9 Nov: signed, so his Cloud tab says who made it
    if r.get('error'): raise ToolError(r['error'])
    # jid, until = r.get('id'), time.time() + float(a.get('wait_seconds') or 600)      <- kept
    jid, until = r.get('id'), time.time() + min(float(a.get('wait_seconds') or INLINE_MAX), INLINE_MAX)   # 21 Nov: never past the client's call
    kind = None
    while time.time() < until:
        time.sleep(3)
        job = cloud_job(jid)
        if not job: continue
        kind = job.get('kind')
        if job.get('state') == 'error': raise ToolError(job.get('error') or 'the cloud tool failed')
        # if job.get('state') == 'done': return finish(job.get('files') or [], f"{job.get('provider')} · {job.get('model')} · {job.get('seconds')} s")      <- kept
        if job.get('state') == 'done': return finish(job.get('files') or [], f"{job.get('provider')} · {job.get('model')} · {job.get('seconds')} s", job.get('text') or '')
    # return [text({'still_running': True, 'job': jid, 'how': 'It keeps going inside Leo; call leo_gallery in a while for the result.'})]      <- kept
    return [text({'still_running': True, 'job': jid, 'output_folder': JOB_OUT.get(kind) or GEN,
                  'how': f'It keeps going inside Leo. Call leo_job {{"id": "{jid}"}} in a while (a video clip: a minute or more) for its state and file paths.'})]

def t_job(a):   # 21 Nov 2026 — one job's state from Leo's own record (cloud.py JOBS via /cloud/status); paths come back as data, never split
    if not a.get('id'): raise ToolError('id: the job id leo_cloud_run handed back')
    job = cloud_job(a['id'])
    if not job: raise ToolError(f'Leo has no job {a["id"]}. Its job list is the newest 40 and is cleared when Leo restarts; the file, if it finished, is in leo_gallery.')
    st = job.get('state'); out = {'id': job.get('id'), 'state': {'running': 'running', 'done': 'done', 'error': 'failed'}.get(st, st),
                                  'tool': job.get('tool'), 'model': job.get('model'), 'output_folder': JOB_OUT.get(job.get('kind')) or GEN}
    if st == 'running': return [text({**out, 'progress': job.get('log') or '', 'running_for_s': round(time.time() - float(job.get('started') or time.time()))})]
    if st == 'error': return [text({**out, 'error': job.get('error') or 'the cloud tool failed', 'seconds': job.get('seconds')})]
    return [text({**out, 'seconds': job.get('seconds')})] + finish(job.get('files') or [], f"{job.get('provider')} · {job.get('model')} · {job.get('seconds')} s", job.get('text') or '')

def t_local_picture(a):
    if not a.get('prompt'): raise ToolError('prompt: what the picture shows')
    body = {k: a[k] for k in ('prompt', 'negative', 'model', 'width', 'height', 'steps', 'cfg', 'seed', 'sampler', 'scheduler', 'loras') if a.get(k) not in (None, '')}
    body.setdefault('seed', -1)
    refs = [p for p in (a.get('style_refs') or []) if os.path.isfile(p)]
    if refs: body['style_refs'] = ['data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode() for p in refs[:4]]; body['style_scale'] = float(a.get('style_scale') or 0.6)
    if a.get('face_ref') and os.path.isfile(a['face_ref']): body['face_ref'] = 'data:image/png;base64,' + base64.b64encode(open(a['face_ref'], 'rb').read()).decode(); body['face_scale'] = float(a.get('face_scale') or 0.7)
    r = http('/', body, timeout=1800, at=ENGINE)   # 7 Nov: the engine's own door (local pack only)
    if r.get('error'): raise ToolError(r['error'])
    img = r.get('image') or ''
    if ',' not in img: raise ToolError('the engine returned no picture')
    os.makedirs(OUT['image'], exist_ok=True); path = os.path.join(OUT['image'], f'mcp-{stamp()}.png'); n = 2
    while os.path.exists(path): path = os.path.join(OUT['image'], f'mcp-{stamp()}-{n}.png'); n += 1
    open(path, 'wb').write(base64.b64decode(img.split(',', 1)[1]))   # the recipe rides inside the PNG (the engine stamps it)
    return finish([path], f"local · seed {r.get('seed', '?')}")

def t_watch(a):   # 9 Nov 2026 — 👁 four hands: what he is doing in Leo's Cloud tab (while his 👁 is on) and the newest jobs, his and ours
    w = http('/watch?n=' + str(int(a.get('acts') or 30)), timeout=15)
    if not w.get('on'): w['note'] = 'His 👁 watch is off, so his form and his moves are not shared. The jobs list is still the cloud door\'s own.'
    return [text(w)]

def t_read(a):   # 9 Nov 2026 — THE READER's door (assistant/server.py read_plan · read_make): a text read aloud by scene, chapter and book
    do = a.get('do') or 'list'
    if do == 'list': return [text(http('/read/list', timeout=20))]
    if do == 'status':
        if not a.get('slug'): raise ToolError('slug: a reading from do=list')
        return [text(http('/read/status?slug=' + urllib.request.quote(str(a['slug'])), timeout=20))]
    body = {k: a[k] for k in ('slug', 'text', 'path', 'title', 'voice', 'speed', 'style', 'skip', 'ids', 'cast') if a.get(k) not in (None, '', [])}
    if do == 'plan':
        if not (body.get('text') or body.get('path') or body.get('slug')): raise ToolError('text, path (a file or a folder of chapter files) or slug')
        r = http('/read/plan', body, timeout=60)
    elif do == 'voice':
        if not body.get('slug'): raise ToolError('slug: lay the text out first (do=plan), then voice its scene or chapter ids')
        r = http('/read/make', body, timeout=60)
    elif do == 'stop': r = http('/read/stop', {'slug': a.get('slug') or ''}, timeout=20)
    elif do == 'scene':
        if not (a.get('slug') and a.get('id')): raise ToolError('slug and id (a scene id from plan, like c02s01)')
        r = http('/read/scene?slug=' + urllib.request.quote(str(a['slug'])) + '&id=' + urllib.request.quote(str(a['id'])), timeout=20)
    elif do == 'bible':
        if not a.get('slug'): raise ToolError('slug: a reading (lay the story out first)')
        r = http('/bible/import', {'slug': a['slug']}, timeout=120)
    else: raise ToolError('do: list · plan · voice · status · stop · scene · bible')
    if r.get('error'): raise ToolError(r['error'])
    return [text(r)]

def t_more(a):   # 19 Nov 2026 — ✨ more like this (assistant/server.py recipe_plan): a finished movie's recipe + a new take → a plan. Never renders.
    if not a.get('take'): raise ToolError('take: the new screen recording')
    r = http('/recipe/plan', {'from': a.get('like') or '', 'take': a['take']}, timeout=1800)
    if r.get('error'): raise ToolError(r['error'])
    segs = '\n'.join(f"{i}. {s['s']:.1f}s {'KEEP' if s['keep'] else 'CUT (' + s['why'] + ')'}  {s['t']}" for i, s in enumerate(r['segments']))
    out = [text({k: r[k] for k in ('id', 'take_name', 'date', 'kind', 'title', 'name', 'deliver', 'was', 'sheet', 'sheet_times')}), text('what he said:\n' + segs)]
    if r.get('sheet') and os.path.isfile(r['sheet']): out.append(preview(r['sheet'], 1600))   # the contact sheet, seen (t_view's preview)
    return [o for o in out if o]
def t_plan_set(a):   # 19 Nov 2026 — fill a plan's fields for him (title, name, deliver, keep by index). Only his green press in Leonardo renders.
    if not a.get('id'): raise ToolError('id: the plan (leo_more_like_this)')
    r = http('/recipe/plan/set', {'id': a['id'], 'fields': a.get('fields') or {}})
    if r.get('error'): raise ToolError(r['error'])
    return [text({k: r[k] for k in ('id', 'title', 'name', 'kind', 'date', 'deliver')})]
def t_class_video(a):   # 25 Nov 2026 — 🎬 make my class video (assistant/server.py class_video_make → engine/class_video.py's film road). id = its state.
    if a.get('id'):
        r = http('/class-video/status?id=' + urllib.request.quote(str(a['id'])), timeout=20)
        if r.get('none'): raise ToolError(f"no class-video job {a['id']} (the list clears when Leonardo restarts)")
        out = [text({k: r[k] for k in ('state', 'film', 'sync', 'beside', 'why', 'secs', 'error', 'log') if k in r})]
        sh = (r.get('beside') or {}).get('sheet')
        if r.get('state') == 'done' and sh and os.path.isfile(sh): out.append(preview(sh, 1600))   # the contact sheet, seen (t_more's way)
        return [o for o in out if o]
    v = a.get('video')
    if not v: raise ToolError('video: the film\'s json (an object, or a path to one), or id: a job to check')
    r = http('/class-video/make', {'video': v} if isinstance(v, dict) else {'path': v}, timeout=60)
    if r.get('error'): raise ToolError(r['error'])
    return [text({**r, 'next': 'leo_class_video {id} for its state; a minute of take is about 20 s of making once the words are heard'})]
def t_transcribe(a):   # 18 Nov 2026 — 📝 a file in → words with times + plain text out (assistant/server.py media_transcribe). Replaces listen.sh for class videos.
    if not a.get('path'): raise ToolError('path: a video or sound file on this Mac')
    body = {k: a[k] for k in ('path', 'ear', 'out') if a.get(k)}
    r = http('/media/transcribe', body, timeout=1800)
    if r.get('error'): raise ToolError(r['error'])
    return [text(r)]

def t_models(a): return [text(http('/models', timeout=20, at=ENGINE))]   # 7 Nov: the engine's (local pack only)

def t_gallery(a):
    kinds = [a['kind']] if a.get('kind') in OUT else list(OUT); rows = []
    for k in kinds:
        d = OUT[k]
        try: names = [n for n in os.listdir(d) if not n.startswith('.') and not n.endswith('.json')]
        except Exception: continue
        for n in names:
            p = os.path.join(d, n); rows.append({'kind': k, 'path': p, 'made': os.path.getmtime(p)})
    rows.sort(key=lambda r: r['made'], reverse=True); rows = rows[:max(1, min(100, int(a.get('limit') or 20)))]
    for r in rows:
        rec = os.path.splitext(r['path'])[0] + '.json'
        if os.path.isfile(rec): r['recipe'] = rj(rec)
        r['made'] = time.strftime('%Y-%m-%d %H:%M', time.localtime(r['made']))
    return [text({'newest_first': rows, 'how': 'leo_view {path} shows one.'})]

def t_view(a):
    p = os.path.expanduser(str(a.get('path') or ''))
    if not os.path.isfile(p): raise ToolError('no such file: ' + p)
    pv = preview(p, int(a.get('size') or 1024))
    if not pv: raise ToolError('not a picture Leo can show (png · jpg · webp)')
    return [text(p), pv]

# the Bible, read and written as files (Leo's own layout: assistant/server.py bible_path / bible_tree / bible_save)
def bpath(b, w=None):
    p = os.path.join(BIBLES, slugify(b))
    return os.path.join(p, 'worlds', slugify(w)) if w else p

def t_bible_list(a):
    out = []
    for b in dirs(BIBLES):
        bd = os.path.join(BIBLES, b); worlds = []
        for w in dirs(os.path.join(bd, 'worlds')):
            wd = os.path.join(bd, 'worlds', w)
            try: scenes = sorted(x[:-5] for x in os.listdir(os.path.join(wd, 'scenes')) if x.endswith('.json'))
            except Exception: scenes = []
            worlds.append({'slug': w, 'name': rj(os.path.join(wd, 'world.json')).get('name') or w, 'characters': dirs(os.path.join(wd, 'characters')),
                           'scenes': [{'slug': s, 'name': rj(os.path.join(wd, 'scenes', s + '.json')).get('name') or s, 'shots': len(rj(os.path.join(wd, 'scenes', s + '.json')).get('shots') or [])} for s in scenes]})
        out.append({'slug': b, 'name': rj(os.path.join(bd, 'bible.json')).get('name') or b, 'worlds': worlds})
    return [text({'bibles': out, 'folder': BIBLES})]

def t_bible_get(a):
    b, w = a.get('bible'), a.get('world')
    if not b: raise ToolError('bible: its slug (leo_bible_list)')
    if a.get('scene'):
        f = os.path.join(bpath(b, w), 'scenes', slugify(a['scene']) + '.json')
        if not os.path.isfile(f): raise ToolError('no such scene')
        return [text({'scene': rj(f), 'file': f})]
    if a.get('character'):
        d = os.path.join(bpath(b, w), 'characters', slugify(a['character'])); ref = os.path.join(d, 'ref.png')
        out = [text({'character': {**rj(os.path.join(d, 'char.json')), 'persona': rt(os.path.join(d, 'persona.md')), 'look': rt(os.path.join(d, 'look.txt')),
                                   'ref': ref if os.path.isfile(ref) else ''}})]
        pv = preview(ref)
        return out + ([pv] if pv else [])
    if w: wd = bpath(b, w); return [text({'world': rj(os.path.join(wd, 'world.json')), 'rules': rt(os.path.join(wd, 'rules.md'))})]
    bd = bpath(b); return [text({'bible': rj(os.path.join(bd, 'bible.json')), 'notes': rt(os.path.join(bd, 'notes.md')), 'style': rt(os.path.join(bd, 'style.md')),
                                 'outline': rj(os.path.join(bd, 'outline.json'))})]

def t_bible_save(a):
    """create or update one card: a bible, a world, a character or a scene (with its storyboard shots)"""
    kind = a.get('kind'); name = str(a.get('name') or '').strip()[:80]
    if kind == 'bible':
        os.makedirs(BIBLES, exist_ok=True); slug = slugify(a.get('bible')) or new_slug(BIBLES, name or 'Untitled bible'); d = os.path.join(BIBLES, slug)
        if name or not os.path.isfile(os.path.join(d, 'bible.json')): wj(os.path.join(d, 'bible.json'), {**rj(os.path.join(d, 'bible.json')), 'name': name or 'Untitled bible'})
        for k, f in (('notes', 'notes.md'), ('style', 'style.md')):
            if k in a: wt(os.path.join(d, f), str(a[k]))
        return [text({'ok': True, 'bible': slug})]
    b = slugify(a.get('bible'))
    if not b or not os.path.isdir(os.path.join(BIBLES, b)): raise ToolError('no such bible (make it first with kind "bible")')
    if kind == 'world':
        parent = os.path.join(BIBLES, b, 'worlds'); slug = slugify(a.get('world')) or new_slug(parent, name or 'World'); d = os.path.join(parent, slug)
        if name or not os.path.isfile(os.path.join(d, 'world.json')): wj(os.path.join(d, 'world.json'), {'name': name or 'World'})
        if 'rules' in a: wt(os.path.join(d, 'rules.md'), str(a['rules']))
        return [text({'ok': True, 'bible': b, 'world': slug})]
    w = slugify(a.get('world')); wd = bpath(b, w)
    if not w or not os.path.isdir(wd): raise ToolError('no such world (make it first with kind "world")')
    if kind == 'character':
        parent = os.path.join(wd, 'characters'); slug = slugify(a.get('character')) or new_slug(parent, name or 'Character'); d = os.path.join(parent, slug)
        cfg = rj(os.path.join(d, 'char.json'))
        if name: cfg['name'] = name
        cfg.setdefault('name', name or slug); wj(os.path.join(d, 'char.json'), cfg)
        for k, f in (('persona', 'persona.md'), ('look', 'look.txt')):
            if k in a: wt(os.path.join(d, f), str(a[k]))
        if a.get('ref_from') and os.path.isfile(os.path.expanduser(a['ref_from'])):   # a picture becomes the character's reference (converted to PNG)
            subprocess.run(['sips', '-s', 'format', 'png', os.path.expanduser(a['ref_from']), '--out', os.path.join(d, 'ref.png')], capture_output=True, timeout=60)
        return [text({'ok': True, 'bible': b, 'world': w, 'character': slug})]
    if kind == 'scene':
        parent = os.path.join(wd, 'scenes'); slug = slugify(a.get('scene')) or new_slug(parent, name or 'Scene', '.json'); f = os.path.join(parent, slug + '.json')
        sc = rj(f)
        if name: sc['name'] = name
        sc.setdefault('name', name or slug)
        for k in ('setup', 'cast', 'lines'):
            if k in a: sc[k] = a[k]
        if 'shots' in a:   # Leo's storyboard shape: {frame, see, say, secs, image}
            sc['shots'] = [{'frame': str(s.get('frame') or 'medium'), 'see': str(s.get('see') or ''), 'say': str(s.get('say') or ''),
                            'secs': int(s.get('secs') or 3), 'image': str(s.get('image') or ''), **({'note': s['note']} if s.get('note') else {})}
                           for s in a['shots'] if isinstance(s, dict)]
        wj(f, sc)
        return [text({'ok': True, 'bible': b, 'world': w, 'scene': slug, 'shots': len(sc.get('shots') or []),
                      'note': 'If Leo is open on this scene, reopen the scene there to see the change.'})]
    raise ToolError('kind: bible · world · character · scene')


S = lambda **p: {'type': 'object', 'properties': p, 'additionalProperties': False}
STR = lambda d, **k: {'type': 'string', 'description': d, **k}
NUM = lambda d: {'type': 'number', 'description': d}
INT = lambda d: {'type': 'integer', 'description': d}
SHOT = {'type': 'object', 'properties': {'frame': STR('wide · medium · close-up · over-the-shoulder · insert'), 'see': STR('what the picture shows, one sentence'),
                                         'say': STR('the spoken line, or -'), 'secs': INT('seconds, 2 to 10'), 'image': STR('the chosen frame: a file path on this Mac'),
                                         'note': STR('a note for the human')}}
TOOLS = [
    ('leo_status', 'Is Leo running, where its library is, and which cloud providers have a key set (names only).', S(), t_status),
    ('leo_open', 'Open the Leo app on this Mac and wait for its engine (needed for pictures).', S(), t_open),
    ('leo_cloud_tools', "Leo's cloud tools (Google, xAI, OpenAI, Replicate, ElevenLabs…): ids, models, inputs, and which have a key.",
     S(kind=STR('only image · video · audio', enum=['image', 'video', 'audio'])), t_cloud_tools),
    # ('leo_cloud_run', 'Run one of Leo\'s cloud tools with the human\'s own keys and wait for the result. Pictures come back as previews; every file is saved in Leo\'s gallery.',      <- kept
    ('leo_cloud_run', 'Run one of Leo\'s cloud tools with the human\'s own keys. A short job (a picture, a speech line) comes back inline within about 40 s, pictures as previews; '
                      'a longer one (video) comes back at once as {still_running, job, output_folder}: poll it with leo_job. Every file is saved in Leo\'s gallery. '
                      'GOOGLE OMNI / VIDEO RULES (found the hard way, 20 Nov 2026): an `extend` takes no aspect_ratio (it keeps the clip\'s); `continue_last` cannot be combined with `task`; '
                      'image_search (Google Search grounding by image) is NOT allowed on gemini-3-pro-image, it IS on gemini-3.1-flash-image.',
     {**S(tool=STR('the tool id (leo_cloud_tools)'), model=STR('a model id from that tool; blank = its first'), input={'type': 'object', 'description': 'the tool\'s inputs by name; a picture input is a file path'},
          wait_seconds=NUM('how long to wait inline, at most 40 (the default); past it you get the job id')), 'required': ['tool', 'input']}, t_cloud_run),
    ('leo_job', "One cloud job's state from Leo's own job list: running (with Leo's progress line) · done (the file paths, previews for pictures, any words) · failed (the error text). "
                "Paths are whole strings: 'Application Support' has a space, so never split them. The list holds the newest 40 and clears when Leo restarts.",
     {**S(id=STR('the job id from leo_cloud_run')), 'required': ['id']}, t_job),
    ('leo_local_picture', 'Make a picture on this Mac with Leo\'s local engine (SDXL / Krea, whatever is installed). Free and private, slower.',
     {**S(prompt=STR('what the picture shows'), negative=STR('what to keep out'), model=STR('a model file (leo_models); blank = Leo\'s current'),
          width=INT('pixels, multiple of 64'), height=INT('pixels, multiple of 64'), steps=INT('steps'), cfg=NUM('guidance'), seed=INT('-1 = random'),
          sampler=STR('sampler'), scheduler=STR('scheduler'), style_refs={'type': 'array', 'items': {'type': 'string'}, 'description': 'up to 4 picture paths whose look to borrow'},
          style_scale=NUM('0–1.2, default 0.6'), face_ref=STR('a picture path whose face to keep'), face_scale=NUM('0–1.2, default 0.7')), 'required': ['prompt']}, t_local_picture),
    ('leo_watch', "See the human at work in Leo: the Cloud form as it stands (tool, model, every setting and prompt), his last moves, and the newest cloud jobs — his and yours — with their inputs and files. His form and moves are shared only while his 👁 watch is on. Your own leo_cloud_run jobs appear in his Cloud tab, where he can load your settings and adjust them.",
     S(acts=INT('how many of his last moves, default 30')), t_watch),
    ('leo_read', "Leo's reader: turn a text into something to listen to, by scene, chapter and book. do=plan lays a text out (text, or path to a .md/.txt file or a folder of chapter files) as chapters and scenes with ids and sizes; nothing is spoken and it is free. do=voice speaks the scenes or chapters you name (ids; none = all) in one of Leo's voices and joins each scene into a file; it runs in the background, do=status says how far it is, do=stop stops it. The result is a folder (in the answer) with one sound file per scene and index.html, a player page for his site. Voices: 'heart', 'kokoro:<id>' and 'mac:<Name>' are free on his Mac; 'cloud:<tool>:<voice>' (his own copied voice is one of these) spends his money, so ask him before voicing with one. Never play the files.",
     S(do=STR('list · plan · voice · status · stop · scene (one scene\'s words) · bible (make or refresh a Bible from the reading: its characters and world from the story folder, its scenes under the reader\'s ids, for storyboards)', enum=['list', 'plan', 'voice', 'status', 'stop', 'scene', 'bible']), slug=STR('a reading (from list or plan)'), id=STR('a scene id, for do=scene'), text=STR('the text to read, for plan'), path=STR('a .md/.txt file or a folder of chapter files, for plan'),
       title=STR('the title, if the text has none'), voice=STR("a Leo voice id; default the reading's last, else heart"), style=STR('how it is said, for a cloud voice'), speed=NUM('0.7–1.3, Kokoro and cloned voices'),
       skip=STR("words, comma separated: scenes whose title has one are left out, e.g. author's notes"), ids={'type': 'array', 'items': {'type': 'string'}, 'description': 'scene ids (c01s02) or chapter ids (c01) to voice'},
       cast={'type': 'object', 'description': 'for plan — narrators: {chapter title: voice id}. A chapter named here is read in that voice, and so are the chapters after it until another is named. Send the whole map; {} clears it.'}), t_read),
    ('leo_transcribe', "Transcribe a video or sound file on this Mac: every word with its start and end in seconds (words.json, the shape Leonardo's listen.sh writes, which class-video.py and tighten.py read) plus the plain text (transcript.txt), in a folder (default Leo's generated/transcripts). The local ear is free and private (Parakeet by default, about 5 s a minute). ear=gemini sends the sound to Google on the human's own key (sentence times are exact, word times inside a sentence are spread evenly): ask before using it on anything private.",
     {**S(path=STR('the video or sound file'), ear=STR("'' or local = Leo's ear (Parakeet) · gemini or gemini:<model> = Google, his key · a model folder = that local ear"),
          out=STR('a folder to write into; blank = a new one in Leo\'s generated/transcripts')), 'required': ['path']}, t_transcribe),
    ('leo_more_like_this', "✨ Make a new take into a movie the way a finished one was made (its RECIPE: the cold-open card, cuts on the quiet, where it goes). Leonardo hears the take and makes a contact sheet; you get the plan: every sentence marked KEEP or CUT with the reason (his rules: his name is on screen, never spoken; the mic-wake word goes). YOU write the card's title (directed by Claude). Fill the plan with leo_plan_set; the movie is made only when he presses ▶ make it in Leonardo's ✨ box. Read the take's FILE NAME: it is direction.",
     {**S(take=STR('the new screen recording'), like=STR('the finished movie to make it like (its recipe); blank = the class-video template')), 'required': ['take']}, t_more),
    ('leo_plan_set', "Fill a ✨ plan for him: fields = {title, name, kind, date, card_secs, rubric, deliver: {desktop, folder, code_from, code_to}, keep: {index: true|false}}. Never renders.",
     {**S(id=STR('the plan id (leo_more_like_this)'), fields={'type': 'object', 'description': 'the fields to set'}), 'required': ['id', 'fields']}, t_plan_set),
    ('leo_class_video', "🎬 Make his class video from one ask, the way his 2+2=11 and The 5th Monkey were cut: teaser clip → his punchline over the teaser's held last frame → the black opener "
                        "(cold.html: the title, A film by Jaims, the credits, the AI tag) under his 'This is lab …' line → the pier card (the lab name, Jaims, help accepted + who helped) → "
                        "his take cut at the quiet (30 fps before every cut: a screen recording is variable frame rate) → an optional quiet outro. Leonardo hears the take and the intro, "
                        "finds every cut it is not given (the quietest 10 ms; the picture stops where the screenshot box dims the screen), renders, checks the sync, and writes the film, "
                        "its contact sheet, video.json, film.graph and RECIPE.md into `out` (his lab's movie/), never over a file. Cut what he said; never write his lines. "
                        "The json (see engine/class_video.py's head): {date, title, kind, name, take, teaser:[{src}], intro:{src ('' = the take's own start)}, help, cards_from, art, out, "
                        "picture_end:'auto', long_pause, outro:{a,b,crop}}. Then call again with {id} until state is done.",
     S(video={'type': ['object', 'string'], 'description': 'the film json, or a path to one'}, id=STR('a job id from an earlier call: its state, the film, the sync check, the sheet')), t_class_video),
    ('leo_models', 'The local models Leo has on disk (checkpoints, LoRAs, video packs).', S(), t_models),
    ('leo_gallery', 'The newest files Leo made (pictures, clips, sounds) with their recipes.', S(kind=STR('image · video · audio', enum=['image', 'video', 'audio']), limit=INT('how many, default 20')), t_gallery),
    ('leo_view', 'Look at a picture on this Mac (a preview comes back).', {**S(path=STR('the file path'), size=INT('longest side in pixels, default 1024')), 'required': ['path']}, t_view),
    ('leo_bible_list', "Leo's Bible: every bible, its worlds, characters and scenes (with shot counts). Works with Leo closed.", S(), t_bible_list),
    ('leo_bible_get', 'Read one Bible card: a bible (notes, style, outline), a world (rules), a character (persona, look, reference picture) or a scene (setup, cast, lines, storyboard shots).',
     {**S(bible=STR('bible slug'), world=STR('world slug'), character=STR('character slug'), scene=STR('scene slug')), 'required': ['bible']}, t_bible_get),
    ('leo_bible_save', 'Create or update one Bible card. kind=bible|world|character|scene. Leave the slug out to create. A scene\'s shots are its storyboard (frame, see, say, secs, image).',
     {**S(kind=STR('bible · world · character · scene', enum=['bible', 'world', 'character', 'scene']), bible=STR('bible slug'), world=STR('world slug'),
          character=STR('character slug (update) or blank (new)'), scene=STR('scene slug (update) or blank (new)'), name=STR('display name'),
          notes=STR('bible notes'), style=STR('bible visual style'), rules=STR('world rules'), persona=STR('character persona'), look=STR('character look'),
          ref_from=STR('a picture path to become the character\'s reference'), setup=STR('scene setup'),
          cast={'type': 'array', 'items': {'type': 'string'}, 'description': 'character slugs in the scene'},
          lines={'type': 'array', 'items': {'type': 'object'}, 'description': 'dialogue: [{name, text}]'},
          shots={'type': 'array', 'items': SHOT, 'description': 'the storyboard, in order (replaces the scene\'s shots)'}), 'required': ['kind']}, t_bible_save),
]
BY_NAME = {t[0]: t for t in TOOLS}


# ── MCP over stdio: JSON-RPC 2.0, one message per line ───────────────────────────────────────────────────────────────────
def reply(mid, result=None, error=None):
    msg = {'jsonrpc': '2.0', 'id': mid, **({'error': error} if error else {'result': result})}
    sys.stdout.write(json.dumps(msg) + '\n'); sys.stdout.flush()

def handle(m):
    meth, mid, p = m.get('method'), m.get('id'), m.get('params') or {}
    if mid is None: return   # a notification (initialized, cancelled): nothing to answer
    if meth == 'initialize':
        v = p.get('protocolVersion'); v = v if v in PROTOCOLS else PROTOCOLS[0]
        return reply(mid, {'protocolVersion': v, 'capabilities': {'tools': {}}, 'serverInfo': {'name': 'leo', 'version': '0.1.0'},
                           'instructions': "Leonardo (Leo for short) is the human's creative studio app on this Mac: pictures (local or cloud with their keys), clips, sounds, and a "
                                           "Bible of worlds, characters and scenes with storyboards. Start with leo_status. Pictures need Leo open (leo_open)."})
    if meth == 'ping': return reply(mid, {})
    if meth == 'tools/list':
        return reply(mid, {'tools': [{'name': n, 'description': d, 'inputSchema': s} for n, d, s, _ in TOOLS]})
    if meth == 'tools/call':
        t = BY_NAME.get(p.get('name'))
        if not t: return reply(mid, error={'code': -32602, 'message': 'no such tool: ' + str(p.get('name'))})
        try: return reply(mid, {'content': t[3](p.get('arguments') or {}), 'isError': False})
        except ToolError as e: return reply(mid, {'content': [text(str(e))], 'isError': True})
        except Exception as e: return reply(mid, {'content': [text(f'{type(e).__name__}: {e}')], 'isError': True})
    reply(mid, error={'code': -32601, 'message': 'method not found: ' + str(meth)})

def main():
    if '--selftest' in sys.argv:
        print('tools:', ', '.join(BY_NAME)); print('library:', LIB, 'exists' if os.path.isdir(LIB) else 'MISSING'); print('engine up:', engine_up())
        print(t_bible_list({})[0]['text'][:600]); return
    for line in sys.stdin:
        line = line.strip()
        if not line: continue
        try: m = json.loads(line)
        except Exception: reply(None, error={'code': -32700, 'message': 'parse error'}); continue
        try: handle(m)
        except Exception as e: reply(m.get('id'), error={'code': -32603, 'message': str(e)})

if __name__ == '__main__':
    main()
