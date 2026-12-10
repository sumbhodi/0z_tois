#!/usr/bin/env python3

"""monaco_mcp.py — Monaco GP's doors as MCP tools, so the Claude chat app can sit beside him in Monaco GP. 1 Dec 2026, his ask:
"make hands for the other two please" (Leonardo already had a connector; Monaco GP and Cubby did not).

COPIED from Tip Tap Type's bridge (0zweb/ttt/mcp/ttt_mcp.py, itself copied from 0z-leo/mcp/leo_mcp.py): one Python file, no dependency,
MCP over stdio. The helpers, the say road's wait, the tool hints and reply/handle/main are ttt_mcp.py's lines, verbatim. What is new is only
which doors it opens, and they are doors the app already has:
  · THE DISK, read-only: his class files in the strip's sandbox (monaco/app.json), jailed there; and port/last-tabs.txt, the 4 hands'
    "I WATCH YOU" (parts/41-four-hands.js): every open tab, the one showing, the cursor line, what is unsaved.
  · THE SAY ROAD, to Squiggy: POST /port?wait=1 {"say":{"to":"squiggy",…}}, the road TTT's bridge uses for Baird. It lands in Squiggy's bar
    in front of him, and Squiggy uses his own beans under his own rules.
  · ONE KNOB, mc_stage (shell/links.js PORT_KNOBS, 1 Nov): a draft lands in Squiggy's box beside the code, never the file; his ＋ is the only
    road in. The same door TTT's ttt_draft opens with bd_stage, its twin. Key-locked: this Mac's port/knob.key, never shipped.
⚠ WHAT IT DOES NOT DO, ON PURPOSE:
  · It never writes his files. The box, and his ＋, is the four-hand rule (the beta page: "your ＋ is the only thing that puts a line in").
  · It never turns mc_edit or any other knob, and never uses the tool road (links.js: the glass box is the house law).
  python3 monaco_mcp.py              stdio MCP server (what an assistant app runs)
  python3 monaco_mcp.py --selftest   list the tools and read the disk, without an assistant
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
# STRIP = os.path.join(HOME, 'Documents/mywei/0zweb/monaco/app.json')   <- 1 Dec first cut, his dev copy only; now the fallback (DEV_STRIP)
DEV_STRIP = os.path.join(HOME, 'Documents/mywei/0zweb/monaco/app.json')
APP_NAMES = ['0z Monaco GP']
PROTOCOLS = ('2025-06-18', '2025-03-26', '2024-11-05')
TEXT_CAP = 60000


# ── where the app is (1 Dec 2026, "make hands generic"): the INSTALLED app's own app.json first, so the bridge follows whatever build is on
#    this Mac (the beta keeps its sandbox under ~/Documents/0z, his dev build under ~/totoII); his dev copy second; then the defaults.
#    Env overrides beat all three (MONACO_PORT · MONACO_SANDBOX · MONACO_APP), for aiming a proof at a seat.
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
APP = os.environ.get('MONACO_APP', APP_FOUND)

def strip_conf():
    try: return json.load(open(STRIP, encoding='utf-8'))
    except Exception: return {}
PORT = 'http://127.0.0.1:' + str(os.environ.get('MONACO_PORT') or strip_conf().get('port') or 8791)
SANDBOX = os.path.expanduser(os.environ.get('MONACO_SANDBOX') or strip_conf().get('sandbox') or '~/totoII/monaco-gp/sandbox')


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
    if app_up(): return [text('Monaco GP is already open.')]
    subprocess.run(['open', '-a', APP], capture_output=True)
    for _ in range(30):
        time.sleep(2)
        if app_up(): return [text('Monaco GP is open and its door answers.')]
    return [text('Monaco GP was asked to open, but its door has not answered after a minute.')]

def say_to(BOT, BOTNAME, msg):
    """ttt_mcp.py t_ask_baird's body, verbatim but for the bot's name: the say road, POST /port?wait=1, lands in the bot's bar where he watches"""
    if not app_up(): raise ToolError('Monaco GP is not open (its door at ' + PORT + ' did not answer). Call monaco_open first.')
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
        return [text(BOTNAME + ' is still working (no answer in 85 s). The reply lands in the bar and in port/reply.json; ask monaco_ask_squiggy again later.')]
    return [text({'reply': ans['reply'], 'from': BOTNAME, 'seen': 'in ' + BOTNAME + "'s bar in Monaco GP, where they can watch it"})]

SKIP = ('port', 'node_modules', '_recycle', '_trash')
def t_hello(a):
    tabs = ''
    try: tabs = open(os.path.join(SANDBOX, 'port', 'last-tabs.txt'), encoding='utf-8').read()[:600]
    except Exception: pass
    return [text({'app_open': app_up(), 'app': APP_WHERE, 'port': PORT, 'sandbox': SANDBOX, 'open_tabs': tabs or '(the app has not written its tabs yet)',
                  'rules': ['Four hands: the human and you work in the same files; nobody types over anybody.',
                            "Your code goes to Squiggy's box (monaco_draft); their ＋ is the only road into a file.",
                            'Read before you suggest: monaco_tabs says what they have open, monaco_read reads it.',
                            'Squiggy is the bot in the margin: ask him in the open (monaco_ask_squiggy), in his bar.'],
                  'how': 'monaco_files → monaco_read · monaco_tabs · monaco_ask_squiggy and monaco_draft need the app open (monaco_open).'})]

def t_files(a):
    root = jail(SANDBOX, a.get('folder') or ''); out = []
    if not os.path.isdir(root): raise ToolError('no folder there: ' + str(a.get('folder')))
    for dp, dn, fn in os.walk(root):
        dn[:] = sorted(d for d in dn if not d.startswith('.') and d not in SKIP)
        for f in sorted(fn):
            if not f.startswith('.'): out.append(os.path.relpath(os.path.join(dp, f), SANDBOX))
            if len(out) >= 400: break
    return [text({'sandbox': SANDBOX, 'files': out, 'how': 'monaco_read {path} reads one.'})]

def t_read(a):
    p = jail(SANDBOX, a.get('path'))
    # (1 Dec, caught before it shipped) the jail alone let a chat read port/knob.key, the very key that guards monaco_draft's door.
    #   The app's own port/ folder (keys, receipts, recorders) is not his work, so the reader refuses it, as monaco_files already skips it.
    if os.path.relpath(p, os.path.realpath(SANDBOX)).split(os.sep)[0] in SKIP: raise ToolError("that is the app's own machinery, not their work: " + str(a.get('path')))
    if not os.path.isfile(p): raise ToolError('no such file: ' + str(a.get('path')) + ' (monaco_files lists them)')
    s = open(p, encoding='utf-8', errors='replace').read(); lines = s.split('\n')
    a0 = max(1, int(a.get('from_line') or 1)); a1 = min(len(lines), int(a.get('to_line') or len(lines)))
    body = '\n'.join(f'{i:5d}  {lines[i - 1]}' for i in range(a0, a1 + 1))
    if len(body) > TEXT_CAP: body = body[:TEXT_CAP] + f'\n… cut at {TEXT_CAP} characters: ask again with from_line'
    return [text(f'{os.path.relpath(p, SANDBOX)} · lines {a0}–{a1} of {len(lines)}\n\n{body}')]

def t_tabs(a):
    try: return [text(open(os.path.join(SANDBOX, 'port', 'last-tabs.txt'), encoding='utf-8').read())]
    except Exception: raise ToolError('no port/last-tabs.txt yet: the app writes it on every tab change (41-four-hands.js). Open Monaco GP and a file.')

def t_ask_squiggy(a):
    msg = str(a.get('text') or '').strip()
    if not msg: raise ToolError('text: what to say to Squiggy')
    return say_to('squiggy', 'Squiggy', msg)

KNOB = os.path.join(SANDBOX, 'port', 'knob.key')
def t_draft(a):
    """ttt_mcp.py t_draft, the knob mc_stage in place of bd_stage (links.js PORT_KNOBS has both); file · text · note · find are mc_stage's own"""
    body = str(a.get('text') or ''); f = str(a.get('file') or '')
    if not body.strip() or not f: raise ToolError('file and text: which file the draft is for, and the code')
    if not app_up(): raise ToolError('Monaco GP is not open (its door at ' + PORT + ' did not answer). Call monaco_open first.')
    try: key = open(KNOB, encoding='utf-8').read().strip()
    except Exception: key = ''
    if not key: raise ToolError('no knob key on this Mac (' + KNOB + '), so the draft door is locked. It is made by hand, once, on their word.')
    call = {'tool': 'mc_stage', 'key': key, 'file': f, 'text': body, 'note': str(a.get('note') or '')[:120]}
    if a.get('find'): call['find'] = str(a['find'])
    t0 = time.time() * 1000
    req = urllib.request.Request(PORT + '/port', data=json.dumps(call).encode(), headers={'content-type': 'application/json'}, method='POST')
    try: urllib.request.urlopen(req, timeout=10).read()
    except urllib.error.HTTPError: pass
    except Exception as e: raise ToolError(f'the door did not answer: {e}')
    for _ in range(20):
        time.sleep(0.5)
        rec = rj(os.path.join(SANDBOX, 'port', 'receipt.json'))
        if rec.get('tool') == 'mc_stage' and (rec.get('at') or 0) >= t0 - 2000:
            res = str(rec.get('result') or '')
            if res.startswith('LOCKED'): raise ToolError('the app refused the key: ' + res)
            return [text({'staged': res, 'seen': "in Squiggy's box beside the editor. Nothing is in their file until they press ＋."})]
    raise ToolError('no receipt from the app in 10 s (port/receipt.json).')

S = lambda **props: {'type': 'object', 'properties': props}
def STR(d, **k): return {'type': 'string', 'description': d, **k}
def INT(d): return {'type': 'integer', 'description': d}

TOOLS = [
    ('monaco_hello', "Start here. Monaco GP is their code editor, and four hands work in it. Says whether the app is open, what they have open, and the rules.", S(), t_hello),
    ('monaco_open', 'Open Monaco GP (needed for monaco_ask_squiggy and monaco_draft).', S(), t_open),
    ('monaco_files', "The files in their Monaco GP sandbox (their class work). Read-only. Works with the app closed.", S(folder=STR('a folder inside the sandbox, or blank for all')), t_files),
    ('monaco_read', 'Read one file, with line numbers. Read-only. Path is as monaco_files prints it.',
     {**S(path=STR('e.g. MyClass/Lab9/src/Main.java'), from_line=INT('first line, default 1'), to_line=INT('last line, default the end')), 'required': ['path']}, t_read),
    ('monaco_tabs', "What they have open right now: every tab, the one showing, their cursor line, what isn't saved (the four hands' 'I watch you').", S(), t_tabs),
    ('monaco_ask_squiggy', "Talk to Squiggy, the bot in the margin, in the open: it lands in Squiggy's bar where they watch, and Squiggy uses his own tools under his own rules.",
     {**S(text=STR('what to say to Squiggy')), 'required': ['text']}, t_ask_squiggy),
    ('monaco_draft', "Propose code as a DRAFT: it lands in Squiggy's box beside the editor, never in the file. Nothing reaches their file until they press ＋. Needs the app open.",
     {**S(file=STR('the file it is for, as monaco_files prints it'), text=STR('the code'), note=STR('one line they see on the draft'), find=STR('optional: the exact lines it replaces')), 'required': ['file', 'text']}, t_draft),
]
BY_NAME = {t[0]: t for t in TOOLS}
# name: (title, readOnly, destructive, idempotent) — ttt_mcp.py's ANNOTATE, the same reasoning: drafts only stage, the bot's own tools are his
ANNOTATE = {
    'monaco_hello':       ('Monaco GP: start here',               True,  False, True),
    'monaco_open':        ('Open Monaco GP',                      False, False, True),
    'monaco_files':       ('His files',                           True,  False, True),
    'monaco_read':        ('Read one file',                       True,  False, True),
    'monaco_tabs':        ('What they have open',                   True,  False, True),
    'monaco_ask_squiggy': ('Talk to Squiggy, in his bar',         False, True,  False),
    'monaco_draft':       ("Propose code (their ＋ keeps it)",      False, False, False),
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
        return reply(mid, {'protocolVersion': v, 'capabilities': {'tools': {}}, 'serverInfo': {'name': 'monaco', 'version': '0.1.0'},
                           # 5 Nov, kept: "…the human is the author. … never write his line or present invented prose as his. …"
                           # 7 Nov 2026: the four-hand rule (t_hello has the source). Drafts are allowed and marked; his edit wins.
                           'instructions': "Monaco GP is the human's code editor on this Mac, and four hands work in it: the human and you. Start with monaco_hello. Read their files (monaco_files, monaco_read) and what he has open (monaco_tabs). Talk to Squiggy, the bot in the margin, with monaco_ask_squiggy, in his bar where he watches. To propose code, monaco_draft lands it in Squiggy's box beside the editor; nothing reaches his file until he presses ＋. Never present a draft as his work."})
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
        print('tools:', ', '.join(BY_NAME)); print('sandbox:', SANDBOX, 'exists' if os.path.isdir(SANDBOX) else 'MISSING'); print('app open:', app_up(), PORT)
        print(t_hello({})[0]['text'][:700]); print(t_files({})[0]['text'][:500]); return
    for line in sys.stdin:
        line = line.strip()
        if not line: continue
        try: m = json.loads(line)
        except Exception: reply(None, error={'code': -32700, 'message': 'parse error'}); continue
        try: handle(m)
        except Exception as e: reply(m.get('id'), error={'code': -32603, 'message': str(e)})

if __name__ == '__main__':
    main()
