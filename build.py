"""Makes the public copies of the two books. Run: python3 build.py (after a change in cs_quest or ICAR_T3_T4_Book)"""
import pathlib, re, shutil, subprocess, sys
D = pathlib.Path(__file__).resolve().parent; B = D.parent
subprocess.run([sys.executable, str(B/'cs_quest/web/build.py')], check=True)
if (D/'cs').exists(): shutil.rmtree(D/'cs')
shutil.copytree(B/'cs_quest/web/site', D/'cs')
NO = '<meta name="robots" content="noindex">'
for f in (D/'cs').rglob('*'):
    if f.is_file():
        t = f.read_text(); t = t.replace('More practice for your weak point', 'More practice for an important topic').replace('Your weak point', 'Important topic').replace('your weak point', 'important topic').replace('class="weak"', 'class="key"').replace('span.weak', 'span.key').replace('.lessons .weak', '.lessons .key').replace('}.weak{', '}.key{').replace('\n.weak{', '\n.key{')
        t = re.sub(r"\bweak: ?(true|1)", 'key: 1', t).replace('L.weak', 'L.key'); assert 'weak point' not in t, f
        if f.name == 'index.html': t = re.sub(r'<meta name="claude:search"[^>]*>', NO, t)
        f.write_text(t)
t = (B/'ICAR_T3_T4_Book/ICAR_T3_T4_Interactive_Book.html').read_text(); (D/'t3t4').mkdir(exist_ok=True)
(D/'t3t4/index.html').write_text(re.sub(r'<meta name="claude:search"[^>]*>', NO, t))
