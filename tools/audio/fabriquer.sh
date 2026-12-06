#!/usr/bin/env bash
# Fabrique les mp3 demandés dans tools/audio/demande.txt avec la voix libre Piper, puis les range dans public/audio.
# Lignes possibles : « voix: a b c » (plusieurs voix = essai), « lenteur: 1.25 » (1 = vitesse normale, plus grand = plus lent),
# « essai: oui » (un court extrait par voix, dans public/audio/essais) ; les autres lignes = identifiants d'enseignements.
set -euo pipefail
D=tools/audio/demande.txt
val() { grep -m1 "^$1:" $D | sed "s/$1:[[:space:]]*//" | tr -d '\r' || true; }
VOIX=$(val voix); VOIX=${VOIX:-fr_FR-siwis-medium}
LENT=$(val lenteur); LENT=${LENT:-1.25}
ESSAI=$(val essai)
mkdir -p public/audio tools/audio/.voix
for V in $VOIX; do python3 -m piper.download_voices "$V" --data-dir tools/audio/.voix; done
npx vite build -c tools/audio/vite.texte.config.js >/dev/null
synth() { python3 -m piper -m "$1" --data-dir tools/audio/.voix --length-scale "$LENT" --sentence-silence 0.45 -f /tmp/voix.wav < "$2"; ffmpeg -y -loglevel error -i /tmp/voix.wav -ac 1 -b:a 32k "$3"; }
N=0
for LIGNE in $(grep -vE '^\s*(#|[a-z]+:|$)' $D | tr -d '\r'); do
  N=$((N+1)); [ $(( (N-1) % ${SHARDS:-1} )) -eq ${SHARD:-0} ] || continue   # répartition entre plusieurs machines
  ID=${LIGNE%%=*}; VL=${LIGNE#*=}; [ "$VL" = "$LIGNE" ] && VL=${VOIX%% *}   # « id=voix » choisit la voix de cet enseignement
  echo "=== $ID ($VL)"
  node tools/audio/.sortie/texte.mjs "$ID" /tmp/texte.txt
  if [ "$ESSAI" = "oui" ]; then
    mkdir -p public/audio/essais; head -c 900 /tmp/texte.txt > /tmp/court.txt
    for V in $VOIX; do synth "$V" /tmp/court.txt "public/audio/essais/$V.mp3"; ls -lh "public/audio/essais/$V.mp3"; done
    break
  fi
  synth "$VL" /tmp/texte.txt "public/audio/$ID.mp3"
  python3 - "$ID" <<'PY'
import json, sys, glob
i = sys.argv[1]
for f in glob.glob('content/enseignements/**/*.json', recursive=True) + glob.glob('content/nouveau-converti/*.json') + glob.glob('content/decouvrir-jesus/*.json'):
    d = json.load(open(f, encoding='utf-8'))
    if d.get('id') == i:
        d['audio'] = f'/audio/{i}.mp3'
        json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(f, 'a').write('\n')
PY
  ls -lh "public/audio/$ID.mp3"
done
