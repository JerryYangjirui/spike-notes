#!/usr/bin/env python3
"""Parse VOCAB_<subject>_terms.txt review drafts into web/src/data/vocab.json.

TXT format per entry (4 lines + blank line):
  1. natural number
     中文：自然数（1, 2, 3, …）
     释义：A positive integer used for counting.
     例句：Natural numbers include 1, 2 and 3.
"""
import re, json, os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
KNOW = os.path.join(BASE, '..', 'knowledge')
WEB_DATA = os.path.join(BASE, '..', 'web', 'src', 'data')

SUBJECTS = {
    'math':    'VOCAB_math_terms.txt',
    'physics': 'VOCAB_physics_terms.txt',
    'chem':    'VOCAB_chem_terms.txt',
}

def parse_file(path):
    entries = []
    with open(path, encoding='utf-8') as f:
        lines = f.readlines()
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        m = re.match(r'^(\d+)\.\s+(.+)$', line)
        if m:
            en = m.group(2).strip()
            cn, defn, example = '', '', ''
            j = i + 1
            while j < len(lines) and lines[j].strip():
                sub = lines[j].strip()
                if sub.startswith('中文：'):
                    cn = sub[3:].strip()
                elif sub.startswith('释义：'):
                    defn = sub[3:].strip()
                elif sub.startswith('例句：'):
                    example = sub[3:].strip()
                j += 1
            entries.append({'en': en, 'cn': cn, 'def': defn, 'example': example})
            i = j
        else:
            i += 1
    return entries

result = {'meta': {'generated': '2026-08-19', 'source': 'Cambridge IGCSE Core & Extended 4th ed. 考纲词汇'}}
total = 0
for key, fname in SUBJECTS.items():
    path = os.path.join(KNOW, fname)
    if not os.path.exists(path):
        print(f'!! {fname} missing')
        result[key] = []
        continue
    entries = parse_file(path)
    # sanity: drop entries missing en or cn
    valid = [e for e in entries if e['en'] and e['cn']]
    result[key] = valid
    total += len(valid)
    empty_example = sum(1 for e in valid if not e['example'])
    empty_def = sum(1 for e in valid if not e['def'])
    print(f'{key}: parsed={len(entries)} valid={len(valid)} (no-example {empty_example}, no-def {empty_def})')

out = os.path.join(WEB_DATA, 'vocab.json')
with open(out, 'w', encoding='utf-8') as f:
    json.dump(result, f, ensure_ascii=False, indent=1)
print(f'TOTAL: {total} entries -> {out}')
