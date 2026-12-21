#!/usr/bin/env python3
"""KCC Teacher Pro — release script (run by Claude when making an update; the teacher never needs to run it).

What it does, in this order:
  1. CHECKS the app files (stops with a clear message if anything is wrong):
       • the module list in index.html (KCCAPP.want) matches the <script> tags, in the same order
       • every kcc-<name>.js exists and ends with KCCAPP.mods.push("<name>")
       • every app file is in sw.js FILES (so it works offline), and every file in FILES exists
       • every ?v= in index.html is the same version; every .js file passes `node --check` (when Node is there)
       • the security policy (CSP) in index.html and student.html lists the right hash of every inline <script>
         (the version bump changes the KCCAPP script, so the hashes are rewritten automatically on every release)
  2. BUMPS the version (v54 → v55, or --to v60) in index.html (KCCAPP.v and every ?v=) and sw.js (VERSION).
     A module's header line “Version vNN.” is changed only in files that really changed, so the header
     always tells when that file last changed.
  3. TESTS (always, unless --no-test; needs Python Playwright): opens the app in a headless browser, checks that every
     module loads with no errors, runs the logic tests in tools/tests.js inside the loaded app (fees, Aadhaar, maths,
     bulk add, PDF import, backup safety check, two-phone merge), then hides one module and checks that the
     “app could not start” screen names it. Any failure stops the release.
  4. LISTS the files to upload: it compares every file with tools/release-manifest.json (saved at the last
     release) and prints only the changed ones, then saves the new manifest.

Use:
  python3 tools/release.py                 check + bump to the next version + list changed files
  python3 tools/release.py --to v60        bump to a chosen version
  python3 tools/release.py --check         only check and test, change nothing
  python3 tools/release.py --no-test       skip the browser test and logic tests (not recommended)
  python3 tools/release.py --fix-csp       rewrite the security hashes now (after editing an inline <script>)
  python3 tools/release.py --baseline      record the current files as “already uploaded” (no bump)
  python3 tools/release.py --zip OUT.zip   also put the changed files in a zip
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'tools', 'release-manifest.json')
SKIP = {'tools'}                      # folders that are not part of the app
APP_EXT = ('.html', '.js', '.css', '.webmanifest', '.png', '.json', '.svg', '.ico')

def rd(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(s)
def ex(p): return os.path.exists(os.path.join(ROOT, p))
def sha(p): return hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()

def app_files():
    out = []
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if d not in SKIP and not d.startswith('.')]
        for f in fn:
            rel = os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/')
            if rel.endswith(APP_EXT) and not f.startswith('.'): out.append(rel)
    return sorted(out)

CSP_FILES = ['index.html', 'student.html']
def inline_hashes(html):
    import base64
    return ["'sha256-" + base64.b64encode(hashlib.sha256(m.encode('utf-8')).digest()).decode() + "'" for m in re.findall(r'<script>(.*?)</script>', html, re.S)]
def csp_fix(f, write=True):
    # the security policy lists a hash of every inline <script>; any change to one (even the version number) needs new hashes
    s = rd(f); m = re.search(r'(<meta http-equiv="Content-Security-Policy" content="script-src \'self\' )((?:\'sha256-[^\']+\'|HASHES)\s*)*', s)
    if not m: return f'{f}: Content-Security-Policy meta tag not found'
    new = m.group(1) + ' '.join(inline_hashes(s)) + ' '
    if s[m.start():m.end()] == new: return None
    if write: wr(f, s[:m.start()] + new + s[m.end():]); return None
    return f'{f}: security policy hashes are out of date (run tools/release.py, it fixes them)'

def check():
    err, warn = [], []
    idx = rd('index.html')
    m = re.search(r'KCCAPP\s*=\s*\{v:"(v\d+)",\s*mods:\[\],\s*want:\[([^\]]*)\]', idx)
    if not m: return ['index.html: KCCAPP = {v:"vNN", mods:[], want:[…]} not found'], warn, None
    ver, want = m.group(1), re.findall(r'"([a-z0-9]+)"', m.group(2))
    tags = re.findall(r'<script src="kcc-([a-z0-9]+)\.js\?v=(v\d+)"></script>', idx)
    if [t[0] for t in tags] != want: err.append(f'index.html: script tags {[t[0] for t in tags]} ≠ want list {want} (same names, same order needed)')
    vers = set(re.findall(r'\?v=(v\d+)', idx))
    if vers != {ver}: err.append(f'index.html: mixed ?v= versions {sorted(vers)} (KCCAPP.v is {ver})')
    sw = rd('sw.js')
    sm = re.search(r"const FILES = \[([^\]]*)\]", sw)
    files = [f[2:] if f.startswith('./') else f for f in re.findall(r'"([^"]+)"', sm.group(1))] if sm else []
    if not sm: err.append('sw.js: FILES list not found')
    if not re.search(r"VERSION = 'test-maker-(v\d+)'", sw): err.append("sw.js: VERSION = 'test-maker-vNN' not found")
    for n in want:
        f = f'kcc-{n}.js'
        if not ex(f): err.append(f'{f} is in the want list but the file is missing'); continue
        if f'KCCAPP.mods.push("{n}")' not in rd(f): err.append(f'{f}: does not end with KCCAPP.mods.push("{n}") — the start check would call it broken')
        if f not in files: err.append(f'sw.js FILES is missing {f} (it would not work offline)')
    for f in ['index.html', 'kcc.css', 'student.html', 'manifest.webmanifest']:
        if ex(f) and f not in files: err.append(f'sw.js FILES is missing {f}')
    icons = [f for f in files if f and not ex(f) and f.endswith('.png')]
    if icons: warn.append(f'{len(icons)} icon file(s) not here ({", ".join(icons)}) — fine, the icons stay on GitHub')
    for f in files:
        if f and not ex(f) and not f.endswith('.png'): err.append(f'sw.js FILES lists {f} but it is not here')
    loose = [f for f in os.listdir(ROOT) if re.fullmatch(r'kcc-[a-z0-9]+\.js', f) and f[4:-3] not in want]
    if loose: warn.append(f'not loaded by index.html (old or forgotten?): {", ".join(sorted(loose))}')
    for f in CSP_FILES:
        if ex(f):
            e = csp_fix(f, write=False)
            if e: err.append(e)
    if shutil.which('node'):
        for f in sorted(x for x in os.listdir(ROOT) if x.endswith('.js')):
            r = subprocess.run(['node', '--check', os.path.join(ROOT, f)], capture_output=True, text=True)
            if r.returncode: err.append(f'{f}: JavaScript error\n      ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    else: warn.append('Node not found: JavaScript syntax not checked')
    return err, warn, {'ver': ver, 'want': want}

def load_manifest():
    try: return json.load(open(MANIFEST, encoding='utf-8'))
    except Exception: return None

def changed_files(man):
    old = (man or {}).get('files', {})
    return [f for f in app_files() if old.get(f) != sha(f)]

def bump(old, new, changed):
    _bump(old, new, changed)
    for f in CSP_FILES:
        if ex(f): csp_fix(f)

def _bump(old, new, changed):
    idx = rd('index.html').replace(f'?v={old}', f'?v={new}').replace(f'KCCAPP = {{v:"{old}"', f'KCCAPP = {{v:"{new}"')
    wr('index.html', idx)
    sw = re.sub(r"VERSION = 'test-maker-v\d+'", f"VERSION = 'test-maker-{new}'", rd('sw.js')); wr('sw.js', sw)
    if ex('student.html'):
        s = rd('student.html'); s2 = s.replace(f'?v={old}', f'?v={new}')
        if s2 != s: wr('student.html', s2)
    for f in changed:
        if re.fullmatch(r'kcc-[a-z0-9]+\.js', f):
            s = rd(f); s2 = re.sub(r'Version v\d+\.', f'Version {new}.', s, count=1)
            if s2 != s: wr(f, s2)

def browser_test(want):
    try: from playwright.sync_api import sync_playwright
    except ImportError: return ['--test needs Python Playwright (pip install playwright; playwright install chromium)']
    import http.server, threading, functools, socket
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url, out = f'http://127.0.0.1:{port}/index.html', []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.environ.get('KCC_CHROME') or None)   # KCC_CHROME: optional path to a Chromium when Playwright's own is not installed
            ctx = b.new_context(service_workers='block', viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(url); pg.wait_for_timeout(3000)
            mods = pg.evaluate('() => window.KCCAPP && KCCAPP.mods')
            miss = [n for n in want if n not in (mods or [])]
            if miss: out.append(f'browser: these modules did not load: {miss}')
            if errs: out.append('browser: page errors: ' + ' | '.join(errs[:5]))
            # the app's own logic tests (tools/tests.js), run inside the loaded app
            tf = os.path.join(ROOT, 'tools', 'tests.js')
            if os.path.exists(tf):
                res = pg.evaluate(open(tf, encoding='utf-8').read())
                bad = [r for r in res if not r['ok']]
                print(f'✓ {len(res) - len(bad)} of {len(res)} logic tests passed' if not bad else f'❌ {len(bad)} of {len(res)} logic tests failed')
                for r in bad: out.append(f'test “{r["name"]}”: {r["err"]}')
            ctx.close()
            # hide one module → the start screen must name it
            probe = want[len(want) // 2]
            ctx = b.new_context(service_workers='block'); pg = ctx.new_page()
            pg.route(f'**/kcc-{probe}.js*', lambda r: r.abort()); pg.goto(url); pg.wait_for_timeout(3500)
            if f'kcc-{probe}.js' not in pg.inner_text('body'): out.append(f'browser: with kcc-{probe}.js missing, the “could not start” screen did not name it')
            b.close()
    finally: srv.shutdown()
    return out

def main():
    ap = argparse.ArgumentParser(description='KCC Teacher Pro release')
    ap.add_argument('--to'); ap.add_argument('--check', action='store_true'); ap.add_argument('--test', action='store_true', help='(default now) run the browser test + logic tests'); ap.add_argument('--no-test', action='store_true')
    ap.add_argument('--baseline', action='store_true'); ap.add_argument('--fix-csp', action='store_true'); ap.add_argument('--zip')
    a = ap.parse_args()
    if a.fix_csp or not a.check:   # a real release always rewrites the hashes; --check only reports
        for f in CSP_FILES:
            if ex(f): e = csp_fix(f); print(e or f'✓ {f}: security hashes up to date')
    err, warn, info = check()
    for w in warn: print('  ⚠', w)
    if err:
        print('❌ Not ready:'); [print('  •', e) for e in err]; sys.exit(1)
    print(f'✓ Checks passed ({len(info["want"])} modules, version {info["ver"]})')
    if not a.no_test and not a.baseline:
        t = browser_test(info['want'])
        if t: print('❌ Browser test failed:'); [print('  •', e) for e in t]; sys.exit(1)
        print('✓ Browser test passed (all modules load; missing-file screen works)')
    if a.check: return
    man = load_manifest()
    if a.baseline:
        json.dump({'version': info['ver'], 'files': {f: sha(f) for f in app_files()}}, open(MANIFEST, 'w', encoding='utf-8'), indent=1)
        print(f'✓ Baseline saved: {len(app_files())} files recorded as uploaded ({info["ver"]})'); return
    ch = changed_files(man)
    if not ch: print('Nothing changed since the last release — no new version made.'); return
    old = info['ver']; new = a.to or f'v{int(old[1:]) + 1}'
    if not re.fullmatch(r'v\d+', new) or int(new[1:]) <= int(old[1:]): print(f'❌ New version {new} must be higher than {old}'); sys.exit(1)
    bump(old, new, ch)
    err, warn, info2 = check()
    if err: print('❌ After the version change:'); [print('  •', e) for e in err]; sys.exit(1)
    ch = changed_files(man)          # now also includes index.html, sw.js
    json.dump({'version': new, 'files': {f: sha(f) for f in app_files()}}, open(MANIFEST, 'w', encoding='utf-8'), indent=1)
    if a.zip:
        with zipfile.ZipFile(a.zip, 'w', zipfile.ZIP_DEFLATED) as z:
            for f in ch: z.write(os.path.join(ROOT, f), f)
    print(f'✓ {old} → {new}. Upload these {len(ch)} file(s) to GitHub:' + ('' if man else ' (first release with this script: all files)'))
    for f in ch: print('   ', f)

if __name__ == '__main__': main()
