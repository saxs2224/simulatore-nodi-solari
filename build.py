# Unisce i file di src/ e le librerie in un solo index.html.  Uso: npm install && python3 build.py
import re
from pathlib import Path
ROOT=Path(__file__).resolve().parent
R=str(ROOT/'src')+'/'
rd=lambda f:open(R+f,encoding='utf-8').read()
geo=rd('geo.js').replace('export function Geo','function Geo')
en=re.sub(r'export \{ DAYS \};\s*','',rd('energy.js')).replace('export function','function').replace('export const','const')
en+='\n'+'{\n'+rd('wind.js').replace('export const HOLD','const HOLD').replace('export function wind','globalThis.HOLD0 = HOLD;\nglobalThis.wind0 = function')+'\n}\nconst wind = globalThis.wind0, HOLD = globalThis.HOLD0;\n'
man=rd('manifold.js'); assert 'export default Module' in man
man=re.sub(r'export default Module;?','',man)
assert not re.search(r'\bexport\b',man), re.search(r'.{40}\bexport\b.{40}',man)
b64=re.search(r'export default "([^"]+)"',rd('manifold-wasm.js')).group(1)
app=re.sub(r"^import .*\n",'',rd('app.js'),flags=re.M)
app=app.replace("    const { default: b64 } = await import('./manifold-wasm.js');\n","    const b64 = $('wasm').textContent.trim();\n")
app=app.replace("instantiateWasm: (imp, ok) => { WebAssembly.instantiate(bytes, imp).then(r => ok(r.instance, r.module)); return {}; }","locateFile: f => f, instantiateWasm: (imp, ok) => { WebAssembly.instantiate(bytes, imp).then(r => ok(r.instance, r.module), fail); return {}; }")
app=app.replace("    const M = await Module(","    const M = await new Promise((done, fail) => Module(").replace("return {}; } });\n    M.setup","return {}; } }).then(done, fail));\n    M.setup")
app=app.replace("$('wait').textContent = 'Il generatore del case non è partito. Ricarica la pagina o prova un altro browser.';","$('wait').textContent = typeof WebAssembly === 'undefined' || /wasm|WebAssembly/i.test(e?.message) ? 'Il browser blocca WebAssembly, che serve a creare il case. Consentilo per questo sito e ricarica. I calcoli di energia funzionano lo stesso.' : 'Il generatore del case non è partito: ' + (e?.message || e);")
assert 'import(' not in app
# il motore geometrico e l'app stanno in blocchi separati, così ogni parte resta leggibile
h=rd('index.html')
h=h.replace('<script type="module" src="app.js"></script>','')
guard='''<script>addEventListener('error', e => { const w = document.getElementById('wait'); if (w && e.message) w.textContent = 'La pagina non è partita: ' + e.message; });</script>
'''
N=str(ROOT/'node_modules')+'/'
import base64
three=open(N+'three/build/three.min.js').read()+'\n'+open(N+'three/examples/js/controls/OrbitControls.js').read()
assert '</script' not in three
h=h.replace('<!--THREE-->',guard+'<!-- three.js 0.147.0 e OrbitControls, licenza MIT, inclusi per non caricare nulla da altri siti -->\n<script>\n'+three+'\n</script>')
f=base64.b64encode(open(N+'@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2','rb').read()).decode()
h=h.replace('<style>\n:root','<style>\n@font-face{font-family:Archivo;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,'+f+') format("woff2")}\n:root',1)
h=h.replace('</body>','<!-- manifold-3d 4.0.0, Apache-2.0: motore geometrico (wasm in base64 e codice di avvio) -->\n<script type="text/plain" id="wasm">'+b64+'</script>\n<script type="module">\n'+man+'\n'+geo+'\n'+en+'\n{\n'+app+'\n}\n</script>\n</body>')
open(ROOT/'index.html','w',encoding='utf-8').write(h); print(len(h))

u=re.findall(r'(?:src|href)="(https?://[^"]+)',h);print('collegamenti esterni:',u)
