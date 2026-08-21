#!/usr/bin/env python3
"""Extract unique English terms from the 3 IGCSE knowledge files.

Produces one raw-term list per subject (filtered, deduped) for the vocab pipeline:
  - drops pure-formula junk (contains digits / '=' / math symbols only)
  - keeps multi-word terms
  - lowercases for dedup, keeps first-seen original casing
"""
import re, os, json

BASE = os.path.dirname(os.path.abspath(__file__))
KNOW = os.path.join(BASE, '..', 'knowledge')
OUT = os.path.join(BASE, 'vocab_raw')

SUBJECTS = {
    'math':    ('IGCSE_Mathematics_0580.txt', 'Mathematics'),
    'physics': ('IGCSE_Physics_0625.txt',     'Physics'),
    'chem':    ('IGCSE_Chemistry_0620.txt',   'Chemistry'),
}

def extract_terms(fname):
    terms = []
    for line in open(fname, encoding='utf-8'):
        line = line.strip()
        if line.startswith('英文术语：'):
            t = line[len('英文术语：'):].strip()
            for p in re.split(r'[,，;；、/]+', t):
                p = p.strip()
                if p and not p.startswith('(') and len(p) > 1:
                    terms.append(p)
    return terms

def is_formula_junk(t):
    """Keep real words / phrases; drop pure formulas & symbols."""
    if re.search(r'[=＋×÷≤≥→↑↓]', t):
        return True
    # contains digits but no letter word -> junk (e.g. "1.1.1.1", "x2")
    if re.search(r'\d', t) and not re.search(r'[a-z]{2,}', t):
        return True
    # pure math symbols like "+" "-" "(" ")"
    if not re.search(r'[a-z]{2,}', t):
        return True
    # bracket residues like "(x+1)(x+2)"
    if t.count('(') > 0 and re.search(r'[()]', t) and not re.search(r'[a-z]{2,}\s*[a-z]{2,}', t):
        return True
    return False

os.makedirs(OUT, exist_ok=True)
summary = {}
for key, (fname, subj_name) in SUBJECTS.items():
    terms = extract_terms(os.path.join(KNOW, fname))
    # dedup case-insensitively, keep first-seen casing
    seen = {}
    for t in terms:
        low = t.lower()
        if low in seen:
            continue
        if is_formula_junk(t):
            continue
        seen[low] = t
    uniq = [seen[k] for k in sorted(seen)]
    out_path = os.path.join(OUT, f'{key}_terms.txt')
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(f'# {subj_name} — raw English terms extracted from knowledge base ({len(uniq)} unique)\n')
        for i, t in enumerate(uniq, 1):
            f.write(f'{i:04d}\t{t}\n')
    summary[key] = {'subject': subj_name, 'count': len(uniq), 'file': out_path}
    print(f"{subj_name}: {len(uniq)} terms -> {out_path}")

with open(os.path.join(OUT, '_summary.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)
print('DONE')
