#!/usr/bin/env bash
# Fabrique les mp3 demandés dans tools/audio/demande.txt avec la voix libre Piper, puis les range dans public/audio.
set -euo pipefail
VOIX=$(grep -m1 '^voix:' tools/audio/demande.txt | sed 's/voix:[[:space:]]*//')
VOIX=${VOIX:-fr_FR-siwis-medium}
mkdir -p public/audio tools/audio/.voix
python3 -m piper.download_voices "$VOIX" --data-dir tools/audio/.voix
npx vite build -c tools/audio/vite.texte.config.js >/dev/null
for ID in $(grep -vE '^\s*(#|voix:|$)' tools/audio/demande.txt | tr -d '\r'); do
  echo "=== $ID"
  node tools/audio/.sortie/texte.mjs "$ID" /tmp/texte.txt
  python3 -m piper -m "$VOIX" --data-dir tools/audio/.voix -f /tmp/voix.wav < /tmp/texte.txt
  ffmpeg -y -loglevel error -i /tmp/voix.wav -ac 1 -b:a 48k "public/audio/$ID.mp3"
  python3 - "$ID" <<'PY'
import json, sys, glob
i = sys.argv[1]
for f in glob.glob('content/enseignements/**/*.json', recursive=True):
    d = json.load(open(f, encoding='utf-8'))
    if d.get('id') == i:
        d['audio'] = f'/audio/{i}.mp3'
        json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(f, 'a').write('\n')
PY
  ls -lh "public/audio/$ID.mp3"
done
