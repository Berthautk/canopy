#!/usr/bin/env python3
"""Met en chiffres les numéros écrits en lettres dans les références (sourate, verset, numéro) des leçons islam-az.
Usage : python3 tools/islam/chiffres.py [fichier.json ...]   (sans argument : tous les fichiers de content/enseignements/islam-az)"""
import json, re, sys, glob
U = {'zéro':0,'un':1,'une':1,'deux':2,'trois':3,'quatre':4,'cinq':5,'six':6,'sept':7,'huit':8,'neuf':9,'dix':10,'onze':11,'douze':12,
     'treize':13,'quatorze':14,'quinze':15,'seize':16}
D = {'vingt':20,'trente':30,'quarante':40,'cinquante':50,'soixante':60}
def mot_en_nombre(s):
    """« quatre-vingt-seize » -> 96 ; None si ce n'est pas un nombre."""
    s = s.lower().replace('-', ' ').replace(' et ', ' ').split()
    if not s: return None
    total = cur = 0; ok = False; i = 0
    while i < len(s):
        w = s[i]
        if w == 'quatre' and i + 1 < len(s) and s[i+1] in ('vingt', 'vingts'): cur += 80; ok = True; i += 2; continue
        if w in U: cur += U[w]; ok = True
        elif w in D: cur += D[w]; ok = True
        elif w == 'quatre' and i + 1 < len(s) and s[i+1] in ('vingt','vingts'): pass
        elif w in ('vingt', 'vingts'):
            if i > 0 and s[i-1] == 'quatre': cur = cur - 4 + 80; ok = True
            else: cur += 20; ok = True
        elif w == 'mille': total += (cur or 1) * 1000; cur = 0; ok = True
        elif w in ('cent', 'cents'):
            cur = (cur or 1) * 100; ok = True
        else: return None
        i += 1
    return total + cur if ok else None
MOT = r"[a-zàâéèêëîïôûùç]+(?:[- ](?:et[- ])?[a-zàâéèêëîïôûùç]+){0,4}"
def convertit_nombres(m, texte):
    pass
def traite(t):
    # « sourate X », « verset(s) X (à Y) », « numéro X »
    def un(mot):
        n = mot_en_nombre(mot); return str(n) if n is not None else mot
    def rem(m):
        deb = m.group(1); suite = m.group(2)
        # on prend le plus long groupe de mots qui forme un nombre
        mots = re.split(r'(?<=[a-zàâéèêëîïôûùç])(?=[ ,.;:)])|(?<=\s)', suite)
        toks = re.findall(r"[a-zàâéèêëîïôûùç\-]+|\W+", suite)
        best = None
        for k in range(len(toks), 0, -1):
            raw = ''.join(toks[:k]); cand = raw.strip()
            if cand and mot_en_nombre(cand) is not None and not cand.endswith('-'):
                best = (cand, k, raw[len(raw.rstrip()):]); break
        if not best: return m.group(0)
        cand, k, fin = best
        reste = ''.join(toks[k:])
        return deb + str(mot_en_nombre(cand)) + fin + reste
    out = re.sub(r"\b((?:[Ss]ourates?|[Vv]ersets?|[Nn]uméro)\s+)((?:[a-zàâéèêëîïôûùç\-]+[ ,.;:)]?){1,6}\S*)", lambda m: rem(m), t)
    # « à Y » après un verset chiffré
    out = re.sub(r"(\b[Vv]ersets? \d+ à )([a-zàâéèêëîïôûùç\- ]+?)(?=[,.;:)]|$| et )", lambda m: m.group(1) + (str(mot_en_nombre(m.group(2))) if mot_en_nombre(m.group(2)) is not None else m.group(2)), out)
    return out
def fichier(f):
    d = json.load(open(f)); n = 0
    def tr(s):
        nonlocal n
        o = traite(s); n += (o != s); return o
    d['introduction'] = tr(d['introduction'])
    for s in d['sections']:
        for b in s['blocs']:
            for k in ('texte',):
                if k in b: b[k] = tr(b[k])
    d['objectifs'] = [tr(x) for x in d['objectifs']]
    d['devoir'] = [tr(x) for x in d['devoir']]
    for q in d['questions']:
        q['question'] = tr(q['question']); q['explication'] = tr(q['explication']); q['choix'] = [tr(c) for c in q['choix']]
    for x in d['sujets']: x['texte'] = tr(x['texte'])
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(f, 'a').write('\n')
    print(f, n, 'blocs modifiés')
for f in (sys.argv[1:] or glob.glob('content/enseignements/islam-az/*.json')): fichier(f)
