































import json, os, sys, time, io, re, subprocess, threading, urllib.request, urllib.error, difflib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import random
import http.client

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get('HEARTH_PORT', 7970))


LIB = os.environ.get('LEO_LIB') or os.path.dirname(HERE)
GENERATED = os.path.join(LIB, 'generated')

GEN_STILLS, GEN_MOVES, GEN_SOUNDS = (os.path.join(GENERATED, x) for x in ('stills', 'moves', 'sounds'))
def HOME_GEN_OK(path):
    try: return os.path.realpath(path).startswith(os.path.realpath(GENERATED) + os.sep)
    except Exception: return False
def gen_find(name):
    name = os.path.basename(name or '')
    for d in (GEN_STILLS, GEN_MOVES, GEN_SOUNDS, GENERATED):
        f = os.path.join(d, name)
        if name and os.path.isfile(f): return f
    return os.path.join(GEN_STILLS, name)
def gen_mine(name):
    for pre in ('leo-', 'anai-'):
        f = gen_find(pre + name)
        if os.path.isfile(f): return f
    return gen_find('leo-' + name)





NO_LOCAL = os.environ.get('LEO_NO_LOCAL') == '1'
ENGINE = os.environ.get('ENGINE_URL') or 'http://127.0.0.1:7962'






MLX_PORT = int(os.environ.get('MLX_PORT') or 7971)
MLX = os.environ.get('MLX_URL') or f'http://127.0.0.1:{MLX_PORT}'
MLX_OWN = not os.environ.get('MLX_URL')
HF_HUB = os.environ.get('HF_HUB_CACHE') or os.path.join(os.environ.get('HF_HOME') or os.path.expanduser('~/.cache/huggingface'), 'hub')
MLX_ENC = os.path.join(LIB, 'models', 'ltx-encoders')
MLX_BRAINS = os.path.join(LIB, 'models', 'brains')
MLX_SERVER = 'mlx:*'
MLX_LAST = None
MLX_BUSY = 0
MLX_TIDY_LATE = False
MLX_LOCK = threading.Lock()
VOICES = os.path.join(HERE, 'voices'); os.makedirs(VOICES, exist_ok=True)







import shutil
WHO = 'leo'
LEO = os.path.join(HERE, 'leo')
SHARED = ('universe.md', 'preset.json', 'index.html')
LEO_ITEMS = ('persona.md', 'look.txt', 'style.txt', 'memory.md', 'diary.jsonl', 'diary.jsonl.rewound', 'selfies', 'ref.png', 'leo.json', '_prev', 'references', 'protagonist.md', 'face.png', 'moves')
def leo_dir(*_a, **_k): return LEO
def _migrate_flat():
    if not os.path.exists(os.path.join(HERE, 'persona.md')) and not os.path.exists(os.path.join(HERE, 'diary.jsonl')): return
    os.makedirs(LEO, exist_ok=True)
    for item in LEO_ITEMS:
        src, dst = os.path.join(HERE, item), os.path.join(LEO, item)
        if not os.path.exists(src): continue
        try:
            if os.path.isdir(src) and os.path.isdir(dst):
                for f in os.listdir(src): os.replace(os.path.join(src, f), os.path.join(dst, f))
                os.rmdir(src)
            else: os.replace(src, dst)
        except Exception as e: print('[assistant] migrate', item, e, flush=True)
    print('[assistant] migrated the flat files into leo/', flush=True)
def _migrate_old_folder():
    ""
    old = os.path.join(HERE, 'pets'); prev = os.path.join(HERE, '_prev'); stamp = time.strftime('%Y%m%d-%H%M%S')
    try:
        src = os.path.join(old, 'leo')
        if os.path.isdir(src) and not os.path.isdir(LEO): os.replace(src, LEO); print('[assistant] moved pets/leo/ → leo/', flush=True)
        elif os.path.isdir(src):

            for item in os.listdir(src):
                a, b = os.path.join(src, item), os.path.join(LEO, item)
                if os.path.isdir(a) and os.path.isdir(b):
                    for f in os.listdir(a): os.replace(os.path.join(a, f), os.path.join(b, f))
                    os.rmdir(a)
                else: os.replace(a, b)
            os.rmdir(src); print('[assistant] merged pets/leo/ into leo/ (his files won)', flush=True)
        pj, lj = os.path.join(LEO, 'pet.json'), os.path.join(LEO, 'leo.json')
        if os.path.exists(pj) and not os.path.exists(lj): os.replace(pj, lj)
        if os.path.isdir(old): os.makedirs(prev, exist_ok=True); os.replace(old, os.path.join(prev, 'pets.' + stamp)); print(f'[assistant] what else pets/ held → _prev/pets.{stamp} (kept, read by nothing)', flush=True)
        st = os.path.join(HERE, '_start', 'pets')
        if os.path.isdir(os.path.join(st, 'leo')) and not os.path.isdir(os.path.join(HERE, '_start', 'leo')): os.replace(os.path.join(st, 'leo'), os.path.join(HERE, '_start', 'leo'))
        if os.path.isdir(st): os.makedirs(prev, exist_ok=True); os.replace(st, os.path.join(prev, '_start.pets.' + stamp))
    except Exception as e: print('[assistant] pets → leo migration:', e, flush=True)
_migrate_flat(); _migrate_old_folder()
PDIR = LEO; DIARY = os.path.join(LEO, 'diary.jsonl'); SELFIES = os.path.join(LEO, 'selfies')
os.makedirs(SELFIES, exist_ok=True); os.makedirs(os.path.join(LEO, '_prev'), exist_ok=True)
REF_EXT = ('.png', '.jpg', '.jpeg', '.webp')
def refs_dir(slug=None): return os.path.join(LEO, 'references')
def refs_list(slug=None):
    d = refs_dir()
    return sorted((n for n in os.listdir(d) if n.lower().endswith(REF_EXT)), reverse=True) if os.path.isdir(d) else []







def lesson_path(name, slug=None): return os.path.join(HERE if name in SHARED else LEO, name)
def prev_dir(name=None): return os.path.join(HERE if (name in SHARED) else LEO, '_prev')
def leo_cfg(slug=None):
    try: return json.loads(open(os.path.join(LEO, 'leo.json'), encoding='utf-8').read())
    except Exception: return {}
def leo_save(d, slug=None): open(os.path.join(LEO, 'leo.json'), 'w', encoding='utf-8').write(json.dumps(d, indent=2))





START = os.path.join(HERE, '_start')
START_FILES = ('persona.md', 'look.txt', 'style.txt', 'memory.md', 'protagonist.md', 'leo.json', 'ref.png')
def shelve_start():
    ""
    if not os.path.isdir(START): return None
    os.makedirs(os.path.join(HERE, '_prev'), exist_ok=True)
    base = os.path.join(HERE, '_prev', '_start.' + time.strftime('%Y%m%d-%H%M%S')); shelf = base; k = 0
    while os.path.exists(shelf): k += 1; shelf = f'{base}-{k}'
    os.replace(START, shelf); return shelf
def start_save(page=None):
    shelve_start()
    out = os.path.join(START, 'leo'); os.makedirs(out, exist_ok=True)
    for f in START_FILES:
        if os.path.exists(os.path.join(LEO, f)): shutil.copy2(os.path.join(LEO, f), os.path.join(out, f))
    for f in ('universe.md', 'preset.json'):
        if os.path.exists(os.path.join(HERE, f)): shutil.copy2(os.path.join(HERE, f), os.path.join(START, f))
    info = {'saved': time.strftime('%Y-%m-%dT%H:%M:%S'), 'page': page if isinstance(page, dict) else {}}
    open(os.path.join(START, 'page.json'), 'w', encoding='utf-8').write(json.dumps(info, indent=1, ensure_ascii=False))
    return info
def start_info():
    try: return json.loads(open(os.path.join(START, 'page.json'), encoding='utf-8').read())
    except Exception: return {'saved': None, 'page': {}}
def start_forget(): return shelve_start() is not None











STORIES = os.path.join(HERE, 'stories')
_OLD_STORIES = os.path.join(LIB, 'models', 'sdxl', 'stories')
if os.path.isdir(_OLD_STORIES):
    import shutil
    os.makedirs(STORIES, exist_ok=True)
    for _s in os.listdir(_OLD_STORIES):
        if _s.startswith('.'): continue
        _to = os.path.join(STORIES, _s); _k = 0
        while os.path.exists(_to): _k += 1; _to = os.path.join(STORIES, f'{_s}-{_k}')
        os.replace(os.path.join(_OLD_STORIES, _s), _to)
    if not [x for x in os.listdir(_OLD_STORIES) if not x.startswith('.')]: shutil.rmtree(_OLD_STORIES, ignore_errors=True)
STORY_FILES = START_FILES + ('diary.jsonl', 'diary.jsonl.rewound')
def _copy_leo(out, with_story):
    os.makedirs(out, exist_ok=True)
    for f in (STORY_FILES if with_story else START_FILES):
        if os.path.exists(os.path.join(LEO, f)): shutil.copy2(os.path.join(LEO, f), os.path.join(out, f))
    for dn in (('selfies', 'references') if with_story else ()):
        if os.path.isdir(os.path.join(LEO, dn)): shutil.copytree(os.path.join(LEO, dn), os.path.join(out, dn), dirs_exist_ok=True)
    for f in ('universe.md', 'preset.json'):
        if os.path.exists(os.path.join(HERE, f)): shutil.copy2(os.path.join(HERE, f), os.path.join(os.path.dirname(out), f))
def story_save(name, page=None):
    name = re.sub(r'\s+', ' ', str(name or '')).strip() or time.strftime('story %-d %b %H:%M')
    base = os.path.join(STORIES, slugify(name) or 'story'); d = base; k = 0
    while os.path.exists(d): k += 1; d = f'{base}-{k}'
    os.makedirs(d); _copy_leo(os.path.join(d, 'leo'), True)
    info = {'name': name, 'saved': time.strftime('%Y-%m-%dT%H:%M:%S'), 'page': page if isinstance(page, dict) else {}}
    open(os.path.join(d, 'story.json'), 'w', encoding='utf-8').write(json.dumps(info, indent=1, ensure_ascii=False))
    return dict(info, path=d)



def story_load(path):
    ""
    d = os.path.abspath(os.path.expanduser(str(path or '')))
    j = os.path.join(d, 'story.json')
    src = next((x for x in (os.path.join(d, 'leo'), os.path.join(d, 'pets', 'leo')) if os.path.isdir(x)), None)
    if not os.path.isfile(j) or not src: raise ValueError('not a story folder (no story.json + leo/)')
    info = json.loads(open(j, encoding='utf-8').read())



    if os.path.isdir(LEO) and os.listdir(LEO): mine = story_save(time.strftime('before load %Y-%m-%d %H.%M.%S')); info['shelved'] = mine['path']
    if os.path.isdir(LEO): shutil.rmtree(LEO)
    shutil.copytree(src, LEO)
    if os.path.exists(os.path.join(LEO, 'pet.json')) and not os.path.exists(os.path.join(LEO, 'leo.json')): os.replace(os.path.join(LEO, 'pet.json'), os.path.join(LEO, 'leo.json'))
    os.makedirs(SELFIES, exist_ok=True); os.makedirs(os.path.join(LEO, '_prev'), exist_ok=True)
    for f in ('universe.md', 'preset.json'):
        if os.path.exists(os.path.join(d, f)): shutil.copy2(os.path.join(d, f), os.path.join(HERE, f))
    tidy_brains()
    return dict(info, path=d)

def leo_state():
    ""
    return {**{'chat_model': '', 'voice': 'heart', 'use_ref': True, 'ref_scale': 0.6, 'voice_speed': 1.05, 'voice_gain': 1.0, 'voice_vary': True,
               'roll_seed': False, 'loras': [], 'face_scale': 0.7, 'use_refs': True, 'video_from': 'last', 'video': {}},
            **leo_cfg(), 'slug': WHO, 'name': persona_name() or 'Leo', 'ref': os.path.exists(os.path.join(PDIR, 'ref.png')), 'refs': refs_list(),
            'face': os.path.exists(os.path.join(PDIR, 'face.png'))}



LESSON = ('protagonist.md', 'persona.md', 'universe.md', 'look.txt', 'memory.md', 'style.txt')

try:
    _b, _u = os.path.join(HERE, 'baked.md'), os.path.join(HERE, 'universe.md')
    if os.path.exists(_b):
        if not os.path.exists(_u): os.rename(_b, _u)
        else: os.makedirs(os.path.join(HERE, '_prev'), exist_ok=True); os.replace(_b, os.path.join(HERE, '_prev', 'baked.md.' + time.strftime('%Y%m%d-%H%M%S')))
except Exception as _e: print('[assistant] baked→universe migration:', _e, flush=True)
def migrate_protagonist():
    ""
    try:
        _r = os.path.join(HERE, 'protagonist.md')
        if os.path.exists(_r):
            _a = os.path.join(leo_dir('leo'), 'protagonist.md'); os.makedirs(leo_dir('leo'), exist_ok=True)
            if not os.path.exists(_a): os.rename(_r, _a)
            else: os.makedirs(os.path.join(HERE, '_prev'), exist_ok=True); os.replace(_r, os.path.join(HERE, '_prev', 'protagonist.md.' + time.strftime('%Y%m%d-%H%M%S')))
    except Exception as _e: print('[assistant] protagonist migration:', _e, flush=True)
migrate_protagonist()

def read(name, default='', slug=None):
    p = lesson_path(name, slug)
    return open(p, encoding='utf-8').read() if os.path.exists(p) else default

def settings():
    try: return json.loads(read('preset.json', '{}'))
    except Exception as e: print('preset.json is not valid JSON:', e); return {}


def diary_path(slug=None): return DIARY if slug in (None, WHO) else os.path.join(leo_dir(slug), 'diary.jsonl')
def diary_tail(n=40, slug=None):
    p = diary_path(slug)
    if not os.path.exists(p): return []
    rows = []
    with open(p, encoding='utf-8') as f:
        for line in f:
            try: rows.append(json.loads(line))
            except Exception: pass
    return rows[-n:]












SYNC_PARTNER = {'0z Leo': '0z PAWS', '0z PAWS': '0z Leo'}
SYNC_FILES = ('persona.md', 'look.txt', 'style.txt', 'memory.md', 'protagonist.md', 'working.md', 'leo.json', 'face.png', 'ref.png')
SYNC_DIRS = ('references', 'selfies')
def sync_partner():
    other = SYNC_PARTNER.get(os.path.basename(LIB.rstrip('/')))
    if not other: return None, 'this library has no partner app'
    o = next((x for x in (os.path.join(os.path.dirname(LIB.rstrip('/')), other, d) for d in ('assistant', 'anai')) if os.path.isdir(x)), None)
    return (o, other) if o else (None, f'{other} has not been opened on this Mac yet')
def sync_now():
    import filecmp
    o_assistant, other = sync_partner()
    if not o_assistant: return {'error': other}
    here = LEO; there = next((x for x in (os.path.join(o_assistant, 'leo'), os.path.join(o_assistant, 'pets', 'leo')) if os.path.isdir(x)), None)
    if not there: return {'error': f'{other} has no Leo yet — open it there once'}
    other_name = lambda f: 'pet.json' if f == 'leo.json' and not os.path.exists(os.path.join(there, 'leo.json')) and os.path.exists(os.path.join(there, 'pet.json')) else f
    stamp = time.strftime('%Y-%m-%d_%H%M%S'); kept = []; moved = {'from_here': [], 'from_there': []}
    def keep(path, side):
        d = os.path.join(HERE, 'sync-history', stamp, side); os.makedirs(d, exist_ok=True)
        shutil.copy2(path, os.path.join(d, os.path.basename(path))); kept.append(side + '/' + os.path.basename(path))

    def rows(f):
        out = []
        if os.path.exists(f):
            for ln in open(f, encoding='utf-8'):
                ln = ln.strip()
                if not ln: continue
                try: out.append(json.loads(ln))
                except Exception: pass
        return out
    a, b = rows(os.path.join(here, 'diary.jsonl')), rows(os.path.join(there, 'diary.jsonl'))
    key = lambda r: (round(float(r.get('t') or 0), 3), r.get('role'), r.get('text'))
    seen, merged = set(), []
    for r in sorted(a + b, key=lambda r: float(r.get('t') or 0)):
        k = key(r)
        if k in seen: continue
        seen.add(k); merged.append(r)
    ka, kb = {key(r) for r in a}, {key(r) for r in b}
    add_here, add_there = len([r for r in merged if key(r) not in ka]), len([r for r in merged if key(r) not in kb])
    body = ''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in merged)
    for d, n, side in ((here, add_here, 'here'), (there, add_there, 'there')):
        f = os.path.join(d, 'diary.jsonl')
        if n:
            if os.path.exists(f): keep(f, side)
            open(f, 'w', encoding='utf-8').write(body)

    pairs = [(os.path.join(here, f), os.path.join(there, other_name(f))) for f in SYNC_FILES] + [(os.path.join(HERE, 'universe.md'), os.path.join(o_assistant, 'universe.md'))]
    for x, y in pairs:
        ex, ey = os.path.exists(x), os.path.exists(y)
        if not (ex or ey) or (ex and ey and filecmp.cmp(x, y, shallow=False)): continue
        if ex and (not ey or os.path.getmtime(x) > os.path.getmtime(y)):
            if ey: keep(y, 'there')
            os.makedirs(os.path.dirname(y), exist_ok=True); shutil.copy2(x, y); moved['from_here'].append(os.path.basename(x))
        else:
            if ex: keep(x, 'here')
            os.makedirs(os.path.dirname(x), exist_ok=True); shutil.copy2(y, x); moved['from_there'].append(os.path.basename(y))

    for dn in SYNC_DIRS:
        dx, dy = os.path.join(here, dn), os.path.join(there, dn)
        for src, dst, side in ((dx, dy, 'from_here'), (dy, dx, 'from_there')):
            if not os.path.isdir(src): continue
            os.makedirs(dst, exist_ok=True)
            for f in os.listdir(src):
                if f.startswith('.') or os.path.exists(os.path.join(dst, f)) or not os.path.isfile(os.path.join(src, f)): continue
                shutil.copy2(os.path.join(src, f), os.path.join(dst, f)); moved[side].append(dn + '/' + f)
    print(f'[sync] ⇄ {other}: +{add_here} rows here, +{add_there} there · {moved} · kept {kept}', flush=True)
    return {'ok': True, 'other': other, 'rows_here': add_here, 'rows_there': add_there, 'from_here': moved['from_here'], 'from_there': moved['from_there'], 'kept': len(kept)}

def diary_rows():
    return diary_tail(10**9)
def diary_write(rows, path=None):
    path = path or DIARY; tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + '\n')
    os.replace(tmp, path)
def diary_shelve(rows, why, path=None):
    if not rows: return
    with open((path or DIARY) + '.rewound', 'a', encoding='utf-8') as f:
        for r in rows: f.write(json.dumps({**r, 'shelved': time.time(), 'why': why}, ensure_ascii=False) + '\n')
def to_trash(path):
    if not path or not os.path.exists(path): return False
    tdir = os.path.expanduser('~/.Trash'); base = os.path.basename(path); dst = os.path.join(tdir, base)
    if os.path.exists(dst): dst = os.path.join(tdir, time.strftime('%Y%m%d-%H%M%S') + '-' + base)
    try: os.rename(path, dst); return True
    except Exception as e: print('[assistant] trash failed', path, e, flush=True); return False








import shutil
def shelve_diary(label):
    if not os.path.exists(DIARY): return None
    prev = prev_dir(); os.makedirs(prev, exist_ok=True)
    name = 'diary.jsonl.' + time.strftime('%Y%m%d-%H%M%S') + '.' + label
    shutil.copy2(DIARY, os.path.join(prev, name)); return name
def rollbacks():
    prev = prev_dir()
    if not os.path.isdir(prev): return []
    return sorted([f for f in os.listdir(prev) if f.startswith('diary.jsonl.')], reverse=True)[:12]
def user_idx(rows): return [i for i, r in enumerate(rows) if r.get('role') == 'user']
def trim_rows(rows, n, where):
    turns = user_idx(rows)
    if len(turns) < 3: return rows, 0
    n = max(1, min(len(turns) - 1, int(n)))
    if where == 'b': a, b = turns[0], turns[n]
    else:
        s = max(0, (len(turns) - n) // 2); e = min(len(turns) - 1, s + n); s = e - n
        a, b = turns[s], turns[e]
    return rows[:a] + rows[b:], b - a








CTX_DEFAULT, CTX_MIN, CTX_MAX = 32768, 4096, 131072
COMPACT_AT_DEFAULT, WARN_GAP = 90, 10
MEMORY_SHARE, MEMORY_NEAR, KEEP_LIVE = 0.20, 0.18, 0.30
FOLD_MAX = 12
CHARS_PER_TOKEN, MODEL_MAX = {}, {}
FOLDING, FOLD_FAILED = set(), {}; FOLD_LOCK = threading.Lock()
MEMORY_HEAD, MEMORY_SINCE = '## how we met', '## since then'

def est_tokens(n, model=None): return int(n / CHARS_PER_TOKEN.get(model, 4.0)) + 1
def msgs_chars(msgs): return sum(len(m.get('content') or '') + 12 for m in msgs)
def leo_model(slug=None):

    return brain_pick(leo_cfg(slug).get('chat_model'), leo_cfg('leo').get('chat_model'), settings().get('chat_model'))
def leo_ctx(slug=None):
    try: return max(CTX_MIN, min(CTX_MAX, int(leo_cfg(slug).get('ctx') or CTX_DEFAULT)))
    except Exception: return CTX_DEFAULT
def compact_at(slug=None):
    try: return max(50, min(95, int(leo_cfg(slug).get('compact_at') or COMPACT_AT_DEFAULT)))
    except Exception: return COMPACT_AT_DEFAULT
def brain_ctx(model):
    ""
    sizes = [leo_ctx()] if leo_model() == model else []
    return max(sizes or [CTX_DEFAULT])
def model_max(model):



    if mlx_name(model) and model not in MODEL_MAX:
        try:
            c = json.load(open(os.path.join(mlx_dir(mlx_name(model)), 'config.json'), encoding='utf-8'))
            MODEL_MAX[model] = int(c.get('max_position_embeddings') or (c.get('text_config') or {})['max_position_embeddings'])
        except Exception: return CTX_MAX

    return MODEL_MAX.get(model, CTX_MAX)
def keep_prev(f, name, slug=None):
    prev = os.path.join(leo_dir(slug or WHO), '_prev'); os.makedirs(prev, exist_ok=True)
    base = os.path.join(prev, name + '.' + time.strftime('%Y%m%d-%H%M%S')); dst, k = base, 2
    while os.path.exists(dst): dst = f'{base}-{k}'; k += 1
    if os.path.exists(f): shutil.copy2(f, dst)
def diary_add(slug, role, text, extra=None):
    row = {'t': time.time(), 'role': role, 'text': text, **(extra or {})}
    with open(diary_path(slug), 'a', encoding='utf-8') as f: f.write(json.dumps(row, ensure_ascii=False) + '\n')
    return row['t']

def working_rows(slug=None):
    ""
    rows = diary_tail(10**9, slug)
    upto = max([r.get('upto', 0) for r in rows if r.get('role') == 'fold'] or [0])
    return [r for r in rows if r.get('t', 0) > upto]
def budget(slug=None, model=None):
    ""
    slug = slug or WHO; model = model or leo_model(slug)
    ctx, at = leo_ctx(slug), compact_at(slug)
    msgs = messages_for([], slug, live=True, fit=False)
    total, head = est_tokens(msgs_chars(msgs), model), est_tokens(len(msgs[0]['content']) + 12, model)
    pct = round(100 * total / ctx)
    return {'ctx': ctx, 'compact_at': at, 'warn_at': at - WARN_GAP, 'tokens': total, 'head': head, 'head_pct': round(100 * head / ctx),
            'memory': est_tokens(len(read('memory.md', slug=slug)), model), 'pct': pct, 'folding': slug in FOLDING,
            'phase': 'fold' if pct >= at else ('warn' if pct >= at - WARN_GAP else 'ok'),
            'cycle': max([r.get('upto', 0) for r in diary_tail(10**9, slug) if r.get('role') == 'fold'] or [0]),
            'brain': model, 'brain_ctx': brain_ctx(model), 'model_max': model_max(model)}

def find_words(text, old, cutoff=0.85, unique=True):
    ""
    old = (old or '').strip()
    if not old: return 'fix needs the old words, then => and the new words'
    n = text.count(old)
    if n == 1 or (n > 1 and not unique): i = text.find(old); return (i, i + len(old))
    if n > 1: return f'those words are in the memory {n} times; quote more of them'
    norm = lambda s: re.sub(r'\s+', ' ', s.lower()).strip()
    grams = lambda s: {s[i:i + 3] for i in range(len(s) - 2)}
    want = norm(old); k = len(want.split()); wg = grams(want); cands = []
    for line in re.finditer(r'[^\n]+', text):
        if len(wg & grams(norm(line.group(0)))) < min(2, len(wg)): continue
        words = list(re.finditer(r'\S+', line.group(0)))
        for size in range(max(1, k - 2), k + 3):
            for s in range(0, max(1, len(words) - size + 1)):
                a, b = line.start() + words[s].start(), line.start() + words[min(len(words), s + size) - 1].end()
                cands.append((difflib.SequenceMatcher(None, want, norm(text[a:b])).ratio(), a, b))
    cands.sort(key=lambda c: -c[0])
    if not cands or cands[0][0] < cutoff: return 'those words are not in the memory; quote them exactly'
    best = cands[0]; rival = next((c for c in cands[1:] if c[2] <= best[1] or c[1] >= best[2]), None)
    if unique and rival and rival[0] >= best[0] - 0.05: return 'those words are close to two places in the memory; quote more of them'
    return (best[1], best[2])
def tidy_memory(text):
    return re.sub(r'(?m)^[ \t]*[-*•][ \t]*(?:\d{1,2} \w{3} \d{4}:)?[ \t]*\n', '', text)

def memory_write(slug, adds=(), fixes=(), origin=False):
    ""
    f = memory_file(slug); old = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    text, adds, done = old, list(adds), {'added': 0, 'fixed': 0, 'kicked': 0, 'skipped': 0}
    for o, n in fixes:
        if not (n or '').strip(): done['skipped'] += 1; continue
        span = find_words(text, o)
        if not isinstance(span, tuple): adds.append(n); continue
        done['kicked'] += text[span[0]:span[1]] != o.strip(); text = text[:span[0]] + n.strip() + text[span[1]:]; done['fixed'] += 1
    lines = []
    for a in map(_tidy, adds):
        if not a or a.lower() in text.lower() or any(x.lower().endswith(': ' + a.lower()) for x in lines): done['skipped'] += 1; continue
        lines.append(f"- {time.strftime('%-d %b %Y')}: {a}"); done['added'] += 1
    if lines:
        block = '\n'.join(lines) + '\n'
        if origin and MEMORY_HEAD not in text:
            rest = text.strip('\n'); text = f"{MEMORY_HEAD}\n{block}\n{MEMORY_SINCE}\n" + (rest + '\n' if rest else '')
        else: text = text + ('' if (not text or text.endswith('\n')) else '\n') + block
    if text != old: keep_prev(f, 'memory.md', slug); open(f, 'w', encoding='utf-8').write(tidy_memory(text))
    return done
def memory_file(slug=None): return os.path.join(leo_dir(slug or WHO), 'memory.md')
def parse_memory_lines(said, echo=''):
    ""
    adds, loose, fixes = [], [], []
    for line in (said or '').splitlines():
        l = line.strip().strip('`').strip()
        m = re.match(r'^(?:[-*•]\s*)?fix\s*:\s*(.+?)\s*(?:=>|->|→|⇒)\s*(.*)$', l, re.I)
        if m: fixes.append((m.group(1).strip().strip('"“”\'<> '), m.group(2).strip().strip('"“”\'<> '))); continue
        dashed = bool(re.match(r'^(?:[-*•]|\d+[.)])\s', l))
        l = re.sub(r'^(?:[-*•]|\d+[.)])\s*', '', l)
        l = re.sub(r'^(?:one thing to remember|a thing to remember|to remember|memory|remember|new)\s*:\s*', '', l, flags=re.I)
        l = re.sub(r'^<\s*(.*?)\s*>\.?$', r'\1', l)
        if not l or '<' in l or l.startswith('#') or l.endswith(':') or re.match(r'^(?:sure|okay|ok|here|these|got it)\b', l, re.I): continue
        for part in (l.split(';') if l.count(';') >= 2 else [l]):
            if len(part.split()) >= 4 and not (echo and _tidy(part).lower() in echo.lower()): (adds if dashed else loose).append(part.strip())
    if not adds and len(loose) >= 2: adds = loose
    return adds[:FOLD_MAX], fixes[:FOLD_MAX]

def memory_free_lines(text):
    ""
    free, origin = [], False
    for i, l in enumerate(text.split('\n')):
        s = l.strip()
        if s.lower() == MEMORY_HEAD: origin = True; continue
        if not s or s.startswith('#'): origin = False; continue
        if not origin: free.append(i)
    return free
def compress_tail(slug, numbered):
    him = him_word(slug)
    return ("## one job: make room in your memory\n"
            "Your notes under \"what you remember\" have grown past their room. These are the ones you may combine, numbered:\n"
            f"{numbered}\n"
            "Combine lines that belong together and shorten wordy ones. Keep every fact, name and feeling. Write only lines like these, nothing else:\n"
            "3, 7, 12 => one line that holds all three\n"
            "5 => the same memory, shorter\n"
            f"How you and {him} met is not numbered and stays as written. Use each number once at most.")
def compress_memory(slug=None, model=None):
    ""
    slug = slug or WHO; model = model or leo_model(slug); f = memory_file(slug)
    text = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    lines, free = text.split('\n'), memory_free_lines(text)
    if len(free) < 4: return 0
    numbered = '\n'.join(f'{n}. {lines[i].strip()}' for n, i in enumerate(free, 1))
    said = ollama_stream(model, messages_for([{'role': 'user', 'content': compress_tail(slug, numbered)}], slug, fit=False),
                         lambda s: None, {'temperature': 0.3, 'num_predict': 1200})
    used, edits = set(), []
    for l in said.splitlines():
        m = re.match(r'^\s*([0-9][0-9,\s&and]*?)\s*(?:=>|->|→|⇒)\s*(.+)$', l.strip())
        if not m: continue
        nums = [int(x) for x in re.findall(r'\d+', m.group(1))]
        if not nums or any(n < 1 or n > len(free) for n in nums): continue
        idx = sorted({free[n - 1] for n in nums}); new = _tidy(re.sub(r'^[-*•]?\s*(?:\d{1,2} \w{3} \d{4}:\s*)?', '', m.group(2)))
        if used & set(idx) or len(new.split()) < 3 or (len(idx) > 1 and len(new) < 0.25 * sum(len(lines[i]) for i in idx)): continue
        used |= set(idx); edits.append((idx, new))
    if not edits: return 0
    for idx, new in edits:
        dm = re.match(r'^\s*[-*•]\s*(\d{1,2} \w{3} \d{4}):', lines[idx[0]])
        lines[idx[0]] = f'- {dm.group(1)}: {new}' if dm else f'- {new}'
        for i in idx[1:]: lines[i] = None
    keep_prev(f, 'memory.md', slug); open(f, 'w', encoding='utf-8').write('\n'.join(l for l in lines if l is not None))
    return len(edits)

def fold_tail(slug, kept_first, first_fold):
    him = him_word(slug); where = ''
    if kept_first:
        words = _tidy(kept_first.get('text') or '').split()
        where = f', up to where {him} says "{" ".join(words[:12])}{"…" if len(words) > 12 else ""}"'



    mem = read('memory.md', slug=slug).strip()
    return ("## one job: fold your memory\n"
            f"Your working memory is nearly full. The older part of this conversation, from the start{where}, is about to leave it.\n"
            f"Write down what matters from it: what happened, names, places, what {him} likes and how {him} felt, promises, open threads, running jokes.\n"
            f"Write each memory on its own line, starting with a dash and a space. Use names, never he or she. At most {FOLD_MAX} lines, each under 30 words.\n"
            + (f"These are your first notes: they become how you and {him} met, and they stay as written.\n" if first_fold else '')
            + ("When the conversation changed something your notes under \"what you remember\" already say, write a line that starts with fix: then the "
               "exact old words from your notes, then =>, then the new words. Skip what your notes already say.\n" if mem else '')
            + "Write nothing else.")
def fold(slug=None, model=None, why='hand', claimed=False):
    ""
    slug = slug or WHO; model = model or leo_model(slug)
    if not claimed:
        with FOLD_LOCK:
            if slug in FOLDING: return {'error': 'already folding'}
            FOLDING.add(slug)
    t0 = time.time()
    try:
        rows = working_rows(slug)
        talk = lambda rs: sum(1 for r in rs if r.get('role') in ('user', 'assistant', 'guest'))
        if talk(rows) < 6: return {'error': 'not enough to fold yet — keep chatting'}
        keep, acc, split = KEEP_LIVE * leo_ctx(slug), 0, len(rows)
        for i in range(len(rows) - 1, -1, -1):
            acc += est_tokens(len(rows[i].get('text') or '') + 12, model)
            if acc > keep: break
            split = i
        while split < len(rows) and rows[split].get('role') != 'user': split += 1
        if talk(rows[:split]) < 4:
            users = [i for i, r in enumerate(rows) if r.get('role') == 'user']
            split = users[len(users) // 2] if len(users) >= 2 else 0
        older = rows[:split]; kept_first = rows[split] if split < len(rows) else None
        if talk(older) < 2: return {'error': 'not enough to fold yet — keep chatting'}
        first = MEMORY_HEAD not in read('memory.md', slug=slug)

        tail = fold_tail(slug, kept_first, first)
        said = ollama_stream(model, messages_for([{'role': 'user', 'content': tail}], slug, fit=False),
                             lambda s: None, {'temperature': 0.3, 'num_predict': 700})
        adds, fixes = parse_memory_lines(re.sub(r'\[[^\]\n]*\]?', '', said), echo=tail)
        if not adds and not fixes:
            FOLD_FAILED[slug] = time.time()
            print(f'[fold] {slug} · {why} · the clone wrote no memory lines; nothing folded. It said: {said[:500]!r}', flush=True)
            return {'error': 'nothing was written to keep, so nothing folded; try again'}
        done = memory_write(slug, adds, fixes, origin=first)
        upto = (kept_first['t'] - 0.0005) if kept_first else max(r.get('t', 0) for r in older)
        diary_add(slug, 'fold', f"You folded the older part of the conversation into your notes: {done['added']} new, {done['fixed']} corrected.",
                  {'upto': upto, 'why': why, **done})

        combined = compress_memory(slug, model) if est_tokens(len(system_prompt(slug)), model) >= MEMORY_NEAR * leo_ctx(slug) else 0
        FOLD_FAILED.pop(slug, None)
        print(f"[fold] {slug} · {why} · {len(older)} rows out, {len(rows) - split} kept · +{done['added']} · {done['fixed']} fixed "
              f"({done['kicked']} by the fuzzy kick) · {combined} combined · {round(time.time() - t0, 1)}s", flush=True)
        return {'ok': True, 'folded': len(older), 'kept': len(rows) - split, 'combined': combined, **done}
    except Exception as e:
        FOLD_FAILED[slug] = time.time(); print(f'[fold] {slug} · {why} · {e}', flush=True); return {'error': str(e)[:200]}
    finally:
        FOLDING.discard(slug)
def last_fold_t(rows): return max([r.get('t', 0) for r in rows if r.get('role') == 'fold'] or [0])


def warned(slug=None):
    rows = working_rows(slug); lf = last_fold_t(rows)
    return any(r.get('role') == 'note' and r.get('kind') == 'memory' and r.get('t', 0) > lf for r in rows)
def after_turn(slug=None, model=None):
    ""
    slug = slug or WHO
    try:
        b = budget(slug, model)
        if b['phase'] == 'fold':
            with FOLD_LOCK:
                go = slug not in FOLDING and time.time() - FOLD_FAILED.get(slug, 0) > 180
                if go: FOLDING.add(slug)
            if go: threading.Thread(target=fold, args=(slug, model, 'auto', True), daemon=True).start()
        elif b['phase'] == 'warn' and not warned(slug):


            diary_add(slug, 'note', f"This conversation fills {b['pct']}% of your window. When the moment is right, offer {him_word(slug)} a short "
                      "break so you can fold the older part of the conversation into your notes.", {'kind': 'memory'})
    except Exception as e: print('[ctx] after_turn', e, flush=True)









def diary_put(role, text, extra=None):
    row = {'t': time.time(), 'role': role, 'text': text}
    if extra: row.update(extra)
    with open(DIARY, 'a', encoding='utf-8') as f: f.write(json.dumps(row, ensure_ascii=False) + '\n')
    return row['t']







import datetime as _dt
STAMP_LINE = re.compile(r'^[ \t]*[\[(]?(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w* \d{1,2} \w{3,9} \d{4}\b', re.M)
def cut_stamped(text):
    ""
    m = STAMP_LINE.search(text or '')
    return (text[:m.start()].rstrip(), True) if m and m.start() > 0 else (text, False)
def clock_tz():
    tz = settings().get('tz') or ''
    if tz:
        try:
            from zoneinfo import ZoneInfo; return ZoneInfo(tz)
        except Exception: pass
    return None
def stamp(t=None, tz=False):
    tz = clock_tz() if tz is False else tz
    d = _dt.datetime.fromtimestamp(t or time.time(), tz) if tz else _dt.datetime.fromtimestamp(t or time.time())
    return d.strftime('%a %-d %b %Y · %-I:%M %p')


def system_prompt(slug=None):
    persona = read('persona.md', slug=slug).strip()
    look = read('look.txt', slug=slug).strip()
    baked = read('universe.md').strip()




    who, about = protagonist(slug)
    prot = ('## the protagonist\nThe human you talk with' + (f' is {who}' if who else '') + (f'. {about}' if about else '.')) if (who or about) else ''
    mem = read('memory.md', slug=slug).strip()




    return ((prot + '\n\n') if prot else '') + (persona
            + (f"\n\n{baked}" if baked else '')
            + (f"\n\n## how you look (your pictures show this)\n{look}" if look else '')
            + picture_block(slug)


            + ((hands_native_block(slug) if chat_native(leo_model(slug)) and (slug or WHO) == WHO else tools_block(slug) + hands_block(slug)))
            + grip_block(slug, chat_native(leo_model(slug)) and (slug or WHO) == WHO)
            + voice_block(slug)
            + (f"\n\n## what you remember\n{mem}" if mem else ''))







_TOOLS_SEEN = [0, []]
def app_tools():
    if time.time() - _TOOLS_SEEN[0] > 60:



        try: _TOOLS_SEEN[1] = [t for t in cloud_door().tools().get('tools', []) if t.get('ready') and not t.get('dynamic')]
        except Exception: _TOOLS_SEEN[1] = []
        _TOOLS_SEEN[0] = time.time()
    return _TOOLS_SEEN[1]
def tools_block(slug=None):
    if (slug or WHO) != 'leo': return ''
    tools = app_tools()
    if not tools: return ''
    lines = '\n'.join(f"- {t['id']}: {t['name']}. {(t.get('note') or '').split('. ')[0].rstrip('.')}." for t in tools)
    return ("\n\n## the app's tools\nYou can offer to make something with one of the app's tools. Put ONE line in your reply, on its own line:\n"
            "[tool: tool-id | the complete prompt for that tool]\n"
            "The user sees a card with a Run button; nothing runs until they press it, and the result appears in the chat and in their library. "
            "Offer a tool when the user asks for an image, a video clip, music or speech, or when one would clearly help. Write the prompt the way a "
            "director briefs a crew: subject, action, setting, light; for video also the sound and any spoken line, and roughly how long. "
            "One tool line per reply." + ('' if NO_LOCAL else " For a picture of yourself, use the picture line instead.") + "\nTools ready now:\n" + lines)

def hands_block(slug=None):
    me = persona_name(slug); him = him_word(slug)
    lines = [f"[adjust: {me} | persona | the whole new text of who you are]",
             f"[adjust: {me} | look | the whole new text of how you look]",
             f"[adjust: {me} | memory | one new thing to remember]",
             f"[adjust: {me} | memory | fix: the exact old words => the new words]",

             ]



    return ("\n\n## changing your own settings\nYou can propose a change to your own persona, look or memory. Each change is ONE "
            "bracket line, on its own line:\n"
            + '\n'.join(lines) + "\n"
            "A line is a proposal: the user sees a card and approves or declines it. Ask in words first, unless they asked you for the change. "
            "One change per reply. A picture is never a change" + (". " if NO_LOCAL else ": when they ask for a picture, use the picture line. ") +
            "When a receipt says a change was approved, it is done: do not propose it again. "
            "A memory line adds something new. When something contradicts your memory, correct it: the old words => the new words. "
            "After an approval you answer their last message again with the change in effect. After a decline, let it go.")













def grip_recipes():
    try: return grip_door().listing()['recipes']
    except Exception: return []
def grip_menu():
    return '\n'.join(f"- {r['verb']}: {r['blurb']}. params: " + ', '.join(f"{p['name']}{'' if p['required'] else '?'} ({p['type']})" for p in r['params']) for r in grip_recipes())
def grip_block(slug=None, native=False):
    if (slug or WHO) != 'leo' or not grip_recipes(): return ''
    how = ("Call offer_grip with the verb and its params." if native else
           "Put ONE line in your reply, on its own line, the params as JSON:\n[grip: verb | {\"path\": \"/Users/…/take.mp4\", \"step\": 5}]")
    return ("\n\n## the grip: Leonardo's edit recipes\nYou can offer to run one of the edit recipes on the user's own files (local, free). " + how + " "
            "The user sees the recipe's form under your words, filled in, and presses Run; they can change any field first. Nothing has run until they press it, "
            "so never say a thing is made. Paths are full paths on their Mac. A ? param may be left out. One card per reply.\nThe recipes:\n" + grip_menu())
def grip_card(verb, params):
    ""
    try: verb, _ = grip_door().check(str(verb or '').strip(), params if isinstance(params, dict) else {})
    except Exception as e: return '', str(e)
    return '[grip: ' + verb + ' | ' + json.dumps(params, ensure_ascii=False) + ']', ''

def chat_native(model):
    return bool(model) and (cloud_name(model) or ('', ''))[0] == 'anthropic' and settings().get('chat_lane') != 'text'
def hands_native_block(slug=None):
    return ("\n\n## your hands\nYou have two tools. offer_tool puts a card with a Run button in front of the user, to make a picture, a clip, "
            "music or speech with one of the app's tools. change_myself puts a card in front of them to change your own persona, look or memory, "
            "which they approve or decline. A call only ever makes a card: nothing runs and nothing changes until they press it, so never say a "
            "thing is made or changed. One card per reply. When a receipt says a change was approved, it is done: do not propose it again. After an "
            "approval you answer their last message again with the change in effect. After a decline, let it go.")
def chat_tools():
    me = persona_name(); tools = app_tools(); out = []
    if tools:
        out.append({'name': 'offer_tool', 'description': "Offer to make something with one of the app's tools: the user sees a card with a Run button, and the result lands in the chat "
                    "and their library when they press it. Offer one when they ask for an image, a video clip, music or speech, or when one would clearly help." + ('' if NO_LOCAL else " For a picture of "
                    "yourself, write the picture line instead.") + " The tools ready now:\n" +'\n'.join(f"- {t['id']}: {t['name']}. {(t.get('note') or '').split('. ')[0].rstrip('.')}." for t in tools),
                    'input_schema': {'type': 'object', 'properties': {
                        'tool': {'type': 'string', 'enum': [t['id'] for t in tools], 'description': 'the tool'},
                        'prompt': {'type': 'string', 'description': 'the complete prompt, written the way a director briefs a crew: subject, action, setting, light; for video also the sound, any spoken line, and roughly how long'}},
                        'required': ['tool', 'prompt']}})
    out.append({'name': 'change_myself', 'description': f"Propose a change to your own ({me}'s) persona, look or memory. The user sees a card and approves or declines it. Ask in words "
                "first, unless they asked you for the change. A picture is never a change. A memory change adds one new thing; to correct a memory that is wrong, give "
                "the exact old words in old and the new words in text (empty text removes them).",
                'input_schema': {'type': 'object', 'properties': {
                    'part': {'type': 'string', 'enum': ['persona', 'look', 'memory']},
                    'text': {'type': 'string', 'description': 'persona or look: the WHOLE new text. memory: the one new thing to remember, or, with old, the words that replace old'},
                    'old': {'type': 'string', 'description': 'memory corrections only: the exact old words in your memory'}},
                    'required': ['part', 'text']}})
    rs = grip_recipes()
    if rs: out.append({'name': 'offer_grip', 'description': "Offer to run one of Leonardo's edit recipes on the user's files: they see its form, filled in, and press Run. The recipes:\n" + grip_menu(),
                       'input_schema': {'type': 'object', 'properties': {'verb': {'type': 'string', 'enum': [r['verb'] for r in rs]}, 'params': {'type': 'object', 'description': 'the recipe\'s params by name'}}, 'required': ['verb', 'params']}})
    return out
def chat_hand(name, inp, cards):
    ""
    inp = inp if isinstance(inp, dict) else {}
    one = lambda t: re.sub(r'\s+', ' ', str(t or '')).replace('[', '(').replace(']', ')').strip()
    if cards: return '', 'One card per reply: that one was not made. Finish your reply in words.', True
    if name == 'offer_tool':
        tid = str(inp.get('tool') or '').strip(); t = next((x for x in app_tools() if x['id'] == tid), None)
        if not t: return '', 'no such tool: ' + tid + '. The tools: ' + ', '.join(x['id'] for x in app_tools()), True
        if not one(inp.get('prompt')): return '', 'the prompt is empty: write the whole prompt for the tool', True
        return (f"[tool: {tid} | {one(inp['prompt'])}]", f"The card is in front of them now: {t['name']}, with your prompt. Nothing has run: it runs only when they press Run, "
                "and the result will appear in the chat and their library. Do not say it is made. Finish your reply in words, briefly.", False)
    if name == 'change_myself':
        part = str(inp.get('part') or '').strip().lower(); text = str(inp.get('text') or '').replace('[', '(').replace(']', ')').strip()
        if part not in ('persona', 'look', 'memory'): return '', 'part is persona, look or memory', True
        old = one(inp.get('old')) if part == 'memory' else ''
        line = f"[adjust: {persona_name()} | {part} | " + (f"fix: {old} => {one(text)}" if old else (one(text) if part == 'memory' else text)) + ']'
        a = kick_act(line); why = lint_act(a)
        if why: return '', why + '. No card was made.', True
        return (line, f"The card is in front of them: {persona_name()} {ask_act(a)}. Nothing has changed yet: they approve or decline it. Do not say it is done. Finish your reply in words.", False)
    if name == 'offer_grip':
        line, why = grip_card(inp.get('verb'), inp.get('params'))
        if why: return '', why + '. No card was made: fix the call.', True
        return (line, f"The {inp.get('verb')} form is in front of them, filled in. Nothing has run: it runs only when they press Run. Do not say it is made. Finish your reply in words, briefly.", False)
    return '', f'no tool named {name}', True
def chat_hands_stream(name, key, body, last, reason):
    ""
    msgs = list(body['messages']); cards = 0; t0 = time.time(); first = None
    body = dict(body, tools=chat_tools())
    for rnd in range(4):
        last.pop('done', None); last.pop('finish_reason', None)
        req = urllib.request.Request('https://api.anthropic.com/v1/messages', data=json.dumps(dict(body, messages=msgs)).encode(),
                                     headers={'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'})
        try: r = urllib.request.urlopen(req, timeout=600)
        except urllib.error.HTTPError as e: raise urllib.error.URLError(f'Anthropic refused {name}: {reason(e)}')
        blocks = {}; stop = None
        with r:
            for line in r:
                t = line.decode('utf-8', 'replace').strip()
                if not t.startswith('data:'): continue
                try: j = json.loads(t[5:].strip())
                except Exception: continue
                k = j.get('type')
                if k == 'content_block_start':
                    b = dict(j.get('content_block') or {}); blocks[j.get('index', len(blocks))] = b
                    if b.get('type') == 'tool_use': b['_json'] = ''
                elif k == 'content_block_delta':
                    b = blocks.get(j.get('index')); d = j.get('delta') or {}; dt = d.get('type')
                    if b is None: continue
                    if dt == 'text_delta':
                        b['text'] = b.get('text', '') + d.get('text', '')
                        if d.get('text'):
                            if first is None: first = time.time()
                            yield d['text']
                    elif dt == 'thinking_delta': b['thinking'] = b.get('thinking', '') + d.get('thinking', '')
                    elif dt == 'signature_delta': b['signature'] = d.get('signature', '')
                    elif dt == 'input_json_delta': b['_json'] = b.get('_json', '') + d.get('partial_json', '')
                elif k == 'content_block_stop':
                    b = blocks.get(j.get('index'))
                    if b and b.get('type') == 'tool_use':
                        try: b['input'] = json.loads(b.pop('_json') or '{}')
                        except Exception: b['input'] = {}; b['_bad'] = True
                elif k == 'message_delta' and (j.get('delta') or {}).get('stop_reason'): stop = j['delta']['stop_reason']
                elif k == 'error': raise urllib.error.URLError(f"Anthropic: {(j.get('error') or {}).get('message')}")
        turn = [blocks[i] for i in sorted(blocks)]
        if stop != 'tool_use':
            last['done'] = True; last['finish_reason'] = stop; break
        results = []
        for b in turn:
            if b.get('type') != 'tool_use': continue
            if b.pop('_bad', False): line, text, err = '', 'the call did not parse; send it again', True
            else: line, text, err = chat_hand(b.get('name'), b.get('input'), cards)
            print(f"[hands] {b.get('name')} → {'card' if line else 'refused: ' + text[:80]}", flush=True)
            if line: cards += 1; yield '\n\n' + line + '\n\n'
            results.append({'type': 'tool_result', 'tool_use_id': b.get('id'), 'content': text, 'is_error': err})
        msgs = msgs + [{'role': 'assistant', 'content': turn}, {'role': 'user', 'content': results}]
    else: last['done'] = True; last['finish_reason'] = 'tool_use'
    last['prompt_eval_duration'] = int(((first or time.time()) - t0) * 1e9)




















def picture_block(slug=None):
    if NO_LOCAL: return ''
    me = persona_name(slug); who = protagonist(slug)[0]




    return ("\n\n## making a picture\nWhen the user asks you for a picture, or one would help, put ONE line in your reply, on its own:\n"
            "[picture: …]\n"
            "Inside it, one short sentence as its caption: what you are doing, the look on your face, and where. "
            "Say I and me for yourself. The user is behind the camera: never in the picture and never named in it" + (f" (never write {who})" if who else '') + ". "
            "Your usual look is already known: say only what this moment changes (in a coat, soaked). One picture per reply at most.\n"
            "For example: [picture: me at the editing desk, leaning toward the monitor, grinning, late evening]")





def voice_block(slug=None):


    cfg = leo_cfg(slug)
    tags = ''
    if str(cfg.get('voice') or '').startswith('clone:chatterbox:') and cfg.get('voice_tags', True):
        tags = ("\n\n## expression in your voice\nYour replies are read aloud in a voice that can laugh, sigh and change tone. Put a tag right before the words it belongs to:\n"
                "[laugh] [chuckle] [sigh] [gasp] [groan] [sniff] [whispering] [happy] [sarcastic] [surprised] [angry] [fear] [crying]\n"
                "Use one only when it fits, never more than two in a reply. They are heard, never shown.")
    return tags
    if not cfg.get('voice_vary', True): return tags
    return tags + ("\n\n## speaking pace\nYour replies may be read aloud. You can set the pace: right before the words, put ONE tag:\n"
            "[voice: slow]\n"
            "Pace is slow, normal or fast. It holds until your next [voice: …] tag, and every reply starts at normal pace. Use it sparingly, "
            "and never explain the tag. It is the only other square-bracket line you may write, besides the picture line.")

def messages_for(client_msgs, slug=None, live=False, fit=True):
    ""
    hist = []; wr = working_rows(slug); lf = last_fold_t(wr); tz = clock_tz()




    at = lambda r, text: text
    for r in map(her_words, wr):
        if r['role'] == 'note' and r.get('kind') == 'memory' and r.get('t', 0) < lf: continue
        if r['role'] == 'note' and r.get('kind') == 'failed': continue
        if r['role'] == 'user':

            c = r['text']

            if r.get('seen'): c += f"\n\n[he handed you a picture. A small local vision model describes it: {r['seen']}]"
            hist.append({'role': 'user', 'content': at(r, c)})
        elif r['role'] == 'assistant': hist.append({'role': 'assistant', 'content': r['text']})
        elif r['role'] == 'guest': hist.append({'role': 'user', 'content': at(r, f"{r.get('name') or r.get('who')}: {r['text']}")})
        elif r['role'] == 'note': hist.append({'role': 'user', 'content': at(r, ('[memory] ' if r.get('kind') == 'memory' else '[receipt] ') + r['text'])})
        elif r['role'] == 'fold': hist.append({'role': 'user', 'content': at(r, '[memory] ' + r['text'])})
        elif r['role'] == 'selfie' and r.get('who') and r.get('who') != (slug or WHO): hist.append({'role': 'user', 'content': at(r, f"({r.get('name') or r['who']} sent a picture: {r['text']})")})
    out = []
    for m in hist:
        if out and out[-1]['role'] == m['role']: out[-1]['content'] += '\n\n' + m['content']
        else: out.append(dict(m))
    sysm = system_prompt(slug)
    now = f"({stamp(None, tz)})"









    msgs = [{'role': 'system', 'content': sysm, **({'hands': True} if (slug or WHO) == WHO and chat_native(leo_model(slug)) else {})}] + out + [dict(m) for m in client_msgs]
    if fit: msgs = fit_window(msgs, slug)
    if live:






        tail = '\n\n'.join(x for x in (watch_line(), now) if x)
        if msgs[-1]['role'] == 'user': msgs[-1]['content'] = msgs[-1]['content'] + '\n\n' + tail
        else: msgs.append({'role': 'user', 'content': tail})
    return msgs

def fit_window(msgs, slug=None):
    ""
    model = leo_model(slug); cap = int(leo_ctx(slug) * 0.97) - 512
    if len(msgs) <= 4 or est_tokens(msgs_chars(msgs), model) <= cap: return msgs
    head, rest, dropped = msgs[:3], msgs[3:], 0
    while len(rest) > 1 and est_tokens(msgs_chars(head + rest), model) > cap: rest = rest[1:]; dropped += 1
    while len(rest) > 1 and rest[0]['role'] == head[-1]['role']: rest = rest[1:]; dropped += 1
    print(f'[ctx] {slug or WHO} · past her window: {dropped} older messages left what she sees this turn (the diary keeps them)', flush=True)
    return head + rest





def http_json(url, body=None, timeout=600):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={'content-type': 'application/json'})
    with urllib.request.urlopen(req, timeout=timeout) as r: return json.loads(r.read())


















OLLAMA_AS_MLX = {
    'dolphin3:latest': 'gemma-4-e4b', 'dolphin3': 'gemma-4-e4b',
    'hf.co/dphn/dolphin-2.9.3-mistral-nemo-12b-gguf:Q4_K_M': 'mistral-nemo-12b',
    'hf.co/mradermacher/gemma-4-12B-it-heretic-GGUF:Q4_K_M': 'gemma-4-12b',
}
LEO_BRAIN = 'gemma-4-e4b'
def leo_brain():
    ""
    if NO_LOCAL: return ''
    f = os.path.join(MLX_BRAINS, LEO_BRAIN)
    return 'mlx:' + f if mlx_whole(f) else ''
def brain_canon(model):
    ""
    m = str(model or '')
    f = OLLAMA_AS_MLX.get(m)
    if not f: return m
    if mlx_whole(os.path.join(MLX_BRAINS, f)): return 'mlx:' + os.path.join(MLX_BRAINS, f)
    return leo_brain() or m
def mlx_name(model):
    ""
    m = brain_canon(model)
    return m[4:] if m.startswith('mlx:') and len(m) > 4 else None









KEEPER = 'http://127.0.0.1:' + (os.environ.get('OZ_KEEPER_PORT') or '7991')
def brain_repo(name):
    ""
    if not name: return ''
    if not os.path.isabs(name): return name
    try:
        src = str(json.load(open(os.path.join(name, 'pack.json'), encoding='utf-8')).get('source') or '').split()
        if src: return src[0]
    except Exception: pass
    tail = '/'.join(os.path.normpath(name).split(os.sep)[-2:])
    return next((r['repo'] for r in PACK_STARTER if r['path'] == tail), '')
def yocal_row():
    ""
    try: return next((e for e in http_json(KEEPER + '/status', timeout=2).get('engines', []) if e.get('name') == 'yocal'), None)
    except Exception: return None


def yocal_twin(name, port, always=False):
    ""
    y = yocal_row()
    if not y or not y.get('model') or (not always and brain_repo(name) != y['model']): return None
    try: r = http_json(KEEPER + '/', {'op': 'hold', 'engine': 'yocal', 'who': f'Leonardo :{port} → yocal', 'pid': os.getpid(), 'wait': True}, timeout=300)
    except Exception as e: print(f'[brain] the keeper did not hold yocal ({e}); Leo\'s own copy', flush=True); return None
    if not r.get('ok') or r.get('ready') is False: print(f'[brain] yocal not held ({r.get("error") or "not answering"}); Leo\'s own copy', flush=True); return None
    return (f"http://127.0.0.1:{y['port']}", y['model'])
def mlx_dir(name):
    ""
    if not name: return None
    if os.path.isabs(name): return name if os.path.isdir(name) else None
    repo = os.path.join(HF_HUB, 'models--' + name.replace('/', '--'))
    try: rev = open(os.path.join(repo, 'refs', 'main'), encoding='utf-8').read().strip()
    except Exception: return None
    d = os.path.join(repo, 'snapshots', rev)
    return d if os.path.isdir(d) else None
def mlx_whole(folder):
    ""
    if not folder or not os.path.isdir(folder): return False

    if not os.path.exists(os.path.join(folder, 'model.safetensors.index.json')):
        return all(os.path.isfile(os.path.join(folder, f)) for f in ('config.json', 'tokenizer_config.json', 'model.safetensors'))
    if not all(os.path.isfile(os.path.join(folder, f)) for f in ('config.json', 'model.safetensors.index.json', 'tokenizer_config.json')): return False
    try: shards = set(json.load(open(os.path.join(folder, 'model.safetensors.index.json'), encoding='utf-8')).get('weight_map', {}).values())
    except Exception: return False
    return bool(shards) and all(os.path.isfile(os.path.join(folder, f)) for f in shards)
def mlx_models():
    ""
    out = []
    if NO_LOCAL: return out
    if not mlx_door(): return out


    try:

        for d in []:
            if not d.startswith('models--'): continue
            repo = d.split('--', 1)[1].replace('--', '/')

            if mlx_whole(mlx_dir(repo)): out.append('mlx:' + repo)
    except Exception: pass


    for root in (MLX_BRAINS,):
        try:
            for d in sorted(os.listdir(root)):
                if mlx_whole(os.path.join(root, d)): out.append('mlx:' + os.path.join(root, d))
        except Exception: pass
    return out
def brain_label(model):
    ""
    m = str(model or '')
    if thinks(m): return brain_label(think_base(m)) + ' · thinking'
    if cloud_name(m): return f"{cloud_name(m)[1]} · {CLOUD_NAMES[cloud_name(m)[0]]}"
    n = mlx_name(m)
    named = settings().get('brain_labels') or {}
    if isinstance(named, dict) and named.get(m): return str(named[m])
    if not n: return m[:-len(':latest')] if m.endswith(':latest') else m
    if not os.path.isabs(n): return n.split('/')[-1]
    try: return str(json.load(open(os.path.join(n, 'pack.json'), encoding='utf-8')).get('label') or '').strip() or os.path.basename(n.rstrip('/'))
    except Exception: return os.path.basename(n.rstrip('/'))
def mlx_up():
    if not mlx_door(): return False
    try: return http_json(MLX + '/health', timeout=2).get('status') in ('ok', 'healthy')
    except Exception: return False
def mlx_script(name): return os.path.join(HERE, name)
def mlx_door():
    ""
    return not MLX_OWN or os.path.exists(mlx_script('mlx-start.sh'))
def mlx_wake():
    ""
    with MLX_LOCK:
        if mlx_up(): return True
        if not (MLX_OWN and os.path.exists(mlx_script('mlx-start.sh'))): return False
        try: subprocess.run(['bash', mlx_script('mlx-start.sh')], env={**os.environ, 'MLX_PORT': str(MLX_PORT), 'LEO_LIB': LIB},
                            stdin=subprocess.DEVNULL, capture_output=True, timeout=60)
        except Exception as e: print(f'[brain] mlx-start.sh: {e}', flush=True)
        for _ in range(60):
            if mlx_up():
                print(f'[brain] the MLX brain is up on {MLX}', flush=True)
                threading.Thread(target=eyes_wake, daemon=True).start()
                return True
            time.sleep(0.5)
        return False
def mlx_stop():
    ""
    global MLX_LAST, MLX_TIDY_LATE
    if not (MLX_OWN and os.path.exists(mlx_script('mlx-stop.sh'))): return False
    with MLX_LOCK:
        if MLX_BUSY:
            MLX_TIDY_LATE = True; print(f'[brain] the MLX brain is mid-reply ({MLX_BUSY} in flight); it goes down when the last one ends', flush=True)
            return False
        try: r = subprocess.run(['bash', mlx_script('mlx-stop.sh')], env={**os.environ, 'MLX_PORT': str(MLX_PORT)}, stdin=subprocess.DEVNULL,
                                capture_output=True, text=True, timeout=30); print('[brain] ' + (r.stdout or r.stderr or '').strip(), flush=True)
        except Exception as e: print(f'[brain] mlx-stop.sh: {e}', flush=True); return False
        MLX_LAST = None; MLX_TIDY_LATE = False
    eyes_rest()
    return True
def turn_model(who=None, req=None):
    ""

    return brain_pick((req or {}).get('model'), leo_cfg(who).get('chat_model'), settings().get('chat_model'))






def loaded_brains():







    return [MLX_SERVER] if MLX_OWN and mlx_up() else []









RENDERING = {'on': False, 't': 0}
def deep_clear():
    global _ear, _mouth_proc
    out = []
    if MLX_OWN and os.path.exists(mlx_script('mlx-stop.sh')):
        try: subprocess.run(['bash', mlx_script('mlx-stop.sh')], env={**os.environ, 'MLX_PORT': f'{MLX_PORT} {EYES_PORT}'}, stdin=subprocess.DEVNULL,
                            capture_output=True, text=True, timeout=30); out.append('brain + eyes down')
        except Exception as e: out.append(f'brain: {e}')
    try:
        if _mouth_proc and _mouth_proc.poll() is None: _mouth_proc.terminate(); _mouth_proc.wait(timeout=10)
        subprocess.run(['pkill', '-f', os.path.join(HERE, 'mouth.py')], capture_output=True)
        _mouth_proc = None; out.append('voices down')
    except Exception as e: out.append(f'voices: {e}')
    _PARAKEET.clear(); _ear = None
    try:
        import gc; gc.collect()
        import mlx.core as _mx; _mx.clear_cache()
    except Exception: pass
    out.append('ear dropped')
    return out
def warm_leo(tag='wake'):
    try:
        if not mlx_wake(): return
        who = WHO; model = leo_model(who); name = mlx_name(model)
        if not name: return
        t = time.time()
        ollama_stream(model, messages_for([], slug=who, live=True), lambda s: None, {'num_predict': 1})
        print(f'[{tag}] awake · warmed on {os.path.basename(name)} in {time.time() - t:.1f}s', flush=True)
    except Exception as e: print(f'[{tag}] warm: {e}', flush=True)
def render_sleep():
    RENDERING.update(on=True, t=time.time())
    out = deep_clear()
    print('[render] resting for the video · ' + ' · '.join(out), flush=True)
    return out
def render_wake():
    RENDERING.update(on=False)
    threading.Thread(target=warm_leo, args=('render',), daemon=True).start()
    return True
def leo_rest():
    out = deep_clear()
    print('[rest] ' + ' · '.join(out), flush=True)
    return out
def leo_wake():
    if RENDERING['on']: return False
    threading.Thread(target=warm_leo, daemon=True).start()
    return True









PACK_NAME = 'Leo Local Pack'
PACK_KINDS = [
    ('brains', 'local brains', 1), ('eyes', 'eyes', 1), ('ears', 'speech recognition', 1), ('mouths', 'cloned voices', 1),
    ('sdxl', 'pictures · SDXL', 2), ('krea2', 'pictures · Krea 2', 1), ('ltx-packs', 'video · LTX', 1),
    ('ltx-encoders', "video · LTX's text encoder", 1), ('ltx-loras', 'video · LoRAs', 1),
    ('sounds', 'sound models', 1)]

PACK_STARTER = [
    {'path': 'brains/gemma-4-e4b', 'repo': 'mlx-community/gemma-4-E4B-it-qat-4bit', 'gb': 6.4, 'license': 'Gemma terms', 'note': "Leo's default brain; it sees too"},
    {'path': 'brains/mistral-small-24b', 'repo': 'mlx-community/Mistral-Small-3.2-24B-Instruct-2506-4bit', 'gb': 13.3, 'license': 'Apache 2.0', 'note': 'the script brain (adult themes)'},
    {'path': 'brains/gemma-4-12b', 'repo': 'mlx-community/gemma-4-12B-it-4bit', 'gb': 6.8, 'license': 'Gemma terms', 'note': 'the middle Gemma'},
    {'path': 'brains/mistral-nemo-12b', 'repo': 'mlx-community/Mistral-Nemo-Instruct-2407-4bit', 'gb': 6.9, 'license': 'Apache 2.0', 'note': 'a lighter Mistral'},
    {'path': 'brains/gemma-4-26b-a4b', 'repo': 'mlx-community/gemma-4-26b-a4b-it-4bit', 'gb': 14.0, 'license': 'Gemma terms', 'note': 'the big Gemma (4B active, quick)'},
    {'path': 'eyes/qwen3-vl-4b', 'repo': 'mlx-community/Qwen3-VL-4B-Instruct-4bit', 'gb': 2.9, 'license': 'Apache 2.0', 'note': 'the eyes',
     'skip': ['model.safetensors.index.json']},
    {'path': 'ears/whisper-large-v3-turbo', 'repo': 'mlx-community/whisper-large-v3-turbo', 'gb': 1.6, 'license': 'MIT', 'note': 'speech recognition'},
    {'path': 'sdxl/checkpoints/sd_xl_base_1.0.safetensors', 'repo': 'stabilityai/stable-diffusion-xl-base-1.0', 'gb': 6.9, 'license': 'CreativeML OpenRAIL++-M',
     'note': 'one picture model', 'only': ['sd_xl_base_1.0.safetensors'], 'file': True},
    {'path': 'ltx-packs/LTX-2.3', 'repo': 'dgrauet/ltx-2.3-mlx-q8', 'gb': 29.0, 'license': 'LTX-2 Community License (free under $10M revenue)', 'note': 'one video model (distilled)',
     'only': ['README.md', 'audio_vae.safetensors', 'config.json', 'connector.safetensors', 'embedded_config.json', 'quantize_config.json',
              'spatial_upscaler_x1_5_v1_0.safetensors', 'spatial_upscaler_x1_5_v1_0_config.json', 'spatial_upscaler_x2_v1_1.safetensors',
              'spatial_upscaler_x2_v1_1_config.json', 'split_model.json', 'temporal_upscaler_x2_v1_0_config.json', 'transformer-distilled.safetensors',
              'vae_decoder.safetensors', 'vae_encoder.safetensors', 'vocoder.safetensors']},
    {'path': 'ltx-encoders/gemma-3-12b-it-4bit', 'repo': 'mlx-community/gemma-3-12b-it-4bit', 'gb': 8.1, 'license': 'Gemma terms', 'note': "the video model's text encoder"},
]
PACK_JOB = {'busy': False}
PACK_LOCK = threading.Lock()
MODELS = os.path.join(LIB, 'models')
def _tree_size(p):
    if os.path.isfile(p): return os.path.getsize(p)
    n = 0
    for r, ds, fs in os.walk(p):
        ds[:] = [d for d in ds if not d.startswith('.')]
        for f in fs:
            if not f.startswith('.'):
                try: n += os.path.getsize(os.path.join(r, f))
                except Exception: pass
    return n
def _pack_items(root):
    ""
    out = []
    for kind, label, depth in PACK_KINDS:
        base = os.path.join(root, kind)
        if not os.path.isdir(base): continue
        tops = [''] if depth == 1 else sorted(d for d in os.listdir(base) if os.path.isdir(os.path.join(base, d)) and not d.startswith(('.', '_')))
        for sub in tops:
            d = os.path.join(base, sub) if sub else base
            for n in sorted(os.listdir(d)):
                if n.startswith(('.', '_')): continue
                rel = '/'.join(x for x in (kind, sub, n) if x); size = _tree_size(os.path.join(d, n))
                if not size: continue
                out.append({'path': rel, 'kind': kind, 'label': label, 'size': size})
    return out
def pack_inventory():
    items = _pack_items(MODELS)
    have = {i['path'] for i in items}
    try: free = shutil.disk_usage(MODELS if os.path.isdir(MODELS) else LIB).free
    except Exception: free = 0
    return {'items': items, 'size': sum(i['size'] for i in items), 'free': free, 'local': local_ready(),
            'starter': [dict(x, have=x['path'] in have) for x in PACK_STARTER], 'job': dict(PACK_JOB)}
def local_ready():
    ""
    try:
        if mlx_models(): return True
        e = os.path.join(MODELS, 'eyes')
        return any(mlx_whole(os.path.join(e, d)) for d in os.listdir(e)) if os.path.isdir(e) else False
    except Exception: return False
def _copy_item(src, dst, job):
    ""
    files = [src] if os.path.isfile(src) else [os.path.join(r, f) for r, ds, fs in os.walk(src) for f in fs if not f.startswith('.')]
    for f in files:
        rel = '' if f == src else os.path.relpath(f, src)
        to = dst if not rel else os.path.join(dst, rel)
        os.makedirs(os.path.dirname(to), exist_ok=True)
        if os.path.islink(f): f = os.path.realpath(f)
        with open(f, 'rb') as a, open(to, 'wb') as b:
            while True:
                if job.get('cancel'): raise RuntimeError('cancelled')
                buf = a.read(8 << 20)
                if not buf: break
                b.write(buf); job['copied'] += len(buf)
        if os.path.getsize(to) != os.path.getsize(f): raise RuntimeError(f'{rel or os.path.basename(f)} did not copy whole')
def _pack_run(kind, fn):
    with PACK_LOCK:
        if PACK_JOB.get('busy'): raise RuntimeError('the pack is busy with another job')
        PACK_JOB.clear(); PACK_JOB.update(busy=True, kind=kind, copied=0, total=0, item='', done=[], trash=[], error=None, t=time.time())
    def go():
        try: fn(PACK_JOB)
        except Exception as e: PACK_JOB['error'] = str(e)[:300]
        finally: PACK_JOB['busy'] = False; PACK_JOB['finished'] = time.time()
    threading.Thread(target=go, daemon=True).start()
    return dict(PACK_JOB)
def pack_out(dest, paths):
    dest = os.path.abspath(os.path.expanduser(str(dest or '')))
    if not os.path.isdir(dest): raise ValueError('no such folder: ' + dest)
    if os.path.commonpath([dest, LIB]) == LIB: raise ValueError("pick a folder outside Leo's library")
    have = {i['path']: i for i in _pack_items(MODELS)}
    paths = [p for p in (paths or list(have)) if p in have]
    if not paths: raise ValueError('nothing picked to pack out')
    root = os.path.join(dest, PACK_NAME)
    deep_clear()
    def run(job):
        job['total'] = sum(have[p]['size'] for p in paths)
        old = {}
        try: old = json.load(open(os.path.join(root, 'pack.json'), encoding='utf-8'))
        except Exception: pass
        rows = {r['path']: r for r in old.get('items', [])}
        starter = {x['path']: x for x in PACK_STARTER}
        for p in paths:
            job['item'] = p
            _copy_item(os.path.join(MODELS, p), os.path.join(root, p), job)
            st = starter.get(p, {}); info = {}
            try: info = json.load(open(os.path.join(MODELS, p, 'pack.json'), encoding='utf-8')) if os.path.isdir(os.path.join(MODELS, p)) else {}
            except Exception: pass
            rows[p] = {'path': p, 'kind': have[p]['kind'], 'size': have[p]['size'], 'source': st.get('repo') or info.get('source') or '',
                       'license': st.get('license', '')}
            job['done'].append(p); job['trash'].append(os.path.join(MODELS, p))
            open(os.path.join(root, 'pack.json'), 'w', encoding='utf-8').write(json.dumps(
                {'pack': PACK_NAME, 'made': time.strftime('%Y-%m-%dT%H:%M:%S'), 'items': sorted(rows.values(), key=lambda r: r['path'])}, indent=1))
        job['dest'] = root
    return _pack_run('out', run)
def pack_source(path):
    ""
    p = os.path.abspath(os.path.expanduser(str(path or ''))); kinds = {k: d for k, _, d in PACK_KINDS}
    if os.path.basename(p) != PACK_NAME and os.path.isdir(os.path.join(p, PACK_NAME)): p = os.path.join(p, PACK_NAME)
    if os.path.isdir(p) and any(os.path.isdir(os.path.join(p, k)) for k in kinds):
        return p, [i['path'] for i in _pack_items(p)]
    b, parent = os.path.basename(p), os.path.dirname(p); gp = os.path.dirname(parent)
    if b in kinds and os.path.isdir(p): return parent, [i['path'] for i in _pack_items(parent) if i['kind'] == b]
    if os.path.basename(parent) in kinds:
        k = os.path.basename(parent)
        if kinds[k] == 2 and os.path.isdir(p): return gp, [i['path'] for i in _pack_items(gp) if i['path'].startswith(f'{k}/{b}/')]
        if kinds[k] == 1: return gp, [f'{k}/{b}']
    if os.path.basename(gp) in kinds and kinds[os.path.basename(gp)] == 2: return os.path.dirname(gp), [f'{os.path.basename(gp)}/{os.path.basename(parent)}/{b}']
    raise ValueError('point at a pack, one of its folders (brains · eyes · ears · mouths · sdxl/checkpoints · ltx-packs …), or one model')
def pack_in(src, paths=None):
    src, found = pack_source(src)
    items = {i['path']: i for i in _pack_items(src)}
    if not found: raise ValueError('no models there (a pack holds brains/, eyes/, mouths/, ltx-packs/ …)')
    paths = [p for p in (paths or found) if p in items and not os.path.exists(os.path.join(MODELS, p))]
    if not paths: raise ValueError('already here: ' + ', '.join(found[:4]) + (' …' if len(found) > 4 else ''))
    def run(job):
        job['total'] = sum(items[p]['size'] for p in paths)
        for p in paths:
            job['item'] = p
            tmp = os.path.join(MODELS, os.path.dirname(p), '_loading-' + os.path.basename(p))
            _copy_item(os.path.join(src, p), tmp, job)
            os.replace(tmp, os.path.join(MODELS, p)); job['done'].append(p)
    return _pack_run('in', run)
def pack_get(path):
    st = next((x for x in PACK_STARTER if x['path'] == path), None)
    if not st: raise ValueError('not a starter item')
    if os.path.exists(os.path.join(MODELS, path)): raise ValueError('already here')
    def run(job):
        sib = json.loads(urllib.request.urlopen(f"https://huggingface.co/api/models/{st['repo']}?blobs=true", timeout=30).read())['siblings']
        files = [x for x in sib if (not st.get('only') or x['rfilename'] in st['only']) and x['rfilename'] not in st.get('skip', [])
                 and not x['rfilename'].startswith('.')]
        job['total'] = sum(x.get('size') or 0 for x in files); job['item'] = path
        tmp = os.path.join(MODELS, os.path.dirname(path), '_loading-' + os.path.basename(path))
        for x in files:
            to = tmp if st.get('file') else os.path.join(tmp, x['rfilename'])
            os.makedirs(os.path.dirname(to), exist_ok=True)
            have = os.path.getsize(to) if os.path.exists(to) else 0
            req = urllib.request.Request(f"https://huggingface.co/{st['repo']}/resolve/main/{x['rfilename']}", headers={'Range': f'bytes={have}-'} if have else {})
            job['copied'] += have
            with urllib.request.urlopen(req, timeout=120) as r, open(to, 'ab' if have else 'wb') as b:
                while True:
                    if job.get('cancel'): raise RuntimeError('cancelled (what came stays; get it again to resume)')
                    buf = r.read(8 << 20)
                    if not buf: break
                    b.write(buf); job['copied'] += len(buf)
            if x.get('size') and os.path.getsize(to) != x['size']: raise RuntimeError(f"{x['rfilename']} came short; get it again to resume")
        if not st.get('file'):
            open(os.path.join(tmp, 'pack.json'), 'w', encoding='utf-8').write(json.dumps({'name': os.path.basename(path), 'source': f"{st['repo']} (Hugging Face)",
                'license': st['license'], 'label': os.path.basename(path), 'got': time.strftime('%Y-%m-%d')}, indent=1))
        os.replace(tmp, os.path.join(MODELS, path)); job['done'].append(path)
    return _pack_run('get', run)

def unload_unused_brains():
    wanted = {think_base(leo_model())}
    gone = []
    for m in loaded_brains():






        if m == MLX_SERVER:
            if not any(mlx_name(w) for w in wanted) and mlx_stop(): gone.append(m)
            continue

    if gone: print(f"[brain] dropped {', '.join(gone)} — Leo does not use {'them' if len(gone) > 1 else 'it'}", flush=True)
    return gone
def tidy_brains(delay=0.0):
    def go():
        if delay: time.sleep(delay)
        unload_unused_brains()
    threading.Thread(target=go, daemon=True).start()
















THOUGHT_MARKS = [('<|channel>thought', '<channel|>')]









THINK = '#think'
TH_OPEN, TH_CLOSE = '\x02', '\x03'
def think_base(model):
    m = str(model or ''); return m[:-len(THINK)] if m.endswith(THINK) else m
def thinks(model): return str(model or '').endswith(THINK)


class ThoughtScrub:
    ""
    def __init__(self, on_thought=None):
        self.buf, self.inside, self.cut, self.said, self.thoughts = '', None, False, False, []
        self.on_thought, self.cur = on_thought, []
    def _think(self, s):
        if not s: return
        if not self.cur: s = s.lstrip('\n')
        if s: self.cur.append(s); self.on_thought(s)
    def _out(self, s):
        if self.cut and not self.said: s = s.lstrip()
        if s: self.said = True
        return s
    def feed(self, piece):
        self.buf += piece or ''; out = []
        while True:
            if self.inside is None:
                hits = [(self.buf.find(o), o, c) for o, c in THOUGHT_MARKS if o in self.buf]
                if hits:
                    i, o, c = min(hits); out.append(self.buf[:i]); self.buf = self.buf[i + len(o):]; self.inside = (o, c); continue

                keep = max([n for o, _ in THOUGHT_MARKS for n in range(1, min(len(o), len(self.buf) + 1)) if self.buf.endswith(o[:n])] or [0])
                out.append(self.buf[:len(self.buf) - keep]); self.buf = self.buf[len(self.buf) - keep:]
                break
            j = self.buf.find(self.inside[1])
            if j < 0:
                if self.on_thought:
                    c = self.inside[1]; keep = max([n for n in range(1, min(len(c), len(self.buf) + 1)) if self.buf.endswith(c[:n])] or [0])
                    self._think(self.buf[:len(self.buf) - keep]); self.buf = self.buf[len(self.buf) - keep:]
                break
            if self.on_thought: self._think(self.buf[:j]); self.thoughts.append(''.join(self.cur)); self.cur = []
            else: self.thoughts.append(self.buf[:j])
            self.buf = self.buf[j + len(self.inside[1]):]; self.inside = None; self.cut = True
        return self._out(''.join(out))
    def end(self):
        if self.inside and self.on_thought:
            self._think(self.buf); self.thoughts.append(''.join(self.cur)); self.cur = []; self.buf, self.inside = '', None
            return ''
        s = (self.inside[0] + self.buf) if self.inside else self.buf
        self.buf, self.inside = '', None
        return self._out(s)

def unthink(text):
    ""
    if not isinstance(text, str) or not any(o in text for o, _ in THOUGHT_MARKS): return text
    s = ThoughtScrub(); return s.feed(text) + s.end()

def her_words(r):
    ""
    return {**r, 'text': unthink(r.get('text'))} if r.get('role') in ('assistant', 'guest') else r


def mlx_seam(msgs):
    ""
    out = []
    for m in msgs:
        m = {'role': m.get('role'), 'content': m.get('content') or ''}
        if out and out[-1]['role'] == m['role']: out[-1]['content'] += '\n\n' + m['content']
        else: out.append(m)
    i = 1 if out and out[0]['role'] == 'system' else 0
    if len(out) > i + 1 and out[i]['role'] == 'assistant': out.pop(i)
    return out









MLX_STOPS = ['<end_of_turn>', '<|im_end|>']




MLX_SAMPLER = {'top_k': 40, 'top_p': 0.9, 'repetition_penalty': 1.1, 'repetition_context_size': 64}
MLX_OPTS = {'top_k': 'top_k', 'top_p': 'top_p', 'min_p': 'min_p', 'repeat_penalty': 'repetition_penalty', 'repeat_last_n': 'repetition_context_size', 'seed': 'seed'}
def mlx_chunks(model, msgs, opts, last):
    ""
    global MLX_LAST, MLX_BUSY, MLX_TIDY_LATE
    name = mlx_name(model); o = opts or {}


    tw = yocal_twin(name, MLX_PORT)
    if not tw and not mlx_whole(mlx_dir(name)): raise urllib.error.URLError(f'{model} is not a whole MLX brain on this Mac — pick another brain in Leo\'s settings')
    body = {'model': tw[1] if tw else name, 'messages': mlx_seam(msgs), 'stream': True, 'stream_options': {'include_usage': True},
            'temperature': o.get('temperature', 0.9), 'max_tokens': int(o.get('num_predict') or 4096), 'stop': MLX_STOPS, **MLX_SAMPLER}


    body['seed'] = random.randrange(1 << 30)
    for k, v in o.items():
        if k in MLX_OPTS: body[MLX_OPTS[k]] = v


    with MLX_LOCK: MLX_BUSY += 1
    try:

        if not tw and not mlx_wake(): raise urllib.error.URLError(f'the MLX brain is not answering on {MLX} (assistant/mlx.log)')
        MLX_LAST = model
        req = urllib.request.Request((tw[0] if tw else MLX) + '/v1/chat/completions', data=json.dumps(body).encode(), headers={'content-type': 'application/json'})
        t0 = time.time(); first = None
        try: r = urllib.request.urlopen(req, timeout=600)
        except urllib.error.HTTPError as e:
            try: j = json.loads(e.read() or b'{}'); why = j.get('error') or j.get('detail') or str(e)
            except Exception: why = str(e)
            raise urllib.error.URLError(f'the MLX brain said no to {name}: {why}')
        with r:
            for line in r:
                s = line.decode('utf-8', 'replace').strip()
                if not s.startswith('data:'): continue
                raw = s[5:].strip()
                if raw == '[DONE]': last['done'] = True; break
                try: j = json.loads(raw)
                except Exception: continue
                u = j.get('usage')
                if u: last.update(prompt_eval_count=u.get('prompt_tokens') or 0, eval_count=u.get('completion_tokens') or 0,
                                  cached_tokens=(u.get('prompt_tokens_details') or {}).get('cached_tokens'))
                c = (j.get('choices') or [{}])[0]
                if c.get('finish_reason'): last['finish_reason'] = c['finish_reason']; last['done'] = True
                piece = (c.get('delta') or {}).get('content')
                if piece:
                    if first is None: first = time.time()
                    yield piece
        last['prompt_eval_duration'] = int(((first or time.time()) - t0) * 1e9)
    finally:
        with MLX_LOCK:
            MLX_BUSY -= 1; late = MLX_TIDY_LATE and not MLX_BUSY
            if late: MLX_TIDY_LATE = False
        if late: tidy_brains()






CLOUD_URLS = {'openai': 'https://api.openai.com/v1/chat/completions', 'xai': 'https://api.x.ai/v1/chat/completions',
              'gemini': 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'}






CLOUD_MODELS = {'anthropic': ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5', 'claude-fable-5-2'],
                'gemini': ['gemini-flash-latest', 'gemini-pro-latest'], 'openai': ['gpt-5.4-mini', 'gpt-5.5'], 'xai': ['grok-4.7']}
CLOUD_NAMES = {'anthropic': 'Anthropic', 'gemini': 'Google', 'openai': 'OpenAI', 'xai': 'xAI'}
def cloud_name(model):
    ""
    m = str(model or '')
    if not m.startswith('cloud:') or '/' not in m: return None
    prov, _, name = m[6:].partition('/')
    return (prov, name) if prov in CLOUD_MODELS and name else None



def cloud_keys():
    try: return cloud_door().keys()
    except Exception: return {}
_CLOUD_LIVE = {}
CLOUD_SKIP = re.compile(r'banana|image|imagine|video|veo|tts|audio|speech|embed|whisper|transcri|realtime|moderation|dall|sora|lyria|omni|vision-preview|search|instruct|babbage|davinci|aqa|learnlm|robotics|computer-use|live|native', re.I)
def cloud_live(prov, key):
    ""
    hit = _CLOUD_LIVE.get(prov)
    if hit and time.time() - hit[0] < 3600: return hit[1]
    try:
        if prov == 'anthropic':
            req = urllib.request.Request('https://api.anthropic.com/v1/models?limit=100', headers={'x-api-key': key, 'anthropic-version': '2023-06-01'})
        else:
            req = urllib.request.Request(CLOUD_URLS[prov].replace('/chat/completions', '/models'), headers={'authorization': f'Bearer {key}'})
        data = json.loads(urllib.request.urlopen(req, timeout=8).read()).get('data') or []
        ids = [str(m.get('id') or '').split('/')[-1] for m in data]
        want = {'anthropic': r'^claude', 'gemini': r'^gemini', 'openai': r'^(gpt-|o\d|chatgpt)', 'xai': r'^grok'}[prov]
        ids = [i for i in dict.fromkeys(ids) if re.match(want, i) and not CLOUD_SKIP.search(i)]




        dated = re.compile(r'-(\d{4}-\d{2}-\d{2}|\d{8})$')
        ids = [i for i in ids if not (dated.search(i) and dated.sub('', i) in ids)]
        if prov != 'anthropic': ids.sort(reverse=True)
        if ids: _CLOUD_LIVE[prov] = (time.time(), ids[:30]); return ids[:30]
    except Exception as e: print(f'[cloud] could not list {prov} models: {e}', flush=True)
    _CLOUD_LIVE[prov] = (time.time() - 3300, CLOUD_MODELS[prov]); return CLOUD_MODELS[prov]
def cloud_models():
    have = cloud_keys()
    return [f'cloud:{p}/{m}' for p in CLOUD_MODELS if p in have for m in cloud_live(p, have[p])]






def brain_ok(model):
    ""
    c = cloud_name(model)
    if c: return c[0] in cloud_keys()
    if NO_LOCAL: return False
    n = mlx_name(model)
    return bool(n) and mlx_whole(mlx_dir(n))
def cloud_default():
    ""
    have = cloud_keys()
    return next((f'cloud:{p}/{CLOUD_MODELS[p][0]}' for p in CLOUD_MODELS if p in have), '')
def brain_pick(*wants):
    ""
    for w in wants:
        if w and brain_ok(w): return brain_canon(w)
    return cloud_default() or leo_brain() or ''
NO_BRAIN = 'No brain yet. Add a cloud key in Setup → Cloud keys, or load a local brain.'

def cloud_chunks(model, msgs, opts, last, hands=False):
    prov, name = cloud_name(model); key = cloud_keys().get(prov); o = opts or {}
    if not key: raise urllib.error.URLError(f'no {CLOUD_NAMES[prov]} key on file — add it in Setup → Cloud keys')
    def content(m):
        text = str(m.get('content') or '')
        if not m.get('images'): return text
        mime = m.get('image_mime') or 'image/png'
        if prov == 'anthropic': return [{'type': 'image', 'source': {'type': 'base64', 'media_type': mime, 'data': d}} for d in m['images']] + [{'type': 'text', 'text': text or 'Here is a picture.'}]
        return [{'type': 'text', 'text': text or 'Here is a picture.'}] + [{'type': 'image_url', 'image_url': {'url': f'data:{mime};base64,{d}'}} for d in m['images']]
    plain = [{'role': m.get('role'), 'content': content(m)} for m in msgs if m.get('role') in ('system', 'user', 'assistant')]
    limit = int(o.get('num_predict') or 4096); temp = o.get('temperature', 0.9)
    if prov == 'anthropic':
        turns = [m for m in plain if m['role'] != 'system']
        if not turns or turns[0]['role'] != 'user': turns = [{'role': 'user', 'content': '(the conversation continues)'}] + turns
        body = {'model': name, 'max_tokens': limit, 'stream': True, 'messages': turns, 'system': '\n\n'.join(str(m['content']) for m in plain if m['role'] == 'system')}
        req = urllib.request.Request('https://api.anthropic.com/v1/messages', data=json.dumps(body).encode(),
                                     headers={'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'})
    else:
        body = {'model': name, 'messages': plain, 'stream': True, 'temperature': temp, 'max_tokens': limit}
        req = urllib.request.Request(CLOUD_URLS[prov], data=json.dumps(body).encode(), headers={'authorization': f'Bearer {key}', 'content-type': 'application/json'})
    t0 = time.time(); first = None
    def reason(e):
        why = e.read()[:400].decode('utf-8', 'replace')
        try: j = json.loads(why); j = j[0] if isinstance(j, list) and j else j; why = (j.get('error') or {}).get('message') or why
        except Exception: pass
        return why
    if prov == 'anthropic' and hands:
        yield from chat_hands_stream(name, key, body, last, reason); return
    try: r = urllib.request.urlopen(req, timeout=600)
    except urllib.error.HTTPError as e:
        why = reason(e)

        if prov != 'anthropic' and re.search(r'max_tokens|temperature|max_completion_tokens', why):
            body = {'model': name, 'messages': plain, 'stream': True, 'max_completion_tokens': limit}
            req = urllib.request.Request(CLOUD_URLS[prov], data=json.dumps(body).encode(), headers={'authorization': f'Bearer {key}', 'content-type': 'application/json'})
            try: r = urllib.request.urlopen(req, timeout=600)
            except urllib.error.HTTPError as e2: raise urllib.error.URLError(f'{CLOUD_NAMES[prov]} refused {name}: {reason(e2)}')
        else: raise urllib.error.URLError(f'{CLOUD_NAMES[prov]} refused {name}: {why}')
    with r:
        for line in r:
            t = line.decode('utf-8', 'replace').strip()
            if not t.startswith('data:'): continue
            raw = t[5:].strip()
            if raw == '[DONE]': last['done'] = True; break
            try: j = json.loads(raw)
            except Exception: continue
            piece = None
            if prov == 'anthropic':
                if j.get('type') == 'content_block_delta': piece = (j.get('delta') or {}).get('text')
                elif j.get('type') == 'message_delta' and (j.get('delta') or {}).get('stop_reason'): last['finish_reason'] = j['delta']['stop_reason']; last['done'] = True
                elif j.get('type') == 'message_stop': last['done'] = True
                elif j.get('type') == 'error': raise urllib.error.URLError(f"Anthropic: {(j.get('error') or {}).get('message')}")
            else:
                c = (j.get('choices') or [{}])[0]
                if c.get('finish_reason'): last['finish_reason'] = c['finish_reason']; last['done'] = True
                piece = (c.get('delta') or {}).get('content')
            if piece:
                if first is None: first = time.time()
                yield piece
    last['prompt_eval_duration'] = int(((first or time.time()) - t0) * 1e9)

def ollama_stream(model, msgs, out, opts=None, stats=None, think_out=None):
    ""
    if not model: raise urllib.error.URLError(NO_BRAIN)
    cloud = cloud_name(model)
    mlx = None if cloud else mlx_name(model)

    num_ctx = None if (mlx or cloud) else brain_ctx(model)


    think = False
    if think: msgs = ([{**msgs[0], 'content': '<|think|>\n' + msgs[0]['content']}] + msgs[1:]) if msgs and msgs[0].get('role') == 'system' else [{'role': 'system', 'content': '<|think|>'}] + msgs
    full = []; scrub = ThoughtScrub(think_out if think else None); last = {}











    try:
        if not (cloud or mlx): raise urllib.error.URLError(f'{model} is neither a cloud model nor a local brain on this Mac')

        hands = bool(msgs and msgs[0].get('hands'))
        for c in (cloud_chunks(model, msgs, opts, last, hands=hands) if cloud else mlx_chunks(model, msgs, opts, last)):
            piece = scrub.feed(c)
            if piece: full.append(piece); out(piece)
    except (http.client.HTTPException, ConnectionError) as e:
        raise urllib.error.URLError(f'the reply was cut off ({type(e).__name__}) — nothing of it was kept')
    if not last.get('done'):
        raise urllib.error.URLError(f"the reply was cut off after {len(''.join(full))} characters: the brain stopped before the end of its turn — nothing of it was kept")
    piece = scrub.end()
    if piece: full.append(piece); out(piece)
    if scrub.thoughts: print(f'[think] {model}: {len(scrub.thoughts)} thought block(s) kept out of her words · {sum(map(len, scrub.thoughts))} chars inside', flush=True)
    tokens = last.get('prompt_eval_count') or 0; read_ms = round((last.get('prompt_eval_duration') or 0) / 1e6)
    if tokens > 50:
        ratio = msgs_chars(msgs) / tokens; old = CHARS_PER_TOKEN.get(model)
        CHARS_PER_TOKEN[model] = round(ratio if old is None else old * 0.7 + ratio * 0.3, 3)
        if mlx or cloud: print(f"[ctx] {model} · {tokens} tokens in, {last.get('cached_tokens')} from the cache, read in {read_ms} ms · {last.get('eval_count') or 0} out"
                      f" · {last.get('finish_reason') or '?'}" + (' · ⚠ hit max_tokens: her turn never ended' if last.get('finish_reason') == 'length' else ''), flush=True)
        else: print(f"[ctx] {model} · {tokens} tokens in, read in {read_ms} ms · {last.get('eval_count') or 0} out · window {num_ctx}"
                    + (' · ⚠ at the window: ollama may have cut the front' if tokens >= num_ctx - 16 else ''), flush=True)
    if stats is not None:
        stats.update(tokens=tokens, read_ms=read_ms, reply=last.get('eval_count') or 0, num_ctx=num_ctx, thought='\n\n'.join(t.strip() for t in scrub.thoughts if t.strip()) if think else '')
        if mlx: stats.update(cached=last.get('cached_tokens'), finish=last.get('finish_reason'))
    return ''.join(full)

SELFIE_RE = re.compile(r'\[(?:picture|selfie):\s*(.+?)\]', re.I | re.S)







def _tidy(s): return re.sub(r'\s+', ' ', s or '').strip().strip(',;.').strip()
def leo_file(slug, name):
    f = os.path.join(LEO, name)
    return open(f, encoding='utf-8').read() if os.path.exists(f) else ''


STARTER_STYLES = ("photo, selfie taken at arm's length, phone camera, natural skin, soft light, shallow depth of field, candid",
                  "photo, phone camera, natural light, shallow depth of field, candid",
                  "cinematic still from a nature documentary")

def look_and_style(slug):
    ""
    look, style = leo_file(slug, 'look.txt').strip(), leo_file(slug, 'style.txt').strip()
    paras = [x for x in re.split(r'\n\s*\n', look) if x.strip()]
    if len(paras) > 1 and (not style or _tidy(style) in STARTER_STYLES): look, style = '\n'.join(paras[:-1]), paras[-1]
    return _tidy(look), _tidy(style)
def protagonist(slug=None):
    ""
    t = read('protagonist.md', slug=slug)
    m = re.search(r'^name:[ \t]*(\S.*)$', t, re.M)
    return (m.group(1).strip() if m else ''), _tidy(re.sub(r'^name:.*$', '', t, count=1, flags=re.M))
def him_word(slug=None): return protagonist(slug)[0] or 'the human'
def kick_protagonist(prompt, slug=None):
    ""
    who = protagonist(slug)[0]
    if not who: return (prompt or ''), False
    rx = r"(?<![A-Za-z])" + re.escape(who) + r"(?:['’]s)?(?![A-Za-z])"
    if not re.search(rx, prompt or '', re.I): return (prompt or ''), False
    parts = []
    for ph in (prompt or '').split(','):
        ph = re.sub(r'\s{2,}', ' ', re.sub(rx, '', ph, flags=re.I)).strip()
        ph = re.sub(r'^(?:and|with|or|beside|next to)\s+', '', ph, flags=re.I); ph = re.sub(r'\s+(?:and|with|or|beside|next to)$', '', ph, flags=re.I)
        if ph: parts.append(ph)
    return _tidy(', '.join(parts)), True


















STRIP_PASSES = (r"\b(?:a|an|the|is|are|was|were|be|being|been|very|just|really|there|about|it)\b",
                r"\b(?:and|while|as|that|which|who|whose|of|for|with|from)\b",
                r"\b(?:so|then|but|because|though|although|yet|almost|quite|rather|somehow|perhaps|maybe|seems?|seemingly|this|these|those)\b")
def strip_tags(text):
    ""
    parts = re.split(r'("[^"]*"|“[^”]*”)', text or '')
    keep = lambda x: (',' if x.lstrip().startswith(',') else '') + ' ' + strip_words(x) + (',' if x.rstrip().endswith(',') else '')
    return _tidy(re.sub(r'\s+,', ',', re.sub(r',\s*,', ',', ' '.join(x.strip() if i % 2 else keep(x) for i, x in enumerate(parts)))))
def strip_words(text):
    for rx in STRIP_PASSES: text = re.sub(rx, '', text or '', flags=re.I)
    return re.sub(r'\s+([,;.])', r'\1', re.sub(r'\s{2,}', ' ', text)).strip(' ,;')

def name_in(name, text):
    return bool(name) and re.search(r"(?<![A-Za-z])" + re.escape(name) + r"(?![A-Za-z])(?!['’]s\b)", text or '', re.I) is not None









SELF_IN_PICTURES = False
def people_looks(caption, slug=None):
    ""
    if not SELF_IN_PICTURES: return []
    slug = slug or WHO; me = persona_name(slug); text = caption or ''



    cands = [(me, look_and_style(slug)[0])]
    who = {n for n, _ in cands if name_in(n, text)}
    if re.search(r"\b(?:i|me|my|myself|mine|we|us|our|ours|ourselves)\b", text, re.I): who.add(me)
    return [(n, l) for n, l in cands if n and l and (n in who or (not who and n == me))]
LOOK_STOP = set('a an the and or of with in on at to for from his her their its is are was be by as into only never through very'.split())
def look_words(s): return set(w for w in re.findall(r"[a-z][a-z'’-]{2,}", (s or '').lower()) if w not in LOOK_STOP)
def kick_looks(body, looks):
    ""
    have, added = look_words(body), []
    for n, l in looks:
        ws = look_words(l)
        if ws and len(ws & have) < min(2, len(ws)): added.append((n, l))
    return (_tidy(', '.join([f'{n}: {l}' for n, l in added] + [body])) if added else body), [n for n, _ in added]













ENGINE_LESSONS = {





    'sdxl': ("Write the middle of the prompt as TAGS for an SDXL camera: short snippets separated by commas, under 30 words. Who they are and "
             "how they usually look is already written, and so is the style, so leave both out. In this order: first only what this moment "
             "changes about how they look (wet, wrapped in a scarf, covered in flour), or nothing; then the action, a verb with its adverb "
             "(leaning forward, laughing softly); then the facial expression and mood, always (wide-eyed, smiling warmly, calm and content); "
             "last the place in a few words (mossy lakeshore at dawn). No sentences, no connecting words (a, the, is, and, so, then). One "
             "moment, only what a camera can see. Write it once: no notes, no second version, no corrections."),
    'krea2': ("Write the middle of the prompt for a Krea camera, which reads plain language well: short descriptive phrases separated by "
              "commas, under 40 words. Who they are and how they usually look is already written, and so is the style, so leave both out. In "
              "this order: what this moment changes about how they look, or nothing; the action; the facial expression and mood, always; the "
              "place. One moment, only what a camera can see, no story. Write it once: no notes, no second version, no corrections."),
    'ltx': ("Write the clip's prompt for the LTX video camera as TAGS and short phrases separated by commas, in the order things happen: the one "
            "simple motion first, a verb with its adverb (turning slowly, blinking, hair swaying), the expression and the mood, then the camera "
            "(holds still, drifting closer), then the sound. No sentences, no connecting words (a, the, is, and, so, then, while, because). One "
            "simple motion, not a story in parts: no thoughts, reasons, before or after. Under 50 words."),
}
def engine_lessons():
    mine = settings().get('lessons') or {}
    return {k: (str(mine.get(k) or '').strip() or v) for k, v in ENGINE_LESSONS.items()}
def engine_of(model):
    return 'krea2' if '/models/krea2/' in str(model or '') else 'sdxl'
BLOCK_KINDS = (('scene', 'Scenes'), ('act', 'Acts'), ('character', 'Characters'))
def clean_blocks(rows):
    out = []
    for b in rows if isinstance(rows, list) else []:
        if not isinstance(b, dict): continue
        kind = b.get('kind') if b.get('kind') in dict(BLOCK_KINDS) else 'scene'
        name = re.sub(r'\s+', ' ', str(b.get('name') or '')).strip().strip('[]').strip()[:60]
        text = re.sub(r'\s+', ' ', str(b.get('text') or '')).strip().strip(',').strip()
        if name or text: out.append({'kind': kind, 'name': name, 'text': text, 'on': bool(b.get('on'))})
    return out[:80]
def clean_prompt_part(d, moves=False):
    d = d if isinstance(d, dict) else {}
    txt = lambda k: re.sub(r'[ \t]+', ' ', str(d.get(k) or '')).strip()
    out = {'negative': txt('negative'), 'intro': txt('intro').strip(','), 'outro': txt('outro').strip(','), 'blocks': clean_blocks(d.get('blocks'))}
    if moves:
        out.update(pack=txt('pack'), road=txt('road') if txt('road') in ('', 'distilled', 'dev', 'dev-hq') else '')



        keys = []
        for k in d.get('keys') if isinstance(d.get('keys'), list) else []:
            if not isinstance(k, dict) or k.get('slot') not in ('first', 'last', 'mid'): continue
            nm = os.path.basename(str(k.get('name') or '')); start = bool(k.get('start')) and k['slot'] == 'last'
            if not (start or nm.lower().endswith(REF_EXT)): continue
            num = lambda v, lo, hi, dflt: max(lo, min(hi, float(v))) if str(v).strip() not in ('', 'None') else dflt
            try: keys.append({'slot': k['slot'], 'name': '' if start else nm, 'start': start, 'sec': num(k.get('sec'), 0, 60, 0.0), 'strength': num(k.get('strength'), 0, 1, 1.0), 'on': k.get('on') is not False})
            except Exception: continue
        out['keys'] = keys[:12]
        so = d.get('sound') if isinstance(d.get('sound'), dict) else {}
        nm = os.path.basename(str(so.get('name') or ''))
        try: st0 = max(0.0, float(so.get('start') or 0))
        except Exception: st0 = 0.0
        out['sound'] = {'name': nm, 'start': st0, 'on': so.get('on') is not False} if nm else {}
    else:
        out.update(model=txt('model'), sampler=txt('sampler'))
        for k, f in (('steps', int), ('cfg', float)):
            try: out[k] = f(d[k]) if d.get(k) not in (None, '') else None
            except Exception: out[k] = None
    return out
def blocks_menu(blocks):
    lines = []
    for kind, label in BLOCK_KINDS:
        names = [b['name'] for b in blocks if b['kind'] == kind and not b['on'] and b['name'] and b['text']]
        if names: lines.append(f"{label}: " + ', '.join(f'[{n}]' for n in names))
    if not lines: return ''
    return ("Building blocks, written by the human and tuned for this camera. When the picture is one of these, write its name in square "
            "brackets exactly as listed and its words go in for you, in place of writing that part yourself (an act is the action, a scene "
            "is the place). Use only the ones that fit.\n"
            + '\n'.join(lines) + '\n')
BLOCK_MARK = re.compile(r'\s*zqblk(\d+)zq\s*')
def swap_blocks(said, blocks):
    ""
    def sub(m):
        n = m.group(1).strip().lower()
        for i, b in enumerate(blocks):
            if b['text'] and b['name'].lower() == n: return f' zqblk{i}zq, '
        return m.group(0)
    return re.sub(r'\[([^\[\]\n]{1,60})\]', sub, said or '')




def _sig_words(s): return [w for w in re.findall(r"[a-z][a-z'’-]+", (s or '').lower()) if w not in LOOK_STOP]
def block_called(block, *texts):
    name = _sig_words(block.get('name')); words = set(w for t in texts for w in _sig_words(t))
    near = lambda w: w in words or any(difflib.SequenceMatcher(None, w, x).ratio() >= 0.8 for x in words if abs(len(x) - len(w)) <= 2)
    return bool(name) and all(near(w) for w in name)
def middle_parts(body, blocks, called=()):
    ""
    want = {i for i, b in enumerate(blocks) if b['text'] and (b['on'] or i in called)}
    mine = []
    for j, x in enumerate(BLOCK_MARK.split(body or '')):
        if j % 2:
            i = int(x)
            if i < len(blocks) and blocks[i]['text']: want.add(i)
        else: mine += [(t.strip(), False) for t in x.split(',') if t.strip() and not re.fullmatch(r'[\W_]+', t.strip())]
    of = lambda kind: [(blocks[i]['text'], True) for i in sorted(want) if blocks[i]['kind'] == kind]
    return of('character') + of('act') + mine + of('scene')
def lora_triggers(cfg, engine=None):
    rows = cfg.get('loras')
    if not isinstance(rows, list):
        rows = [{'path': cfg.get('lora') or '', 'trigger': cfg.get('trigger') or ''}] if (cfg.get('lora') or cfg.get('trigger')) else []
    rows = [r for r in rows if isinstance(r, dict) and r.get('on') is not False and (engine is None or not r.get('path') or engine_of(r.get('path')) == engine)]
    return ', '.join(t for t in (re.sub(r'\s+', ' ', r.get('trigger') or '').strip(' ,') for r in rows) if t)
def build_prompt(intro, parts, tail, engine, how):
    ""
    whole = lambda: ',\n'.join(x for x in (intro, ', '.join(t for t, _ in parts), tail) if x)
    prompt = whole()
    if engine != 'sdxl': return prompt
    plan = prompt_plan(prompt)
    while plan and plan['chunks'] > 3 and parts:
        k = next((i for i in range(len(parts) - 1, -1, -1) if not parts[i][1]), len(parts) - 1)
        parts.pop(k); prompt = whole(); plan = prompt_plan(prompt); how['trimmed'] = True
    how.update(tokens=(plan or {}).get('tokens'), chunks=(plan or {}).get('chunks'))
    return prompt

def director_tail(caption, slug=None, engine='sdxl', blocks=()):
    who = protagonist(slug)[0]; looks = '\n'.join(f"{n}: {l}" for n, l in people_looks(caption, slug))


    return ("## one job: write the picture's prompt\n"
            f"You just chose to send the human a picture, and you described it like this:\n\"{caption}\"\n"
            + engine_lessons().get(engine, ENGINE_LESSONS['sdxl']) + " Write only the prompt.\n"
            + (f"How they look:\n{looks}\n" if looks else '')
            + blocks_menu(list(blocks))



            + "Put in everyone the description names and no one else. "
            "Someone's things take their name with 's (Mara's mug) and do not put them in the picture. "
            "The human holds the camera: never in the picture, never in the prompt" + (f", and the name {who} never appears in it" if who else '') + ". "
            "Only what is in the frame, never what is not. Names, never I, me, you, he, she or we. Keep what the description shows.")
PROMPT_LABEL = re.compile(r"^(?:[-*•]\s*)?\**(?:the\s+)?(?:image\s+|camera\s+|picture'?s?\s+)?(?:prompt|scene|action|mood|details|kit|atmosphere|lighting|style)\**\s*:\s*", re.I)
def kick_prompt(said):
    ""
    said = (said or '').replace('```', '')


    paras = [x for x in re.split(r'\n\s*\n', said) if x.strip()]
    if len(paras) > 1 and any(re.search(r"(?i)\b(?:wait|actually|correct(?:ed|ion)?|revis(?:ed|ion)|updated|fixed|instead|oops|sorry|let me)\b", x) for x in paras[1:]):
        said = paras[-1]
    said = re.sub(r"(?im)^\s*(?:wait|actually|correction|corrected|revised|updated|note|oops|sorry)\b[^\n:]*:?\s*$", '', said)
    tags = SELFIE_RE.findall(said)

    def lines_of(text):
        parts = []
        for line in re.sub(r'\[[^\]\n]*\]?', '', text).splitlines():
            l = line.strip().strip('"“”').strip()
            if not l or (l.endswith(':') and len(l.split()) <= 8): continue
            if re.match(r"(?i)^(?:sure|okay|ok|of course|here(?:'s| is| are)|i hope|let me know)\b", l) and len(l.split()) <= 12: continue
            l = PROMPT_LABEL.sub('', l).strip().strip('"“”').strip()
            if l: parts.append(l.rstrip(' ,;'))
        return _tidy(', '.join(parts))
    return lines_of(SELFIE_RE.sub('', said)) or (lines_of(tags[-1]) if tags else '')
def backup_prompt(caption, slug=None):
    ""
    return _tidy(', '.join([strip_words(_tidy(caption))] + [f'{n}: {l}' for n, l in people_looks(caption, slug)]))

TAG_TOKENS = 40
def trim_tags(body, limit=TAG_TOKENS, how=None):
    ""
    bits = [b.strip() for b in (body or '').split(',') if b.strip()]
    count = lambda: (prompt_plan(BLOCK_MARK.sub(' ', ', '.join(bits))) or {}).get('tokens')
    n = count()
    while n and n > limit and len(bits) > 1:
        k = next((i for i in range(len(bits) - 1, -1, -1) if not BLOCK_MARK.fullmatch(' ' + bits[i] + ' ')), None)
        if k is None: break
        bits.pop(k); n = count()
        if how is not None: how['tags_trimmed'] = True
    return ', '.join(bits)
def prompt_plan(prompt):
    ""
    try: return http_json(ENGINE + '/prompt/plan', {'prompt': prompt}, timeout=15)
    except Exception: return None

def form_picture(caption, slug=None, how=None, engine='sdxl', st=None):
    ""
    how = how if how is not None else {}; t0 = time.time(); body = ''; st = st or {}
    blocks = st.get('blocks') or []

    model = brain_pick(leo_cfg(slug).get('chat_model'), settings().get('chat_model'))
    try:
        said = ollama_stream(model, messages_for([{'role': 'user', 'content': director_tail(caption, slug, engine, blocks)}], slug=slug),
                             lambda s: None, {'temperature': 0.5, 'num_predict': 160})
        said = swap_blocks(said, blocks)
        body = kick_prompt(said)
        if engine == 'sdxl': body = strip_tags(body)
        body, cut = kick_protagonist(body, slug); how['protagonist_cut'] = cut
        body = trim_tags(body, how=how)
        if len(BLOCK_MARK.sub(' x x x x x ', body).split()) < 5: how['why'] = 'the clone wrote no prompt'; body = ''
        else:
            body, added = kick_looks(body, people_looks(caption, slug))
            if added: how['looks_added'] = added
    except Exception as e: how['why'] = str(e)[:160]
    how['road'] = 'clone' if body else 'backup'
    body = body or kick_protagonist(backup_prompt(caption, slug), slug)[0]
    style = re.sub(r'\s*\n\s*', ', ', look_and_style(slug or WHO)[1] or '').strip(' ,') if SELF_IN_PICTURES else ''
    tail = ', '.join(x for x in (style, st.get('outro') or '', lora_triggers(leo_cfg(slug), engine)) if x)
    asked = next((r.get('text') or r.get('content') or '' for r in reversed(diary_tail(6, slug)) if r.get('role') == 'user'), '')
    called = {i for i, b in enumerate(blocks) if b.get('text') and block_called(b, asked, caption)}
    if called: how['blocks_called'] = [blocks[i]['name'] for i in sorted(called)]
    prompt = build_prompt(st.get('intro') or '', middle_parts(body, blocks, called), tail, engine, how)


    how['secs'] = round(time.time() - t0, 1); how['engine'] = engine
    print(f"[picture] {engine} · {how['road']} {how['secs']}s · {how.get('tokens')} tokens · {how.get('chunks')} chunks"
          + (' · trimmed her tags' if how.get('trimmed') else '') + (' · the tags cut to 40 tokens' if how.get('tags_trimmed') else '')
          + (f" · his words called {', '.join(how['blocks_called'])}" if how.get('blocks_called') else '')
          + (f" · the look goalie added {', '.join(how['looks_added'])}" if how.get('looks_added') else '') + (" · the goalie took the protagonist's name out" if how.get('protagonist_cut') else '') + (f" · {how['why']}" if how.get('why') else ''), flush=True)
    return prompt






def motion_tail(caption, slug=None, speech=True, blocks=()):
    who = protagonist(slug)[0]

    heard = ("For the sound: a line in quotes if someone speaks, or the room's own sound; leave music out, the soundtrack is set on its own." if speech
             else "For the sound: no one speaks, only the room's own sound; leave music out, the soundtrack is set on its own.")

    return ("## one job: write the clip's prompt\n"
            f"You just chose to send the human a short video that starts from this picture, described like this:\n\"{caption}\"\n"
            + engine_lessons()['ltx'] + f" {heard} Write only the prompt.\n"
            + blocks_menu(list(blocks))
            + "Keep everything in the picture as it is: the same people, place and clothes. "
            "The human holds the camera: never in the clip, never in the prompt" + (f", and the name {who} never appears in it" if who else '') + ". "
            "Names, never I, me, you, he, she or we.")
def form_motion(caption, slug=None, how=None, speech=True, mv=None):
    ""
    how = how if how is not None else {}; t0 = time.time(); body = ''; mv = mv or {}
    blocks = mv.get('blocks') or []

    model = brain_pick(leo_cfg(slug).get('chat_model'), settings().get('chat_model'))
    try:
        said = ollama_stream(model, messages_for([{'role': 'user', 'content': motion_tail(caption, slug, speech, blocks)}], slug=slug),
                             lambda s: None, {'temperature': 0.6, 'num_predict': 300})
        body = strip_tags(kick_prompt(swap_blocks(said, blocks)))
        body, cut = kick_protagonist(body, slug); how['protagonist_cut'] = cut
        if len(BLOCK_MARK.sub(' x x x x ', body).split()) < 4: how['why'] = 'the clone wrote no motion'; body = ''
    except Exception as e: how['why'] = str(e)[:160]
    how['road'] = 'clone' if body else 'backup'
    body = body or kick_protagonist(_tidy(strip_words(_tidy(caption)) + ', gentle natural motion, the camera holds still, the room\'s own quiet sound'), slug)[0]
    prompt = build_prompt(mv.get('intro') or '', middle_parts(body, blocks), mv.get('outro') or '', 'ltx', how)
    how['secs'] = round(time.time() - t0, 1)
    print(f"[video] {how['road']} {how['secs']}s" + (f" · {how['why']}" if how.get('why') else ''), flush=True)
    return prompt
def picture_bytes(file, image, slug=None):
    ""
    import base64 as _b64
    if file == 'ref':
        rp = os.path.join(LEO, 'ref.png')
        return (open(rp, 'rb').read(), '') if os.path.isfile(rp) else (None, 'she has no reference picture yet')
    if image.startswith('data:image') and ',' in image:
        try: return _b64.b64decode(image.split(',', 1)[1]), ''
        except Exception: return None, 'the picture could not be read'
    n = os.path.basename(file or '')
    if not n or not n.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')): return None, 'a picture, please — a video cannot start a video'
    cands = []

    cands += [os.path.join(SELFIES or '', n), gen_find(n), gen_mine(n)]
    for c in cands:
        if c and os.path.isfile(c): return open(c, 'rb').read(), ''
    return None, 'no such picture in her album'
def moment_for_file(file, slug=None):
    ""
    n = os.path.basename(file or '')
    if not n: return ''
    try:
        for r in reversed(diary_tail(10**9, slug)):
            if r.get('role') == 'selfie' and os.path.basename(r.get('file') or '') == n: return (r.get('text') or '').strip()
    except Exception: pass
    return ''
def video_dims_for(pic):
    ""
    try:
        from PIL import Image; import io
        w, h = Image.open(io.BytesIO(pic)).size; r = w / max(h, 1)
        return (704, 480) if r > 1.15 else ((480, 704) if r < 0.87 else (512, 512))
    except Exception: return (512, 512)

def fixed_look(body, cfg, page=None, engine=None):
    ""
    if cfg.get('roll_seed', False): body['seed'] = -1
    elif isinstance(page, dict) and page.get('seed') not in (None, ''): body['seed'] = page['seed']

    rows = cfg.get('loras')
    if not isinstance(rows, list):
        rows = [{'path': cfg.get('lora') or '', 'weight': cfg.get('lora_weight'), 'trigger': cfg.get('trigger') or ''}] if (cfg.get('lora') or cfg.get('trigger')) else []
    rows = [r for r in rows if isinstance(r, dict) and r.get('on') is not False]



    for r in rows:
        path = (r.get('path') or '').strip()
        if not path: continue
        if engine and engine_of(path) != engine: continue
        w = r.get('weight'); w = 1.0 if w in (None, '') else float(w)
        body['loras'] = [l for l in (body.get('loras') or []) if (l or {}).get('path') != path] + [{'path': path, 'weight': w}]
    return body

def selfie_body(moment, page=None, slug=None, how=None):
    ""
    p = settings()
    if isinstance(page, dict):
        for k in ('model', 'negative', 'steps', 'cfg', 'width', 'height', 'sampler', 'scheduler', 'loras'):
            if page.get(k) not in (None, '', []): p[k] = page[k]



    st = clean_prompt_part(leo_cfg(slug).get('stills'))
    if st['model'] and engine_of(st['model']) != engine_of(p.get('model')):
        p['loras'] = []; p['steps'], p['cfg'] = (8, 0) if engine_of(st['model']) == 'krea2' else (28, 6)
    for k in ('model', 'sampler', 'negative', 'steps', 'cfg'):
        if st.get(k) not in (None, ''): p[k] = st[k]
    engine = engine_of(p.get('model'))




    body = {'prompt': form_picture(moment, slug, how, engine, st),
            'negative': p.get('negative', ''), 'steps': p.get('steps', 28), 'cfg': p.get('cfg', 5.5),
            'width': p.get('width', 832), 'height': p.get('height', 1216), 'sampler': p.get('sampler', 'auto'), 'scheduler': p.get('scheduler', 'normal'),
            'seed': p.get('seed', -1)}
    if p.get('model'): body['model'] = p['model']
    if p.get('loras'): body['loras'] = p['loras']

    cfg = leo_cfg(slug); pd = leo_dir(slug) if slug else PDIR; rp = os.path.join(pd, 'ref.png')









    has_ref = os.path.exists(rp) or os.path.exists(os.path.join(pd, 'face.png'))
    if cfg.get('refs_all') is False: has_ref = False
    if not body.get('style_ref') and has_ref and (cfg.get('use_ref', True) or cfg.get('use_refs', True)):
        import base64 as _b64
        dataurl = lambda f: 'data:image/png;base64,' + _b64.b64encode(open(f, 'rb').read()).decode()


        fp = os.path.join(pd, 'face.png'); fp = fp if os.path.exists(fp) else rp
        if cfg.get('use_ref', True): body['face_ref'] = dataurl(fp); body['face_scale'] = float(cfg.get('face_scale', 0.7))
        if cfg.get('use_refs', True):
            off = set(cfg.get('refs_off') or [])
            refs = [os.path.join(pd, 'references', n) for n in refs_list(slug) if n not in off]
            body['style_refs'] = [dataurl(f) for f in refs[:4]] or [dataurl(rp)]; body['style_scale'] = float(cfg.get('ref_scale', 0.6))
    return fixed_look(body, cfg, page, engine)

def selfie_keep(b64, slug=None):
    ""
    out = {}

    import base64
    name = time.strftime('%Y%m%d-%H%M%S') + '.png'
    os.makedirs(SELFIES, exist_ok=True); open(os.path.join(SELFIES, name), 'wb').write(base64.b64decode(b64))


    out['file'] = 'selfies/' + name
    try:
        if os.path.isdir(GENERATED):
            os.makedirs(GEN_STILLS, exist_ok=True); gpath = os.path.join(GEN_STILLS, 'leo-' + name)
            open(gpath, 'wb').write(base64.b64decode(b64))
            out['generated'] = gpath
    except Exception as e: print('[assistant] could not copy into generated/:', e, flush=True)
    return out










ALBUMS = os.path.join(GENERATED, 'albums')
ALBUM_EXT = {'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4', 'video/quicktime': '.mov'}
def album_bot(name): return re.sub(r'[^a-z0-9_-]+', '-', str(name or '').strip().lower()).strip('-')[:40]
def album_dir(bot): return os.path.join(ALBUMS, bot)
def album_read(bot):
    d = album_dir(bot)
    try: files = sorted((f for f in os.listdir(d) if not f.startswith('.') and os.path.splitext(f)[1].lower() in set(ALBUM_EXT.values()) | {'.jpeg'}), key=lambda f: os.path.getmtime(os.path.join(d, f)), reverse=True)
    except FileNotFoundError: files = []
    try: av = json.load(open(os.path.join(d, 'avatar.json'), encoding='utf-8')).get('file')
    except Exception: av = None
    return {'bot': bot, 'dir': d, 'files': [os.path.join(d, f) for f in files], 'avatar': os.path.join(d, av) if av and av in files else None}
def album_keep(req):
    bot = album_bot(req.get('bot'))
    if not bot: return 400, {'error': 'which bot? {"bot": "<name>", "image": <path or data URL>}'}
    img = str(req.get('image') or req.get('path') or '')
    d = album_dir(bot)
    def free(stem, ext):
        os.makedirs(d, exist_ok=True); dst = os.path.join(d, stem + ext); k = 1
        while os.path.exists(dst): dst = os.path.join(d, f'{stem}-{k}{ext}'); k += 1
        return dst
    m = re.match(r'data:([\w/+.-]+);base64,(.*)$', img, re.S)
    if m:
        ext = ALBUM_EXT.get(m.group(1).lower())
        if not ext: return 400, {'error': f'not a picture or clip Leonardo keeps: {m.group(1)}'}
        import base64 as _b64
        try: data = _b64.b64decode(m.group(2), validate=False)
        except Exception: return 400, {'error': 'the bytes did not decode'}
        stem = album_bot(req.get('name') and os.path.splitext(os.path.basename(str(req.get('name'))))[0]) or (bot + '-' + time.strftime('%Y%m%d-%H%M%S'))
        dst = free(stem, ext); open(dst, 'wb').write(data); copied = True
    else:
        ap = os.path.realpath(os.path.expanduser(img))
        if not (img and os.path.isabs(os.path.expanduser(img)) and os.path.isfile(ap)): return 400, {'error': 'image is a full path to a file, or a data URL'}
        ext = os.path.splitext(ap)[1].lower()
        if ext not in set(ALBUM_EXT.values()) | {'.jpeg'}: return 400, {'error': 'a picture or a clip, please (png jpg webp gif mp4 mov)'}
        if os.path.dirname(ap) == os.path.realpath(d): dst, copied = ap, False
        else: dst = free(os.path.splitext(os.path.basename(ap))[0], ext); shutil.copy2(ap, dst); copied = True
    if req.get('avatar'):
        with open(os.path.join(d, 'avatar.json'), 'w', encoding='utf-8') as f: json.dump({'file': os.path.basename(dst), 'set': time.strftime('%Y-%m-%d %H:%M:%S')}, f)
    return 200, {'ok': True, 'bot': bot, 'path': dst, 'copied': copied, 'avatar': bool(req.get('avatar')), 'album': d}

def selfie_row(moment, who, file=None, video=False):
    ""
    extra = {'file': file} if file else {'pending': True}
    if video: extra['video'] = True
    return diary_add(WHO, 'selfie', moment, extra)

def selfie_fill(t, file=None, why=None):
    ""
    if not os.path.exists(DIARY): return 0
    rows = diary_tail(10**9); mine = [r for r in rows if r.get('t') == t and r.get('role') == 'selfie' and r.get('pending')]
    if not mine: return 0
    if file:
        for r in mine: r.pop('pending', None); r['file'] = file
        diary_write(rows, DIARY)
    else:
        diary_shelve(mine, 'selfie-' + (why or 'failed'), DIARY)
        diary_write([r for r in rows if r not in mine], DIARY)
    hits = len(mine)
    return hits

def engine_generate(moment, page=None, slug=None):
    body = selfie_body(moment, page, slug)
    out = http_json(ENGINE + '/generate', body, timeout=900)
    if out.get('error'): return out
    out.update(selfie_keep(out['image'].split(',', 1)[1], slug)); out['prompt'] = body['prompt']
    return out


_kokoro = None; _kokoro_lock = threading.Lock(); _kokoro_state = 'unknown'






_kpipes = {}
def kokoro_pipe(lang='a'):
    global _kokoro, _kokoro_state
    with _kokoro_lock:
        if lang in _kpipes: return _kpipes[lang]
        if _kokoro_state == 'missing': return None
        try:
            from kokoro import KPipeline
            if lang != 'a' and 'a' not in _kpipes: _kpipes['a'] = _kokoro = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
            first = _kpipes.get('a')
            _kpipes[lang] = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M', model=(first.model if first is not None and lang != 'a' else True))
            if lang == 'a': _kokoro = _kpipes['a']
            _kokoro_state = 'ready'; print(f'[hearth] Heart is warm ({lang})', flush=True)
        except Exception as e:
            if lang == 'a': _kokoro_state = 'missing'
            print(f'[hearth] kokoro pipeline {lang} not available →', e, flush=True)
        return _kpipes.get(lang)




MAC_NOVELTY = {'Albert', 'Bad News', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Good News', 'Jester', 'Organ', 'Superstar', 'Trinoids', 'Whisper', 'Wobble', 'Zarvox', 'Junior', 'Ralph', 'Kathy', 'Fred'}
_MAC_VOICES = None
def mac_voices():
    global _MAC_VOICES
    if _MAC_VOICES is None:
        out = []
        try:
            for line in subprocess.run(['say', '-v', '?'], capture_output=True, text=True, timeout=10).stdout.splitlines():
                m = re.match(r'^(.+?)\s{2,}(en_[A-Z]{2})\s', line)
                if m and m.group(1).strip() not in MAC_NOVELTY: out.append({'id': 'mac:' + m.group(1).strip(), 'label': f"{m.group(1).strip()} · {m.group(2)[3:]}", 'group': 'Mac · free'})
        except Exception as e: print('[hearth] say -v ?:', e, flush=True)
        _MAC_VOICES = out
    return _MAC_VOICES
def kokoro_voices():
    ""
    try:
        import glob
        from huggingface_hub import constants
        files = glob.glob(os.path.join(constants.HF_HUB_CACHE, 'models--hexgrad--Kokoro-82M', 'snapshots', '*', 'voices', '*.pt'))
    except Exception: return []
    out = []
    for vid in sorted({os.path.basename(f)[:-3] for f in files}):
        if vid[:2] not in ('af', 'am', 'bf', 'bm') or vid == 'af_heart': continue
        out.append({'id': 'kokoro:' + vid, 'label': vid[3:].capitalize() + (' · British' if vid[0] == 'b' else ' · American'), 'group': 'women' if vid[1] == 'f' else 'men'})
    return out

def speak_wav(text, voice, speed=1.05, gain=1.0, emotion=None):
    ""
    speed = max(0.5, min(1.6, float(speed or 1.05))); gain = max(0.05, min(1.0, float(gain if gain is not None else 1.0)))
    if voice.startswith('clone:'):
        _, eng, name = (voice.split(':', 2) + ['', ''])[:3]
        ref = os.path.join(SHELF, name + '.wav'); tx = os.path.join(SHELF, name + '.txt')
        speaker = None
        if name == BUILTIN and eng.startswith('chatterbox'): ref = tx = ''
        if eng == 'qwen3-preset' and name.startswith('@'): ref = tx = ''; speaker = name[1:]
        if ref == '' or os.path.exists(ref):
            try:
                wav = mouth_wav({'engine': eng, 'text': text if eng == 'chatterbox' else EMO_TAG.sub('', text).strip(), 'ref_audio': ref, 'ref_text': open(tx, encoding='utf-8').read().strip() if os.path.exists(tx) else '', 'speed': speed, 'emotion': emotion, 'voice': speaker})
                if gain < 0.99 and wav:
                    import numpy as np, soundfile as sf
                    a, sr = sf.read(io.BytesIO(wav)); buf = io.BytesIO(); sf.write(buf, np.clip(a * gain, -1, 1), sr, format='WAV'); wav = buf.getvalue()
                return wav, 'audio/wav'
            except Exception as e: print('[hearth] cloned voice failed → Heart:', e, flush=True)
        voice = 'heart'

    text = EMO_TAG.sub('', text).strip()
    if voice.startswith('cloud:'):
        try: return cloud_speak(voice, text)
        except Exception as e: print('[hearth] cloud voice failed → Heart:', e, flush=True); voice = 'heart'
    if voice.startswith('mac:'): kid = None; voice = voice[4:]
    else: kid = voice.split(':', 1)[1] if voice.startswith('kokoro:') else 'af_heart'
    if kid:
        kp = kokoro_pipe('b' if kid.startswith('b') else 'a')
        if kp is not None:
            import numpy as np, soundfile as sf
            chunks = [audio for _, _, audio in kp(text, voice=kid, speed=speed)]
            if not chunks: return b'', 'audio/wav'
            audio = np.clip(np.concatenate([np.asarray(a) for a in chunks]) * gain, -1.0, 1.0)
            buf = io.BytesIO(); sf.write(buf, audio, 24000, format='WAV'); return buf.getvalue(), 'audio/wav'
        voice = 'Samantha'
    path = os.path.join(VOICES, f'say-{int(time.time()*1000)}.aiff')
    said = (f'[[volm {gain:.2f}]] ' if gain < 0.99 else '') + text


    subprocess.run(['say', '-v', voice] + (['-r', str(int(150 * speed))] if speed < 1.0 else []) + ['-o', path, said], check=False)
    data = open(path, 'rb').read() if os.path.exists(path) else b''
    try: os.remove(path)
    except Exception: pass
    return data, 'audio/aiff'





SHELF = os.path.join(HERE, 'voice-shelf'); os.makedirs(SHELF, exist_ok=True)
EMO_TAG = re.compile(r'\[(?:advertisement|angry|chuckle|clear throat|cough|crying|dramatic|fear|gasp|groan|happy|laugh|narration|sarcastic|shush|sigh|sniff|surprised|whispering)\]\s*', re.I)

MOUTH = 'http://127.0.0.1:' + str(os.environ.get('MOUTH_PORT') or 7972)
MOUTH_PY = os.path.join(LIB, 'mouth', '.venv', 'bin', 'python')
MOUTH_PACKS = os.path.join(LIB, 'models', 'mouths')
CLONE_ENGINES = (('chatterbox', 'chatterbox-turbo', 'Chatterbox'), ('chatterbox-emo', 'chatterbox', 'Chatterbox emotion'), ('qwen3', 'qwen3-tts', 'Qwen3'), ('csm', 'csm', 'CSM'))
_mouth_proc = None
def _ff():
    return shutil.which('ffmpeg') or next((x for x in ('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg') if os.path.exists(x)), None)
def mouth_engines():
    return [e for e, d, _ in CLONE_ENGINES + (('design', 'qwen3-tts-design', 'Design'), ('qwen3-preset', 'qwen3-tts-voices', 'Qwen3 preset')) if os.path.isfile(os.path.join(MOUTH_PACKS, d, 'config.json'))]
def mouth_ensure():
    global _mouth_proc
    try: return http_json(MOUTH + '/health', None, timeout=2).get('ok')
    except Exception: pass
    if not os.path.exists(MOUTH_PY): raise RuntimeError('the cloned voices are not installed (<library>/mouth/.venv)')
    if _mouth_proc is None or _mouth_proc.poll() is not None:
        log = open(os.path.join(HERE, 'mouth.log'), 'ab')
        _mouth_proc = subprocess.Popen([MOUTH_PY, os.path.join(HERE, 'mouth.py')], stdout=log, stderr=subprocess.STDOUT, env=dict(os.environ, LEO_LIB=LIB))
    for _ in range(120):
        time.sleep(0.5)
        try:
            if http_json(MOUTH + '/health', None, timeout=2).get('ok'): return True
        except Exception: pass
    raise RuntimeError('the voice server did not start — see assistant/mouth.log')
def mouth_wav(body):
    mouth_ensure()
    r = urllib.request.Request(MOUTH + '/speak', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=600) as f: return f.read()
def shelf_list():
    out = []
    for f in sorted(os.listdir(SHELF)):
        if not f.endswith('.wav') or f.startswith('.'): continue
        n = f[:-4]; tx = os.path.join(SHELF, n + '.txt')
        try:
            import soundfile as sf; secs = round(sf.info(os.path.join(SHELF, f)).duration, 1)
        except Exception: secs = None
        out.append({'name': n, 'seconds': secs, 'text': open(tx, encoding='utf-8').read().strip() if os.path.exists(tx) else '', 'path': os.path.join(SHELF, f)})
    return out
BUILTIN = '@built-in'
PRESET_PACK = os.path.join(MOUTH_PACKS, 'qwen3-tts-voices')
def preset_speakers():
    try:
        c = json.load(open(os.path.join(PRESET_PACK, 'config.json')))
        ids = c.get('spk_id') or {}
        if not ids:
            for v in c.values():
                if isinstance(v, dict) and isinstance(v.get('spk_id'), dict): ids = v['spk_id']; break
        eng = [n for n in ('ryan', 'aiden') if n in ids]
        return eng + sorted(n for n in ids if n not in eng)
    except Exception: return []





CLOUD_VOICES = {'openai-tts': ('OpenAI', ['alloy', 'ash', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse']),
                'gemini-tts': ('Google', ['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede', 'Leda', 'Zephyr']),
                'eleven-tts': ('ElevenLabs', ['JBFqnCBsd6RMkjVDRZzb'])}
def cloud_voices():
    have = cloud_keys(); out = []
    for tool, (lab, names) in CLOUD_VOICES.items():
        prov = tool.split('-')[0]; prov = 'elevenlabs' if prov == 'eleven' else prov
        if prov not in have: continue


        if tool == 'gemini-tts':
            try:
                c = cloud_door(); names = list(c.GEM_VOICES)
                out += [{'id': f"cloud:{tool}:{m['id']}", 'label': f"{m['name']} (yours) · {lab}", 'group': 'Cloud · ' + lab} for m in c.gemini_my_voices()]
            except Exception: pass
        out += [{'id': f'cloud:{tool}:{n}', 'label': (n if tool != 'eleven-tts' else 'default voice') + f' · {lab}', 'group': 'Cloud · ' + lab} for n in names]
    return out

def cloud_speak(voice, text, style=None):
    ""
    _, tool, v = (voice.split(':', 2) + ['', ''])[:3]; c = cloud_door()
    spec = next((t for t in c.TOOLS if t['id'] == tool), None)
    if not spec or tool not in CLOUD_VOICES: raise ValueError(f'no cloud voice tool {tool}')

    how = {'gemini-tts': 'style', 'openai-tts': 'instructions'}.get(tool) if style else None
    inputs = c.prepared(spec['schema'], {'text': text, ('voice_id' if tool == 'eleven-tts' else 'voice'): v, **({how: style} if how else {})}, as_uri=False)
    name, data = c.RUNNERS[tool](spec['models'][0], inputs, lambda m: None)[0]

    return data, ('audio/wav' if data[:4] == b'RIFF' else 'audio/mpeg')
def cloned_voices():
    on = mouth_engines(); names = [v['name'] for v in shelf_list()]
    out = [{'id': f'clone:{e}:{BUILTIN}', 'label': f'built-in · {lab}', 'group': lab} for e, _, lab in CLONE_ENGINES if e in on and e.startswith('chatterbox')]
    if 'qwen3-preset' in on: out += [{'id': f'clone:qwen3-preset:@{n}', 'label': n.replace('_', ' ').title() + (' · English' if n in ('ryan', 'aiden') else ''), 'group': 'Qwen3 preset'} for n in preset_speakers()]
    return out + [{'id': f'clone:{e}:{n}', 'label': f'{n} · {lab}', 'group': lab} for e, _, lab in CLONE_ENGINES if e in on for n in names]
def shelf_name(name):
    base = re.sub(r'[^A-Za-z0-9 _-]+', '', str(name or '')).strip().replace(' ', '-')[:40] or 'voice'
    n, i = base, 2
    while os.path.exists(os.path.join(SHELF, n + '.wav')): n = f'{base}-{i}'; i += 1
    return n
def voice_peaks(path, buckets=800):
    ""
    import numpy as np
    ff = _ff()
    if not ff: raise RuntimeError('ffmpeg not found')
    pcm = subprocess.run([ff, '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', '4000', '-f', 's16le', '-'], capture_output=True, timeout=300).stdout
    a = np.abs(np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0)
    if not len(a): raise RuntimeError('this file has no sound')
    k = max(1, len(a) // buckets); a = a[: k * (len(a) // k)].reshape(-1, k).max(axis=1)
    return {'seconds': round(len(pcm) / 2 / 4000, 2), 'peaks': [round(float(x), 3) for x in (a / max(1e-6, a.max()))]}
def voice_clone(path, start, length, name):
    ""
    ff = _ff()
    if not (path and os.path.isfile(path)): raise RuntimeError('no such file')
    if not ff: raise RuntimeError('ffmpeg not found')
    start = max(0.0, float(start or 0)); length = max(1.0, min(60.0, float(length or 15)))
    n = shelf_name(name); out = os.path.join(SHELF, n + '.wav')
    cut = [ff, '-v', 'error', '-y', '-ss', f'{start:.2f}', '-t', f'{length:.2f}', '-i', path, '-vn', '-ac', '1']
    r = subprocess.run(cut + ['-ar', '24000', out], capture_output=True, text=True, timeout=120)
    if r.returncode != 0 or not os.path.exists(out): raise RuntimeError('could not cut the sound: ' + r.stderr.strip()[:160])
    heard = subprocess.run(cut + ['-ar', '16000', '-f', 'wav', '-'], capture_output=True, timeout=120).stdout
    try: text = hear_wav(heard)
    except Exception as e: text = ''; print('[hearth] shelf: the ear could not hear it →', e, flush=True)
    open(os.path.join(SHELF, n + '.txt'), 'w', encoding='utf-8').write(text)
    json.dump({'from': path, 'start': start, 'length': length, 'made': time.strftime('%Y-%m-%d %H:%M')}, open(os.path.join(SHELF, n + '.json'), 'w'))
    return {'name': n, 'text': text, 'path': out, 'seconds': length}
DESIGN_LINE = "Hello. This is how I sound when I talk, when I am happy, and when I am thinking about something for a little while."
def voice_design(description, name, line=''):
    ""
    if 'design' not in mouth_engines(): raise RuntimeError('the qwen3-tts-design pack is not in models/mouths')
    line = (line or DESIGN_LINE).strip()
    wav = mouth_wav({'engine': 'design', 'text': line, 'instruct': str(description or '').strip()[:400]})
    if len(wav) < 1000: raise RuntimeError('the design voice made no sound')
    n = shelf_name(name); out = os.path.join(SHELF, n + '.wav'); open(out, 'wb').write(wav)
    open(os.path.join(SHELF, n + '.txt'), 'w', encoding='utf-8').write(line)
    json.dump({'design': description, 'made': time.strftime('%Y-%m-%d %H:%M')}, open(os.path.join(SHELF, n + '.json'), 'w'))
    return {'name': n, 'text': line, 'path': out}










EYES_PORT = int(os.environ.get('EYES_PORT') or 7973)
EYES = f'http://127.0.0.1:{EYES_PORT}'
EYES_DEFAULT = 'mlx:' + os.path.join(LIB, 'models', 'eyes', 'qwen3-vl-4b')
EYES_IDLE = 0
EYES_LOCK = threading.Lock()
_eyes_timer = None
def eyes_model():
    m = str(settings().get('eyes_model') or '')
    return m if m.startswith('mlx:') else EYES_DEFAULT
def eyes_rest():
    try: subprocess.run(['bash', mlx_script('mlx-stop.sh')], env={**os.environ, 'MLX_PORT': str(EYES_PORT)}, stdin=subprocess.DEVNULL, capture_output=True, timeout=30)
    except Exception as e: print(f'[eyes] mlx-stop.sh: {e}', flush=True)
def eyes_list():
    ""
    out = []
    for root, tag in ((os.path.join(LIB, 'models', 'eyes'), ''), (MLX_BRAINS, ' (a brain that sees)')):
        try:
            for d in sorted(os.listdir(root)):
                f = os.path.join(root, d)
                if not mlx_whole(f): continue
                if tag:
                    try:
                        if 'vision_config' not in json.load(open(os.path.join(f, 'config.json'), encoding='utf-8')): continue
                    except Exception: continue
                out.append({'id': 'mlx:' + f, 'label': brain_label('mlx:' + f) + tag})
        except Exception: pass
    return out
def eyes_set(model):
    ""
    s = settings()
    if model and model != EYES_DEFAULT: s['eyes_model'] = model
    else: s.pop('eyes_model', None)
    open(lesson_path('preset.json'), 'w', encoding='utf-8').write(json.dumps(s, indent=2))
    eyes_rest()
    if mlx_up(): threading.Thread(target=eyes_wake, daemon=True).start()
    return eyes_model()
def eyes_up():
    try: return os.path.basename(str(http_json(EYES + '/health', timeout=1).get('loaded_model') or '').rstrip('/')) or 'up'
    except Exception: return ''
def eyes_wake():
    ""
    name = eyes_model()[4:]


    if yocal_row(): return True
    if not mlx_whole(name): return False
    with EYES_LOCK:
        try:
            if http_json(EYES + '/health', timeout=2).get('status') == 'healthy': return True
        except Exception: pass
        try: subprocess.run(['bash', mlx_script('mlx-start.sh')], env={**os.environ, 'MLX_PORT': str(EYES_PORT), 'LEO_LIB': LIB, 'MLX_CACHE_GB': '0.5', 'MLX_MODEL': name},
                            stdin=subprocess.DEVNULL, capture_output=True, timeout=90)
        except Exception as e: print(f'[eyes] mlx-start.sh: {e}', flush=True); return False
        print(f'[eyes] up on {EYES} · {os.path.basename(name)}', flush=True)
        return True
def eyes_look(data_url, prompt):
    ""
    global _eyes_timer
    name = eyes_model()[4:]

    tw = yocal_twin(name, EYES_PORT, always=True)
    if tw:
        out = http_json(tw[0] + '/v1/chat/completions', {'model': tw[1], 'stream': False, 'max_tokens': 160, 'temperature': 0.2, 'seed': random.randrange(1 << 30),
                        'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': prompt}, {'type': 'image_url', 'image_url': {'url': data_url}}]}]}, timeout=180)
        return ((out.get('choices') or [{}])[0].get('message') or {}).get('content') or ''
    if not mlx_whole(name): raise RuntimeError(f'the eyes folder is not whole on this Mac: {name}')
    with EYES_LOCK:
        if _eyes_timer: _eyes_timer.cancel()
        try: up = http_json(EYES + '/health', timeout=2).get('status') == 'healthy'
        except Exception: up = False
        if not up:
            subprocess.run(['bash', mlx_script('mlx-start.sh')], env={**os.environ, 'MLX_PORT': str(EYES_PORT), 'LEO_LIB': LIB, 'MLX_CACHE_GB': '0.5', 'MLX_MODEL': name},
                           stdin=subprocess.DEVNULL, capture_output=True, timeout=90)
        try:
            out = http_json(EYES + '/v1/chat/completions', {'model': name, 'stream': False, 'max_tokens': 160, 'temperature': 0.2, 'seed': random.randrange(1 << 30),
                            'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': prompt}, {'type': 'image_url', 'image_url': {'url': data_url}}]}]}, timeout=180)
            return ((out.get('choices') or [{}])[0].get('message') or {}).get('content') or ''
        finally:
            if EYES_IDLE: _eyes_timer = threading.Timer(EYES_IDLE, eyes_rest); _eyes_timer.daemon = True; _eyes_timer.start()
def describe_image(data_url):
    ""

    try: return eyes_look(data_url, 'Describe this picture in two or three plain sentences: what is in it, where, the mood. No lists.').strip() or '(the eyes saw nothing they could name)'
    except Exception as e: return f'(the eyes are not answering — {e})'


_ear = None; _ear_state = 'unknown'
def ear_ok():
    global _ear_state
    if _ear_state == 'unknown':
        try:
            import mlx_whisper


            pick = settings().get('ear_model') or ear_auto(wait=False)
            if pick is None or 'parakeet' in ear_name(pick).lower(): import parakeet_mlx
        except Exception as e: print(f'[ear] not ready: {e} — ⚙ → install voice adds it', flush=True); _ear_state = 'missing'
        else: _ear_state = 'ready'
    return _ear_state == 'ready'

def hear_wav(raw):
    import wave, io as _io, numpy as np, mlx_whisper
    w = wave.open(_io.BytesIO(raw)); rate = w.getframerate(); n = w.getnframes(); pcm = w.readframes(n); w.close()
    audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    if rate != 16000:
        idx = (np.arange(int(len(audio) * 16000 / rate)) * rate / 16000).astype(np.int64); audio = audio[np.clip(idx, 0, len(audio) - 1)]
    model = ear_pick()

    if 'parakeet' in ear_name(model).lower():
        import mlx.core as mx
        from parakeet_mlx.audio import get_logmel
        p = _parakeet(model)
        return (p.generate(get_logmel(mx.array(audio, dtype=mx.float32), p.preprocessor_config))[0].text or '').strip()
    r = mlx_whisper.transcribe(audio, path_or_hf_repo=model, language='en', fp16=False)
    return (r.get('text') or '').strip()





EARS_DIR = os.path.join(LIB, 'models', 'ears')
def ear_pick():
    return settings().get('ear_model') or ear_auto()


EAR_BASE = 'mlx-community/whisper-base-mlx'
def ears_list():


    auto = ear_auto(wait=False)
    out = [{'id': '', 'label': 'automatic — ' + (ear_name(auto) if auto else 'looking for the suite\'s ears…')}]
    if os.path.isdir(EARS_DIR):
        for d in sorted(os.listdir(EARS_DIR)):
            if os.path.isfile(os.path.join(EARS_DIR, d, 'config.json')): out.append({'id': os.path.join(EARS_DIR, d), 'label': d})
    for d in ('parakeet-tdt-0.6b-v2', 'whisper-large-v3-turbo'):
        p = suite_ear(d, wait=False)
        if p and not any(o['label'] == d for o in out): out.append({'id': p, 'label': d + ' (suite)'})
    out.append({'id': EAR_BASE, 'label': 'whisper-base (small, old)'})
    return out
def ear_auto(wait=True):
    for d in ('parakeet-tdt-0.6b-v2', 'whisper-large-v3-turbo'):
        p = os.path.join(EARS_DIR, d)
        if os.path.isfile(os.path.join(p, 'config.json')): return p

        p = suite_ear(d, wait)
        if p is None: return None
        if p: return p
    return EAR_BASE







SUITE_HF = os.environ.get('LEO_SUITE_HF') or os.path.expanduser('~/Documents/mywei/suite/hf')





_SUITE_EARS = {}
_SUITE_LOOKING = []
def suite_ear(name, wait=True):
    ""
    if name in _SUITE_EARS: return _SUITE_EARS[name]
    if not wait:
        if not _SUITE_LOOKING:
            _SUITE_LOOKING.append(1)
            def look():
                try: [suite_ear(n) for n in ('parakeet-tdt-0.6b-v2', 'whisper-large-v3-turbo')]
                finally: _SUITE_LOOKING.clear()
            threading.Thread(target=look, daemon=True).start()
        return None
    snaps = os.path.join(SUITE_HF, 'hub', f'models--mlx-community--{name}', 'snapshots')
    if not os.path.isdir(snaps): return ''
    for s in sorted(os.listdir(snaps)):
        p = os.path.join(snaps, s)
        if os.path.isfile(os.path.join(p, 'config.json')): _SUITE_EARS[name] = p; return p
    return ''
def ear_name(model):
    ""
    m = re.search(r'models--[^/]+--([^/]+)/snapshots/', str(model or ''))
    return m.group(1) if m else os.path.basename(str(model or '').rstrip('/'))
def ear_set(model):
    s = settings()
    if model: s['ear_model'] = model
    else: s.pop('ear_model', None)
    open(lesson_path('preset.json'), 'w', encoding='utf-8').write(json.dumps(s, indent=2))
    return ear_pick()
_PARAKEET = {}
def _parakeet(path):
    if path not in _PARAKEET:
        from parakeet_mlx import from_pretrained
        _PARAKEET.clear(); _PARAKEET[path] = from_pretrained(path)
    return _PARAKEET[path]







WORDS_DIR = os.path.join(LIB, 'generated', 'words')

def media_words(path, a=None, b=None, model=None):
    ""
    import hashlib, subprocess, tempfile
    path = os.path.expanduser(str(path or ''))
    if not os.path.isfile(path): return {'error': f'no such file: {path}'}
    ff = _ffmpeg()
    if not ff: return {'error': 'ffmpeg is not on this Mac'}
    os.environ['PATH'] = os.path.dirname(ff) + os.pathsep + os.environ.get('PATH', '')
    a = float(a) if a not in (None, '') else 0.0; b = float(b) if b not in (None, '') else None

    st = os.stat(path); model = model or ear_pick()
    key = hashlib.sha1(f'{path}|{st.st_size}|{st.st_mtime}|{a}|{b}|{model}'.encode()).hexdigest()[:16]
    os.makedirs(WORDS_DIR, exist_ok=True); cache = os.path.join(WORDS_DIR, key + '.json')
    if os.path.isfile(cache):
        try: return json.load(open(cache))
        except Exception: pass
    if not ear_ok(): return {'error': 'the ear is not installed (⚙ → install)'}
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, 'a.wav')
        cmd = [ff, '-v', 'error', '-y', '-ss', f'{a:.3f}'] + (['-t', f'{b - a:.3f}'] if b else []) + ['-i', path, '-vn', '-ac', '1', '-ar', '16000', wav]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        if r.returncode or not os.path.isfile(wav): return {'error': 'ffmpeg could not read the sound: ' + (r.stderr or '')[-200:]}
        words, segs = [], []

        if 'parakeet' in ear_name(model).lower():
            res = _parakeet(model).transcribe(wav)
            for s in res.sentences:
                segs.append({'s': round(a + s.start, 2), 'e': round(a + s.end, 2), 't': s.text.strip()})
                toks = list(s.tokens)
                if any(t.text.startswith((' ', '▁')) for t in toks):
                    cur = None
                    for t in toks:
                        if cur is None or t.text.startswith((' ', '▁')):
                            if cur: words.append(cur)
                            cur = {'w': t.text.lstrip(' ▁'), 's': round(a + t.start, 2), 'e': round(a + t.end, 2)}
                        else: cur['w'] += t.text; cur['e'] = round(a + t.end, 2)
                    if cur: words.append(cur)
                else:
                    ws = s.text.split(); n = max(1, len(ws)); span = (s.end - s.start) / n
                    words += [{'w': w, 's': round(a + s.start + i * span, 2), 'e': round(a + s.start + (i + 1) * span, 2)} for i, w in enumerate(ws)]
        else:
            import mlx_whisper
            res = mlx_whisper.transcribe(wav, path_or_hf_repo=model, language='en', fp16=False, word_timestamps=True)
            for seg in res.get('segments', []):
                segs.append({'s': round(a + seg['start'], 2), 'e': round(a + seg['end'], 2), 't': seg['text'].strip()})
                words += [{'w': w['word'].strip(), 's': round(a + w['start'], 2), 'e': round(a + w['end'], 2)} for w in seg.get('words', [])]

    out = {'words': words, 'segments': segs, 'ear': ear_name(model), 'path': path}
    open(cache, 'w').write(json.dumps(out))
    return out









TRANSCRIPTS = os.path.join(LIB, 'generated', 'transcripts')
GEMINI_EARS = ('gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash')
_jaims = lambda t: t
def _ears_gemini(path, model=''):
    import base64, subprocess, tempfile
    key = cloud_keys().get('gemini') or cloud_keys().get('google') or ''
    if not key: return None, 'no Gemini key in Leo yet: ⚙ → Cloud keys → Google'
    ff = _ffmpeg()
    if not ff: return None, 'ffmpeg is not on this Mac'
    with tempfile.TemporaryDirectory() as td:
        mp3 = os.path.join(td, 'a.mp3')
        r = subprocess.run([ff, '-v', 'error', '-y', '-i', path, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '32k', mp3], capture_output=True, text=True, timeout=600)
        if r.returncode or not os.path.isfile(mp3): return None, 'ffmpeg could not read the sound: ' + (r.stderr or '')[-200:]
        data = base64.b64encode(open(mp3, 'rb').read()).decode()
    body = {"contents": [{"parts": [
        {"text": "Transcribe this recording word for word, in English. Return ONLY JSON of the shape {\"segments\":[{\"start\":0.0,\"end\":2.5,\"text\":\"...\"}]} — one segment per sentence, start and end in seconds with decimals, covering the whole recording in order."},
        {"inline_data": {"mime_type": "audio/mp3", "data": data}}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0}}
    tries = [model] + [m for m in GEMINI_EARS if m != model] if model else list(GEMINI_EARS)
    out = None
    for i, m in enumerate(tries):
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent',
                                     data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': key})
        try:
            out = json.load(urllib.request.urlopen(req, timeout=600)); model = m; break
        except urllib.error.HTTPError as e:
            if e.code in (503, 429, 404) and i + 1 < len(tries): print(f'[transcribe] {m}: HTTP {e.code} → {tries[i + 1]}', flush=True); continue
            return None, f'gemini {m}: HTTP {e.code}: ' + e.read()[:200].decode(errors='replace').replace(key, '[key]')
        except Exception as e: return None, f'gemini {m}: {e}'.replace(key, '[key]')
    if not out: return None, 'gemini: no model answered'
    try:
        text = out['candidates'][0]['content']['parts'][0]['text'].strip().strip('`')
        if text.startswith('json'): text = text[4:]
        segs_in = json.loads(text)['segments']
    except Exception as e: return None, f'gemini {model}: the answer was not the JSON asked for ({e})'
    words, segs = [], []
    for s in segs_in:
        s0, s1, t = float(s['start']), float(s['end']), _jaims(str(s['text']))
        segs.append({'s': round(s0, 2), 'e': round(s1, 2), 't': t})
        ws = t.split(); n = max(1, len(ws)); span = (s1 - s0) / n
        words += [{'w': ' ' + w, 's': round(s0 + i * span, 2), 'e': round(s0 + (i + 1) * span, 2)} for i, w in enumerate(ws)]
    return {'words': words, 'segments': segs, 'ear': model, 'road': 'gemini', 'note': 'word times inside a sentence are spread evenly (approximate)'}, ''

def media_transcribe(path, ear='', out=''):
    ""
    path = os.path.expanduser(str(path or ''))
    if not os.path.isfile(path): return {'error': f'no such file: {path}'}
    ear = str(ear or '').strip(); t0 = time.time()
    if ear.startswith('gemini'):
        res, err = _ears_gemini(path, ear.split(':', 1)[1] if ':' in ear else '')
        if err: return {'error': err}
    else:
        if ear and ear != 'local':
            if ear != EAR_BASE and not os.path.isfile(os.path.join(os.path.expanduser(ear), 'config.json')): return {'error': f'that ear is not on the disk: {ear}'}
            r = media_words(path, model=os.path.expanduser(ear))
        else: r = media_words(path)
        if r.get('error'): return r
        res = {'words': [{'w': ' ' + _jaims(w['w']), 's': w['s'], 'e': w['e']} for w in r['words']],
               'segments': [{**s, 't': _jaims(s['t'])} for s in r['segments']], 'ear': r.get('ear', ''), 'road': 'local', 'note': ''}
    stem = re.sub(r'[^A-Za-z0-9._-]+', '-', os.path.splitext(os.path.basename(path))[0]).strip('-')[:48] or 'clip'
    folder = os.path.expanduser(str(out)) if out else os.path.join(TRANSCRIPTS, stem + '-' + time.strftime('%Y%m%d-%H%M%S'))
    os.makedirs(folder, exist_ok=True)
    plain = '\n'.join(s['t'].strip() for s in res['segments'] if s['t'].strip()) + '\n'
    json.dump({**res, 'source': path}, open(os.path.join(folder, 'words.json'), 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
    open(os.path.join(folder, 'transcript.txt'), 'w', encoding='utf-8').write(plain)
    open(os.path.join(folder, 'captions.vtt'), 'w', encoding='utf-8').write(captions_vtt(res))
    _tx_link(path, folder)
    print(f"[transcribe] {os.path.basename(path)} · {res['road']} {res['ear']} · {len(res['words'])} words · {time.time() - t0:.1f} s → {folder}", flush=True)
    return {'ok': True, 'folder': folder, 'words_json': os.path.join(folder, 'words.json'), 'transcript': os.path.join(folder, 'transcript.txt'),
            'text': plain, 'words': len(res['words']), 'segments': len(res['segments']), 'ear': res['ear'], 'road': res['road'],
            'note': res['note'], 'secs': round(time.time() - t0, 1)}












TX_INDEX = os.path.join(TRANSCRIPTS, 'index.json')
def _tx_index():
    try: return json.load(open(TX_INDEX, encoding='utf-8'))
    except Exception: return {}
def _tx_link(path, folder):
    ix = _tx_index(); l = [f for f in ix.get(path, []) if f != folder] + [folder]; ix[path] = l
    os.makedirs(TRANSCRIPTS, exist_ok=True); tmp = TX_INDEX + '.part'
    json.dump(ix, open(tmp, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); os.replace(tmp, TX_INDEX)
def _tx_scan(path):
    out = []
    try: names = sorted(os.listdir(TRANSCRIPTS))
    except Exception: return out
    for n in names:
        w = os.path.join(TRANSCRIPTS, n, 'words.json')
        try:
            if os.path.isfile(w) and json.load(open(w, encoding='utf-8')).get('source') == path: out.append(os.path.join(TRANSCRIPTS, n))
        except Exception: pass
    return out
def _vtt_t(x):
    x = max(0.0, float(x)); h = int(x // 3600); m = int(x % 3600 // 60); return f'{h:02d}:{m:02d}:{x % 60:06.3f}'
def captions_vtt(res, most=42, gap=0.8):
    ""
    ends = [float(s['e']) for s in res.get('segments') or []]
    cues, cur = [], []
    def flush():
        if cur: cues.append((cur[0]['s'], cur[-1]['e'], ''.join(w['w'] for w in cur).strip()))
        cur.clear()
    for w in res.get('words') or []:
        if not str(w.get('w', '')).strip(): continue
        if cur and (float(w['s']) - float(cur[-1]['e']) > gap or len(''.join(x['w'] for x in cur) + w['w']) > most): flush()
        cur.append(w)
        if any(abs(float(w['e']) - e) < 0.01 for e in ends): flush()
    flush()
    if not cues: cues = [(s['s'], s['e'], s['t'].strip()) for s in res.get('segments') or [] if s['t'].strip()]
    return 'WEBVTT\n\n' + ''.join(f'{i + 1}\n{_vtt_t(a)} --> {_vtt_t(max(b, a + 0.3))}\n{t}\n\n' for i, (a, b, t) in enumerate(cues))
def captions_for(path):
    ""
    path = os.path.expanduser(str(path or ''))
    folders = [f for f in _tx_index().get(path, []) if os.path.isfile(os.path.join(f, 'words.json'))] or _tx_scan(path)
    if not folders: return {'none': True, 'path': path}
    f = folders[-1]; res = json.load(open(os.path.join(f, 'words.json'), encoding='utf-8'))
    v = os.path.join(f, 'captions.vtt')
    vtt = open(v, encoding='utf-8').read() if os.path.isfile(v) else captions_vtt(res)
    return {'ok': True, 'vtt': vtt, 'folder': f, 'ear': res.get('ear', ''), 'road': res.get('road', ''), 'words': len(res.get('words') or []), 'runs': len(folders)}














RECIPES = os.path.join(LIB, 'generated', 'recipes')
RECIPE_INDEX = os.path.join(RECIPES, 'index.json')
RECIPE_JOBS = {}
def _maker():
    for d in (os.path.join(LIB, 'engine'), os.path.join(os.path.dirname(HERE), 'engine')):
        f = os.path.join(d, 'class_video.py')
        if os.path.isfile(f): return f
    return ''
def _pil_python():
    import subprocess
    for c in (os.environ.get('LEO_PIL_PY'), os.path.join(LIB, 'venv', 'bin', 'python'), '/opt/homebrew/bin/python3', '/usr/local/bin/python3', 'python3'):
        if not c: continue
        try:
            if subprocess.run([c, '-c', 'import PIL'], capture_output=True, timeout=20).returncode == 0: return c
        except Exception: pass
    return ''
def _recipes():
    try: return json.load(open(RECIPE_INDEX, encoding='utf-8'))
    except Exception: return {}
def recipe_save(movies, recipe):
    ""
    os.makedirs(RECIPES, exist_ok=True)
    stem = re.sub(r'[^A-Za-z0-9._ -]+', '-', os.path.splitext(os.path.basename(movies[0]))[0])[:90] or 'movie'
    f = os.path.join(RECIPES, stem + '.json'); n = 2
    while os.path.exists(f) and json.load(open(f, encoding='utf-8')).get('movies') != movies: f = os.path.join(RECIPES, f'{stem}-{n}.json'); n += 1
    json.dump({**recipe, 'movies': movies, 'saved': time.strftime('%Y-%m-%d %H:%M')}, open(f, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    ix = _recipes()
    for m in movies: ix[os.path.expanduser(m)] = f
    tmp = RECIPE_INDEX + '.part'; json.dump(ix, open(tmp, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); os.replace(tmp, RECIPE_INDEX)
    return {'ok': True, 'recipe': f}
def recipe_for(movie):
    f = _recipes().get(os.path.expanduser(str(movie or '')))
    try: return json.load(open(f, encoding='utf-8')) if f else None
    except Exception: return None
RECIPE_DEFAULT = {'maker': 'class-video', 'kind': 'Lab', 'card_secs': 2.2, 'teaser': [], 'deliver': {'desktop': True}}
_SELF = re.compile(r"\b(i am|i'm|im|my name is|this is)\s+(jaims|james|jamie|sum)\b", re.I)
def recipe_plan(src, take):
    ""
    import subprocess
    take = os.path.expanduser(str(take or ''))
    if not os.path.isfile(take): return {'error': f'no such take: {take}'}

    base = recipe_for(src) or dict(RECIPE_DEFAULT); maker = _maker(); py = _pil_python()
    book = book_get(base.get('book')) if base.get('book') else None
    if book: base = {**{f['field']: f.get('default') for f in book.get('fields') or [] if 'field' in f}, **base}
    if not maker: return {'error': 'the template (engine/class_video.py) is not in this library'}
    if not py: return {'error': 'no python with PIL on this Mac (the template draws its card with it)'}
    c = captions_for(take)
    if c.get('ok'): folder = c['folder']
    else:
        t = media_transcribe(take)
        if t.get('error'): return {'error': '📝 the words: ' + t['error']}
        folder = t['folder']
    w = json.load(open(os.path.join(folder, 'words.json'), encoding='utf-8'))
    pid = time.strftime('%Y%m%d-%H%M%S'); pdir = os.path.join(RECIPES, 'plans', pid); os.makedirs(pdir, exist_ok=True)
    sh = subprocess.run([py, maker, 'sheet', take, os.path.join(pdir, 'sheet.jpg'), '16', '4'], capture_output=True, text=True, timeout=300)
    try: sheet = json.loads(sh.stdout.strip().splitlines()[-1])
    except Exception: sheet = {'error': (sh.stderr or 'no sheet')[-300:]}
    segs = []
    for i, s in enumerate(w.get('segments') or []):
        t = s['t'].strip(); why = ''
        if _SELF.search(t): why = 'his name is on screen, never spoken'
        elif i == 0 and len(t.split()) <= 2 and len(w.get('segments')) > 1: why = 'the mic-wake word, before the first line'
        segs.append({'s': s['s'], 'e': s['e'], 't': t, 'keep': not why, 'why': why})
    st = os.stat(take)


    MAKERS = ('class-video',)
    plan = {'id': pid, 'from': src or '', 'take': take, 'take_name': os.path.basename(take), 'maker': base.get('maker') if base.get('maker') in MAKERS else 'class-video',
            'date': time.strftime('%Y-%m-%d', time.localtime(st.st_mtime)), 'title': '', 'kind': base.get('kind', 'Lab'), 'name': '',
            'card_secs': base.get('card_secs', 2.2), 'tighten': base.get('tighten', 0), 'teaser': [], 'teaser_was': len(base.get('teaser') or []),
            'deliver': {'desktop': True, 'folder': '', 'code_from': '', 'code_to': ''}, 'rubric': '', 'words': folder,
            'sheet': sheet.get('path') or '', 'sheet_times': sheet.get('times') or [], 'sheet_error': sheet.get('error') or '',
            'duration': sheet.get('duration') or (segs[-1]['e'] if segs else 0), 'segments': segs,
            'was': {k: base.get(k) for k in ('title', 'kind', 'name', 'date')}, 'book': (book or {}).get('name', ''), 'book_title': (book or {}).get('title', ''),
            'book_html': os.path.join(book['dir'], 'RECIPE.html') if book else ''}
    json.dump(plan, open(os.path.join(pdir, 'plan.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    return {'ok': True, **plan}
def _plan_file(pid): return os.path.join(RECIPES, 'plans', re.sub(r'[^0-9-]', '', str(pid or '')), 'plan.json')
def recipe_plan_set(pid, fields):
    ""
    f = _plan_file(pid)
    if not os.path.isfile(f): return {'error': f'no plan {pid}'}
    p = json.load(open(f, encoding='utf-8'))
    for k in ('title', 'kind', 'name', 'date', 'card_secs', 'rubric', 'tighten'):
        if k in fields: p[k] = fields[k]
    if isinstance(fields.get('deliver'), dict): p['deliver'] = {**p['deliver'], **{k: v for k, v in fields['deliver'].items() if k in ('desktop', 'folder', 'code_from', 'code_to')}}
    for i, v in (fields.get('keep') or {}).items():
        try: p['segments'][int(i)]['keep'] = bool(v)
        except Exception: pass
    json.dump(p, open(f, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    return {'ok': True, **p}
def _plan_cuts(p):
    ""
    segs = p['segments']; kept = [i for i, s in enumerate(segs) if s['keep']]
    if not kept: return None, None



    a = max(0.0, segs[kept[0]]['s'] - 0.3); b = min(float(p.get('duration') or 1e9), segs[kept[-1]]['e'] + 0.6)
    try:
        W = [w for w in json.load(open(os.path.join(p['words'], 'words.json'), encoding='utf-8')).get('words') or [] if str(w.get('w', '')).strip()]
        first = [w for w in W if w['s'] >= segs[kept[0]]['s'] - 0.05]; last = [w for w in W if w['e'] <= segs[kept[-1]]['e'] + 0.05]
        if first: a = max(0.0, first[0]['s'] - 0.3)
        if last: b = min(float(p.get('duration') or 1e9), last[-1]['e'] + 0.25)
    except Exception: pass
    drop, i = [], kept[0]
    while i <= kept[-1]:
        if not segs[i]['keep']:
            j = i
            while not segs[j]['keep']: j += 1
            drop.append([segs[i]['s'], segs[j]['s']]); i = j
        i += 1



    t = float(p.get('tighten') or 0)
    if t > 0:
        try: W = json.load(open(os.path.join(p['words'], 'words.json'), encoding='utf-8')).get('words') or []
        except Exception: W = []
        inside = lambda x: a <= x <= b and not any(d0 <= x < d1 for d0, d1 in drop)
        W = [w for w in W if str(w.get('w', '')).strip() and inside(w['s'])]
        for w0, w1 in zip(W, W[1:]):
            if w1['s'] - w0['e'] > t: drop.append([round(w0['e'] + t / 2, 3), round(w1['s'] - t / 2 + 0.3, 3)])
        drop.sort()
    return [round(a, 3), round(b, 3)], drop
def _unique(d, name):
    f = os.path.join(d, name); stem, ext = os.path.splitext(name); n = 1
    while os.path.exists(f): f = os.path.join(d, f'{stem}-{n}{ext}'); n += 1
    return f
def recipe_render(pid, fields=None):
    ""
    import shutil, subprocess, threading
    if fields: r = recipe_plan_set(pid, fields)
    f = _plan_file(pid)
    if not os.path.isfile(f): return {'error': f'no plan {pid}'}
    p = json.load(open(f, encoding='utf-8'))
    if not str(p.get('title') or '').strip() or not str(p.get('name') or '').strip(): return {'error': 'a movie needs its title and the lab or assignment name'}
    keep, drop = _plan_cuts(p)
    if not keep: return {'error': 'every span is unchecked: nothing to keep'}
    if RECIPE_JOBS.get(pid, {}).get('state') == 'rendering': return {'ok': True, 'state': 'rendering'}
    recipe = {'maker': p['maker'], 'date': p['date'], 'title': p['title'].strip(), 'kind': p['kind'].strip(), 'name': p['name'].strip(), 'take': p['take'],
              'ears': p['words'], 'teaser': p.get('teaser') or [], 'keep': keep, 'drop': drop, 'card_secs': float(p.get('card_secs') or 2.2),
              'deliver': p['deliver'], 'rubric': p.get('rubric', ''), 'from': p.get('from', '')}
    rj = os.path.join(os.path.dirname(f), 'video.json'); json.dump(recipe, open(rj, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    job = RECIPE_JOBS[pid] = {'state': 'rendering', 'started': time.time(), 'log': []}
    def run():
        try:
            out_dir = os.path.expanduser('~/Desktop') if p['deliver'].get('desktop', True) else os.path.dirname(f)
            tmp = os.path.join(os.path.dirname(f), 'render'); os.makedirs(tmp, exist_ok=True)
            rec = dict(recipe, out=tmp); json.dump(rec, open(rj, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
            r = subprocess.run([_pil_python(), _maker(), rj], capture_output=True, text=True, timeout=3600)
            job['log'] = (r.stdout + r.stderr).strip().splitlines()[-12:]
            made = next((l[4:] for l in reversed(r.stdout.splitlines()) if l.startswith('OUT ')), '')
            if r.returncode or not os.path.isfile(made): job.update(state='failed', error=(r.stderr or r.stdout or 'the template failed')[-400:]); return
            name = os.path.basename(made); where = []
            first = _unique(out_dir, name); shutil.move(made, first); where.append(first)
            d = os.path.expanduser(str(p['deliver'].get('folder') or '').strip())
            if d:
                os.makedirs(d, exist_ok=True); c2 = _unique(d, name); shutil.copy2(first, c2); where.append(c2)
            code = ''
            cf, ct = (os.path.expanduser(str(p['deliver'].get(k) or '').strip()) for k in ('code_from', 'code_to'))
            if cf and ct and os.path.exists(cf):
                dst = _unique(ct, os.path.basename(cf.rstrip('/')))
                (shutil.copytree if os.path.isdir(cf) else shutil.copy2)(cf, dst); code = dst

            if p.get('book') and book_get(p['book']): book_example(p['book'], where[-1], {**recipe, 'book': p['book']}, note='made with ✨ more like this')
            recipe_save(where, {**recipe, **({'book': p['book']} if p.get('book') else {})})
            job.update(state='done', book=p.get('book', ''), movies=where, code=code, secs=round(time.time() - job['started'], 1))
            print(f"[recipe] {name} → {' · '.join(where)}" + (f' · code → {code}' if code else ''), flush=True)
        except Exception as e: job.update(state='failed', error=str(e)[-400:])
    threading.Thread(target=run, daemon=True).start()
    return {'ok': True, 'state': 'rendering', 'keep': keep, 'drop': drop}














BOOKS = os.path.join(LIB, 'recipes')
def _book_dir(name): return os.path.join(BOOKS, re.sub(r'[^a-z0-9-]+', '-', str(name or '').lower()).strip('-')[:60] or 'recipe')
def book_get(name):
    try: return json.load(open(os.path.join(_book_dir(name), 'RECIPE.json'), encoding='utf-8'))
    except Exception: return None
def books_list():
    out = []
    try: names = sorted(os.listdir(BOOKS))
    except Exception: names = []
    for n in names:
        J = book_get(n)
        if J: out.append({'name': n, 'title': J.get('title') or n, 'sub': J.get('sub', ''), 'examples': len(J.get('examples') or []), 'dir': _book_dir(n)})
    return out
def _book_md(J):
    L = []; cell = lambda x: str('' if x is None else x).replace('|', '/').replace('\n', ' ')
    def table(heads, rows):
        if not rows: return
        L.extend(['| ' + ' | '.join(heads) + ' |', '|' + '|'.join('---' for _ in heads) + '|'] + ['| ' + ' | '.join(cell(c) for c in r) + ' |' for r in rows] + [''])
    L += ['<!-- made from RECIPE.json by Leonardo (assistant/server.py book_save): edit the json, not this -->', '# ' + J['title'], '']
    if J.get('sub'): L += [J['sub'], '']
    L += ['## For humans · what this recipe makes', ''] + [x for p in J.get('what') or [] for x in (p, '')]
    if J.get('order'): L += ['### The order', ''] + [f'{i + 1}. {x}' for i, x in enumerate(J['order'])] + ['']
    if J.get('press'): L += ['### What you press', ''] + [f'{i + 1}. {x}' for i, x in enumerate(J['press'])] + ['']
    table(['film', 'date', 'made by', 'note'], [[e.get('title'), e.get('date'), e.get('maker'), e.get('note', '')] for e in J.get('examples') or []])
    L += ['## For bots · the exact recipe', '', f"maker: `{J.get('maker', 'class-video')}` (engine/class_video.py) · name: `{J.get('name')}` · folder: `{J.get('dir', '')}`", '']
    table(['field', 'default', 'what it is'], [[f['field'], json.dumps(f.get('default')), f.get('means', '')] for f in J.get('fields') or []])
    if J.get('rules'): L += ['### The rules', ''] + ['- ' + r for r in J['rules']] + ['']
    if J.get('file_name'): L += ['### The file name', '', '`' + J['file_name'] + '`', '']
    if J.get('template'): L += ['### The template (a film\'s video.json)', '', '```json', json.dumps(J['template'], indent=1, ensure_ascii=False), '```', '']
    if J.get('assets'): L += ['### The assets', ''] + [f"- `assets/{a['file']}` — {a.get('what', '')}" for a in J['assets']] + ['']
    if J.get('examples'): L += ['### The examples, exactly', ''] + [f"- **{e.get('title')}** · film `{e.get('movie')}` · recipe `examples/{e.get('slug')}/video.json`" for e in J['examples']] + ['']
    L += ['### The doors', '', '- MCP `leo_more_like_this` {take, like: a film of this recipe} → a plan; `leo_plan_set` fills it; only his ▶ make it renders.',
          '- `GET /recipes` · `GET /recipes/<name>` · `POST /recipes/save` {recipe} · `POST /recipes/example` {name, movie, recipe, note} · `POST /recipes/asset` {name, path, what}', '']
    return '\n'.join(L)
def _book_html(J):
    e = lambda x: str('' if x is None else x).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')
    ex = ''.join(f"""<figure class="ex"><img src="examples/{e(x.get('slug'))}/still.jpg" alt="a frame of {e(x.get('title'))}"><figcaption><b>{e(x.get('title'))}</b><br>{e(x.get('date'))} · {e(x.get('maker'))}{(' · ' + e(x.get('note'))) if x.get('note') else ''}</figcaption></figure>""" for x in J.get('examples') or [])
    cards = ''.join(f"""<figure class="as"><img src="assets/{e(a['file'])}" alt="{e(a.get('what'))}"><figcaption>{e(a.get('what'))}</figcaption></figure>""" for a in J.get('assets') or [] if a['file'].lower().endswith(('.png', '.jpg', '.jpeg')))
    li = lambda a: ''.join(f'<li>{e(x)}</li>' for x in a or [])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(J['title'])} · a recipe</title>
<!-- made from RECIPE.json by Leonardo (assistant/server.py book_save): edit the json, not this. The bots' half is RECIPE.md, from the same source. -->
<style>:root{{--bg:#0e0f11;--fg:#f2f0ea;--soft:#b9b6ad;--card:#18191d;--line:#2c2d33;--gold:#e8b45a;--go:#2fb760}}
@media (prefers-color-scheme:light){{:root{{--bg:#f6f4ee;--fg:#16161a;--soft:#55524b;--card:#fff;--line:#ddd8cc;--gold:#9a6a10}}}}
body{{margin:0;background:var(--bg);color:var(--fg);font:20px/1.5 -apple-system,system-ui,sans-serif}}main{{max-width:1100px;margin:0 auto;padding:28px 16px 60px}}
h1{{font:700 46px Georgia,serif;margin:0 0 6px}}.sub{{color:var(--soft);font-size:22px;margin:0 0 26px}}h2{{font-size:28px;margin:40px 0 12px;color:var(--gold)}}
p{{max-width:62ch}}ol.press{{counter-reset:n;list-style:none;padding:0;display:grid;gap:12px}}ol.press li{{counter-increment:n;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px 16px 70px;position:relative;font-size:22px}}
ol.press li::before{{content:counter(n);position:absolute;left:18px;top:12px;width:38px;height:38px;border-radius:50%;background:var(--go);color:#04150a;font:800 22px/38px system-ui;text-align:center}}
ol.order{{font-size:22px}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}}figure{{margin:0;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}}
figure img{{width:100%;display:block;background:#000}}figcaption{{padding:10px 14px;font-size:18px;color:var(--soft)}}figcaption b{{color:var(--fg)}}ul.rules li{{margin:6px 0}}
.foot{{margin-top:40px;color:var(--soft);font-size:16px}}code{{font-size:16px}}</style></head><body><main>
<h1>{e(J['title'])}</h1><p class="sub">{e(J.get('sub', ''))}</p>
{''.join(f'<p>{e(x)}</p>' for x in J.get('what') or [])}
<h2>What you press</h2><ol class="press">{li(J.get('press'))}</ol>
<h2>The films made with it</h2><div class="grid">{ex or '<p>none yet</p>'}</div>
<h2>The order</h2><ol class="order">{li(J.get('order'))}</ol>
{f'<h2>The cards</h2><div class="grid">{cards}</div>' if cards else ''}
<h2>The rules</h2><ul class="rules">{li(J.get('rules'))}</ul>
<p class="foot">This page is made from <code>RECIPE.json</code> in <code>{e(J.get('dir', ''))}</code>. Change the json (or ask Leonardo to), and this page and the bots' <code>RECIPE.md</code> are written again.</p>
</main></body></html>"""
def book_save(J):
    ""
    if not J or not J.get('name') or not J.get('title'): return {'error': 'a recipe needs a name and a title'}
    d = _book_dir(J['name']); os.makedirs(os.path.join(d, 'assets'), exist_ok=True); os.makedirs(os.path.join(d, 'examples'), exist_ok=True)
    J = {**J, 'name': os.path.basename(d), 'dir': d}
    f = os.path.join(d, 'RECIPE.json')
    if os.path.isfile(f):
        import shutil; shutil.copy2(f, os.path.join(d, 'RECIPE.prev.json'))
    json.dump(J, open(f, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    open(os.path.join(d, 'RECIPE.md'), 'w', encoding='utf-8').write(_book_md(J))
    open(os.path.join(d, 'RECIPE.html'), 'w', encoding='utf-8').write(_book_html(J))
    return {'ok': True, 'name': J['name'], 'dir': d, 'md': os.path.join(d, 'RECIPE.md'), 'html': os.path.join(d, 'RECIPE.html')}
def book_asset(name, path, what=''):
    import shutil
    J = book_get(name); src = os.path.expanduser(str(path or ''))
    if not J: return {'error': f'no recipe {name}'}
    if not os.path.isfile(src): return {'error': f'no such file: {src}'}
    to = os.path.join(_book_dir(name), 'assets', os.path.basename(src))
    if not os.path.exists(to): shutil.copy2(src, to)
    J['assets'] = [a for a in J.get('assets') or [] if a['file'] != os.path.basename(src)] + [{'file': os.path.basename(src), 'what': what or os.path.basename(src), 'from': src}]
    return book_save(J)
def book_example(name, movie, recipe=None, note='', title='', date='', maker=''):
    ""
    import subprocess
    J = book_get(name); movie = os.path.expanduser(str(movie or ''))
    if not J: return {'error': f'no recipe {name}'}
    if not os.path.isfile(movie): return {'error': f'no such film: {movie}'}
    r = recipe or recipe_for(movie) or {}
    t = title or r.get('title') or os.path.splitext(os.path.basename(movie))[0]
    slug = re.sub(r'[^a-z0-9-]+', '-', t.lower()).strip('-')[:60] or 'film'; ed = os.path.join(_book_dir(name), 'examples', slug); os.makedirs(ed, exist_ok=True)
    json.dump(r, open(os.path.join(ed, 'video.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    py, mk = _pil_python(), _maker()
    if py and mk:
        try: subprocess.run([py, mk, 'sheet', movie, os.path.join(ed, 'still.jpg'), '1', '1'], capture_output=True, text=True, timeout=120)
        except Exception: pass
    e = {'slug': slug, 'title': t, 'date': date or r.get('date', ''), 'maker': maker or r.get('maker') or J.get('maker', ''), 'movie': movie, 'note': note}
    J['examples'] = [x for x in J.get('examples') or [] if x.get('slug') != slug] + [e]
    if r: recipe_save([movie], {**r, 'book': J['name']})
    return book_save(J)








CLASS_JOBS = {}
def class_video_make(video):
    ""
    import subprocess, threading
    if isinstance(video, str):
        try: video = json.load(open(os.path.expanduser(video), encoding='utf-8'))
        except Exception as e: return {'error': f'could not read the video json: {e}'}
    c = dict(video or {}); take = os.path.expanduser(str(c.get('take') or ''))
    if not os.path.isfile(take): return {'error': f'no such take: {take}'}
    for k in ('title', 'name', 'date', 'out'):
        if not str(c.get(k) or '').strip(): return {'error': f'"{k}" is missing (title · name · date · out: his lab\'s movie/ folder)'}
    maker, py = _maker(), _pil_python()
    if not maker: return {'error': 'the template (engine/class_video.py) is not in this library'}
    if not py: return {'error': 'no python with PIL on this Mac (the template draws its cards with it)'}
    jid = time.strftime('%Y%m%d-%H%M%S'); jd = os.path.join(RECIPES, 'class-video', jid); os.makedirs(jd, exist_ok=True)
    job = CLASS_JOBS[jid] = {'state': 'hearing', 'started': time.time(), 'log': [], 'dir': jd}
    def ears(p):
        r = captions_for(p)
        if r.get('ok'): return r['folder']
        t = media_transcribe(p)
        if t.get('error'): raise RuntimeError('📝 the words of ' + os.path.basename(p) + ': ' + t['error'])
        return t['folder']
    def run():
        try:
            c['take'] = take
            if not c.get('ears'): c['ears'] = ears(take)
            it = c.get('intro')
            if isinstance(it, dict) and it.get('src') and not it.get('ears'): it['ears'] = ears(os.path.expanduser(it['src']))
            c.setdefault('beside', True)
            rj = os.path.join(jd, 'video.json'); json.dump(c, open(rj, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
            job['state'] = 'making'
            r = subprocess.run([py, maker, rj], capture_output=True, text=True, timeout=3600)
            out = (r.stdout + r.stderr).strip().splitlines(); job['log'] = out[-24:]
            open(os.path.join(jd, 'log.txt'), 'w', encoding='utf-8').write(r.stdout + r.stderr)
            film = next((l[4:] for l in reversed(out) if l.startswith('OUT ')), '')
            if r.returncode or not os.path.isfile(film): job.update(state='failed', error=(r.stderr or r.stdout or 'the template failed')[-600:]); return
            grab = lambda tag: next((json.loads(l[len(tag) + 1:]) for l in out if l.startswith(tag + ' ')), {})
            recipe_save([film], {**c, 'maker': 'class-video'})
            job.update(state='done', film=film, sync=grab('SYNC'), beside=grab('BESIDE'), secs=round(time.time() - job['started'], 1),
                       why=[l.strip()[2:] for l in out if l.strip().startswith('· ')])
            print(f"[class-video] {os.path.basename(film)} · sync {job['sync']}", flush=True)
        except Exception as e: job.update(state='failed', error=str(e)[-600:])
    threading.Thread(target=run, daemon=True).start()
    return {'ok': True, 'id': jid, 'state': 'hearing'}







LISTEN_DIR = os.path.join(LIB, 'generated', '.listen')
LISTEN_EXT = ('aif', 'aiff', 'caf')
def media_listen(path):
    ""
    import hashlib, subprocess
    st = os.stat(path)
    key = hashlib.sha1(f'{path}|{st.st_size}|{st.st_mtime}'.encode()).hexdigest()[:16]
    out = os.path.join(LISTEN_DIR, key + '.wav')
    if os.path.isfile(out): return out, None
    ff = _ffmpeg()
    if not ff: return None, 'ffmpeg is not on this Mac'
    os.makedirs(LISTEN_DIR, exist_ok=True); tmp = out + '.part.wav'
    r = subprocess.run([ff, '-v', 'error', '-y', '-i', path, '-vn', '-c:a', 'pcm_s16le', tmp], capture_output=True, text=True, timeout=600)
    if r.returncode or not os.path.isfile(tmp): return None, 'ffmpeg could not read the sound: ' + (r.stderr or '')[-200:]
    os.replace(tmp, out)
    print(f'[listen] {os.path.basename(path)} → a .wav once ({os.path.getsize(out) // 1024} KB)', flush=True)
    return out, None

FILLERS = {'um', 'uh', 'umm', 'uhh', 'hmm', 'hm', 'er', 'ah', 'mm', 'mhm'}
def media_tighten(words, a=0.0, b=1e9, keep=0.6, pad=0.12, path=''):
    ""
    norm = lambda s: re.sub(r'[^a-z]', '', str(s).lower())
    W = [w for w in words if float(a) <= w['s'] and w['e'] <= float(b)]
    kept = []
    for i, w in enumerate(W):
        if norm(w['w']) in FILLERS:
            before = W[i - 1]['e'] if i else w['s'] - 1; after = W[i + 1]['s'] if i + 1 < len(W) else w['e'] + 1
            if w['s'] - before >= 0.15 and after - w['e'] >= 0.15: continue
        kept.append(w)
    if not kept: return []
    keep, pad = float(keep), float(pad)
    cuts = []; start = kept[0]['s'] - pad; last = kept[0]; ws = [kept[0]['w']]
    for w in kept[1:]:
        if w['s'] - last['e'] > keep:
            cuts.append((start, last['e'] + keep / 2, ws)); start = w['s'] - keep / 2; ws = []
        ws.append(w['w']); last = w
    cuts.append((start, last['e'] + pad, ws))
    return [{'path': path, 'in': round(max(0.0, s), 3), 'out': round(e, 3), 'note': ' '.join(x)[:60]} for s, e, x in cuts]

EDITS_DIR = os.path.join(LIB, 'edits')
EDIT_RUNS = {}
EDIT_LESSON = """You are Leo, the editor. You cut a student's screen recordings into a class video, the way his own editor does it, using the app's tools.
You see the footage only through the tools. Work in small steps: ONE tool call per reply, read what comes back, then decide the next step.

## how to call a tool
Write ONE line, on its own line, exactly:
[call: tool-name | {"arg": value, ...}]
The JSON must be valid (double quotes). Nothing runs until you write the line. Then the result comes back to you.
When the cut is finished, write ONE line instead:
[cut: {"pieces": [...], "note": "one sentence on what you did"}]
A piece is {"path": "...", "in": seconds, "out": seconds} and may add "cam", "mute", "sound" (below). Pieces play in order.

## the tools
- probe {"path"} — length, picture size, fps, whether it has sound.
- words {"path", "a"?, "b"?} — every spoken word with its start and end in seconds, and the sentences. Your ears.
- sheet {"path", "a"?, "b"?, "n"?, "cols"?, "w"?} — a contact sheet: n frames spread over a..b, labelled with their times. You SEE it.
  One frame at a moment: n 1, a and b a hair apart, w 960. Use it to find where things sit on screen (the code editor, the console, the test pane).
- changes {"path", "rect", "a"?, "b"?, "thr"?} — WHEN the picture changes inside a box (rect "x,y,w,h" as fractions of the frame, 0 to 1).
  The editor box tells you when he switches files or scrolls; the console box tells you when a program's output actually appears; the test
  pane's box tells you when the test bar refills. thr 0.3 catches a scroll.
- tighten {"path", "a", "b", "keep"?} — pieces that keep every word between a and b and shorten each pause longer than keep (default 0.6 s).

## his rules (he made seven of these videos; these are his words, turned into rules)
- Never cut inside a word. Keep every word he says unless he tells you to cut something; he names what to cut.
- Shorten dead air, but never while code is on screen if it would leave a file on screen for less than about 2.5 seconds, and never while he
  scrolls: a pause over code is often him scrolling. Over the test files, keep the footage as it is.
- Whole screen for code. Never zoom into code. Zoom only into a program's OUTPUT (the console) and the test RESULT (the JUnit pane), with a
  "cam": {"from": {"x":0,"y":0,"w":1,"h":1}, "to": {"x":..,"y":..,"w":..,"h":..}, "secs": 1}. Boxes are fractions of the frame and must have the
  frame's shape (w/h of the box × frame width/height = 16:9). A piece with a cam keeps it to its end; the next piece starts at the whole screen,
  or carries its own cam {"to": …} to hold, or {"from": that box, "to": whole} to ease back out.
- Zoom into the console only once the output has ARRIVED: check with changes on the console's box. The menu click is not the run.
- A file that goes by too fast gets a hold: a piece repeating a still stretch of that same file with "mute": true (a second or two).
- End about half a second after his last word, before the recording's stop toolbar appears.
- A second take can replace a clipped line: a piece from the other file.
- A clip under his voice: {"path": clip, "in": 0, "out": 5, "sound": {"path": take, "offset": where his line starts, "mode": "replace"}}.

Start by finding out what you have (probe, words), then look (sheet), then measure (changes), then cut. Do not guess times: measure them."""

def _edit_parse(text):
    ""
    m = re.search(r'\[\s*(call|cut)\s*:\s*', text or '', re.I)
    if not m: return None
    kind = m.group(1).lower(); rest = text[m.end():]; op = None
    if kind == 'call':
        bar = rest.find('|')
        if bar < 0: return ('bad', None, 'a call needs "tool-name | {json}"')
        op = rest[:bar].strip().lower(); rest = rest[bar + 1:]
    i = rest.find('{')
    if i < 0: return ('bad', op, 'no JSON object after the bar')
    depth = 0; ins = False; esc = False
    for j in range(i, len(rest)):
        ch = rest[j]
        if ins:
            if esc: esc = False
            elif ch == '\\': esc = True
            elif ch == '"': ins = False
        elif ch == '"': ins = True
        elif ch == '{': depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                raw = rest[i:j + 1]
                for attempt in (raw, re.sub(r',\s*([}\]])', r'\1', raw.replace('“', '"').replace('”', '"'))):
                    try: return (kind, op, json.loads(attempt))
                    except Exception as e: why = str(e)
                return ('bad', op, f'the JSON did not parse: {why}')
    return ('bad', op, 'the JSON never closed')

def _edit_tool(op, args, run):
    ""
    path = os.path.expanduser(str(args.get('path') or ''))
    if op not in ('probe', 'words', 'sheet', 'changes', 'tighten'): return (f'no tool named {op!r}. The tools: probe · words · sheet · changes · tighten.', [])
    fixed = ''
    if not os.path.isfile(path):


        plain = lambda s: re.sub(r'[\s  ]+', ' ', s).strip()
        hits = [f for f in run['files'] if plain(f) == plain(path)]
        if len(hits) == 1: path = hits[0]; fixed = f"(the path was repaired to the file's real name, which has a narrow space before PM: {path})\n"
        else: return (f'no such file: {path}. The files: ' + ' · '.join(run['files']), [])
    text, pics = _edit_tool_run(op, args, path, run)
    return (fixed + text, pics)

def _edit_tool_run(op, args, path, run):
    import urllib.parse
    eng = lambda door, q: http_json(ENGINE + door + '?' + urllib.parse.urlencode({k: v for k, v in q.items() if v not in (None, '')}), timeout=1800)
    if op == 'probe':
        r = eng('/media/probe', {'path': path}); return (json.dumps({k: r.get(k) for k in ('duration', 'width', 'height', 'fps', 'video', 'audio', 'error') if k in r}), [])
    if op == 'words':
        r = media_words(path, args.get('a'), args.get('b'))
        if r.get('error'): return (r['error'], [])
        lines = [f"{s['s']:.2f}–{s['e']:.2f}  {s['t']}" for s in r['segments']]
        ws = ' '.join(f"{w['w']}[{w['s']:.2f}-{w['e']:.2f}]" for w in r['words'])
        return (f"{len(r['words'])} words (ear: {r['ear']}). Sentences:\n" + '\n'.join(lines) + "\n\nEvery word [start-end]:\n" + ws, [])
    if op == 'sheet':
        r = eng('/media/sheet', {'path': path, 'a': args.get('a'), 'b': args.get('b'), 'n': args.get('n') or 12, 'cols': args.get('cols') or 4, 'w': args.get('w') or 480})
        if r.get('error') or not r.get('path'): return (r.get('error') or 'no sheet', [])
        import base64 as _b
        pic = _b.b64encode(open(r['path'], 'rb').read()).decode()
        return (f"contact sheet: frames at {r.get('times')} (labelled on the sheet). Frame size {r.get('size') or ''}.", [pic])
    if op == 'changes':
        r = eng('/media/changes', {'path': path, 'rect': args.get('rect'), 'a': args.get('a'), 'b': args.get('b'), 'thr': args.get('thr')})
        if r.get('error'): return (r['error'], [])
        return (f"changes inside the box (spans: a run of changes 0.35 s apart is one span): {json.dumps(r.get('spans'))}", [])
    if op == 'tighten':
        w = media_words(path)
        if w.get('error'): return (w['error'], [])
        return (json.dumps(media_tighten(w['words'], args.get('a') or 0, args.get('b') or 1e9, args.get('keep') or 0.6, path=path)), [])

def _edit_save(run):
    os.makedirs(EDITS_DIR, exist_ok=True)
    open(os.path.join(EDITS_DIR, run['id'] + '.json'), 'w').write(json.dumps({k: v for k, v in run.items() if k != 'msgs'}, indent=1))

def edit_loop(run):
    ""


    if cloud_name(run['model']) and run.get('lane') != 'text': return edit_loop_native(run)
    run['lane'] = 'text'
    msgs = [{'role': 'system', 'content': EDIT_LESSON},
            {'role': 'user', 'content': f"The files:\n" + '\n'.join(run['files']) + f"\n\nWhat he wants:\n{run['goal']}"}]
    strikes = 0
    try:
        for step in range(run['max']):
            t0 = time.time(); run['state'] = f'thinking (step {step + 1})'; _edit_save(run)
            reply = ollama_stream(run['model'], msgs, lambda piece: None, opts={'num_predict': 12000, 'temperature': 0.2})
            parsed = _edit_parse(reply); rec = {'step': step + 1, 'reply': reply, 'think_s': round(time.time() - t0, 1)}
            msgs.append({'role': 'assistant', 'content': reply})
            if not parsed or parsed[0] == 'bad':
                strikes += 1; why = parsed[2] if parsed else 'no [call: …] or [cut: …] line'
                rec['handback'] = why; run['steps'].append(rec); _edit_save(run)
                if strikes >= 3: run['state'] = 'stopped: three replies with no usable line'; break
                msgs.append({'role': 'user', 'content': f"({why}. Reply with ONE line: [call: tool-name | {{json}}] or the finished [cut: {{json}}].)"}); continue
            kind, op, args = parsed; strikes = 0
            if kind == 'cut':

















                why = _edit_cut(args, run)
                if why:
                    rec['handback'] = why; run['steps'].append(rec); msgs.append({'role': 'user', 'content': f"({why}. Fix the cut.)"}); continue
                rec['cut'] = len(run['cut']['pieces']); run['steps'].append(rec); run['state'] = 'done'; break
            t1 = time.time(); text, pics = _edit_tool(op, args, run)
            rec.update(call=op, args=args, result=text[:4000], tool_s=round(time.time() - t1, 1), pictures=len(pics)); run['steps'].append(rec)
            m = {'role': 'user', 'content': f"RESULT of {op}:\n{text[:24000]}"}
            if pics: m['images'] = pics; m['image_mime'] = 'image/jpeg'
            msgs.append(m)
        else: run['state'] = 'stopped: out of steps'
    except Exception as e:
        run['state'] = f'error: {e}'
    run['ended'] = time.strftime('%Y-%m-%d %H:%M:%S'); _edit_save(run)

def _edit_cut(args, run):
    ""
    pieces = [p for p in (args.get('pieces') or []) if isinstance(p, dict)]

    plain = lambda s: re.sub(r'[\s  ]+', ' ', str(s)).strip()
    for p in pieces:
        for holder in (p, p.get('sound') if isinstance(p.get('sound'), dict) else None):
            if holder and holder.get('path') and not os.path.isfile(os.path.expanduser(str(holder['path']))):
                hits = [f for f in run['files'] if plain(f) == plain(holder['path'])]
                if len(hits) == 1: holder['path'] = hits[0]
    bad = [i for i, p in enumerate(pieces) if not os.path.isfile(os.path.expanduser(str(p.get('path') or ''))) or float(p.get('out') or 0) <= float(p.get('in') or 0)]
    if not pieces or bad: return f'pieces {bad} have no file or no length' if pieces else 'the cut has no pieces'
    run['cut'] = {'pieces': pieces, 'note': args.get('note', '')}
    run['cut_seconds'] = round(sum((float(p['out']) - float(p['in'])) / float(p.get('speed') or 1) for p in pieces), 2)
    return ''











_EDIT_PATH = {'type': 'string', 'description': 'the clip, as the list of files names it'}
_EDIT_SEC = lambda d: {'type': 'number', 'description': d}
EDIT_TOOLS = [
    {'name': 'probe', 'description': 'length, picture size, fps, whether it has sound.', 'input_schema': {'type': 'object', 'properties': {'path': _EDIT_PATH}, 'required': ['path']}},
    {'name': 'words', 'description': 'every spoken word with its start and end in seconds, and the sentences. Your ears.',
     'input_schema': {'type': 'object', 'properties': {'path': _EDIT_PATH, 'a': _EDIT_SEC('from, in seconds (optional)'), 'b': _EDIT_SEC('to, in seconds (optional)')}, 'required': ['path']}},
    {'name': 'sheet', 'description': 'a contact sheet: n frames spread over a..b, labelled with their times. You SEE it. One frame at a moment: n 1, a and b a hair apart, w 960. Use it to find where things sit on screen (the code editor, the console, the test pane).',
     'input_schema': {'type': 'object', 'properties': {'path': _EDIT_PATH, 'a': _EDIT_SEC('from (optional)'), 'b': _EDIT_SEC('to (optional)'), 'n': {'type': 'integer', 'description': 'how many frames, default 12'},
                      'cols': {'type': 'integer', 'description': 'columns, default 4'}, 'w': {'type': 'integer', 'description': 'width of each frame, default 480'}}, 'required': ['path']}},
    {'name': 'changes', 'description': 'WHEN the picture changes inside a box (rect "x,y,w,h" as fractions of the frame, 0 to 1). The editor box tells you when he switches files or scrolls; the console box when a program\'s output actually appears; the test pane\'s box when the test bar refills. thr 0.3 catches a scroll.',
     'input_schema': {'type': 'object', 'properties': {'path': _EDIT_PATH, 'rect': {'type': 'string', 'description': '"x,y,w,h", fractions of the frame'}, 'a': _EDIT_SEC('from (optional)'), 'b': _EDIT_SEC('to (optional)'),
                      'thr': {'type': 'number', 'description': 'how big a change counts; 0.3 catches a scroll (optional)'}}, 'required': ['path', 'rect']}},
    {'name': 'tighten', 'description': 'pieces that keep every word between a and b and shorten each pause longer than keep (default 0.6 s).',
     'input_schema': {'type': 'object', 'properties': {'path': _EDIT_PATH, 'a': _EDIT_SEC('from'), 'b': _EDIT_SEC('to'), 'keep': _EDIT_SEC('the longest pause kept, default 0.6 (optional)')}, 'required': ['path', 'a', 'b']}},
    {'name': 'cut', 'description': 'the FINISHED cut. Calling it ends the run. A piece is {"path", "in", "out"} in seconds and may add "cam", "mute", "sound" (the rules say how). Pieces play in order.',
     'input_schema': {'type': 'object', 'properties': {'pieces': {'type': 'array', 'description': 'the pieces, in order', 'items': {'type': 'object', 'properties': {'path': {'type': 'string'}, 'in': {'type': 'number'}, 'out': {'type': 'number'}}, 'required': ['path', 'in', 'out']}},
                      'note': {'type': 'string', 'description': 'one sentence on what you did'}}, 'required': ['pieces', 'note']}},
]
EDIT_LESSON_NATIVE = (EDIT_LESSON.split('## how to call a tool')[0].replace('ONE tool call per reply, read what comes back', 'call the tools, read what comes back')
    + "## how the tools work here\nYour tools are in your function list: call them directly, and each result comes back to you. When the cut is finished, call cut; that ends the run.\n\n"
    + '## the tools' + EDIT_LESSON.split('## the tools', 1)[1])

def cloud_tools_call(model, system, msgs, tools, limit=12000):
    ""
    prov, name = cloud_name(model); key = cloud_keys().get(prov)
    if not key: raise urllib.error.URLError(f'no {CLOUD_NAMES[prov]} key on file — add it in Setup → Cloud keys')
    def reason(e):
        why = e.read()[:600].decode('utf-8', 'replace')
        try: j = json.loads(why); j = j[0] if isinstance(j, list) and j else j; why = (j.get('error') or {}).get('message') or why
        except Exception: pass
        return why
    pic = lambda m, d: {'type': 'image', 'source': {'type': 'base64', 'media_type': m.get('image_mime') or 'image/jpeg', 'data': d}}
    if prov == 'anthropic':
        out = []
        for m in msgs:
            if m['role'] == 'tool':
                block = {'type': 'tool_result', 'tool_use_id': m['id'], 'is_error': bool(m.get('is_error')),
                         'content': [{'type': 'text', 'text': str(m.get('content') or '(empty)')}] + [pic(m, d) for d in (m.get('images') or [])]}
                last = out[-1] if out else None
                if last and last['role'] == 'user' and isinstance(last['content'], list) and last['content'] and last['content'][0].get('type') == 'tool_result': last['content'].append(block)
                else: out.append({'role': 'user', 'content': [block]})
            elif m['role'] == 'assistant':




                if m.get('raw'): out.append({'role': 'assistant', 'content': m['raw']}); continue
                c = ([{'type': 'text', 'text': m['content']}] if str(m.get('content') or '').strip() else []) + [{'type': 'tool_use', 'id': k['id'], 'name': k['name'], 'input': k.get('input') or {}} for k in (m.get('calls') or [])]
                out.append({'role': 'assistant', 'content': c or [{'type': 'text', 'text': '(done)'}]})
            else:
                out.append({'role': 'user', 'content': [pic(m, d) for d in (m.get('images') or [])] + [{'type': 'text', 'text': str(m.get('content') or '')}]})
        body = {'model': name, 'max_tokens': limit, 'system': [{'type': 'text', 'text': system, 'cache_control': {'type': 'ephemeral'}}],
                'tools': [{'name': t['name'], 'description': t['description'], 'input_schema': t['input_schema']} for t in tools], 'messages': out}
        req = urllib.request.Request('https://api.anthropic.com/v1/messages', data=json.dumps(body).encode(),
                                     headers={'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'})
        try: j = json.loads(urllib.request.urlopen(req, timeout=600).read())
        except urllib.error.HTTPError as e: raise urllib.error.URLError(f'Anthropic refused {name}: {reason(e)}')
        if j.get('stop_reason') == 'refusal':
            sd = j.get('stop_details') or {}; raise urllib.error.URLError(f"Anthropic declined on {name} ({sd.get('category') or 'no category'}): {sd.get('explanation') or 'no reason given'}")
        text = ''.join(b.get('text', '') for b in j.get('content') or [] if b.get('type') == 'text')
        calls = [{'id': b['id'], 'name': b['name'], 'input': b.get('input') or {}} for b in j.get('content') or [] if b.get('type') == 'tool_use']
        if j.get('stop_reason') == 'max_tokens' and calls: calls[-1]['input'] = {'_unparsed': '(the reply ran out of room in the middle of this call; ask for less at once)'}
        u = j.get('usage') or {}
        return {'text': text, 'calls': calls, 'stop': j.get('stop_reason'), 'raw': j.get('content') or [],
                'usage': {'input': u.get('input_tokens'), 'cached': u.get('cache_read_input_tokens'), 'written': u.get('cache_creation_input_tokens'), 'output': u.get('output_tokens')}}
    url = lambda m, d: {'type': 'image_url', 'image_url': {'url': f"data:{m.get('image_mime') or 'image/jpeg'};base64,{d}"}}
    out = [{'role': 'system', 'content': system}]; pics_after = []
    for m in msgs:
        if m['role'] != 'tool' and pics_after:
            out.append({'role': 'user', 'content': [{'type': 'text', 'text': 'the picture(s) from those results:'}] + pics_after}); pics_after = []
        if m['role'] == 'tool':
            out.append({'role': 'tool', 'tool_call_id': m['id'], 'content': ('ERROR: ' if m.get('is_error') else '') + str(m.get('content') or '(empty)')})
            pics_after += [url(m, d) for d in (m.get('images') or [])]
        elif m['role'] == 'assistant':
            a = {'role': 'assistant', 'content': m.get('content') or None}
            if m.get('calls'): a['tool_calls'] = [{'id': k['id'], 'type': 'function', 'function': {'name': k['name'], 'arguments': json.dumps(k.get('input') or {})}} for k in m['calls']]
            out.append(a)
        else:
            c = str(m.get('content') or '')
            out.append({'role': 'user', 'content': ([{'type': 'text', 'text': c}] + [url(m, d) for d in m['images']]) if m.get('images') else c})
    if pics_after: out.append({'role': 'user', 'content': [{'type': 'text', 'text': 'the picture(s) from those results:'}] + pics_after})
    ftools = [{'type': 'function', 'function': {'name': t['name'], 'description': t['description'], 'parameters': t['input_schema']}} for t in tools]
    def post(body):
        req = urllib.request.Request(CLOUD_URLS[prov], data=json.dumps(body).encode(), headers={'authorization': f'Bearer {key}', 'content-type': 'application/json'})
        return json.loads(urllib.request.urlopen(req, timeout=600).read())
    try: j = post({'model': name, 'messages': out, 'tools': ftools, 'max_tokens': limit})
    except urllib.error.HTTPError as e:
        why = reason(e)
        if not re.search(r'max_tokens|max_completion_tokens', why): raise urllib.error.URLError(f'{CLOUD_NAMES[prov]} refused {name}: {why}')
        try: j = post({'model': name, 'messages': out, 'tools': ftools, 'max_completion_tokens': limit})
        except urllib.error.HTTPError as e2: raise urllib.error.URLError(f'{CLOUD_NAMES[prov]} refused {name}: {reason(e2)}')
    c = (j.get('choices') or [{}])[0]; msg = c.get('message') or {}; calls = []
    for k in msg.get('tool_calls') or []:
        f = k.get('function') or {}
        try: args = json.loads(f.get('arguments') or '{}')
        except Exception: args = {'_unparsed': f.get('arguments')}
        calls.append({'id': k.get('id'), 'name': f.get('name'), 'input': args})
    u = j.get('usage') or {}
    return {'text': msg.get('content') or '', 'calls': calls, 'stop': c.get('finish_reason'),
            'usage': {'input': u.get('prompt_tokens'), 'cached': (u.get('prompt_tokens_details') or {}).get('cached_tokens'), 'output': u.get('completion_tokens')}}

def edit_loop_native(run):
    ""
    run['lane'] = 'native'
    msgs = [{'role': 'user', 'content': "The files:\n" + '\n'.join(run['files']) + f"\n\nWhat he wants:\n{run['goal']}"}]
    strikes = 0
    try:
        for rnd in range(run['max']):
            t0 = time.time(); run['state'] = f'thinking (step {rnd + 1})'; _edit_save(run)
            r = cloud_tools_call(run['model'], EDIT_LESSON_NATIVE, msgs, EDIT_TOOLS)
            base = {'step': rnd + 1, 'reply': r['text'], 'think_s': round(time.time() - t0, 1), 'usage': r['usage'], 'lane': 'native'}
            if not r['calls']:
                strikes += 1; why = 'no tool was called: call a tool, or call cut when the cut is finished'
                run['steps'].append(dict(base, handback=why)); _edit_save(run)
                if strikes >= 3: run['state'] = 'stopped: three rounds with no tool call'; break
                msgs.append({'role': 'assistant', 'content': r['text'] or '(nothing)', 'raw': r.get('raw')}); msgs.append({'role': 'user', 'content': f'({why}.)'}); continue
            strikes = 0
            msgs.append({'role': 'assistant', 'content': r['text'], 'calls': r['calls'], 'raw': r.get('raw')})
            done = False
            for k in r['calls']:
                args = k['input'] if isinstance(k['input'], dict) else {}
                rec = dict(base, call=k['name'], args=args)
                if '_unparsed' in args:
                    text, pics, err = 'the arguments did not parse as JSON: ' + str(args['_unparsed'])[:300], [], True
                elif k['name'] == 'cut':
                    why = _edit_cut(args, run)
                    if why: text, pics, err = why + '. Fix the cut and call cut again.', [], True; rec['handback'] = why
                    else: text, pics, err = f"cut accepted: {len(run['cut']['pieces'])} pieces, {run['cut_seconds']} s.", [], False; rec['cut'] = len(run['cut']['pieces']); done = True
                else:
                    t1 = time.time(); text, pics = _edit_tool(k['name'], args, run); err = text.startswith(('no tool named', 'no such file'))
                    rec.update(result=text[:4000], tool_s=round(time.time() - t1, 1), pictures=len(pics))
                run['steps'].append(rec)
                tm = {'role': 'tool', 'id': k['id'], 'name': k['name'], 'content': text[:24000], 'is_error': err}
                if pics: tm['images'] = pics; tm['image_mime'] = 'image/jpeg'
                msgs.append(tm)
            _edit_save(run)
            if done: run['state'] = 'done'; break
        else: run['state'] = 'stopped: out of steps'
    except Exception as e:
        run['state'] = f'error: {e}'
    run['ended'] = time.strftime('%Y-%m-%d %H:%M:%S'); _edit_save(run)

def edit_start(req):
    files = [os.path.expanduser(str(f)) for f in (req.get('files') or [])]
    if not files or not all(os.path.isfile(f) for f in files): return {'error': 'files: a list of clips on this Mac'}

    model = brain_pick(req.get('model'), leo_cfg('leo').get('chat_model'), settings().get('chat_model'))
    run = {'id': time.strftime('%Y%m%d-%H%M%S'), 'model': model, 'goal': str(req.get('goal') or 'Cut this into a class video.'), 'files': files,
           'max': max(3, min(40, int(req.get('max') or 32))), 'steps': [], 'state': 'starting', 'started': time.strftime('%Y-%m-%d %H:%M:%S'),
           'lane': 'text' if str(req.get('lane') or '') == 'text' else ''}

    EDIT_RUNS[run['id']] = run
    import threading; threading.Thread(target=edit_loop, args=(run,), daemon=True).start()
    return {'ok': True, 'id': run['id'], 'model': model}











BIBLES = os.path.join(HERE, 'bibles'); os.makedirs(BIBLES, exist_ok=True)
def _b_read(path, default=''):
    try: return open(path, encoding='utf-8').read()
    except Exception: return default
def _b_json(path):
    try: return json.loads(_b_read(path) or '{}')
    except Exception: return {}
def _b_write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'w', encoding='utf-8').write(text)
def _b_dirs(path):
    try: return sorted(x for x in os.listdir(path) if not x.startswith(('.', '_')) and os.path.isdir(os.path.join(path, x)))
    except Exception: return []
def _b_new_slug(parent, name, ext=''):
    base = slugify(name) or 'untitled'; slug, n = base, 2
    while os.path.exists(os.path.join(parent, slug + ext)): slug = f'{base}-{n}'; n += 1
    return slug
def bible_path(b, w=None, kind=None, slug=None):
    b, w, slug = slugify(b or ''), slugify(w or ''), slugify(slug or '')
    path = os.path.join(BIBLES, b)
    if w: path = os.path.join(path, 'worlds', w)
    if kind == 'character': path = os.path.join(path, 'characters', slug)
    if kind == 'scene': path = os.path.join(path, 'scenes', slug + '.json')
    return path
def bible_character(b, w, c):
    d = bible_path(b, w, 'character', c); cfg = _b_json(os.path.join(d, 'char.json'))
    return {'slug': c, 'name': cfg.get('name') or c, 'model': cfg.get('model') or '', 'voice': cfg.get('voice') or '',
            'persona': _b_read(os.path.join(d, 'persona.md')), 'look': _b_read(os.path.join(d, 'look.txt')), 'ref': os.path.exists(os.path.join(d, 'ref.png')),
            'ref_path': os.path.join(d, 'ref.png') if os.path.exists(os.path.join(d, 'ref.png')) else ''}
def bible_tree():
    out = []
    for b in _b_dirs(BIBLES):
        bd = os.path.join(BIBLES, b); worlds = []
        for w in _b_dirs(os.path.join(bd, 'worlds')):
            wd = os.path.join(bd, 'worlds', w); scenes = []
            try: names = sorted(x[:-5] for x in os.listdir(os.path.join(wd, 'scenes')) if x.endswith('.json'))
            except Exception: names = []
            for sc in names:
                d = _b_json(os.path.join(wd, 'scenes', sc + '.json'))
                scenes.append({'slug': sc, 'name': d.get('name') or sc, 'setup': d.get('setup') or '', 'cast': d.get('cast') or [], 'lines': d.get('lines') or [], 'shots': d.get('shots') or [],
                               'words': sum(len(p.split()) for p in d.get('prose') or []), 'reading': d.get('reading') or ''})
            worlds.append({'slug': w, 'name': _b_json(os.path.join(wd, 'world.json')).get('name') or w, 'rules': _b_read(os.path.join(wd, 'rules.md')),
                           'characters': [bible_character(b, w, c) for c in _b_dirs(os.path.join(wd, 'characters'))], 'scenes': scenes})
        out.append({'slug': b, 'name': _b_json(os.path.join(bd, 'bible.json')).get('name') or b, 'notes': _b_read(os.path.join(bd, 'notes.md')), 'style': _b_read(os.path.join(bd, 'style.md')),
                    'outline': _b_json(os.path.join(bd, 'outline.json')) or {'shape': '', 'beats': []}, 'worlds': worlds})
    return out
def bible_save(req):
    ""
    kind = req.get('kind'); name = (req.get('name') or '').strip()[:80]; b = slugify(req.get('b') or ''); w = slugify(req.get('w') or ''); slug = slugify(req.get('slug') or '')
    if kind == 'bible':
        if not slug: slug = _b_new_slug(BIBLES, name or 'Untitled bible')
        d = os.path.join(BIBLES, slug)
        if name or not os.path.exists(os.path.join(d, 'bible.json')): _b_write(os.path.join(d, 'bible.json'), json.dumps({'name': name or 'Untitled bible'}, indent=2))
        if 'notes' in req: _b_write(os.path.join(d, 'notes.md'), str(req['notes']))
        if 'style' in req: _b_write(os.path.join(d, 'style.md'), str(req['style']))
        if isinstance(req.get('outline'), dict): _b_write(os.path.join(d, 'outline.json'), json.dumps(req['outline'], indent=2, ensure_ascii=False))
        return {'ok': True, 'b': slug}
    if not b or not os.path.isdir(os.path.join(BIBLES, b)): return {'error': 'no such bible'}
    if kind == 'world':
        parent = os.path.join(BIBLES, b, 'worlds')
        if not slug: slug = _b_new_slug(parent, name or 'Untitled world')
        d = os.path.join(parent, slug)
        if name or not os.path.exists(os.path.join(d, 'world.json')): _b_write(os.path.join(d, 'world.json'), json.dumps({'name': name or 'Untitled world'}, indent=2))
        if 'rules' in req: _b_write(os.path.join(d, 'rules.md'), str(req['rules']))
        return {'ok': True, 'b': b, 'w': slug}
    if not w or not os.path.isdir(bible_path(b, w)): return {'error': 'no such world'}
    if kind == 'character':
        parent = os.path.join(bible_path(b, w), 'characters')
        if not slug: slug = _b_new_slug(parent, name or 'New character')
        d = os.path.join(parent, slug); cfg = _b_json(os.path.join(d, 'char.json'))
        if name: cfg['name'] = name
        cfg.setdefault('name', 'New character')
        for k in ('model', 'voice'):
            if k in req: cfg[k] = str(req[k] or '')
        _b_write(os.path.join(d, 'char.json'), json.dumps(cfg, indent=2))
        if 'persona' in req: _b_write(os.path.join(d, 'persona.md'), str(req['persona']))
        if 'look' in req: _b_write(os.path.join(d, 'look.txt'), str(req['look']))
        if req.get('image'):
            import base64
            _b_write(os.path.join(d, '.keep'), ''); open(os.path.join(d, 'ref.png'), 'wb').write(base64.b64decode(str(req['image']).split(',', 1)[-1]))
        if req.get('path') and os.path.isfile(str(req['path'])): shutil.copyfile(str(req['path']), os.path.join(d, 'ref.png'))
        return {'ok': True, 'b': b, 'w': w, 'slug': slug}
    if kind == 'scene':
        parent = os.path.join(bible_path(b, w), 'scenes'); os.makedirs(parent, exist_ok=True)
        if not slug: slug = _b_new_slug(parent, name or 'New scene', '.json')
        f = os.path.join(parent, slug + '.json'); d = _b_json(f)
        if name: d['name'] = name
        d.setdefault('name', 'New scene')
        for k in ('setup', 'cast', 'lines', 'shots'):
            if k in req: d[k] = req[k]
        _b_write(f, json.dumps(d, indent=2, ensure_ascii=False))
        return {'ok': True, 'b': b, 'w': w, 'slug': slug}
    return {'error': 'unknown kind'}
def bible_trash(req):
    ""
    kind = req.get('kind'); path = bible_path(req.get('b'), req.get('w') if kind != 'bible' else None, kind if kind in ('character', 'scene') else None, req.get('slug'))
    if kind == 'world': path = bible_path(req.get('b'), req.get('slug'))
    if kind == 'bible': path = bible_path(req.get('slug'))
    if not os.path.exists(path) or os.path.realpath(path) == os.path.realpath(BIBLES): return {'error': 'nothing to remove'}
    dest = os.path.join(os.path.expanduser('~/.Trash'), f"Leo {kind} {os.path.basename(path)} {time.strftime('%Y%m%d-%H%M%S')}")
    shutil.move(path, dest); return {'ok': True}
def bible_model(ch):

    return brain_pick(ch.get('model'), leo_cfg('leo').get('chat_model'), settings().get('chat_model'))
def bible_turn_messages(req):
    ""
    b, w, who = req.get('b'), req.get('w'), slugify(req.get('who') or '')
    ch = bible_character(b, w, who); wd = bible_path(b, w)
    notes = _b_read(os.path.join(BIBLES, slugify(b or ''), 'notes.md')).strip(); rules = _b_read(os.path.join(wd, 'rules.md')).strip()
    names = {c: bible_character(b, w, c)['name'] for c in (req.get('cast') or []) if slugify(c) != who}
    sys_ = [f"You are {ch['name']}, a character in a story. Stay in character and write only {ch['name']}'s part."]
    if ch['persona'].strip(): sys_.append("# Who you are\n" + ch['persona'].strip())
    if ch['look'].strip(): sys_.append("# How you look\n" + ch['look'].strip())
    if rules: sys_.append("# The world\n" + rules)
    if notes: sys_.append("# Story notes\n" + notes)
    if (req.get('setup') or '').strip(): sys_.append("# The scene\n" + req['setup'].strip())
    if names: sys_.append("Also in the scene: " + ', '.join(names.values()) + '.')
    sys_.append(f"Write {ch['name']}'s next line of dialogue and nothing else. One short action in parentheses is allowed. Do not write lines for anyone else, "
                f"do not narrate, and do not start with your name.")
    so_far = '\n'.join(f"{(l.get('name') or l.get('who') or '').strip()}: {(l.get('text') or '').strip()}" for l in (req.get('lines') or [])[-60:] if (l.get('text') or '').strip())
    ask = (("The scene so far:\n" + so_far + "\n\n") if so_far else "The scene is just beginning.\n\n")
    if (req.get('direction') or '').strip(): ask += "Direction for this line: " + req['direction'].strip() + "\n\n"
    ask += f"{ch['name']} speaks now."
    return ch, [{'role': 'system', 'content': '\n\n'.join(sys_)}, {'role': 'user', 'content': ask}]



SHAPES = [
    {'id': 'three-acts', 'name': 'Three acts', 'beats': [('Setup', 'the ordinary situation and who we follow'), ('Inciting event', 'what upsets it'),
        ('Rising trouble', 'attempts, complications, the stakes grow'), ('Midpoint turn', 'a discovery or reversal that changes the plan'),
        ('Crisis', 'the lowest point, the hardest choice'), ('Climax', 'the decisive confrontation'), ('Resolution', 'the new normal')]},
    {'id': 'quest', 'name': 'The quest', 'beats': [('The call', 'something must be found, delivered or destroyed'), ('The company', 'who goes, and why each one'),
        ('The road', 'trials that test and bond them'), ('The loss', 'a setback that costs something real'), ('The threshold', 'arriving where the goal is kept'),
        ('The ordeal', 'the final test'), ('The return', 'what was won and what it changed')]},
    {'id': 'heros-journey', 'name': "Hero's journey", 'beats': [('Ordinary world', 'life before'), ('Call to adventure', 'the invitation or threat'),
        ('Refusal', 'the reason not to go'), ('Mentor', 'help, advice or a gift'), ('Crossing over', 'the first step into the unknown'),
        ('Tests, allies, enemies', 'learning the new rules'), ('Approach', 'preparing for the central danger'), ('Ordeal', 'facing the greatest fear'),
        ('Reward', 'what is gained'), ('The road back', 'consequences give chase'), ('Final test', 'transformed by one last trial'), ('Return', 'home, with something to share')]},
    {'id': 'whodunnit', 'name': 'Whodunnit', 'beats': [('The crime', 'what happened and who found it'), ('The detective', 'who investigates and why they care'),
        ('The circle', 'the suspects, each with a motive and a secret'), ('First theory', 'a plausible answer that is wrong'), ('The twist', 'a new fact that breaks the first theory'),
        ('The trap', 'how the truth is forced into the open'), ('The reveal', 'who, how and why'), ('Aftermath', 'what justice looks like here')]},
    {'id': 'rom-com', 'name': 'Romantic comedy', 'beats': [('Two lives', 'each of them before, and what each is missing'), ('Meet cute', 'the first, memorable collision'),
        ('Thrown together', 'the reason they cannot avoid each other'), ('Falling', 'the moments that change their minds'), ('The obstacle', 'the secret, rival or fear that splits them'),
        ('Apart', 'life without the other'), ('The gesture', 'someone risks embarrassment to make it right'), ('Together', 'the ending they earned')]},
    {'id': 'portal', 'name': 'Portal fantasy', 'beats': [('The real world', 'an ordinary life with an unsolved problem'), ('The door', 'how they cross into the impossible world'),
        ('Rules of the world', 'wonders, dangers and what the newcomer can do here'), ('A cause', 'why this world needs them'), ('Mastery', 'they grow into the role'),
        ('The cost', 'what staying or leaving would mean'), ('The battle', 'saving the other world'), ('The way home', 'and how it solves the first problem')]},
    {'id': 'picture-book', 'name': 'Picture book (12 pages)', 'beats': [(f'Page {n}', what) for n, what in enumerate(
        ['meet the hero in their world', 'what they want', 'the first try', 'it goes wrong', 'a friend or an idea appears', 'the second try', 'it goes wrong in a bigger way',
         'the quiet, sad moment', 'a new way of seeing the problem', 'the brave try', 'it works, with a surprise', 'the last picture: home, changed'], 1)]},
]
def bible_ask(system, user):
    ""

    model = brain_pick(leo_cfg('leo').get('chat_model'), settings().get('chat_model'))
    return ollama_stream(model, [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}], lambda piece: None)
def _b_rows(text, cols):
    ""
    rows = []
    for line in (text or '').splitlines():
        line = re.sub(r'^\s*(?:[-*•]|\d+[.)])\s*', '', line).replace('**', '').strip()
        if '|' not in line: continue
        parts = [x.strip() for x in line.strip('|').split('|')]
        if len(parts) >= 2 and not set(''.join(parts)) <= set('-: '): rows.append((parts + [''] * cols)[:cols])
    return rows
def bible_cast_summary(b):
    out = []
    for w in _b_dirs(os.path.join(BIBLES, slugify(b or ''), 'worlds')):
        wd = bible_path(b, w); rules = _b_read(os.path.join(wd, 'rules.md')).strip()
        out.append(f"World: {_b_json(os.path.join(wd, 'world.json')).get('name') or w}" + (f"\n{rules}" if rules else ''))
        for c in _b_dirs(os.path.join(wd, 'characters')):
            ch = bible_character(b, w, c); out.append(f"Character: {ch['name']}" + (f" — {ch['persona'].strip()[:400]}" if ch['persona'].strip() else ''))
    return '\n'.join(out)







def bible_import(req):
    slug = read_slug(req.get('slug') or '')
    if not slug: return {'error': 'slug: a reading (lay the story out first)'}
    book = read_load(slug) or {}
    if not book: return {'error': 'no such reading'}
    plan = read_plan({'slug': slug})
    if plan.get('error'): return plan
    title = book.get('title') or slug; src = book.get('source') or ''
    story = os.path.dirname(src) if src and os.path.basename(src.rstrip('/')) == 'manuscript' else ''
    b = slugify(req.get('bible') or title) or slug; bd = os.path.join(BIBLES, b)
    bj = _b_json(os.path.join(bd, 'bible.json')); bj.update({'name': bj.get('name') or title, 'source': {'reading': slug, 'path': src, 'story': story}}); _b_write(os.path.join(bd, 'bible.json'), json.dumps(bj, indent=2, ensure_ascii=False))
    w = slugify(req.get('world') or title) or 'world'; wd = os.path.join(bd, 'worlds', w)
    wj = _b_json(os.path.join(wd, 'world.json')); wj.setdefault('name', title); _b_write(os.path.join(wd, 'world.json'), json.dumps(wj, indent=2, ensure_ascii=False))
    out = {'ok': True, 'b': b, 'w': w, 'characters': [], 'scenes': 0, 'world': False}
    if story:
        wm = os.path.join(story, 'bible', 'world.md')
        if os.path.isfile(wm): _b_write(os.path.join(wd, 'rules.md'), open(wm, encoding='utf-8', errors='replace').read()); out['world'] = True
        cdir = os.path.join(story, 'bible', 'characters')
        for n in sorted(os.listdir(cdir)) if os.path.isdir(cdir) else []:
            if not n.lower().endswith('.md') or n.startswith('.'): continue
            page = open(os.path.join(cdir, n), encoding='utf-8', errors='replace').read()

            untag = lambda t: re.sub(r'\s*\[[^\]]*\].*$', '', re.sub(r'\*\*', '', t)).strip() or t.strip()
            m = re.search(r'^\s{0,3}#\s+(.+?)\s*$', page, re.M); name = untag(read_say(m.group(1), True)) if m else os.path.splitext(n)[0].replace('-', ' ').title()
            cs = slugify(os.path.splitext(n)[0]) or slugify(name); d = os.path.join(wd, 'characters', cs)
            cfg = _b_json(os.path.join(d, 'char.json')); cfg['name'] = name; cfg['source'] = os.path.join(cdir, n); _b_write(os.path.join(d, 'char.json'), json.dumps(cfg, indent=2, ensure_ascii=False))
            _b_write(os.path.join(d, 'persona.md'), page)
            bullet = next((re.sub(r'\s*\[[^\]]*\]', '', read_say(l)).strip() for l in page.splitlines() if re.match(r'^\s*[-*+]\s+', l)), '')
            if bullet and not _b_read(os.path.join(d, 'look.txt')).strip(): _b_write(os.path.join(d, 'look.txt'), bullet[:300])
            out['characters'].append(name)
    sdir = os.path.join(wd, 'scenes'); os.makedirs(sdir, exist_ok=True)
    for c in plan['chapters']:
        for s in c['scenes']:
            if s.get('skip'): continue
            words = read_scene(slug, s['id'])
            f = os.path.join(sdir, s['id'] + '.json'); sc = _b_json(f)
            sc.update({'name': (c['title'] + (' · ' + s['title'] if s['title'] else '')).strip(' ·'), 'setup': sc.get('setup') or (words.get('paras') or [''])[0][:300],
                       'prose': words.get('paras') or [], 'chapter': c['title'], 'chapter_id': c['id'], 'reading': slug, 'skip': bool(s.get('skip'))})
            for k in ('cast', 'lines', 'shots'): sc.setdefault(k, [])
            _b_write(f, json.dumps(sc, indent=2, ensure_ascii=False)); out['scenes'] += 1
    return out
def bible_outline(req):
    ""
    b = req.get('b'); shape = next((x for x in SHAPES if x['id'] == req.get('shape')), SHAPES[0])
    notes = _b_read(os.path.join(BIBLES, slugify(b or ''), 'notes.md')).strip()
    beats = '\n'.join(f"{t} ({what})" for t, what in shape['beats'])
    ask = (("Story notes:\n" + notes + "\n\n") if notes else '') + (bible_cast_summary(b) + "\n\n") + \
          f"Outline this story as \"{shape['name']}\". Use exactly these beats, in this order:\n{beats}\n\n" \
          "Write ONE line per beat, in the form:\nBeat title | two or three sentences saying what happens in THIS story at that beat\n" \
          "Use the characters and worlds given. No other text."
    rows = _b_rows(bible_ask("You are a story editor. You write tight, concrete outlines and you follow the requested format exactly.", ask), 2)
    if not rows: return {'error': 'The language model did not return an outline. Try again, or pick a larger model for Leo.'}
    return {'shape': shape['id'], 'beats': [{'title': t, 'text': x} for t, x in rows]}
def bible_shots(req):
    ""
    b, w = req.get('b'), req.get('w'); f = bible_path(b, w, 'scene', req.get('slug')); sc = _b_json(f)
    if not sc: return {'error': 'no such scene'}
    names = [bible_character(b, w, c)['name'] for c in sc.get('cast') or []]
    text = '\n'.join(f"{l.get('name') or ''}: {l.get('text') or ''}" for l in sc.get('lines') or [])
    if not text and sc.get('prose'): text = '\n\n'.join(sc['prose'])[:6000]
    ask = (f"Scene: {sc.get('name') or ''}\nSetup: {sc.get('setup') or ''}\nCast: {', '.join(names)}\n\n" + (text or '(no dialogue yet)') + "\n\n"
           "Break this scene into 3 to 8 camera shots for a storyboard. Write ONE line per shot, in the form:\n"
           "framing | what we see | spoken line, or - | seconds\n"
           "Framing is one of: wide, medium, close-up, over-the-shoulder, insert. 'What we see' names who is in frame and what they do, in one "
           "sentence a picture could show. Seconds is a whole number from 2 to 10. No other text.")
    rows = _b_rows(bible_ask("You are a storyboard artist. You follow the requested format exactly.", ask), 6)
    if not rows: return {'error': 'The language model did not return shots. Try again, or pick a larger model for Leo.'}
    shots = []
    FR = re.compile(r'^(extreme|medium|wide|close|over|insert|two|establishing|pov|tracking|low|high|aerial)\b[\w\s-]*$', re.I)
    for cells in rows[:12]:
        cells = [c for c in cells if c]; frame = say = ''; secs = None; see = ''
        if len(cells) > 1 and re.fullmatch(r'(shot\s*)?\d+', cells[0], re.I) and not re.fullmatch(r'\d+', cells[1]): cells = cells[1:]
        for c in cells:
            if not frame and FR.match(c) and len(c) < 28: frame = c.lower()
            elif re.fullmatch(r'\d+\s*(s|sec|secs|seconds)?', c, re.I): secs = int(re.match(r'\d+', c).group())
            elif not see:
                m = re.search(r'\s[-–—]\s*(\d+)\s*(s|sec|seconds)?\s*$', c)
                if m: secs = secs or int(m.group(1)); c = c[:m.start()]
                see = c.strip()
            elif not say and c.strip() not in ('-', '—'): say = c.strip().strip('"“”')
        if see: shots.append({'frame': frame or 'medium', 'see': see, 'say': say, 'secs': max(2, min(10, secs or 4)), 'image': ''})
    if not shots: return {'error': 'The language model did not return shots. Try again, or pick a larger model for Leo.'}
    sc['shots'] = shots; _b_write(f, json.dumps(sc, indent=2, ensure_ascii=False))
    return {'shots': shots}



def _ffmpeg():
    import shutil as _sh
    return _sh.which('ffmpeg') or next((x for x in ('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg') if os.path.exists(x)), None)
def bible_export(req):
    import tempfile, wave
    ff = _ffmpeg()
    if not ff: return {'error': 'ffmpeg is not installed (brew install ffmpeg)'}
    b, w = req.get('b'), req.get('w'); sc = _b_json(bible_path(b, w, 'scene', req.get('slug')))
    shots = [x for x in sc.get('shots') or [] if x.get('image') and os.path.isfile(x['image']) or (x.get('say') or '').strip()]
    if not shots: return {'error': 'This storyboard has no pictures, clips or lines yet'}
    cast = {bible_character(b, w, c)['name'].lower(): bible_character(b, w, c) for c in sc.get('cast') or []}
    narrate = req.get('narrate', True); tmp = tempfile.mkdtemp(prefix='leo-storyboard-'); parts = []
    VF = 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,format=yuv420p'
    ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-ar', '44100', '-ac', '2']
    def run(args):
        r = subprocess.run([ff, '-hide_banner', '-v', 'error', '-y'] + args, capture_output=True, text=True)
        if r.returncode != 0: raise RuntimeError((r.stderr or '').strip()[-300:])
    try:
        for n, sh in enumerate(shots):
            img = sh.get('image') if sh.get('image') and os.path.isfile(sh['image']) else None
            is_clip = bool(img) and img.lower().endswith(('.mp4', '.mov', '.webm'))
            secs = max(1.0, float(sh.get('secs') or 4)); out = os.path.join(tmp, f'{n:03d}.mp4'); voice_wav = None
            line = (sh.get('say') or '').strip()
            if narrate and line and not is_clip:
                m = re.match(r'\s*([^:"“]{1,30}):\s*(.*)', line, re.S); who = cast.get(m.group(1).strip().lower()) if m else None
                text = re.sub(r'\([^)]*\)', ' ', (m.group(2) if who else line)).strip().strip('"“”')
                if text:
                    data, mime = speak_wav(text, (who or {}).get('voice') or 'heart')
                    if data:
                        voice_wav = os.path.join(tmp, f'{n:03d}.' + ('wav' if 'wav' in mime else 'aiff')); open(voice_wav, 'wb').write(data)
                        try:
                            with wave.open(voice_wav) as wf: secs = max(secs, wf.getnframes() / wf.getframerate() + 0.5)
                        except Exception: pass
            if is_clip:
                has_audio = b'audio' in subprocess.run([ff.replace('ffmpeg', 'ffprobe'), '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', img], capture_output=True).stdout
                run(['-i', img] + ([] if has_audio else ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']) + ['-vf', VF] + ([] if has_audio else ['-shortest']) + ENC + [out])
            else:
                src = ['-loop', '1', '-t', f'{secs:.2f}', '-i', img] if img else ['-f', 'lavfi', '-t', f'{secs:.2f}', '-i', 'color=c=black:s=1280x720:r=24']
                aud = ['-i', voice_wav] if voice_wav else ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']
                run(src + aud + ['-vf', VF, '-af', 'apad', '-t', f'{secs:.2f}'] + ENC + [out])
            parts.append(out)
        lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{x}'\n" for x in parts))
        os.makedirs(GEN_MOVES, exist_ok=True)
        dest = os.path.join(GEN_MOVES, f"storyboard-{slugify(sc.get('name') or 'scene')}-{time.strftime('%Y%m%d-%H%M%S')}.mp4")
        run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', dest])
        return {'ok': True, 'path': dest, 'shots': len(parts)}
    except Exception as e: return {'error': f'The export failed: {e}'}
    finally: shutil.rmtree(tmp, ignore_errors=True)

class H(BaseHTTPRequestHandler):



    def _cors(self):
        self.send_header('access-control-allow-origin', '*'); self.send_header('access-control-allow-methods', 'GET, POST, OPTIONS')
        self.send_header('access-control-allow-headers', 'content-type')
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def _send_range(self, path, mime):
        size = os.path.getsize(path); rng = self.headers.get('Range'); start, end = 0, size - 1
        if rng and rng.startswith('bytes='):
            a, _, b = rng[6:].partition('-'); start = int(a or 0); end = min(int(b) if b else size - 1, size - 1)
        self.send_response(206 if rng else 200); self._cors(); self.send_header('content-type', mime); self.send_header('accept-ranges', 'bytes')
        self.send_header('content-length', str(end - start + 1))
        if rng: self.send_header('content-range', f'bytes {start}-{end}/{size}')
        self.end_headers()
        with open(path, 'rb') as f:
            f.seek(start); left = end - start + 1
            while left > 0:
                chunk = f.read(min(1 << 20, left))
                if not chunk: break
                self.wfile.write(chunk); left -= len(chunk)
    def _send(self, code, body, mime='application/json'):
        data = body if isinstance(body, (bytes, bytearray)) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code); self._cors(); self.send_header('content-type', mime); self.send_header('content-length', str(len(data)))
        self.send_header('cache-control', 'no-store'); self.end_headers(); self.wfile.write(data)
    def _body(self):
        n = int(self.headers.get('content-length') or 0)
        return json.loads(self.rfile.read(n) or b'{}')

    def do_GET(self):
        p = self.path.split('?')[0]
        if p in ('/', '/index.html'): return self._send(200, read('index.html').encode(), 'text/html; charset=utf-8')
        if p == '/keys':
            try: return self._send(200, {'have': sorted(cloud_door().keys())})
            except Exception as e: return self._send(200, {'have': [], 'error': str(e)})
        if p in ('/media/words', '/edit/status'):
            from urllib.parse import parse_qs
            q = parse_qs(self.path.split('?', 1)[1] if '?' in self.path else ''); g = lambda k: (q.get(k) or [None])[0]
            if p == '/media/words': return self._send(200, media_words(g('path'), g('a'), g('b')))
            run = EDIT_RUNS.get(g('id') or '') or (EDIT_RUNS[sorted(EDIT_RUNS)[-1]] if EDIT_RUNS and not g('id') else None)
            return self._send(200, {k: v for k, v in run.items() if k != 'msgs'} if run else {'error': 'no such run'})
        if p == '/pack': return self._send(200, pack_inventory())
        if p == '/pack/status': return self._send(200, dict(PACK_JOB))
        if p == '/read/list': return self._send(200, read_list())
        if p == '/read/scene':
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            return self._send(200, read_scene(read_slug(q.get('slug') or ''), q.get('id') or ''))
        if p == '/read/open':
            slug, READ_OPEN['slug'] = READ_OPEN['slug'], ''
            return self._send(200, {'slug': slug})
        if p == '/read/status':
            from urllib.parse import parse_qs
            slug = read_slug((parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').get('slug') or [''])[0])
            out = {'slug': slug, 'job': {k: v for k, v in (READ_JOBS.get(slug) or {}).items() if k != 'stop'}, 'book': read_load(slug), 'folder': read_dir(slug)}
            if 'text=1' in self.path:
                try: out['text'] = open(os.path.join(read_dir(slug), 'source.md'), encoding='utf-8').read()
                except Exception: out['text'] = ''
            return self._send(200, out)
        if p == '/watch':
            from urllib.parse import parse_qs
            q = parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '')
            return self._send(200, watch_read((q.get('n') or ['40'])[0]))
        if p == '/health': return self._send(200, {'ok': True, 'name': persona_name(), 'brain_door': 'cloud' if cloud_name(turn_model(WHO)) else 'mlx' if mlx_name(turn_model(WHO)) else 'none', 'engine_up': engine_ok()})
        if p == '/recipes' or p.startswith('/recipes/'):
            n = p[len('/recipes/'):] if p.startswith('/recipes/') else ''
            if not n: return self._send(200, {'ok': True, 'recipes': books_list()})
            J = book_get(n); return self._send(200, {'ok': True, **J} if J else {'error': f'no recipe {n}'})
        if p == '/class-video/status':
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            return self._send(200, CLASS_JOBS.get(q.get('id')) or {'none': True})
        if p in ('/recipe', '/recipe/status'):
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            if p == '/recipe' and q.get('plan'):
                f = _plan_file(q.get('plan')); return self._send(200, {'ok': True, **json.load(open(f, encoding='utf-8'))} if os.path.isfile(f) else {'none': True})
            if p == '/recipe': r = recipe_for(q.get('movie')); return self._send(200, {'ok': True, 'recipe': r} if r else {'none': True})
            return self._send(200, RECIPE_JOBS.get(q.get('id')) or {'none': True})
        if p == '/media/captions':
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            return self._send(200, captions_for(q.get('path')))
        if p == '/media/listen':
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            path = _media_ok(q.get('path'))
            if not path: return self._send(404, {'error': 'no such file'})
            if path.lower().rsplit('.', 1)[-1] not in LISTEN_EXT: return self._send(400, {'error': 'only .aif, .aiff and .caf need this door; other sounds play as they are'})
            wav, err = media_listen(path)
            if err: return self._send(500, {'error': err})
            return self._send_range(wav, 'audio/wav')
        if p.startswith('/grip/'):
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            try: G = grip_door()
            except Exception as e: return self._send(200, {'error': str(e)})
            out = G.listing() if p == '/grip/list' else G.status(q.get('id') or '') if p == '/grip/status' else G.log_read(q.get('n') or 50) if p == '/grip/log' else {'error': 'no such grip door'}
            return self._send(200, out)
        if p == '/media/file':
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            path = _media_ok(q.get('path'))
            if not path: return self._send(404, {'error': 'no such file'})
            ext = path.lower().rsplit('.', 1)[-1]
            ctype = {'mp4': 'video/mp4', 'm4v': 'video/mp4', 'mov': 'video/quicktime', 'webm': 'video/webm', 'mp3': 'audio/mpeg', 'm4a': 'audio/mp4', 'aac': 'audio/aac', 'wav': 'audio/wav',
                     'flac': 'audio/flac', 'ogg': 'audio/ogg', 'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'webp': 'image/webp'}.get(ext, 'application/octet-stream')
            return self._send_range(path, ctype)
        if p.startswith('/cloud/'):
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').items()}
            try: c = cloud_door()
            except Exception as e: return self._send(200, {'error': str(e)})
            out = c.tools() if p == '/cloud/tools' else c.status() if p == '/cloud/status' else c.schema(q) if p == '/cloud/schema' else c.browse(q) if p == '/cloud/browse' else {'error': 'no such cloud door'}
            return self._send(200, out)
        if p == '/state':
            ms = []
















            mm = mlx_models() + cloud_models()
            return self._send(200, {'models': mm, 'labels': {x: brain_label(x) for x in mm}, 'model': brain_pick(settings().get('chat_model')),
                                    'mlx': mlx_up(), 'brain_door': 'cloud' if cloud_name(turn_model(WHO)) else 'mlx' if mlx_name(turn_model(WHO)) else 'none',
                                    'ollama': False, 'engine_up': engine_ok(), 'heart': _kokoro_state,
                                    'voices': [], 'kvoices': kokoro_voices(), 'cloudvoices': cloud_voices(), 'macvoices': mac_voices(),
                                    'ears': ears_list(), 'ear_model': settings().get('ear_model', ''),
                                    'eyes': eyes_list(), 'eyes_model': eyes_model(), 'eyes_up': eyes_up(),
                                    'cvoices': cloned_voices(), 'shelf': shelf_list(), 'mouths': mouth_engines(), 'shelf_dir': SHELF,
                                    'rendering': RENDERING['on'], 'local': local_ready(),
                                    'history': [her_words(r) for r in diary_tail(40)],
                                    'leo': leo_state(),
                                    'brains': loaded_brains(),
                                    'budget': budget(WHO),

                                    'clock': {'tz': settings().get('tz') or '', 'zone': settings().get('tz') or _dt.datetime.now().astimezone().tzname(), 'now': stamp()}})
        if p == '/refs': return self._send(200, {'refs': refs_list()})
        if p.startswith('/refs/'):
            name = os.path.basename(p); f = os.path.join(refs_dir(), name)
            mime = 'image/jpeg' if name.lower().endswith(('.jpg', '.jpeg')) else ('image/webp' if name.lower().endswith('.webp') else 'image/png')
            return self._send(200, open(f, 'rb').read(), mime) if os.path.exists(f) else self._send(404, {'error': 'no such reference'})
        if p == '/face.png':
            f = os.path.join(PDIR, 'face.png')
            return self._send(200, open(f, 'rb').read(), 'image/png') if os.path.exists(f) else self._send(404, {'error': 'no'})
        if p == '/ref.png':
            f = os.path.join(PDIR, 'ref.png')
            return self._send(200, open(f, 'rb').read(), 'image/png') if os.path.exists(f) else self._send(404, {'error': 'no ref'})
        if p == '/bible': return self._send(200, {'bibles': bible_tree(), 'models': mlx_models() + cloud_models(), 'voices': kokoro_voices(),
                                                       'shapes': [{'id': x['id'], 'name': x['name'], 'beats': [{'title': t, 'what': wh} for t, wh in x['beats']]} for x in SHAPES]})
        if p == '/bible/latest':
            best = None
            for d in (GEN_STILLS, GEN_MOVES):
                try:
                    for n in os.listdir(d):
                        f = os.path.join(d, n)
                        if n.startswith('.') or not n.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.mp4', '.mov', '.webm')) or n.endswith('-start.png') or re.search(r'-k\d+\.png$', n): continue
                        if os.path.isfile(f) and (best is None or os.path.getmtime(f) > os.path.getmtime(best)): best = f
                except Exception: pass
            return self._send(200, {'path': best or ''})
        if p == '/bible/ref':
            from urllib.parse import parse_qs
            q = parse_qs(self.path.split('?', 1)[1] if '?' in self.path else ''); f = os.path.join(bible_path((q.get('b') or [''])[0], (q.get('w') or [''])[0], 'character', (q.get('c') or [''])[0]), 'ref.png')
            return self._send(200, open(f, 'rb').read(), 'image/png') if os.path.isfile(f) else self._send(404, {'error': 'no picture'})
        if p.startswith('/shared/'):
            f = os.path.join(HERE, 'shared', os.path.basename(p))
            return self._send(200, open(f, 'rb').read(), 'image/png') if os.path.exists(f) else self._send(404, {'error': 'no'})
        if p == '/stage/list':
            fs = [n for d in (GEN_STILLS, GEN_MOVES, GENERATED) if os.path.isdir(d) for n in os.listdir(d)
                  if os.path.isfile(os.path.join(d, n)) and n.lower().endswith(REF_EXT + ('.mp4',)) and not n.endswith('-start.png') and not re.search(r'-k\d+\.png$', n) and not n.startswith('.')]
            fs = list(dict.fromkeys(fs)); fs.sort(key=lambda n: os.path.getmtime(gen_find(n)), reverse=True)
            return self._send(200, {'files': fs[:400]})
        if p.startswith('/moves/'):
            f = os.path.join(PDIR, 'moves', os.path.basename(p))
            if not os.path.isfile(f): return self._send(404, {'error': 'no'})
            ext = f.lower().rsplit('.', 1)[-1]
            return self._send(200, open(f, 'rb').read(), {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'webp': 'image/webp', 'wav': 'audio/wav', 'mp3': 'audio/mpeg', 'm4a': 'audio/mp4', 'aac': 'audio/aac', 'flac': 'audio/flac', 'ogg': 'audio/ogg'}.get(ext, 'application/octet-stream'))
        if p.startswith('/gen/'):
            f = gen_find(os.path.basename(p))
            if not os.path.isfile(f): return self._send(404, {'error': 'no'})
            if f.endswith('.mp4'): return self._send_range(f, 'video/mp4')
            return self._send(200, open(f, 'rb').read(), 'image/jpeg' if f.lower().endswith(('.jpg', '.jpeg')) else 'image/png')
        if p.startswith('/selfies/') or p.startswith('/petselfie/'):
            f = os.path.join(SELFIES, os.path.basename(p))
            if not os.path.exists(f): return self._send(404, {'error': 'no'})
            if f.endswith('.mp4'): return self._send_range(f, 'video/mp4')
            if f.endswith('.json'): return self._send(200, open(f, 'rb').read(), 'application/json')
            return self._send(200, open(f, 'rb').read(), 'image/png')
        if p == '/start': return self._send(200, start_info())
        if p == '/engine-lessons':
            return self._send(200, {'lessons': engine_lessons(), 'builtin': ENGINE_LESSONS, 'mine': settings().get('lessons') or {}})
        if p == '/lesson':
            from urllib.parse import parse_qs
            name = (parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').get('file') or [''])[0]
            if name not in LESSON: return self._send(400, {'error': 'not a lesson file'})
            return self._send(200, {'file': name, 'text': read(name)})
        if p == '/history':

            rows = diary_rows(); upto = max([r.get('upto', 0) for r in rows if r.get('role') == 'fold'] or [0])
            first = next((i for i, r in enumerate(rows) if r.get('t', 0) > upto), len(rows))
            return self._send(200, {'rows': rows, 'first': first, 'window': len(rows) - first, 'rollbacks': rollbacks()})

        if p == '/albums':
            from urllib.parse import parse_qs
            b = album_bot((parse_qs(self.path.split('?', 1)[1] if '?' in self.path else '').get('bot') or [''])[0])
            if b: return self._send(200, album_read(b))
            try: bots = sorted(x for x in os.listdir(ALBUMS) if os.path.isdir(os.path.join(ALBUMS, x)))
            except FileNotFoundError: bots = []
            return self._send(200, {'albums': [{k: v for k, v in album_read(x).items() if k != 'files'} | {'count': len(album_read(x)['files'])} for x in bots], 'dir': ALBUMS})
        if p == '/album':
            files = sorted((f for f in os.listdir(SELFIES) if not f.startswith('.')), reverse=True)
            vids = {os.path.splitext(f)[0] for f in files if f.lower().endswith(('.mp4', '.mov'))}
            files = [f for f in files if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.mp4', '.mov')) and not (f.endswith('-start.png') and f[:-10] in vids)]

            return self._send(200, {'files': ['selfies/' + f for f in files], 'dir': SELFIES})
        return self._send(404, {'error': 'no such door'})

    def do_POST(self):
        p = self.path.split('?')[0]
        try:
            req = {} if p == '/hear' else self._body()
            if p == '/render/sleep': return self._send(200, {'ok': True, 'did': render_sleep()})
            if p == '/render/wake': return self._send(200, {'ok': render_wake()})
            if p in ('/pack/out', '/pack/in', '/pack/get', '/pack/cancel'):
                try:
                    if p == '/pack/out': return self._send(200, dict(pack_out(req.get('dest'), req.get('paths')), ok=True))
                    if p == '/pack/in': return self._send(200, dict(pack_in(req.get('path'), req.get('paths')), ok=True))
                    if p == '/pack/get': return self._send(200, dict(pack_get(req.get('path')), ok=True))
                    PACK_JOB['cancel'] = True; return self._send(200, {'ok': True})
                except Exception as e: return self._send(200, {'error': str(e)[:300]})
            if p == '/watch':
                if 'on' in req: WATCH_NOW['on'] = bool(req['on'])
                if not WATCH_NOW['on']: WATCH_NOW['form'] = None
                if WATCH_NOW['on'] and isinstance(req.get('form'), dict): WATCH_NOW['form'] = req['form']; WATCH_NOW['t'] = time.time()
                if WATCH_NOW['on'] and isinstance(req.get('act'), dict): watch_put(req['act'])
                return self._send(200, {'ok': True, 'on': WATCH_NOW['on']})
            if p == '/cloud/run':
                inp = req.get('input')
                if isinstance(inp, dict): req['input'] = {k: (plain_prompt(v) if isinstance(v, str) and 'prompt' in k.lower() else v) for k, v in inp.items()}
                try: return self._send(200, cloud_door().run(req))
                except Exception as e: return self._send(200, {'error': str(e)})
            if p == '/read/plan': return self._send(200, read_plan(req))
            if p == '/read/make': return self._send(200, read_make(req))
            if p == '/read/stop':
                j = READ_JOBS.get(read_slug(req.get('slug') or '')); 
                if j: j['stop'] = True
                return self._send(200, {'ok': bool(j)})
            if p in ('/cloud/forget', '/cloud/remove'):
                try: c = cloud_door(); return self._send(200, c.forget(req) if p == '/cloud/forget' else c.remove(req))
                except Exception as e: return self._send(200, {'error': str(e)})
            if p == '/rest': return self._send(200, {'ok': True, 'did': leo_rest()})
            if p == '/wake': return self._send(200, {'ok': leo_wake()})
            if p == '/chat':
                if RENDERING['on']: return self._send(409, {'error': '🎬 resting while the video renders — Leo is back the moment it is done', 'rendering': True})
                who = WHO


                text = (req.get('text') or '').strip(); model = turn_model(who, req)
                if not model: return self._send(409, {'error': NO_BRAIN, 'keys': True})
                image = req.get('image')


                follow = bool(req.get('follow'))
                if not text and not image and not follow: return self._send(400, {'error': 'say something'})
                seen = ''
                direct = bool(image) and bool(cloud_name(model))
                if image:
                    seen = '(the picture was shown to you directly on that turn)' if direct else describe_image(image)
                    thumb = os.path.join(HERE, 'shared'); os.makedirs(thumb, exist_ok=True)
                    import base64 as _b; fn = time.strftime('%Y%m%d-%H%M%S') + '.png'
                    try: open(os.path.join(thumb, fn), 'wb').write(_b.b64decode(image.split(',', 1)[1]))
                    except Exception: fn = ''
                    diary_add(who, 'user', text or '(a picture)', {'image': 'shared/' + fn if fn else '', 'seen': seen})


                elif follow: pass
                else: diary_add(who, 'user', text)
                self.send_response(200); self._cors(); self.send_header('content-type', 'text/plain; charset=utf-8')
                self.send_header('cache-control', 'no-store'); self.send_header('x-accel-buffering', 'no'); self.end_headers()
                def out(piece):
                    try: self.wfile.write(piece.encode('utf-8')); self.wfile.flush()
                    except Exception: pass






                tt, st = {}, {}
                def think_out(piece):
                    tt.setdefault('t0', time.time()); tt['t1'] = time.time(); out(TH_OPEN + piece.replace(TH_CLOSE, '') + TH_CLOSE)
                turn_msgs = messages_for([], slug=who, live=True)
                if direct:
                    last_user = next((m for m in reversed(turn_msgs) if m.get('role') == 'user'), None)
                    if last_user is not None: head, _, data = str(image).partition(','); last_user['images'] = [data]; last_user['image_mime'] = (re.search(r'data:([^;]+)', head) or [0, 'image/png'])[1]











                def turn_failed(line, e=None):
                    out('\n\n' + line)
                    why = str(getattr(e, 'reason', e) or line)
                    keys = bool(cloud_name(model)) and bool(re.search(r'x-api-key|api[ _-]?key|unauthori[sz]ed|\b401\b|\b403\b|no \w+ key on file|permission', why, re.I))
                    diary_add(who, 'note', line.strip(), {'kind': 'failed', 'model': model, **({'keys': True} if keys else {})})
                    print(f'[turn] {who} · {model} · FAILED · {why[:300]}', flush=True)
                try: full = ollama_stream(model, turn_msgs, out, stats=st, think_out=think_out)
                except urllib.error.URLError as e:

                    turn_failed(f"({getattr(e, 'reason', e)})" if cloud_name(model) else f"(the local brain is not answering — {getattr(e, 'reason', e)})" if mlx_name(model) else f"(the local brain is not answering — pick a brain in Leo's settings: a cloud model with a key, or a local one that is whole on this Mac. {e})", e); return
                except Exception as e:
                    turn_failed(f"(the turn failed: {type(e).__name__}: {e})", e); return
                if not full.strip(): turn_failed(f"({model.split('/')[-1]} answered with nothing; try again, or pick another brain in ⚙)"); return
                print(f'[turn] {who} · {model} · ok · {len(full)} chars', flush=True)
                full, cut = cut_stamped(full)
                if cut: print(f'[goalie] {who} · cut a stamped line she wrote for him', flush=True)
                diary_add(who, 'assistant', full, {'model': model, **({'cut': True} if cut else {}),
                                                     **({'thought': st['thought'], 'thought_secs': round(tt['t1'] - tt['t0'])} if st.get('thought') and tt else {})})
                after_turn(who, model)

                return
            if p == '/media/tighten':
                w = media_words(req.get('path'))
                return self._send(200, w if w.get('error') else {'pieces': media_tighten(w['words'], req.get('a') or 0, req.get('b') or 1e9, req.get('keep') or 0.6, path=w['path'])})
            if p == '/grip/run':
                try: return self._send(200, grip_door().run_async(str(req.get('verb') or ''), req.get('params') or {}, str(req.get('by') or 'hand')[:24]))
                except Exception as e: return self._send(200, {'ok': False, 'error': str(e)})
            if p == '/edit/run': return self._send(200, edit_start(req))
            if p == '/keys':
                try: return self._send(200, cloud_door().keys_set(req.get('keys') or {}))
                except Exception as e: return self._send(200, {'error': str(e)})
            if p == '/recipes/save': return self._send(200, book_save(req.get('recipe') or {}))
            if p == '/recipes/example': return self._send(200, book_example(req.get('name'), req.get('movie'), req.get('recipe'), req.get('note') or '', req.get('title') or '', req.get('date') or '', req.get('maker') or ''))
            if p == '/recipes/asset': return self._send(200, book_asset(req.get('name'), req.get('path'), req.get('what') or ''))
            if p == '/recipe/plan': return self._send(200, recipe_plan(req.get('from'), req.get('take')))
            if p == '/recipe/plan/set': return self._send(200, recipe_plan_set(req.get('id'), req.get('fields') or {}))
            if p == '/recipe/render': return self._send(200, recipe_render(req.get('id'), req.get('fields')))
            if p == '/class-video/make': return self._send(200, class_video_make(req.get('video') or req.get('path')))
            if p == '/recipe/save': return self._send(200, recipe_save([os.path.expanduser(m) for m in (req.get('movies') or [])], req.get('recipe') or {}) if req.get('movies') else {'error': 'movies: where the finished movie lives'})
            if p == '/media/transcribe': return self._send(200, media_transcribe(req.get('path'), req.get('ear') or '', req.get('out') or ''))
            if p == '/bible/save': return self._send(200, bible_save(req))
            if p == '/bible/trash': return self._send(200, bible_trash(req))
            if p == '/bible/outline': return self._send(200, bible_outline(req))
            if p == '/bible/shots': return self._send(200, bible_shots(req))
            if p == '/bible/import': return self._send(200, bible_import(req))
            if p == '/bible/export': return self._send(200, bible_export(req))
            if p == '/bible/turn':
                ch, msgs = bible_turn_messages(req)
                self.send_response(200); self._cors(); self.send_header('content-type', 'text/plain; charset=utf-8')
                self.send_header('cache-control', 'no-store'); self.send_header('x-accel-buffering', 'no'); self.end_headers()
                def out(piece):
                    try: self.wfile.write(piece.encode('utf-8')); self.wfile.flush()
                    except Exception: pass
                try: ollama_stream(bible_model(ch), msgs, out)
                except urllib.error.URLError as e: out(f"\n\n(the language model is not answering: {e})")
                return
            if p == '/brains/tidy': return self._send(200, {'ok': True, 'dropped': unload_unused_brains(), 'loaded': loaded_brains()})
            if p == '/selfie':
                moment = (req.get('moment') or 'looking at the camera, soft smile').strip()
                who = WHO

                if req.get('plan'):


                    if req.get('defer'): return self._send(200, {'ok': True, 't': selfie_row(moment, who)})
                    body = selfie_body(moment, req.get('settings'), slug=who)
                    return self._send(200, {'ok': True, 'body': body, 't': selfie_row(moment, who)})
            if p == '/selfie/form':
                moment = (req.get('moment') or 'looking at the camera, soft smile').strip()
                who = WHO

                how = {}; body = selfie_body(moment, req.get('settings'), slug=who, how=how)
                return self._send(200, {'ok': True, 'body': body, 'how': how})
                out = engine_generate(moment, req.get('settings'), slug=who)
                if not out.get('error'): selfie_row(moment, who, out['file'])
                return self._send(200, out)
            if p == '/video/form':
                import base64 as _b64
                who = WHO
                pic, why = picture_bytes(req.get('file') or '', req.get('image') or '', who)
                if not pic: return self._send(200, {'error': why})
                moment = (req.get('moment') or '').strip() or moment_for_file(req.get('file') or '', who) or ((persona_name(who) or 'she') + ', as in the reference picture' if req.get('file') == 'ref' else 'the picture she just sent')
                vc = leo_cfg(who).get('video') or {}
                mv = clean_prompt_part(leo_cfg(who).get('moves'), moves=True)
                how = {}; prompt = form_motion(moment, who, how, speech=vc.get('speech', True) is not False, mv=mv)
                w, h = video_dims_for(pic)
                if str(vc.get('size') or 'auto') != 'auto':
                    try: w, h = [int(x) for x in str(vc['size']).lower().split('x')]
                    except Exception: pass
                fps = int(vc.get('fps') or 24); sec = float(vc.get('sec') or 4); frames = max(9, int(round(sec * fps / 8)) * 8 + 1)
                loras = [{'file': str(l.get('file')), 'strength': float(l.get('strength') or 1)} for l in (vc.get('loras') or []) if isinstance(l, dict) and l.get('file')][:3]
                if not loras and vc.get('lora'): loras = [{'file': vc['lora'], 'strength': float(vc.get('lora_w') or 1)}]
                body = {'prompt': prompt, 'image': 'data:image/png;base64,' + _b64.b64encode(pic).decode(), 'frames': frames, 'fps': fps, 'width': w, 'height': h, 'seed': -1,
                        'no_audio': bool(vc.get('no_audio', False)), 'mode': 'distilled', 'loras': loras, 'loop': bool(vc.get('loop')),
                        'road': mv['road'] or 'distilled', 'pack': mv['pack'], 'negative': mv['negative'],
                        'soundtrack': vc['soundtrack'] if isinstance(vc.get('soundtrack'), dict) else {'on': False, 'text': ''}}


                import base64 as _b64k
                mvdir = os.path.join(LEO, 'moves'); durl = lambda b: 'data:image/png;base64,' + _b64k.b64encode(b).decode()
                anchors = []
                for k in (x for x in mv.get('keys', []) if x['on']):
                    f = os.path.join(mvdir, k['name']) if k['name'] else ''
                    img = durl(pic) if k['start'] else (durl(open(f, 'rb').read()) if f and os.path.isfile(f) else None)
                    if not img: continue
                    fr = 0 if k['slot'] == 'first' else (frames - 1 if k['slot'] == 'last' else max(1, min(frames - 2, int(round(k['sec'] * fps)))))
                    anchors.append({'image': img, 'frame': fr, 'strength': k['strength'], 'label': k['slot']})
                if anchors: body['anchors'] = anchors; body['loop'] = False
                snd = mv.get('sound') or {}
                if snd.get('on') and snd.get('name') and os.path.isfile(os.path.join(mvdir, snd['name'])):
                    body['audio'] = os.path.join(mvdir, snd['name']); body['audio_start'] = snd.get('start') or 0
                return self._send(200, {'ok': True, 't': selfie_row(moment, who, video=True), 'body': body, 'prompt': prompt, 'how': how})
            if p == '/moves/file':
                d = os.path.join(PDIR, 'moves'); os.makedirs(d, exist_ok=True)
                if req.get('path'):
                    src = os.path.expanduser(str(req['path']))
                    if not os.path.isfile(src): return self._send(404, {'error': 'no such file'})
                    name = time.strftime('%Y%m%d-%H%M%S-') + re.sub(r'[^\w.-]+', '_', os.path.basename(src))[-80:]; shutil.copy2(src, os.path.join(d, name))
                    return self._send(200, {'ok': True, 'name': name})
                img = req.get('image') or ''
                if img.startswith('data:image'):
                    import base64 as _b; name = 'key-' + time.strftime('%Y%m%d-%H%M%S') + '.png'
                    open(os.path.join(d, name), 'wb').write(_b.b64decode(img.split(',', 1)[1])); return self._send(200, {'ok': True, 'name': name})
                name = os.path.basename(req.get('file') or req.get('gen') or '')
                src = gen_find(name) if req.get('gen') else os.path.join(SELFIES, name)
                if not (name.lower().endswith(REF_EXT) and os.path.isfile(src)): return self._send(404, {'error': 'no such picture'})
                shutil.copy2(src, os.path.join(d, 'key-' + name)); return self._send(200, {'ok': True, 'name': 'key-' + name})
            if p == '/video/tool':
                who = WHO
                tool = req.get('tool')
                if tool not in ('extend', 'retake'): return self._send(400, {'error': 'extend or retake?'})

                name = os.path.basename(req.get('file') or req.get('gen') or req.get('path') or '')
                src = os.path.expanduser(str(req['path'])) if req.get('path') else (gen_find(name) if req.get('gen') else os.path.join(SELFIES, name))
                if not (name.lower().endswith(('.mp4', '.mov')) and os.path.isfile(src)): return self._send(200, {'error': 'no such clip: ' + name})
                side = {}
                try: side = json.loads(open(src[:-4] + '.json', encoding='utf-8').read())
                except Exception: pass
                mv = clean_prompt_part(leo_cfg(who).get('moves'), moves=True)
                prompt = (req.get('prompt') or '').strip() or side.get('prompt') or 'the same scene, natural motion'
                body = {'tool': tool, 'video': src, 'prompt': prompt, 'pack': mv['pack'], 'road': 'dev', 'negative': mv['negative'], 'seed': -1,
                        'fps': int(side.get('fps') or 24), 'seconds': req.get('seconds'), 'direction': req.get('direction'), 'from': req.get('from'), 'to': req.get('to'),
                        'keep_sound': bool(req.get('keep_sound')), 'width': side.get('width') or 704, 'height': side.get('height') or 480, 'frames': side.get('frames') or 97}
                what = (f"{tool} {req.get('seconds') or 2}s {req.get('direction') or 'after'}" if tool == 'extend' else f"retake {req.get('from')}–{req.get('to')}s") + ' · ' + prompt[:120]
                return self._send(200, {'ok': True, 't': selfie_row(what, who, video=True), 'body': body, 'prompt': prompt})
            if p == '/video/keep':
                who = WHO
                t = float(req['t']) if req.get('t') else None
                if req.get('failed'): return self._send(200, {'ok': True, 'dropped': selfie_fill(t, why=str(req['failed'])[:40]) if t else 0})
                name = os.path.basename(req.get('name') or ''); src = gen_find(name)
                if not (name.endswith('.mp4') and os.path.exists(src)): return self._send(200, {'error': 'no such video in the Local tab'})
                sel = SELFIES; os.makedirs(sel, exist_ok=True); copied = []
                for f in (src, src[:-4] + '.json', src[:-4] + '-start.png'):
                    if os.path.exists(f): shutil.copy2(f, os.path.join(sel, os.path.basename(f))); copied.append(os.path.basename(f))
                file = 'selfies/' + name
                return self._send(200, {'ok': True, 'file': file, 'copied': copied, 'rows': selfie_fill(t, file) if t else 0})
            if p == '/selfie/keep':
                moment = (req.get('moment') or 'looking at the camera, soft smile').strip()
                who = WHO
                t = float(req['t']) if req.get('t') else None
                if req.get('failed'):
                    return self._send(200, {'ok': True, 'dropped': selfie_fill(t, why=str(req['failed'])[:40]) if t else 0})
                img = req.get('image') or ''
                if not img.startswith('data:image') or ',' not in img: return self._send(200, {'error': 'no picture came back from the image engine'})

                out = selfie_keep(img.split(',', 1)[1], slug=who); out['prompt'] = req.get('prompt') or ''

                out['rows'] = selfie_fill(t, out['file']) if t else (selfie_row(moment, who, out['file']) and 1)
                return self._send(200, {'ok': True, **out})
            if p == '/hear':
                if not ear_ok(): return self._send(200, {'error': 'no ear yet — load the pack (ears/whisper): ⚙ → Local models'})
                n = int(self.headers.get('content-length') or 0); raw = self.rfile.read(n)

                try: text = hear_wav(raw); print(f'[hear] {len(raw) // 1024} KB in · {len(text)} chars out', flush=True); return self._send(200, {'text': text})
                except Exception as e: print(f'[hear] error: {e}', flush=True); return self._send(200, {'error': str(e)})
            if p == '/say':
                data, mime = speak_wav((req.get('text') or '').strip()[:1200], req.get('voice') or 'heart', req.get('speed', 1.05), req.get('gain', 1.0), req.get('emotion'))
                return self._send(200, data, mime)
            if p == '/start/save': return self._send(200, dict(start_save(req.get('page')), ok=True))
            if p == '/start/forget': return self._send(200, {'ok': start_forget()})
            if p == '/engine-lessons':
                eng = req.get('engine')
                if eng not in ENGINE_LESSONS: return self._send(400, {'error': 'no such engine'})
                cfg = settings(); les = cfg.get('lessons') if isinstance(cfg.get('lessons'), dict) else {}
                les[eng] = re.sub(r'\s+', ' ', str(req.get('text') or '')).strip(); cfg['lessons'] = {k: v for k, v in les.items() if v}
                with open(os.path.join(HERE, 'preset.json'), 'w', encoding='utf-8') as f: f.write(json.dumps(cfg, indent=2, ensure_ascii=False) + '\n')
                return self._send(200, {'ok': True, 'lessons': engine_lessons()})
            if p == '/lesson':
                name = req.get('file', '')
                if name not in LESSON: return self._send(400, {'error': 'not a lesson file'})
                text = req.get('text', '')
                prev = prev_dir(name); os.makedirs(prev, exist_ok=True)
                if os.path.exists(lesson_path(name)):
                    os.replace(lesson_path(name), os.path.join(prev, name + '.' + time.strftime('%Y%m%d-%H%M%S')))
                open(lesson_path(name), 'w', encoding='utf-8').write(text)
                return self._send(200, {'ok': True, 'file': name, 'chars': len(text)})
            if p == '/history':
                rows = req.get('rows')
                if not isinstance(rows, list) or not all(isinstance(r, dict) and r.get('role') for r in rows): return self._send(400, {'error': 'rows?'})
                shelve_diary('edit'); diary_write(rows); return self._send(200, {'ok': True, 'rows': len(rows)})
            if p == '/trim':
                rows = diary_rows(); out, dropped = trim_rows(rows, req.get('n') or 1, req.get('where') or 'm')
                if not dropped: return self._send(200, {'error': 'nothing to trim yet'})
                shelve_diary('trim'); diary_write(out); return self._send(200, {'ok': True, 'dropped': dropped, 'kept': len(out)})
            if p == '/compact':
                return self._send(200, fold(WHO, req.get('model') or leo_model(WHO), req.get('why') or 'hand'))
            if p == '/clock':
                tz = str(req.get('tz') or '').strip()
                if tz:
                    try:
                        from zoneinfo import ZoneInfo; ZoneInfo(tz)
                    except Exception: return self._send(400, {'error': f'not a time zone: {tz}'})
                cfg = settings(); cfg['tz'] = tz
                with open(os.path.join(HERE, 'preset.json'), 'w', encoding='utf-8') as f: f.write(json.dumps(cfg, indent=2, ensure_ascii=False) + '\n')
                return self._send(200, {'ok': True, 'tz': tz, 'zone': tz or _dt.datetime.now().astimezone().tzname(), 'now': stamp()})

            if p == '/fold/wrapup':
                diary_put('note', f"{him_word()} said yes to a break. Wrap up the moment in a line or two; your memory folds right after.", {'kind': 'memory'})
                return self._send(200, {'ok': True})
            if p == '/rollback':
                name = req.get('name') or ''
                if name not in rollbacks(): return self._send(400, {'error': 'no such rollback'})
                shelve_diary('before-rollback'); shutil.copy2(os.path.join(prev_dir(), name), DIARY)
                return self._send(200, {'ok': True, 'rows': len(diary_rows())})
            if p.startswith('/voices/'):
                try:
                    if p == '/voices/peaks': return self._send(200, voice_peaks(req.get('path')))
                    if p == '/voices/clone': return self._send(200, dict(voice_clone(req.get('path'), req.get('start'), req.get('length'), req.get('name')), ok=True))
                    if p == '/voices/design': return self._send(200, dict(voice_design(req.get('description'), req.get('name'), req.get('line')), ok=True))
                    if p == '/voices/text':
                        n = os.path.basename(str(req.get('name') or ''))
                        if not os.path.exists(os.path.join(SHELF, n + '.wav')): return self._send(400, {'error': 'no such voice'})
                        open(os.path.join(SHELF, n + '.txt'), 'w', encoding='utf-8').write(str(req.get('text') or '').strip()); return self._send(200, {'ok': True})
                    if p == '/voices/delete':
                        n = os.path.basename(str(req.get('name') or '')); files = [os.path.join(SHELF, n + e) for e in ('.wav', '.txt', '.json') if os.path.exists(os.path.join(SHELF, n + e))]
                        if not files: return self._send(400, {'error': 'no such voice'})
                        r = subprocess.run(['osascript', '-e', 'tell application "Finder" to delete {' + ', '.join(f'POSIX file "{f}"' for f in files) + '}'], capture_output=True, text=True)
                        if r.returncode != 0: return self._send(200, {'error': 'could not move it to the Trash: ' + r.stderr.strip()[:160]})
                        return self._send(200, {'ok': True})
                except Exception as e: return self._send(200, {'error': str(e)[:300]})
                return self._send(404, {'error': 'no such voices door'})
            if p == '/sync':
                try: return self._send(200, sync_now())
                except Exception as e: return self._send(200, {'error': str(e)[:300]})
            if p == '/eyes':
                m = str(req.get('model') or '')
                if m and not (m.startswith('mlx:') and mlx_whole(m[4:])): return self._send(400, {'error': 'those eyes are not whole on this Mac'})
                return self._send(200, {'ok': True, 'eyes': eyes_set(m)})
            if p == '/ear':
                m = str(req.get('model') or '')
                if m and m != EAR_BASE and not os.path.isfile(os.path.join(m, 'config.json')): return self._send(400, {'error': 'that ear is not on the disk'})
                return self._send(200, {'ok': True, 'ear': ear_set(m)})
            if p in ('/settings', '/pet/settings'):
                slug = None
                cfg = leo_cfg()
                brain_was = leo_model()
                for k in ('chat_model', 'voice', 'use_ref', 'ref_scale', 'hand_bias', 'face_scale', 'use_refs', 'video_from', 'video', 'voice_emotion', 'voice_tags'):
                    if k in req: cfg[k] = req[k]




                if 'roll_seed' in req: cfg['roll_seed'] = bool(req['roll_seed'])
                if 'refs_all' in req: cfg['refs_all'] = bool(req['refs_all'])
                if 'stills' in req: cfg['stills'] = clean_prompt_part(req['stills'])
                if 'moves' in req: cfg['moves'] = clean_prompt_part(req['moves'], moves=True)



                if 'loras' in req:
                    rows = []
                    for l in (req['loras'] if isinstance(req['loras'], list) else [])[:8]:
                        if not isinstance(l, dict): continue
                        path = str(l.get('path') or '').strip(); trig = re.sub(r'\s+', ' ', str(l.get('trigger') or '')).strip(' ,')
                        if not path and not trig: continue
                        w = l.get('weight'); w = 1.0 if w in (None, '') else float(w)
                        rows.append({'path': path, 'weight': round(max(-2.0, min(2.0, w)), 2), 'trigger': trig, 'on': l.get('on') is not False})
                    cfg['loras'] = rows
                    for k in ('lora', 'lora_weight', 'trigger'): cfg.pop(k, None)
                if 'lora' in req: cfg['lora'] = str(req['lora'] or '').strip()
                if 'lora_weight' in req: cfg['lora_weight'] = round(max(-2.0, min(2.0, float(req['lora_weight'] or 0))), 2)
                if 'trigger' in req: cfg['trigger'] = re.sub(r'\s+', ' ', str(req['trigger'] or '')).strip(' ,')

                if 'voice_speed' in req: cfg['voice_speed'] = round(max(0.7, min(1.4, float(req['voice_speed']))), 2)
                if 'voice_gain' in req: cfg['voice_gain'] = round(max(0.3, min(1.0, float(req['voice_gain']))), 2)
                if 'voice_vary' in req: cfg['voice_vary'] = bool(req['voice_vary'])

                if 'ref_scale' in req: cfg['ref_scale'] = round(max(0.0, min(1.2, float(req['ref_scale'] or 0))), 2)


                if 'ctx' in req: cfg['ctx'] = max(CTX_MIN, min(CTX_MAX, model_max(cfg.get('chat_model') or leo_model()), int(req['ctx'] or CTX_DEFAULT)))
                if 'compact_at' in req: cfg['compact_at'] = max(50, min(95, int(req['compact_at'] or COMPACT_AT_DEFAULT)))




                if 'skin' in req:
                    sk = str(req['skin'] or '')
                    if not re.fullmatch(r'[a-z]{2,16}', sk): return self._send(400, {'error': 'not a skin name'})
                    cfg['skin'] = sk
                leo_save(cfg)
                if 'chat_model' in req and leo_model() != brain_was: tidy_brains(delay=2.0)
                return self._send(200, {'ok': True, 'settings': cfg})
            if p == '/act':
                who = None
                a = kick_act(req.get('line') or ''); why = lint_act(a)



                if a and a['verb'] == 'adjust' and a.get('file') and not a.get('text'): return self._send(200, {'ok': False, 'quiet': True, 'why': why})
                return self._send(200, {'ok': not why, 'why': why, 'act': a, 'label': label_act(a) if a else '',
                                        'card': bool(a and a['verb'] == 'adjust'), 'preview': None if why else act_preview(a), 'ask': ask_act(a, who)})
            if p == '/act/approve':
                line = req.get('line') or ''; who = None
                a = kick_act(line); why = lint_act(a)
                if why: return self._send(200, {'error': why})
                if a['verb'] != 'adjust': return self._send(200, {'error': 'only a change is a card'})
                receipt = do_act(a)
                rows, her, his = proposal_rows(line)


                later = bool(her) and any(r.get('t', 0) > her.get('t', 0) and r.get('role') in ('user', 'assistant', 'guest') for r in rows)





                follow = bool(her) and not later
                if follow: diary_shelve([r for r in rows if r.get('t', 0) >= her['t']], 'approved, answered again'); diary_write([r for r in rows if r.get('t', 0) < her['t']])
                elif her: her['approved'] = sorted(set((her.get('approved') or []) + [line])); diary_write(rows)
                visual = a['file'] in VISUAL_FILES
                diary_put('note', approved_note(a, who) + (' Answer him as who you are now, and send a picture that shows it.' if visual else ' Answer him as who you are now.'))
                return self._send(200, {'ok': True, 'receipt': receipt, 'follow': follow, 'visual': visual})
            if p == '/act/decline':
                line = req.get('line') or ''; a = kick_act(line)
                rows, her, his = proposal_rows(line)
                if her: her['declined'] = sorted(set((her.get('declined') or []) + [line])); diary_write(rows)
                diary_put('note', f"{him_word()} declined: {label_act(a) if a else 'that change'}. Let it go; do not ask again unless they bring it up.")
                return self._send(200, {'ok': True})
            if p == '/act/do':
                a = kick_act(req.get('line') or ''); why = lint_act(a)
                if why: return self._send(200, {'error': why})
                receipt = do_act(a); diary_put('note', receipt)
                return self._send(200, {'ok': True, 'receipt': receipt})
            if p == '/ref':
                img = req.get('image') or ''
                if not img.startswith('data:image'): return self._send(400, {'error': 'image?'})
                import base64 as _b; rp = os.path.join(PDIR, 'ref.png'); prev = prev_dir(); os.makedirs(prev, exist_ok=True)
                if os.path.exists(rp): shutil.copy2(rp, os.path.join(prev, 'ref.png.' + time.strftime('%Y%m%d-%H%M%S')))
                open(rp, 'wb').write(_b.b64decode(img.split(',', 1)[1])); return self._send(200, {'ok': True})
            if p == '/album/keep':
                code, out = album_keep(req); return self._send(code, out)
            if p == '/album/add':


                img = req.get('image') or ''
                if img.startswith('data:image'):
                    import base64 as _b64, time as _t2
                    os.makedirs(SELFIES, exist_ok=True); name = 'still-' + _t2.strftime('%Y%m%d-%H%M%S') + '.png'
                    open(os.path.join(SELFIES, name), 'wb').write(_b64.b64decode(img.split(',', 1)[1])); return self._send(200, {'ok': True, 'name': name, 'copied': [name]})



                ap = os.path.expanduser(str(req.get('path') or ''))
                if os.path.isabs(ap) and os.path.isfile(ap) and ap.lower().endswith(('.mp4', '.mov', '.png', '.jpg', '.jpeg', '.webp')) and not (HOME_GEN_OK(ap)):
                    os.makedirs(SELFIES, exist_ok=True); stem, ext = os.path.splitext(os.path.basename(ap)); dst = os.path.join(SELFIES, stem + ext); k = 1
                    while os.path.exists(dst): dst = os.path.join(SELFIES, f'{stem}-{k}{ext}'); k += 1
                    shutil.copy2(ap, dst); copied = [os.path.basename(dst)]
                    if ext.lower() in ('.mp4', '.mov'):
                        if os.path.exists(ap[:-len(ext)] + '.json'): shutil.copy2(ap[:-len(ext)] + '.json', dst[:-len(ext)] + '.json'); copied.append(os.path.basename(dst[:-len(ext)] + '.json'))
                        st = ap[:-len(ext)] + '-start.png'
                        if os.path.exists(st): shutil.copy2(st, dst[:-len(ext)] + '-start.png')
                        else:
                            ff = shutil.which('ffmpeg') or next((x for x in ('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg') if os.path.exists(x)), None)
                            if ff: subprocess.run([ff, '-y', '-loglevel', 'error', '-i', dst, '-frames:v', '1', dst[:-len(ext)] + '-start.png'], capture_output=True, timeout=60)
                        if os.path.exists(dst[:-len(ext)] + '-start.png'): copied.append(os.path.basename(dst[:-len(ext)] + '-start.png'))
                    return self._send(200, {'ok': True, 'name': os.path.basename(dst), 'copied': copied})
                src = gen_find(os.path.basename(req.get('name') or req.get('path') or ''))
                if src.endswith('.png') and os.path.exists(src):
                    os.makedirs(SELFIES, exist_ok=True); shutil.copy2(src, os.path.join(SELFIES, os.path.basename(src))); return self._send(200, {'ok': True, 'name': os.path.basename(src), 'copied': [os.path.basename(src)]})
                if not (src.endswith('.mp4') and os.path.exists(src)): return self._send(400, {'error': 'a video or picture from the Local tab, please'})
                os.makedirs(SELFIES, exist_ok=True); name = os.path.basename(src); copied = []
                for f in (src, src[:-4] + '.json', src[:-4] + '-start.png'):
                    if os.path.exists(f): shutil.copy2(f, os.path.join(SELFIES, os.path.basename(f))); copied.append(os.path.basename(f))
                return self._send(200, {'ok': True, 'name': name, 'copied': copied})
            if p == '/refs/add':
                d = refs_dir(); os.makedirs(d, exist_ok=True)

                def landed(name):
                    cfg = leo_cfg(); off = [x for x in (cfg.get('refs_off') or []) if x in refs_list()]
                    on = [x for x in refs_list() if x not in off]
                    if len(on) > 4: off.append(name); cfg['refs_off'] = off; leo_save(cfg)
                    return self._send(200, {'ok': True, 'name': name, 'refs': refs_list(), 'off': name in off})
                name = os.path.basename(req.get('file') or req.get('gen') or '')
                if name and name.lower().endswith(REF_EXT):
                    src = gen_find(name) if req.get('gen') else os.path.join(SELFIES, name)
                    if not os.path.exists(src): src = gen_mine(name)
                    if not os.path.exists(src): return self._send(404, {'error': 'no such picture'})
                    shutil.copy2(src, os.path.join(d, name)); return landed(name)
                img = req.get('image') or ''
                if img.startswith('data:image'):
                    import base64 as _b; name = 'ref-' + time.strftime('%Y%m%d-%H%M%S') + '.png'
                    open(os.path.join(d, name), 'wb').write(_b.b64decode(img.split(',', 1)[1])); return landed(name)
                return self._send(400, {'error': 'file or image?'})
            if p == '/refs/toggle':
                name = os.path.basename(req.get('name') or ''); cfg = leo_cfg(); off = [x for x in (cfg.get('refs_off') or []) if x in refs_list()]
                if name not in refs_list(): return self._send(404, {'error': 'no such reference'})
                if req.get('on'):
                    if len([x for x in refs_list() if x not in off and x != name]) >= 4: return self._send(200, {'error': 'four are on — switch one off first'})
                    off = [x for x in off if x != name]
                elif name not in off: off.append(name)
                cfg['refs_off'] = off; leo_save(cfg); return self._send(200, {'ok': True})
            if p in ('/face', '/face/from', '/face/clear'):
                fp = os.path.join(PDIR, 'face.png'); prev = prev_dir(); os.makedirs(prev, exist_ok=True)
                if os.path.exists(fp): shutil.copy2(fp, os.path.join(prev, 'face.png.' + time.strftime('%Y%m%d-%H%M%S')))
                if p == '/face/clear':
                    if os.path.exists(fp): os.remove(fp)
                    return self._send(200, {'ok': True})


                if p == '/face':
                    img = req.get('image') or ''
                    if not img.startswith('data:image'): return self._send(400, {'error': 'image?'})
                    import base64 as _b; open(fp, 'wb').write(_b.b64decode(img.split(',', 1)[1])); return self._send(200, {'ok': True})
                name = os.path.basename(req.get('file') or req.get('gen') or '')
                src = gen_find(name) if req.get('gen') else os.path.join(SELFIES, name)
                if not (name.lower().endswith(REF_EXT) and os.path.exists(src)): return self._send(404, {'error': 'no such picture'})
                shutil.copyfile(src, fp); return self._send(200, {'ok': True})
            if p == '/ref/from':
                name = os.path.basename(req.get('file') or req.get('gen') or '')
                src = gen_find(name) if req.get('gen') else os.path.join(SELFIES, name)
                if not (name.lower().endswith(REF_EXT) and os.path.exists(src)): return self._send(404, {'error': 'no such picture'})
                rp = os.path.join(PDIR, 'ref.png'); prev = prev_dir(); os.makedirs(prev, exist_ok=True)
                if os.path.exists(rp): shutil.copy2(rp, os.path.join(prev, 'ref.png.' + time.strftime('%Y%m%d-%H%M%S')))
                shutil.copyfile(src, rp); return self._send(200, {'ok': True})
            if p == '/refs/remove':
                name = os.path.basename(req.get('name') or ''); f = os.path.join(refs_dir(), name)
                if not name or not os.path.exists(f): return self._send(404, {'error': 'no such reference'})
                prev = os.path.join(prev_dir(), 'references'); os.makedirs(prev, exist_ok=True)
                os.replace(f, os.path.join(prev, name + '.' + time.strftime('%Y%m%d-%H%M%S'))); return self._send(200, {'ok': True, 'refs': refs_list()})
            if p == '/ref/clear':
                rp = os.path.join(PDIR, 'ref.png'); prev = prev_dir(); os.makedirs(prev, exist_ok=True)
                if os.path.exists(rp): os.replace(rp, os.path.join(prev, 'ref.png.' + time.strftime('%Y%m%d-%H%M%S')))
                return self._send(200, {'ok': True})
            if p == '/album/trash':
                name = os.path.basename(req.get('file') or '')
                if not name.endswith(('.png', '.mp4')): return self._send(400, {'error': 'file?'})
                trashed = to_trash(os.path.join(SELFIES, name)) + to_trash(gen_mine(name))
                if name.endswith('.mp4'):
                    for extra in (name[:-4] + '.json', name[:-4] + '-start.png'): trashed += to_trash(os.path.join(SELFIES, extra))
                rows = diary_rows(); gone = [r for r in rows if r.get('role') == 'selfie' and os.path.basename(r.get('file', '')) == name]
                if gone: diary_shelve(gone, 'album-trash'); diary_write([r for r in rows if r not in gone])
                return self._send(200, {'ok': True, 'trashed': trashed, 'rows': len(gone)})
            if p == '/rewind':
                t = float(req.get('t') or 0); rows = diary_rows()
                keep = [r for r in rows if r.get('t', 0) < t]; gone = [r for r in rows if r.get('t', 0) >= t]
                diary_shelve(gone, 'rewind'); diary_write(keep)
                return self._send(200, {'ok': True, 'dropped': len(gone), 'kept': len(keep)})
            if p == '/mark':
                t = float(req.get('t') or 0); rows = diary_rows(); hit = 0
                for r in rows:
                    if r.get('t') == t: r['hidden'] = bool(req.get('hidden')); hit += 1
                diary_write(rows); return self._send(200, {'ok': True, 'hit': hit})
            if p == '/drop':
                t = float(req.get('t') or 0); rows = diary_rows()
                gone = [r for r in rows if r.get('t') == t]; keep = [r for r in rows if r.get('t') != t]
                trashed = 0
                for r in gone:
                    if r.get('role') == 'selfie' and r.get('file'):
                        name = os.path.basename(r['file'])
                        trashed += to_trash(os.path.join(SELFIES, name)) + to_trash(gen_mine(name))
                    if r.get('image'): trashed += to_trash(os.path.join(HERE, r['image']))
                diary_shelve(gone, 'drop'); diary_write(keep)
                return self._send(200, {'ok': True, 'dropped': len(gone), 'trashed': trashed})
            if p == '/forget':
                if os.path.exists(DIARY): os.rename(DIARY, DIARY + '.' + time.strftime('%Y%m%d-%H%M%S') + '.bak')
                return self._send(200, {'ok': True})
            return self._send(404, {'error': 'no such door'})
        except Exception as e:
            import traceback; traceback.print_exc()
            return self._send(500, {'error': str(e)})
    def log_message(self, *a): pass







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
def _media_ok(path):
    path = os.path.realpath(os.path.expanduser(str(path or "")))
    return path if (path.startswith(os.path.expanduser("~") + os.sep) or path.startswith("/Volumes/")) and os.path.isfile(path) else None
_cloud = None
def cloud_door():
    ""
    global _cloud
    if _cloud is None:
        import importlib.util as _ilu
        for cand in (os.path.join(LIB, 'engine', 'cloud.py'), os.path.join(os.path.dirname(HERE), 'engine', 'cloud.py')):
            if os.path.isfile(cand):
                spec = _ilu.spec_from_file_location('cloud', cand); mod = _ilu.module_from_spec(spec); spec.loader.exec_module(mod); _cloud = mod; break
    if _cloud is None: raise RuntimeError('cloud.py is not in the library (engine/cloud.py) — Setup → install / repair writes it')
    return _cloud



_grip = None
def grip_door():
    global _grip
    if _grip is None:
        import importlib.util as _ilu
        for cand in (os.path.join(LIB, 'engine', 'grip.py'), os.path.join(os.path.dirname(HERE), 'engine', 'grip.py')):
            if os.path.isfile(cand):
                spec = _ilu.spec_from_file_location('grip', cand); mod = _ilu.module_from_spec(spec); spec.loader.exec_module(mod)
                mod.LIB = LIB; mod.HOOKS['transcribe'] = media_transcribe; _grip = mod; break
    if _grip is None: raise RuntimeError('grip.py is not in the library (engine/grip.py) — a pack writes it')
    return _grip






WATCH = os.path.join(HERE, 'watch.jsonl'); WATCH_NOW = {'on': False, 'form': None, 't': 0}; WATCH_KEEP = 300
def watch_put(act):
    row = {'t': time.time(), **{k: v for k, v in (act or {}).items() if k != 't'}}
    with open(WATCH, 'a', encoding='utf-8') as f: f.write(json.dumps(row, ensure_ascii=False) + '\n')
    try:
        lines = open(WATCH, encoding='utf-8').read().splitlines()
        if len(lines) > WATCH_KEEP * 2: open(WATCH, 'w', encoding='utf-8').write('\n'.join(lines[-WATCH_KEEP:]) + '\n')
    except Exception: pass
    return row
def watch_tail(n=40):
    try: return [json.loads(l) for l in open(WATCH, encoding='utf-8').read().splitlines()[-max(1, min(200, int(n))):] if l.strip()]
    except Exception: return []
def watch_read(n=40):
    try: jobs = cloud_door().status().get('jobs') or []
    except Exception: jobs = []
    return {'on': bool(WATCH_NOW['on']), 'form': WATCH_NOW['form'] if WATCH_NOW['on'] else None, 'form_t': WATCH_NOW['t'], 'acts': watch_tail(n) if WATCH_NOW['on'] else [],
            'jobs': [{k: j.get(k) for k in ('id', 'by', 'tool', 'model', 'kind', 'state', 'input', 'files', 'text', 'error', 'seconds', 'started')} for j in jobs[:12]],
            'how': 'on = his 👁 watch in the Cloud tab. form = what is on his screen now. acts = his last moves, oldest first. jobs = the newest cloud runs, his and yours.'}
def watch_line():
    ""
    f = WATCH_NOW['form']
    if not WATCH_NOW['on'] or not isinstance(f, dict) or time.time() - WATCH_NOW['t'] > 90: return ''
    vals = f.get('values') if isinstance(f.get('values'), dict) else {}
    bits = '; '.join(f"{k}: {str(v)[:240]}" for k, v in vals.items() if v not in ('', None, [], False))[:800]
    return f"[👁 he has watch on. On his screen now, the Cloud tab: {f.get('tool_name') or f.get('tool') or 'no tool'} · {f.get('model') or 'no model'}" + (f" · {bits}" if bits else ' · the form is empty') + ']'










READINGS = os.path.join(LIB, 'generated', 'readings')
READ_JOBS = {}



READ_OPEN = {'slug': ''}
_READ_HEAD = re.compile(r'^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$')
_READ_BREAK = re.compile(r'^\s*(?:\*\s*\*\s*\*+|-{3,}|_{3,}|#|⁂|~{3,}|•\s*•\s*•)\s*$')
_READ_WORDHEAD = re.compile(r'^\s*(?:chapter|part|book|prologue|epilogue|interlude)\b[^.!?]{0,60}$', re.I)
def read_slug(title):
    return re.sub(r'[^a-z0-9]+', '-', str(title or '').lower()).strip('-')[:60] or 'reading'
def read_say(text, heading=False):
    ""
    t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', text); t = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', t)
    t = re.sub(r'<[^>]+>', '', t)
    if not heading: t = re.sub(r'^\s{0,3}(?:>+|[-*+]|\d+[.)])\s+', '', t)
    t = re.sub(r'(\*\*|__|\*|_|`|~~)', '', t)
    return re.sub(r'[ \t]+', ' ', t).strip()
def read_parse(text, title=''):
    ""
    lines = str(text or '').replace('\r\n', '\n').replace('\r', '\n').split('\n')
    heads = [(i, len(m.group(1)), read_say(m.group(2), True)) for i, l in enumerate(lines) for m in [_READ_HEAD.match(l)] if m]
    if not heads: heads = [(i, 1, read_say(l, True)) for i, l in enumerate(lines) if _READ_WORDHEAD.match(l) and (i == 0 or not lines[i - 1].strip()) and (i + 1 >= len(lines) or not lines[i + 1].strip())]
    levels = sorted({h[1] for h in heads}); book = (title or '').strip(); skip = set()
    if len(levels) > 1 and sum(1 for h in heads if h[1] == levels[0]) == 1 and heads[0][1] == levels[0] and not ''.join(lines[:heads[0][0]]).strip():
        book = book or heads[0][2]; skip.add(heads[0][0]); heads = heads[1:]; levels = levels[1:]
    chap_l = levels[0] if levels else None; scene_l = levels[1] if len(levels) > 1 else None
    at = {i: (l, t) for i, l, t in heads}
    chapters = []; chap = None; scene = None; para = []
    def end_para():
        nonlocal para
        t = read_say(' '.join(para)); para = []
        if t and scene is not None: scene['paras'].append(t)
    def new_scene(t=''):
        nonlocal scene
        end_para(); scene = {'title': t, 'paras': []}; chap['scenes'].append(scene)
    def new_chapter(t):
        nonlocal chap
        end_para(); chap = {'title': t, 'scenes': []}; chapters.append(chap); new_scene()
    for i, line in enumerate(lines):
        if i in skip: continue
        if i in at:
            lvl, t = at[i]
            if lvl == chap_l: new_chapter(t); continue
            if chap is None: new_chapter(book or 'Opening')
            if lvl == scene_l: new_scene(t); continue
            end_para(); scene['paras'].append(t + '.' if t and t[-1] not in '.!?…' else t); continue
        if chap is None:
            if not line.strip(): continue
            new_chapter(book or 'Opening')
        if _READ_BREAK.match(line): new_scene(); continue
        if not line.strip(): end_para(); continue
        para.append(line.strip())
    end_para()
    out = []
    for c in chapters:
        scenes = [s for s in c['scenes'] if s['paras']]
        if scenes: out.append({'title': c['title'], 'scenes': scenes})
    for ci, c in enumerate(out, 1):
        c['id'] = f'c{ci:02d}'
        for si, s in enumerate(c['scenes'], 1): s['id'] = f'c{ci:02d}s{si:02d}'
    return {'title': book or (out[0]['title'] if len(out) == 1 else 'Untitled'), 'chapters': out}
def read_takes(paras, cap=900):
    ""
    bits = []
    for p in paras:
        if len(p) <= cap: bits.append(p); continue
        cur = ''
        for s in re.split(r'(?<=[.!?…])\s+', p):
            if cur and len(cur) + 1 + len(s) > cap: bits.append(cur); cur = s
            else: cur = (cur + ' ' + s).strip()
        if cur: bits.append(cur)
    takes, cur = [], ''
    for b in bits:
        if cur and len(cur) + 2 + len(b) > cap: takes.append(cur); cur = b
        else: cur = (cur + '\n\n' + b).strip()
    if cur: takes.append(cur)
    return takes
def read_key(text, voice, speed, style):
    import hashlib
    return hashlib.sha1('\x1f'.join([str(voice), f'{float(speed):.2f}', str(style or ''), text]).encode('utf-8')).hexdigest()[:20]
def read_scene_takes(book, chap, scene, titles=True):
    ""
    out = []
    if titles and chap['scenes'] and chap['scenes'][0]['id'] == scene['id'] and chap['title'] and chap['title'] != 'Opening': out.append(('title', chap['title'].rstrip('.') + '.'))
    if titles and scene.get('title'): out.append(('title', scene['title'].rstrip('.') + '.'))
    return out + [('take', t) for t in read_takes(scene['paras'])]
def read_dir(slug): return os.path.join(READINGS, read_slug(slug))
def read_load(slug):
    try: return json.load(open(os.path.join(read_dir(slug), 'book.json'), encoding='utf-8'))
    except Exception: return None





def read_cast(slug, new=None):
    p = os.path.join(read_dir(slug), 'cast.json')
    if isinstance(new, dict):
        cast = {str(k): str(v) for k, v in new.items() if k and v}
        os.makedirs(read_dir(slug), exist_ok=True); open(p, 'w', encoding='utf-8').write(json.dumps(cast, indent=1, ensure_ascii=False)); return cast
    try: return {str(k): str(v) for k, v in json.load(open(p, encoding='utf-8')).items() if v}
    except Exception: return {}
def read_voices(book, base, cast):
    ""
    out, cur = {}, base
    for c in book['chapters']:
        own = cast.get(c['title'], ''); cur = own or cur; out[c['id']] = (cur, own)
    return out
def read_plan(req):
    ""
    text = req.get('text') or ''
    if not text.strip() and req.get('path'):
        p = os.path.expanduser(str(req['path']))



        if os.path.isdir(p):
            names = sorted(n for n in os.listdir(p) if n.lower().endswith(('.md', '.markdown', '.txt')) and not n.startswith('.'))
            if not names: return {'error': 'No .md or .txt files in that folder.'}
            text = '\n\n'.join(open(os.path.join(p, n), encoding='utf-8', errors='replace').read() for n in names)
            req['_source'] = p.rstrip('/')
            if not req.get('title'):
                for sj in (os.path.join(p, 'story.json'), os.path.join(os.path.dirname(p.rstrip('/')), 'story.json')):
                    try: req['title'] = str(json.load(open(sj, encoding='utf-8')).get('name') or ''); break
                    except Exception: pass
                req['title'] = req.get('title') or os.path.basename(p.rstrip('/')).replace('-', ' ').title()
        elif not os.path.isfile(p): return {'error': 'That file is not there.'}
        elif os.path.getsize(p) > 8_000_000: return {'error': 'That file is too big to be a text.'}
        else: text = open(p, encoding='utf-8', errors='replace').read(); req['_source'] = p
    slug = read_slug(req.get('slug') or '')
    if not text.strip() and req.get('slug'):
        try: text = open(os.path.join(read_dir(slug), 'source.md'), encoding='utf-8').read()
        except Exception: return {'error': 'That reading has no text saved.'}
    if not text.strip(): return {'error': 'No text to read. Paste it, or choose a file.'}
    book = read_parse(text, req.get('title') or ((read_load(slug) or {}).get('title') if req.get('slug') else ''))
    if not book['chapters']: return {'error': 'No words to read in that text.'}
    slug = slug if req.get('slug') else read_slug(book['title']); d = read_dir(slug); os.makedirs(os.path.join(d, 'takes'), exist_ok=True)
    open(os.path.join(d, 'source.md'), 'w', encoding='utf-8').write(text)
    old = read_load(slug) or {}; made = {s['id']: s for c in old.get('chapters') or [] for s in c.get('scenes') or []}
    voice = req.get('voice') or old.get('voice') or 'heart'; speed = float(req.get('speed') or old.get('speed') or 1.0); style = req.get('style') if req.get('style') is not None else old.get('style') or ''





    skipw = req.get('skip') if req.get('skip') is not None else old.get('skip') or ''
    source = req.get('_source') or old.get('source') or ''
    if old.get('title') != book['title'] or old.get('skip', '') != skipw or old.get('source', '') != source:
        read_set(slug, {'voice': voice, 'speed': speed, 'style': style, 'chapters': [], **old, 'slug': slug, 'title': book['title'], 'skip': skipw, 'source': source})


    skip = [w.strip().lower() for w in str(skipw).split(',') if w.strip()]
    cast = read_cast(slug, req.get('cast') if isinstance(req.get('cast'), dict) else None); by = read_voices(book, voice, cast)
    chars = takes = cached = 0; chapters = []
    for c in book['chapters']:
        scenes = []; cv, own = by[c['id']]
        for s in c['scenes']:

            tk = read_scene_takes(book, c, s); keys = [read_key(t, cv, speed, style) for _, t in tk]
            have = sum(os.path.exists(os.path.join(d, 'takes', k + '.wav')) for k in keys); n = sum(len(t) for _, t in tk)
            m = made.get(s['id']) or {}; sig = read_key('|'.join(keys), cv, speed, style)
            fresh = bool(m.get('file')) and m.get('sig') == sig and os.path.exists(os.path.join(d, m['file']))
            scenes.append({'id': s['id'], 'title': s['title'], 'first': s['paras'][0][:90], 'chars': n, 'takes': len(keys), 'cached': have, 'sig': sig,
                           'skip': any(w in (s['title'] or '').lower() or w in (c['title'] or '').lower() for w in skip),
                           'file': m.get('file') if fresh else '', 'seconds': m.get('seconds') if fresh else 0, 'stale': bool(m.get('file')) and not fresh})
            chars += n; takes += len(keys); cached += have

        oc = next((x for x in old.get('chapters') or [] if x.get('id') == c['id']), {}); part = [x for x in scenes if not x['skip']]
        csig = read_key('|'.join(x['sig'] for x in part), cv, speed, style)
        cfresh = bool(oc.get('file')) and oc.get('sig') == csig and os.path.exists(os.path.join(d, oc['file']))
        chapters.append({'id': c['id'], 'title': c['title'], 'voice': cv, 'own': own, 'scenes': scenes, 'sig': csig, 'file': oc.get('file') if cfresh else '', 'seconds': oc.get('seconds') if cfresh else 0})


    if not (read_load(slug) or {}).get('chapters'):
        read_set(slug, {**(read_load(slug) or {}), 'chapters': [{'id': c['id'], 'title': c['title'], 'scenes': [{'id': x['id'], 'title': x['title'], 'first': x['first']} for x in c['scenes']]} for c in chapters]})
    if req.get('open'): READ_OPEN['slug'] = slug
    return {'ok': True, 'slug': slug, 'folder': d, 'title': book['title'], 'voice': voice, 'speed': speed, 'style': style, 'skip': skipw, 'cast': cast, 'chapters': chapters,
            'chars': chars, 'takes': takes, 'cached': cached, 'job': {k: v for k, v in (READ_JOBS.get(slug) or {}).items() if k != 'stop'}}
def _afconvert(args, timeout=600):
    r = subprocess.run(['/usr/bin/afconvert'] + args, capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0: raise RuntimeError('the Mac could not convert that sound: ' + (r.stderr or r.stdout or '').strip()[:200])
def read_voice_wav(text, voice, speed, style, out_path):
    ""
    if voice.startswith('cloud:'):
        data, mime = cloud_speak(voice, text, style)
    else: data, mime = speak_wav(text, voice, speed, 1.0)
    if not data: raise RuntimeError('the voice made no sound for that take')
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        src = os.path.join(td, 'in' + ('.wav' if data[:4] == b'RIFF' else '.aiff' if data[:4] == b'FORM' else '.mp3'))
        open(src, 'wb').write(data); tmp = os.path.join(td, 'out.wav')
        _afconvert(['-f', 'WAVE', '-d', 'LEI16@24000', '-c', '1', src, tmp]); os.replace(tmp, out_path)
def read_join(wavs, gaps, out_m4a):
    ""
    import wave, tempfile
    rate, frames, starts, t = 24000, [], [], 0.0
    for path, gap in zip(wavs, gaps):
        with wave.open(path, 'rb') as w:
            if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (rate, 1, 2): raise RuntimeError('a take is not in the reader\'s shape: ' + os.path.basename(path))
            raw = w.readframes(w.getnframes())
        starts.append(round(t, 2)); frames.append(raw); frames.append(b'\x00\x00' * int(rate * gap)); t += len(raw) / 2 / rate + gap
    with tempfile.TemporaryDirectory() as td:
        tmp = os.path.join(td, 'scene.wav')
        with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(b''.join(frames))



        out_tmp = os.path.join(td, 'scene.m4a'); _afconvert(['-f', 'm4af', '-d', 'aac', '-b', '64000', tmp, out_tmp]); shutil.move(out_tmp, out_m4a)
    return round(t, 1), starts
def read_set(slug, book):
    with _read_lock: open(os.path.join(read_dir(slug), 'book.json'), 'w', encoding='utf-8').write(json.dumps(book, indent=1, ensure_ascii=False))
def read_scene_parts(d, book, c, s, cv, speed, style):
    ""
    tk = read_scene_takes(book, c, s)
    paths = [os.path.join(d, 'takes', read_key(t, cv, speed, style) + '.wav') for _, t in tk]
    gaps = [1.0 if kind == 'title' else 0.55 for kind, _ in tk]; gaps[-1] = 0.8
    return tk, paths, gaps




def read_chapter_files(slug, book, plan, speed, style):
    d = read_dir(slug); made = {}
    for c, pc in zip(book['chapters'], plan['chapters']):
        part = [(s, ps) for s, ps in zip(c['scenes'], pc['scenes']) if not ps['skip']]
        if pc['file'] or not part or any(not ps['file'] for _, ps in part): continue
        paths, gaps = [], []
        for s, _ in part:
            _, p, g = read_scene_parts(d, book, c, s, pc['voice'], speed, style); g[-1] = 1.6; paths += p; gaps += g
        if not all(os.path.exists(p) for p in paths): continue
        gaps[-1] = 0.8; name = f"{c['id']}-{read_slug(c['title'])[:40]}.m4a"
        secs, _ = read_join(paths, gaps, os.path.join(d, name)); made[c['id']] = {'file': name, 'seconds': secs, 'sig': pc['sig']}
    return made
def read_make(req):
    ""

    plan = read_plan({'slug': req.get('slug'), 'voice': req.get('voice'), 'speed': req.get('speed'), 'style': req.get('style'), 'skip': req.get('skip')})
    if plan.get('error'): return plan
    slug, d = plan['slug'], plan['folder']
    if (READ_JOBS.get(slug) or {}).get('state') == 'running': return {'error': 'This reading is already being voiced.'}
    voice, speed, style = plan['voice'], plan['speed'], plan['style']; want = set(req.get('ids') or [])
    whose = {c['id']: c['voice'] for c in plan['chapters']}
    book = read_parse(open(os.path.join(d, 'source.md'), encoding='utf-8').read(), plan['title'])


    out = {x['id'] for pc in plan['chapters'] for x in pc['scenes'] if x['skip']}
    todo = [(c, s) for c in book['chapters'] for s in c['scenes'] if s['id'] in want or ((not want or c['id'] in want) and s['id'] not in out)]
    if not todo: return {'error': 'Nothing chosen to voice.'}
    job = READ_JOBS[slug] = {'state': 'running', 'done': 0, 'total': sum(len(read_scene_takes(book, c, s)) for c, s in todo), 'now': '', 'error': '', 'stop': False, 'started': time.time(), 'made': 0}
    def work():
        try:
            for c, s in todo:

                cv = whose.get(c['id'], voice); tk, wavs, gaps = read_scene_parts(d, book, c, s, cv, speed, style)
                for (kind, text), path in zip(tk, wavs):
                    if job['stop']: job['state'] = 'stopped'; return
                    job['now'] = (s['title'] or c['title']) + ' · ' + text[:60]
                    if not os.path.exists(path): read_voice_wav(text, cv, speed, style, path); job['made'] += 1
                    job['done'] += 1
                name = f"{c['id']}-{read_slug(c['title'])[:30]}--{s['id'][3:]}" + (f"-{read_slug(s['title'])[:30]}" if s['title'] else '') + '.m4a'
                secs, starts = read_join(wavs, gaps, os.path.join(d, name))
                sig = read_key('|'.join(read_key(t, cv, speed, style) for _, t in tk), cv, speed, style)
                read_save(slug, book, {s['id']: {'file': name, 'seconds': secs, 'sig': sig, 'voice': cv, 'starts': starts}}, voice, speed, style)

            job['now'] = 'joining the chapter files'
            after = read_plan({'slug': slug, 'voice': voice, 'speed': speed, 'style': style})
            whole = read_chapter_files(slug, book, after, speed, style)
            if whole: read_save(slug, book, {}, voice, speed, style, whole)
            job['state'] = 'done'; job['now'] = ''
        except Exception as e:
            import traceback; traceback.print_exc(); job['state'] = 'error'; job['error'] = str(e)[:500]
    threading.Thread(target=work, daemon=True).start()
    return {'ok': True, 'slug': slug, 'total': job['total']}
_read_lock = threading.Lock()

def read_save(slug, book, made, voice, speed, style, whole=None):
    ""
    with _read_lock:
        d = read_dir(slug); old = read_load(slug) or {}; was = {s['id']: s for c in old.get('chapters') or [] for s in c.get('scenes') or []}
        wasc = {c['id']: c for c in old.get('chapters') or []}; whole = whole or {}
        chapters = []
        for c in book['chapters']:
            scenes = []
            for s in c['scenes']:
                m = made.get(s['id']) or {k: was.get(s['id'], {}).get(k) for k in ('file', 'seconds', 'sig', 'voice', 'starts')}
                scenes.append({'id': s['id'], 'title': s['title'], 'first': s['paras'][0][:90], **{k: v for k, v in m.items() if v}})


            cf = whole.get(c['id']) or ({} if any(s['id'] in made for s in c['scenes']) else {k: wasc.get(c['id'], {}).get(k) for k in ('file', 'seconds', 'sig')})
            chapters.append({'id': c['id'], 'title': c['title'], **{k: v for k, v in cf.items() if v}, 'scenes': scenes})
        out = {'title': book['title'], 'slug': read_slug(slug), 'voice': voice, 'speed': speed, 'style': style, 'skip': old.get('skip', ''), 'source': old.get('source', ''), 'updated': time.strftime('%Y-%m-%d %H:%M'), 'chapters': chapters}
        open(os.path.join(d, 'book.json'), 'w', encoding='utf-8').write(json.dumps(out, indent=1, ensure_ascii=False))
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(read_page(out))
def read_scene(slug, sid):
    ""
    d = read_dir(slug)
    try: text = open(os.path.join(d, 'source.md'), encoding='utf-8').read()
    except Exception: return {'error': 'That reading has no text saved.'}
    book = read_parse(text, (read_load(slug) or {}).get('title', ''))
    for c in book['chapters']:
        for s in c['scenes']:
            if s['id'] == sid: return {'ok': True, 'id': sid, 'title': s['title'], 'chapter': c['title'], 'chapter_id': c['id'], 'paras': s['paras']}
    return {'error': 'no such scene'}
def read_list():
    out = []
    try: names = sorted(os.listdir(READINGS))
    except Exception: names = []
    for n in names:
        b = read_load(n); d = read_dir(n)
        if not os.path.isdir(d) or n.startswith('.'): continue
        sc = [s for c in (b or {}).get('chapters') or [] for s in c['scenes']]
        out.append({'slug': n, 'folder': d, 'title': (b or {}).get('title') or n, 'voice': (b or {}).get('voice', ''), 'updated': (b or {}).get('updated', ''),
                    'scenes': len(sc), 'voiced': sum(1 for s in sc if s.get('file')), 'seconds': round(sum(s.get('seconds') or 0 for s in sc))})
    return {'readings': out}
def read_page(book):
    ""
    esc = lambda s: str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')
    data = json.dumps({'title': book['title'], 'chapters': [{'id': c['id'], 'title': c['title'], 'file': c.get('file') or '', 'scenes': [{'id': s['id'], 'title': s.get('title') or '', 'first': s.get('first') or '', 'file': s.get('file') or '', 'seconds': s.get('seconds') or 0} for s in c['scenes']]} for c in book['chapters']]}, ensure_ascii=False).replace('</', '<\\/')
    return '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>''' + esc(book['title']) + ''' · read aloud</title>
<style>
:root{color-scheme:light dark;--bg:#faf8f4;--fg:#1c1a17;--dim:#6b655c;--line:#d9d3c7;--hot:#9a5b00;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#141312;--fg:#efeae0;--dim:#a39c8f;--line:#33302b;--hot:#f0a63a;--card:#1c1a18}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:18px/1.5 Georgia,'Iowan Old Style',serif}
main{max-width:46rem;margin:0 auto;padding:1.5rem 1rem 9rem}h1{font-size:1.9rem;line-height:1.2;margin:.2rem 0 1rem}h2{font-size:1.25rem;margin:0}
button{font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:.55rem 1.1rem;min-height:2.9rem;cursor:pointer}
button:hover,button:focus-visible{border-color:var(--hot);color:var(--hot)}button[aria-pressed=true]{background:var(--hot);border-color:var(--hot);color:var(--bg)}
.ch{border-top:1px solid var(--line);padding:1rem 0}.ch-head{display:flex;gap:.8rem;align-items:center;justify-content:space-between;flex-wrap:wrap}
ol{list-style:none;margin:.7rem 0 0;padding:0;display:grid;gap:.45rem}li{display:flex;gap:.7rem;align-items:center}
li span{flex:1;min-width:0}li small,.len{color:var(--dim);font:14px system-ui,sans-serif;white-space:nowrap}li em{color:var(--dim);font-style:italic}
a.dl{font:15px system-ui,sans-serif;color:var(--dim);text-decoration:none;border:1px solid var(--line);border-radius:999px;padding:.5rem .9rem;white-space:nowrap}a.dl:hover,a.dl:focus-visible{color:var(--hot);border-color:var(--hot)}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--line);padding:.7rem 1rem}
.bar div{max-width:46rem;margin:0 auto}.now{font:15px system-ui,sans-serif;color:var(--dim);margin-bottom:.35rem;min-height:1.3em}audio{width:100%}
</style></head><body><main>
<h1>''' + esc(book['title']) + '''</h1>
<p><button type="button" id="all">▶ Play it all</button> <span class="len" id="alllen"></span></p>
<div id="list"></div></main>
<div class="bar"><div><div class="now" id="now" aria-live="polite">Pick a scene, a chapter, or the whole thing.</div><audio id="a" controls preload="none"></audio></div></div>
<script>
const BOOK = ''' + data + ''';
const a = document.getElementById('a'), now = document.getElementById('now'), list = document.getElementById('list');
const mmss = s => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let queue = [], at = -1;
const voiced = c => c.scenes.filter(s => s.file);
function play(items, i) { queue = items; at = i || 0; const s = queue[at]; if (!s) return; a.src = encodeURI(s.file); a.play();
  now.textContent = s.label + (queue.length > 1 ? '  ·  ' + (at + 1) + ' of ' + queue.length : '');
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s.id)); }
a.addEventListener('ended', () => { if (at + 1 < queue.length) play(queue, at + 1); else { now.textContent = 'The end of that part.'; document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', false)); } });
const items = BOOK.chapters.flatMap(c => voiced(c).map((s, i) => ({ id: s.id, file: s.file, label: c.title + (s.title ? ' · ' + s.title : voiced(c).length > 1 ? ' · scene ' + (c.scenes.indexOf(s) + 1) : '') })));
list.innerHTML = BOOK.chapters.map(c => { const v = voiced(c); if (!v.length) return '';
  return '<section class="ch"><div class="ch-head"><h2>' + esc(c.title) + '</h2><span><span class="len">' + mmss(v.reduce((n, s) => n + s.seconds, 0)) + '</span> <button type="button" data-c="' + c.id + '" aria-label="Play the chapter ' + esc(c.title) + '">▶ Chapter</button>' + (c.file ? ' <a class="dl" href="' + encodeURI(c.file) + '" download aria-label="Download the chapter ' + esc(c.title) + ' as one file">⬇ file</a>' : '') + '</span></div>' +
    (c.scenes.length > 1 ? '<ol>' + v.map(s => '<li><button type="button" data-s="' + s.id + '" aria-pressed="false" aria-label="Play ' + esc(s.title || 'scene ' + (c.scenes.indexOf(s) + 1)) + '">▶</button><span>' + (s.title ? esc(s.title) : '<em>' + esc(s.first) + '…</em>') + '</span><small>' + mmss(s.seconds) + '</small></li>').join('') + '</ol>' : '') + '</section>'; }).join('');
document.getElementById('alllen').textContent = items.length ? mmss(BOOK.chapters.reduce((n, c) => n + voiced(c).reduce((m, s) => m + s.seconds, 0), 0)) : 'Nothing is voiced yet.';
document.getElementById('all').onclick = () => play(items, 0);
list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.s) play(items, items.findIndex(x => x.id === b.dataset.s));
  if (b.dataset.c) { const mine = items.filter(x => x.id.startsWith(b.dataset.c)); play(mine, 0); } });
</script></body></html>
'''
def engine_ok():
    try: return http_json(ENGINE + '/health', timeout=2).get('ok', False)
    except Exception: return False





ACT_RE = re.compile(r'\[\s*(adjust)(?:\s*pet)?\s*[:\-—–]\s*([^\]]*)\]', re.I)
ADJ_FILES = {'persona': 'persona.md', 'persona.md': 'persona.md', 'look': 'look.txt', 'look.txt': 'look.txt', 'memory': 'memory.md', 'memory.md': 'memory.md',
             'style': 'style.txt', 'style.txt': 'style.txt', 'universe': 'universe.md', 'universe.md': 'universe.md'}








VISUAL_FILES = ('look.txt', 'style.txt')
def slugify(name): return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')[:32]
def kick_act(line):
    m = ACT_RE.search(line or '')
    if not m: return None
    verb = m.group(1).lower(); parts = [x.strip() for x in m.group(2).split('|')]
    a = {'verb': verb, 'name': parts[0] if parts else '', 'slug': slugify(parts[0] if parts else '')}
    if verb == 'adjust':
        a['file'] = ADJ_FILES.get((parts[1] if len(parts) > 1 else '').lower().strip()); a['text'] = ' | '.join(parts[2:]).strip()


        a['target'] = 'universe' if a['file'] == 'universe.md' else 'self'
        a['mode'] = 'whole'
        if a['file'] == 'memory.md':
            fm = re.match(r'^\s*fix\s*:\s*(.+?)\s*(?:=>|->|→|⇒)\s*(.*)$', a['text'], re.S | re.I)
            if fm: a.update(mode='fix', old=fm.group(1).strip().strip('"“”\''), new=fm.group(2).strip().strip('"“”\''))
            else: a['mode'] = 'append'


            if a['mode'] == 'fix' and a['slug'] and a['old']:
                f = act_path(a)[0]; cur = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
                span = find_words(cur, a['old']) if cur.count(a['old']) != 1 else None
                if isinstance(span, tuple) and cur[span[0]:span[1]] != a['old']: a['kicked'] = a['old']; a['old'] = cur[span[0]:span[1]]
    return a
def act_path(a):
    if a['target'] == 'universe': return lesson_path(a['file']), prev_dir(a['file'])
    return os.path.join(LEO, a['file']), os.path.join(LEO, '_prev')
def lint_act(a, who=None, by_hand=False):
    if not a: return 'that is not one of your lines'
    if a['verb'] != 'adjust': return 'the only line is [adjust: … | persona | look | memory …]'
    if not a['slug']: return 'the line needs your name'
    if not a.get('file'): return 'adjust takes persona, look, style, memory or universe'
    if not a.get('text'): return 'adjust needs the new text after the second |'
    if a['target'] == 'self' and a['slug'] != WHO: return f"there is no one called {a['name']} here — you are {persona_name()}"

    cur = open(act_path(a)[0], encoding='utf-8').read() if os.path.exists(act_path(a)[0]) else ''
    if a['mode'] == 'whole' and _tidy(cur) == _tidy(a['text']): return 'that is already so; nothing to change'
    if a['mode'] == 'append' and _tidy(a['text']) and _tidy(a['text']) in cur: return 'that is already in the memory'
    if a['mode'] == 'fix':
        if not a.get('old'): return 'a fix quotes the old words: fix: the old words => the new words'
        mem = cur; n = mem.count(a['old'])
        if n == 0: return 'those words are not in the memory; quote them exactly'
        if n > 1: return f'those words are in the memory {n} times; quote more of them'
    return None
def label_act(a):
    if a['verb'] == 'adjust':
        what = {'persona.md': 'persona', 'look.txt': 'look', 'style.txt': 'style', 'memory.md': 'memory', 'universe.md': 'universe'}.get(a.get('file'), '?')
        if a['target'] == 'universe': return 'change the universe'
        if a['mode'] == 'append': return f"add to {a['name']}'s memory"
        if a['mode'] == 'fix': return f"correct {a['name']}'s memory"
        return f"change {a['name']}'s {what}"
    return f"{a['verb']} {a['name']}"
def ask_act(a, who=None):
    ""
    if not a or a['verb'] != 'adjust': return ''
    what = {'persona.md': 'persona', 'look.txt': 'look', 'style.txt': 'style', 'memory.md': 'memory'}.get(a.get('file'), '')
    if a['target'] == 'universe': return 'wants to change the universe'
    own = (who or WHO) == a['slug']
    if a['mode'] == 'append': return 'wants to remember something' if own else f"wants to add to {a['name']}'s memory"
    if a['mode'] == 'fix': return 'wants to correct a memory' if own else f"wants to correct {a['name']}'s memory"
    return f"wants a new {what}" if own else f"wants to change {a['name']}'s {what}"
def approved_note(a, who=None):
    ""
    him = him_word(who); own = (who or WHO) == a['slug']
    whose = 'your' if own else f"{a['name']}'s"
    if a['mode'] == 'append': return f"{him} approved: {'you remember' if own else a['name'] + ' remembers'} this now: {a['text']}. It is done; do not ask again."
    if a['mode'] == 'fix' and not a.get('new'): return f"{him} approved: {whose} memory no longer says {a['old']}. It is done; do not ask again."
    if a['mode'] == 'fix': return f"{him} approved: {whose} memory now says {a['new']} instead of {a['old']}. It is done; do not ask again."
    if a['target'] == 'universe': return f"{him} approved the change to the universe. It is done; do not ask again."
    if a['file'] == 'persona.md': return f"{him} approved {whose} new persona. It is done; do not ask again."
    what = {'look.txt': 'look', 'style.txt': 'style'}.get(a['file'], a['file'])
    return f"{him} approved: {whose} {what} is now {_tidy(a['text'])}. It is done; do not ask for it again."
def proposal_rows(line):
    ""
    rows = diary_rows()
    for i in range(len(rows) - 1, -1, -1):
        if rows[i].get('role') == 'assistant' and line in (rows[i].get('text') or ''):
            return rows, rows[i], next((rows[j] for j in range(i - 1, -1, -1) if rows[j].get('role') == 'user'), None)
    return rows, None, None
def act_preview(a):
    if not a or a['verb'] != 'adjust' or not a.get('file'): return None
    if a['mode'] == 'append': return {'kind': 'append', 'line': f"- {time.strftime('%-d %b %Y')}: {a['text']}"}
    if a['mode'] == 'fix': return {'kind': 'fix', 'old': a.get('old', ''), 'new': a.get('new', '')}
    f = act_path(a)[0]
    return {'kind': 'whole', 'new': a['text'], 'current': (open(f, encoding='utf-8').read() if os.path.exists(f) else '')[:6000]}
def do_act(a):
    if a['verb'] == 'adjust':


        f, prev = act_path(a); os.makedirs(prev, exist_ok=True)
        old = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
        if os.path.exists(f): shutil.copy2(f, os.path.join(prev, a['file'] + '.' + time.strftime('%Y%m%d-%H%M%S')))
        if a['mode'] == 'append':
            new = old + ('' if (not old or old.endswith('\n')) else '\n') + act_preview(a)['line'] + '\n'
        elif a['mode'] == 'fix': new = tidy_memory(old.replace(a['old'], a['new'], 1))
        else: new = a['text'].rstrip() + '\n'
        open(f, 'w', encoding='utf-8').write(new)
        return f"{label_act(a)} — done ({len(new)} chars now); the old copy is in _prev"




def persona_name(slug=None, asleep=False):

    fallback = 'Leonardo'

    m = re.search(r'^name:[ \t]*(\S.*)$', read('persona.md', slug=slug), re.M)
    return m.group(1).strip() if m else fallback

if __name__ == '__main__':
    print(f'[hearth] http://127.0.0.1:{PORT} · image engine {"up" if engine_ok() else "DOWN"}', flush=True)
    threading.Thread(target=kokoro_pipe, daemon=True).start()
    tidy_brains(delay=8.0)

    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
