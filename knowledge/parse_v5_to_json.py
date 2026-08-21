#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 v5 主文档（REVIEW_v5_practice_sample.txt，824 KP / 4748 练习题）
解析为 practice_questions.json，按 KP id 索引并按学科分组（math/physics/chem）。
学科归属通过原始 IGCSE_*.txt 备份（.bak_pre_v4）来确定。
"""
import re, os, json

KNOW = r"C:\Users\joelz\WorkBuddy\2026-08-17-22-52-26\SpikeNotes\knowledge"
os.chdir(KNOW)

V5_DOC = "REVIEW_v5_practice_sample.txt"
OUT    = "practice_questions.json"

kp_re    = re.compile(r"^== (\d+(?:\.\d+){3}) .+ ==$")
any_hdr  = re.compile(r"^== .+ ==$")
practice = re.compile(r"^  练习题：$")

# --- 解析 v5 为 {kp_id: practice_text} ---
with open(V5_DOC, encoding="utf-8") as f:
    lines = f.read().split("\n")

flat = {}
i = 0
while i < len(lines):
    m = kp_re.match(lines[i].strip())
    if m:
        kid = m.group(1)
        j = i + 1
        plines = []
        found = False
        while j < len(lines) and not any_hdr.match(lines[j].strip()):
            if practice.match(lines[j]):
                k = j + 1
                while k < len(lines) and not any_hdr.match(lines[k].strip()):
                    plines.append(lines[k])
                    k += 1
                found = True
                break
            j += 1
        if found and plines:
            while plines and plines[-1].strip() == "":
                plines.pop()
            flat[kid] = "\n".join(plines).strip()
        i = j + 1 if found else i + 1
        continue
    i += 1
print(f"[v5] 解析 {len(flat)} 个 KP 练习题块")

# --- 通过原始备份确定学科 ---
SUBJECTS_BAK = {
    "math":    "IGCSE_Mathematics_0580.txt.bak_pre_v4",
    "physics": "IGCSE_Physics_0625.txt.bak_pre_v4",
    "chem":    "IGCSE_Chemistry_0620.txt.bak_pre_v4",
}
kp_subject = {}
for subj, bak in SUBJECTS_BAK.items():
    with open(bak, encoding="utf-8") as f:
        for ln in f:
            m = kp_re.match(ln.strip())
            if m:
                kp_subject.setdefault(m.group(1), subj)

by_subj = {"math": {}, "physics": {}, "chem": {}}
for kid, txt in flat.items():
    s = kp_subject.get(kid)
    if s:
        by_subj[s][kid] = txt

out = {
    "meta": {
        "source": V5_DOC,
        "total_kps": len(flat),
        "subjects": {s: len(by_subj[s]) for s in by_subj},
    },
    "practice": by_subj,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)

print("[v5] 分组:")
for s in by_subj:
    print(f"  {s}: {len(by_subj[s])} KPs")
print(f"[v5] 写入 {OUT}")
print("=== parse_v5 完成 ===")