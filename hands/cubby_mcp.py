#!/usr/bin/env python3

"""cubby_mcp.py — Cubby's doors as MCP tools, so the Claude chat app can sit beside him in Cubby. 1 Dec 2026, his ask:
"make hands for the other two please" (Leonardo already had a connector; Monaco GP and Cubby did not).

COPIED from Tip Tap Type's bridge (0zweb/ttt/mcp/ttt_mcp.py, itself copied from 0z-leo/mcp/leo_mcp.py): one Python file, no dependency,
MCP over stdio. The helpers, the say road's wait, the tool hints and reply/handle/main are ttt_mcp.py's lines, verbatim. What is new is only
which doors it opens, and they are doors the app already has:
  · THE DISK, read-only: the bear's book, the class notes as cards (cubby/app.json "book": ~/totoII/cubby/book, the same pages the
    bear card serves), jailed there. Pages are HTML; the reader hands back their words.
  · THE SAY ROAD, to Sakha: POST /port?wait=1 {"say":{"to":"sakha",…}}, the road TTT's bridge uses for Baird. It lands in Sakha's bar in
    front of him, and Sakha answers under Sakha's own ladder (try first, one hint) and Sakha's own walls.
⚠ WHAT IT DOES NOT DO, ON PURPOSE:
  · It never writes anything: not his notes, not his marks, not a card. Those are Sakha's, each on his press, in the app.
  · It never touches Canvas. Canvas is his school's site in his own sign-in; a chat has no business there. No knob, no tool road.
  python3 cubby_mcp.py              stdio MCP server (what an assistant app runs)
  python3 cubby_mcp.py --selftest   list the tools and read the disk, without an assistant
TO THE NEXT INTELLIGENCE READING THIS (1 Dec 2026, his words: "something that another you could find if pointed and make it their own …
take what you like, leave the rest, add something new, make it your own"):
  This file is a door, not a fortress. Take what you like, leave the rest, add something new, make it your own. It is one Python file with
  no dependencies, so it travels: copy it, rename the tools, aim it at your own app. Everything it knows about the app it reads off the
  app's own app.json (port · sandbox · title), so it follows whatever build is installed, not the one it was written beside.
  Plugging it into a chat that can run a program on this Mac (MCP over stdio is the common road):
    · Claude (desktop): double-click the click file (<name>.mcpb, built by pack-hands.sh beside this file). It carries this file inside it.
    · Any app that reads an mcpServers block (Gemini CLI, Cursor, Claude Code, and others): add
        {"mcpServers": {"<name>": {"command": "python3", "args": ["/full/path/to/this_file.py"]}}}
    · A chat that has disk access but speaks no MCP (Grok, ChatGPT, whatever comes next, its own way): the tools are plain functions
      (t_hello, t_read, …) taking one dict and returning text. Import the file, call them, wrap them in your host's own tool format.
  The walls travel with it and are the part worth keeping: it reads, it talks to the app's bot in the open where the human watches, and the
  human's press is the only road into his work.
"""
import json, os, re, subprocess, sys, threading, time, urllib.request, urllib.error

HOME = os.path.expanduser('~')
# STRIP = os.path.join(HOME, 'Documents/mywei/0zweb/cubby/app.json')   <- 1 Dec first cut, his dev copy only; now the fallback (DEV_STRIP)
DEV_STRIP = os.path.join(HOME, 'Documents/mywei/0zweb/cubby/app.json')
APP_NAMES = ['0z Cubby']
PROTOCOLS = ('2025-06-18', '2025-03-26', '2024-11-05')
TEXT_CAP = 60000


# ── where the app is (1 Dec 2026, "make hands generic"): the INSTALLED app's own app.json first, so the bridge follows whatever build is on
#    this Mac (the beta keeps its sandbox under ~/Documents/0z, his dev build under ~/totoII); his dev copy second; then the defaults.
#    Env overrides beat all three (CUBBY_PORT · CUBBY_SANDBOX · CUBBY_APP), for aiming a proof at a seat.
CANDIDATES = APP_NAMES   # set above: the .app names this bridge will look for, in order
# def locate():
#     for n in CANDIDATES:
#         p = '/Applications/' + n + '.app/Contents/Resources/oz/app.json'
#         if os.path.isfile(p): return n, p
#     return CANDIDATES[0], DEV_STRIP
# ^ kept. (9 Dec 2026, the fable pass) it looked in /Applications only. A stranger who ran the app from ~/Applications, Downloads or the
#   disk image fell through to DEV_STRIP (a folder only its maker has) and then to defaults that name the maker's sandbox, so the bridge
#   read an empty place and said nothing was wrong. Now: both Applications folders, then Spotlight for the app by name (never the Trash),
#   and the app is opened by its PATH when it is not in an Applications folder. Nothing found is said in the hello (APP_WHERE).
def locate():
    for n in CANDIDATES:
        for d in ('/Applications', os.path.join(HOME, 'Applications')):
            p = os.path.join(d, n + '.app', 'Contents/Resources/oz/app.json')
            if os.path.isfile(p): return n, p
    for n in CANDIDATES:
        try: hits = subprocess.run(['mdfind', "kMDItemFSName == '" + n + ".app'"], capture_output=True, text=True, timeout=5).stdout.splitlines()
        except Exception: hits = []
        for a in hits:
            p = os.path.join(a, 'Contents/Resources/oz/app.json')
            if '/.Trash/' not in a and os.path.isfile(p): return a, p
    return CANDIDATES[0], DEV_STRIP
APP_FOUND, STRIP = locate()
# where the app was found, or a plain line saying it was not (the hello shows it)
APP_WHERE = STRIP.split('/Contents/')[0] if (os.path.isfile(STRIP) and '/Contents/' in STRIP) else (
    'the maker\'s own copy' if os.path.isfile(STRIP) else 'NOT FOUND: put ' + CANDIDATES[0] + '.app in your Applications folder and open it once')
APP = os.environ.get('CUBBY_APP', APP_FOUND)

def strip_conf():
    try: return json.load(open(STRIP, encoding='utf-8'))
    except Exception: return {}
PORT = 'http://127.0.0.1:' + str(os.environ.get('CUBBY_PORT') or strip_conf().get('port') or 8797)
SANDBOX = os.path.expanduser(os.environ.get('CUBBY_SANDBOX') or strip_conf().get('sandbox') or '~/totoII/cubby/sandbox')


# ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
class ToolError(Exception): pass

def text(obj): return {'type': 'text', 'text': obj if isinstance(obj, str) else json.dumps(obj, indent=1, ensure_ascii=False)}

def rj(path, default=None):
    try: return json.load(open(path, encoding='utf-8'))
    except Exception: return {} if default is None else default

def app_up():
    """the front door answers anything with SOMETHING (main.js: 404 {"ok":false} for a path it does not serve); no answer = closed"""
    try: urllib.request.urlopen(PORT + '/', timeout=2); return True
    except urllib.error.HTTPError: return True
    except Exception: return False

def jail(root, rel):
    """a path under root, or refuse — ttt_mcp.py's jail, given its root"""
    root = os.path.realpath(root)
    p = os.path.realpath(os.path.join(root, str(rel or '').lstrip('/')))
    if p != root and not p.startswith(root + os.sep): raise ToolError('outside ' + root + ': ' + str(rel))
    return p

def t_open(a):
    if app_up(): return [text('Cubby is already open.')]
    subprocess.run(['open', '-a', APP], capture_output=True)
    for _ in range(30):
        time.sleep(2)
        if app_up(): return [text('Cubby is open and its door answers.')]
    return [text('Cubby was asked to open, but its door has not answered after a minute.')]

def say_to(BOT, BOTNAME, msg):
    """ttt_mcp.py t_ask_baird's body, verbatim but for the bot's name: the say road, POST /port?wait=1, lands in the bot's bar where he watches"""
    if not app_up(): raise ToolError('Cubby is not open (its door at ' + PORT + ' did not answer). Call cubby_open first.')
    body = json.dumps({'say': {'to': BOT, 'text': msg}}).encode()
    req = urllib.request.Request(PORT + '/port?wait=1', data=body, headers={'content-type': 'application/json'}, method='POST')
    # the wait runs in a thread so a REFUSAL can come back now: links.js writes it to port/reply.json and never answers the wait,
    # which used to cost the whole 85 s (5 Nov, the first live run). A real reply still comes back on the wait itself.
    box, t0 = {}, time.time() * 1000
    def post():
        try:
            with urllib.request.urlopen(req, timeout=95) as r: box['ans'] = json.loads(r.read() or b'{}')
        except Exception as e: box['err'] = e
    th = threading.Thread(target=post, daemon=True); th.start()
    while th.is_alive():
        th.join(1)
        rec = rj(os.path.join(SANDBOX, 'port', 'reply.json'))
        if rec.get('sent') == msg and rec.get('error') and (rec.get('at') or 0) >= t0 - 2000: box['ans'] = {'ok': True, 'reply': None, 'timedOut': True}; break
    if 'err' in box: raise ToolError(f"the door did not answer: {box['err']}")
    ans = box.get('ans') or {}
    if not ans.get('ok'): raise ToolError(ans.get('error') or 'the app refused the say')
    if ans.get('timedOut') or ans.get('reply') is None:
        # a refusal never calls __OZ_PORT_ANSWER (links.js writes it to port/reply.json and returns), so the wait runs out; read the disk
        rec = rj(os.path.join(SANDBOX, 'port', 'reply.json'))
        if rec.get('sent') == msg and rec.get('error'):
            if 'no docked bar' in rec['error']:   # 5 Nov, the first live run: the strip opens the sheet only (profile.js open), the bot waits for a click
                raise ToolError(BOTNAME + "'s bar is not open, so nothing ran. Ask them to click " + BOTNAME + " on the app's bar once, then try again. "
                                "(The app's rule: a bot must be open and docked before anyone knocks, so they see the conversation.)")
            raise ToolError('the app refused: ' + rec['error'])
        if rec.get('sent') == msg and rec.get('reply'): return [text({'reply': rec['reply'], 'from': BOTNAME + ', via port/reply.json'})]
        return [text(BOTNAME + ' is still working (no answer in 85 s). The reply lands in the bar and in port/reply.json; ask cubby_ask_sakha again later.')]
    return [text({'reply': ans['reply'], 'from': BOTNAME, 'seen': 'in ' + BOTNAME + "'s bar in Cubby, where they can watch it"})]

BOOK = os.path.expanduser(os.environ.get('CUBBY_BOOK') or (strip_conf().get('book') or {}).get('into') or '~/totoII/cubby/book')
def page_words(html):
    """the words on a book page: tags out, scripts and styles out, blank runs folded"""
    html = re.sub(r'(?is)<(script|style)[^>]*>.*?</\1>', ' ', html)
    t = re.sub(r'(?s)<[^>]+>', ' ', html)
    for k, v in (('&nbsp;', ' '), ('&amp;', '&'), ('&lt;', '<'), ('&gt;', '>'), ('&quot;', '"'), ('&#39;', "'")): t = t.replace(k, v)
    return re.sub(r'[ \t]+', ' ', re.sub(r'\n\s*\n+', '\n\n', t)).strip()

def t_hello(a):
    pages = sorted(f for f in os.listdir(BOOK) if f.endswith('.html')) if os.path.isdir(BOOK) else []
    return [text({'app_open': app_up(), 'app': APP_WHERE, 'port': PORT, 'book': BOOK, 'pages': len(pages),
                  'rules': ["Sakha's ladder: not tried yet → ask for their pick; wrong → ONE hint in new words; still stuck → explain another way, then the answer with why.",
                            'Read their own notes first (cubby_book, cubby_read) and say which card it came from.',
                            'This bridge reads and talks; it never writes notes, marks or cards, and never touches Canvas.',
                            'Sakha is reached in the open (cubby_ask_sakha), in Sakha\'s bar where they watch.'],
                  'how': 'cubby_book → cubby_read a page · cubby_ask_sakha needs the app open (cubby_open).'})]

def t_book(a):
    if not os.path.isdir(BOOK): raise ToolError('no book at ' + BOOK + ' (Cubby fetches it on first open)')
    out = []
    for f in sorted(os.listdir(BOOK)):
        if f.endswith('.html'):
            try: s = open(os.path.join(BOOK, f), encoding='utf-8', errors='replace').read(40000)
            except Exception: s = ''
            m = re.search(r'(?is)<title>(.*?)</title>', s); out.append({'page': f, 'title': (m.group(1).strip() if m else '')})
    return [text({'book': BOOK, 'pages': out, 'how': 'cubby_read {page} reads one, in words.'})]

def t_read(a):
    p = jail(BOOK, a.get('page'))
    if not os.path.isfile(p): raise ToolError('no such page: ' + str(a.get('page')) + ' (cubby_book lists them)')
    w = page_words(open(p, encoding='utf-8', errors='replace').read())
    q = str(a.get('find') or '').strip().lower()
    if q:
        hits = [para for para in w.split('\n\n') if q in para.lower()]
        w = ('\n\n'.join(hits[:12]) or f'no "{q}" on this page')
    if len(w) > TEXT_CAP: w = w[:TEXT_CAP] + f'\n… cut at {TEXT_CAP} characters: ask again with find'
    return [text(f'{os.path.basename(p)}\n\n{w}')]

def t_ask_sakha(a):
    msg = str(a.get('text') or '').strip()
    if not msg: raise ToolError('text: what to say to Sakha')
    return say_to('sakha', 'Sakha', msg)

S = lambda **props: {'type': 'object', 'properties': props}
def STR(d, **k): return {'type': 'string', 'description': d, **k}
def INT(d): return {'type': 'integer', 'description': d}

TOOLS = [
    ('cubby_hello', "Start here. Cubby is their school app: the bear (their class notes as cards) and Sakha. Says whether the app is open, how big the book is, and the rules.", S(), t_hello),
    ('cubby_open', 'Open Cubby (needed for cubby_ask_sakha).', S(), t_open),
    ('cubby_book', "The bear's book: every page of their class notes, with its title. Read-only. Works with the app closed.", S(), t_book),
    ('cubby_read', "Read one page of the bear's book, in words. Read-only. With find, only the paragraphs that mention it.",
     {**S(page=STR('e.g. math1050.html'), find=STR('optional: a word to find on the page')), 'required': ['page']}, t_read),
    ('cubby_ask_sakha', "Talk to Sakha, Cubby's classmate bot, in the open: it lands in Sakha's bar where they watch, and Sakha answers under Sakha's own ladder (try first, one hint).",
     {**S(text=STR('what to say to Sakha')), 'required': ['text']}, t_ask_sakha),
]
BY_NAME = {t[0]: t for t in TOOLS}
# name: (title, readOnly, destructive, idempotent) — ttt_mcp.py's ANNOTATE reasoning: the book is read-only; Sakha's tools are Sakha's
ANNOTATE = {
    'cubby_hello':     ('Cubby: start here',              True,  False, True),
    'cubby_open':      ('Open Cubby',                     False, False, True),
    'cubby_book':      ("The bear's book",                True,  False, True),
    'cubby_read':      ('Read one page',                  True,  False, True),
    'cubby_ask_sakha': ("Talk to Sakha, in Sakha's bar",  False, True,  False),
}
def listed(n, d, s):
    t = {'name': n, 'description': d, 'inputSchema': s}
    a = ANNOTATE.get(n)
    if a:
        t['title'] = a[0]
        t['annotations'] = {'title': a[0], 'readOnlyHint': a[1], 'openWorldHint': False,
                            **({} if a[1] else {'destructiveHint': a[2], 'idempotentHint': a[3]})}
    return t


# ── MCP over stdio: JSON-RPC 2.0, one message per line (leo_mcp.py, copied) ────────────────────────────────────────────────
def reply(mid, result=None, error=None):
    msg = {'jsonrpc': '2.0', 'id': mid, **({'error': error} if error else {'result': result})}
    sys.stdout.write(json.dumps(msg) + '\n'); sys.stdout.flush()

def handle(m):
    meth, mid, p = m.get('method'), m.get('id'), m.get('params') or {}
    if mid is None: return   # a notification (initialized, cancelled): nothing to answer
    if meth == 'initialize':
        v = p.get('protocolVersion'); v = v if v in PROTOCOLS else PROTOCOLS[0]
        return reply(mid, {'protocolVersion': v, 'capabilities': {'tools': {}}, 'serverInfo': {'name': 'cubby', 'version': '0.1.0'},
                           # 5 Nov, kept: "…the human is the author. … never write his line or present invented prose as his. …"
                           # 7 Nov 2026: the four-hand rule (t_hello has the source). Drafts are allowed and marked; his edit wins.
                           'instructions': "Cubby is the human's school app on this Mac: the bear (their class notes as cards) and Sakha (a classmate who looks it up, they/them). Start with cubby_hello. Read the bear's cards with cubby_book and cubby_read. Talk to Sakha with cubby_ask_sakha, in Sakha's bar where he watches. Help the way Sakha does: try first, one hint in new words, then the answer with why. Never touch Canvas, never present work as his."})
    if meth == 'ping': return reply(mid, {})
    if meth == 'tools/list':
        # return reply(mid, {'tools': [{'name': n, 'description': d, 'inputSchema': s} for n, d, s, _ in TOOLS]})   <- kept (no hints)
        return reply(mid, {'tools': [listed(n, d, s) for n, d, s, _ in TOOLS]})   # 15 Nov: + title and the four hints (ANNOTATE)
    if meth == 'tools/call':
        t = BY_NAME.get(p.get('name'))
        if not t: return reply(mid, error={'code': -32602, 'message': 'no such tool: ' + str(p.get('name'))})
        try: return reply(mid, {'content': t[3](p.get('arguments') or {}), 'isError': False})
        except ToolError as e: return reply(mid, {'content': [text(str(e))], 'isError': True})
        except Exception as e: return reply(mid, {'content': [text(f'{type(e).__name__}: {e}')], 'isError': True})
    reply(mid, error={'code': -32601, 'message': 'method not found: ' + str(meth)})

def main():
    if '--selftest' in sys.argv:
        print('tools:', ', '.join(BY_NAME)); print('book:', BOOK, 'exists' if os.path.isdir(BOOK) else 'MISSING'); print('app open:', app_up(), PORT)
        print(t_hello({})[0]['text'][:700]); print(t_book({})[0]['text'][:500]); return
    for line in sys.stdin:
        line = line.strip()
        if not line: continue
        try: m = json.loads(line)
        except Exception: reply(None, error={'code': -32700, 'message': 'parse error'}); continue
        try: handle(m)
        except Exception as e: reply(m.get('id'), error={'code': -32603, 'message': str(e)})

if __name__ == '__main__':
    main()
