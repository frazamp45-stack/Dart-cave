"""Prepara l'export web dell'app per l'anteprima su claude.ai (artifact).

Uso:
    npx expo export --platform web --output-dir /tmp/web
    python3 scripts/anteprima-web.py /tmp/web /percorso/anteprima [--audio /cartella/audio]

Cosa fa, perché l'artifact è servito sotto un percorso qualsiasi e non
accetta file o cartelle che iniziano con "_":
- copia solo index.html, favicon, _expo e assets;
- rinomina _expo -> expo, assets/_node_modules -> assets/node_modules e i
  bundle "_layout", "__common"... -> "x...";
- rende i percorsi relativi alla pagina (tag <base> + self.__dcB) e riporta
  l'indirizzo a "/" così Expo Router parte dalla Home.
Se ricarichi la pagina si riparte dalla Home.

Con --audio mette nell'anteprima anche gli audio del presentatore (nomi come in
src/suoni/abbina.ts, in .mp3: gli artifact rifiutano .m4a). La cartella deve stare FUORI dal repo, che è pubblico.
"""
import glob
import json
import os
import re
import shutil
import sys

sorgente, dest = sys.argv[1], sys.argv[2]
audio = sys.argv[4] if sys.argv[3:4] == ['--audio'] else None
if os.path.exists(dest):
    sys.exit(f'{dest} esiste già: scegli una cartella nuova')
os.makedirs(dest)
shutil.copy(os.path.join(sorgente, 'index.html'), dest)
shutil.copy(os.path.join(sorgente, 'favicon.ico'), dest)
shutil.copytree(os.path.join(sorgente, '_expo'), os.path.join(dest, 'expo'), ignore=shutil.ignore_patterns('.*'))
shutil.copytree(os.path.join(sorgente, 'assets'), os.path.join(dest, 'assets'))
os.rename(os.path.join(dest, 'assets', '_node_modules'), os.path.join(dest, 'assets', 'node_modules'))

web = os.path.join(dest, 'expo', 'static', 'js', 'web')
nomi = {}
for f in glob.glob(os.path.join(web, '_*.js')):
    b = os.path.basename(f)
    nomi[b] = 'x' + b[1:]
    os.rename(f, os.path.join(web, nomi[b]))


def sistema(testo: str, worker: bool) -> str:
    for vecchio, nuovo in nomi.items():
        testo = testo.replace('web/' + vecchio, 'web/' + nuovo)
    testo = testo.replace('/_expo/', '/expo/').replace('assets/_node_modules/', 'assets/node_modules/')
    if worker:
        # Nel worker i percorsi sono relativi al file del worker.
        return testo.replace('"/assets/', '"../../../../assets/')
    testo = re.sub(r'(?<!\\)"/expo/', 'self.__dcB+"expo/', testo)
    return re.sub(r'(?<!\\)"/assets/', 'self.__dcB+"assets/', testo)


for f in glob.glob(os.path.join(web, '*.js')):
    with open(f) as h:
        testo = h.read()
    with open(f, 'w') as h:
        h.write(sistema(testo, '/worker-' in f))

pagina = os.path.join(dest, 'index.html')
with open(pagina) as h:
    html = h.read()
for vecchio, nuovo in nomi.items():
    html = html.replace('web/' + vecchio, 'web/' + nuovo)
html = html.replace('"/_expo/', '"./expo/').replace('"/assets/', '"./assets/').replace('"/favicon', '"./favicon')
html = html.replace('assets/_node_modules/', 'assets/node_modules/')
avvio = (
    '<script>(function(){var d=location.href.split("#")[0].split("?")[0].replace(/[^/]*$/,"");'
    'self.__dcB=d;document.write(\'<base href="\'+d+\'">\');'
    'try{history.replaceState(null,"","/")}catch(e){}})()</script>'
    '<title>Dart Cave</title>'
    '<meta name="claude:search" content="Anteprima web di Dart Cave, app segnapunti per freccette X01 con double out. '
    'Si naviga tra Home, nuova partita, gioco con tastierino, animazioni dei punteggi, Wrapped dell\'anno e statistiche. '
    'Grafica scura con colori accesi per ogni giocatore.">'
)
if audio:
    file_audio = sorted(f for f in os.listdir(audio) if f.endswith(('.m4a', '.mp3', '.wav')))
    os.makedirs(os.path.join(dest, 'audio'))
    for f in file_audio:
        shutil.copyfile(os.path.join(audio, f), os.path.join(dest, 'audio', f))
    avvio += f'<script>self.__dcAudio={json.dumps(file_audio)}.map(function(f){{return self.__dcB+"audio/"+f}})</script>'
html = html.replace('<head>', '<head>' + avvio, 1)
with open(pagina, 'w') as h:
    h.write(html)
print('pronta in', dest)
