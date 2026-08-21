#!/usr/bin/env python3
"""Clean raw vocab lists into card-ready candidate terms.

Rules:
  - drop terms starting with a digit or unit-only fragments (keeps e.g. "3-figure bearing" but drops "000 cm³", "16.7 km", "2:1 ratio")
  - drop single-symbol / single-letter fragments (unless they are standard symbols like 'x' 'y' — keep 2+ letters)
  - drop pure chemical formulas without words? keep chemical names like "sodium chloride" but drop "H₂O" (kept separately as symbol)
  - drop '-ane' style suffix fragments
  - drop terms with '/' meaning alternatives kept both sides? keep as-is
"""
import re, os, json

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, 'vocab_raw')
OUT = os.path.join(BASE, 'vocab_clean')

def is_bad(t):
    low = t.lower()
    if re.match(r'^\d', t):                      # starts with digit
        return True
    if len(t) < 3:
        return True
    if re.fullmatch(r'[\W_]+', t):               # pure symbols
        return True
    if re.match(r'^-[a-z]+', low):               # "-ane" suffix fragment
        return True
    if re.search(r'\d', t) and not re.search(r'[a-z]{3,}', low):  # digits + <3-letter word
        return True
    if re.match(r'^(?:cm|mm|km|nm|g|kg|mol|Hz|s|m|V|A|W|J|Pa|N|°C|K|Ω|kJ|kW|kWh)\b', low) and not re.search(r'[a-z]{4,}', low):
        return True
    return False

for key in ['math', 'physics', 'chem']:
    raw_path = os.path.join(RAW, f'{key}_terms.txt')
    lines = [l for l in open(raw_path, encoding='utf-8') if l.strip() and not l.startswith('#')]
    kept, dropped = [], []
    for l in lines:
        _, t = l.strip().split('\t', 1)
        if is_bad(t):
            dropped.append(t)
        else:
            kept.append(t)
    os.makedirs(OUT, exist_ok=True)
    out_path = os.path.join(OUT, f'{key}_candidates.txt')
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(f'# {key} — cleaned candidates ({len(kept)})\n')
        for i, t in enumerate(kept, 1):
            f.write(f'{i:04d}\t{t}\n')
    print(f'{key}: kept={len(kept)} dropped={len(dropped)}')
    # show a sample of dropped for sanity
    print(f'  dropped sample: {dropped[:8]}')
print('DONE')
