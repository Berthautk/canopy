#!/usr/bin/env python3
"""Met dans chaque leçon écrite (content/enseignements/islam-az) l'image prévue dans tools/islam/plan.json."""
import json, os
for p in json.load(open('tools/islam/plan.json')):
    for x in p['lecons']:
        f = f"content/enseignements/islam-az/{x['id']}.json"
        if not os.path.exists(f): continue
        d = json.load(open(f))
        if d.get('image') != x['image']:
            d['image'] = x['image']; json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(f, 'a').write('\n'); print('image', x['id'])
