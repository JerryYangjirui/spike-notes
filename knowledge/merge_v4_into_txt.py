#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v4 (终极版): 数据管线一站式。
- 从 30 个 wave batch 文件 (REVIEW_v4_<key>_<NN>.txt) 按学科构建 (subj,kid)->v4 块
- 从主审核稿 (REVIEW_v4_sample_*.txt) 前段提取 batch1 的 73 KP，按学科 kid 队列分配
- 从 30 个 v5 batch 文件 + 主审核稿 v5 前段提取，按学科构建 (subj,kid)->v5 练习题
- v4: 合并进原 IGCSE_*.txt（按 (subj,kid) 查，跨学科不冲突）
- v5: 输出 practice_questions.json（按学科分组）
"""
import re, os, shutil, glob, json

KNOW = r"C:\Users\joelz\WorkBuddy\2026-08-17-22-52-26\SpikeNotes\knowledge"
os.chdir(KNOW)

V4_MAIN = "REVIEW_v4_sample_official_defs_examples.txt"
V5_MAIN = "REVIEW_v5_practice_sample.txt"

SUBJECTS = {
    "math":    "IGCSE_Mathematics_0580.txt",
    "physics": "IGCSE_Physics_0625.txt",
    "chem":    "IGCSE_Chemistry_0620.txt",
}
SUBJ_ORDER = ["math", "physics", "chem"]  # 队列分配顺序
BACKUP_SUFFIX = ".bak_pre_v4"
V5_OUT = "practice_questions.json"

kp_re      = re.compile(r"^== (\d+(?:\.\d+){3}) ")
any_hdr    = re.compile(r"^== ")
practice_m = re.compile(r"^  练习题：$")
v4_batch_re = re.compile(r"^REVIEW_v4_(\w+)_(\w+)\.txt$")
v5_batch_re = re.compile(r"^REVIEW_v5_(\w+)_(\w+)\.txt$")

# ============================================================
# 1. 解析备份，得到每个学科按出现顺序的 kid 列表（用于 batch1 队列分配）
# ============================================================
subj_kids = {s: [] for s in SUBJECTS}
for subj, fname in SUBJECTS.items():
    bak = fname + BACKUP_SUFFIX
    with open(bak, encoding="utf-8") as f:
        for ln in f:
            m = kp_re.match(ln)
            if m:
                kid = m.group(1)
                if kid not in subj_kids[subj]:
                    subj_kids[subj].append(kid)
for s in SUBJECTS:
    print(f"[backup] {s}: {len(subj_kids[s])} KP（按顺序去重）")

# ============================================================
# 2. 从主审核稿前段，按队列分配 batch1 的 KP（v4）
# ============================================================
def parse_kp_blocks(path):
    """返回 [(kid, block_lines), ...] 按文档顺序。"""
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    blocks = []
    i = 0
    while i < len(lines):
        m = kp_re.match(lines[i])
        if m:
            kid = m.group(1)
            block = [lines[i]]
            j = i + 1
            while j < len(lines) and not any_hdr.match(lines[j]):
                block.append(lines[j])
                j += 1
            while block and block[-1].strip() == "":
                block.pop()
            blocks.append((kid, block))
            i = j
            continue
        i += 1
    return blocks

main_v4_blocks = parse_kp_blocks(V4_MAIN)
print(f"\n[主审核稿 v4] 总 KP 块: {len(main_v4_blocks)}")

# 队列副本（按学科顺序的 kid 列表）
queues = {s: list(subj_kids[s]) for s in SUBJECTS}
# batch1 各科配额（来自原 backup 中 1.1/1.2 的 kid 数：math 20 / physics 35 / chem 18）
BATCH1_QUOTA = {"math": 20, "physics": 35, "chem": 18}
quota_left = dict(BATCH1_QUOTA)
batch1_v4 = {}  # (subj, kid) -> block
i = 0
while i < len(main_v4_blocks) and any(v > 0 for v in quota_left.values()):
    kid, block = main_v4_blocks[i]
    assigned = False
    for s in SUBJ_ORDER:
        if quota_left[s] > 0 and queues[s] and queues[s][0] == kid:
            batch1_v4[(s, kid)] = block
            queues[s].pop(0)
            quota_left[s] -= 1
            assigned = True
            break
    if not assigned:
        break  # batch1 结束
    i += 1
print(f"[batch1 v4] 从主审核稿提取 {len(batch1_v4)} KP（配额 {BATCH1_QUOTA}）")

# ============================================================
# 3. 从 30 个 wave batch 文件读 v4（按学科分键）
# ============================================================
wave_v4 = {}
wave_v4_files = sorted(glob.glob("REVIEW_v4_*.txt"))
wave_v4_files = [b for b in wave_v4_files if "REVIEW_v4_sample" not in b]
for bf in wave_v4_files:
    m = v4_batch_re.match(os.path.basename(bf))
    if not m:
        continue
    subj = m.group(1)
    with open(bf, encoding="utf-8") as f:
        lines = f.read().split("\n")
    i = 0
    while i < len(lines):
        km = kp_re.match(lines[i])
        if km:
            kid = km.group(1)
            block = [lines[i]]
            j = i + 1
            while j < len(lines) and not any_hdr.match(lines[j]):
                block.append(lines[j])
                j += 1
            while block and block[-1].strip() == "":
                block.pop()
            wave_v4[(subj, kid)] = block
            i = j
            continue
        i += 1
print(f"[wave v4] 从 {len(wave_v4_files)} 个 batch 文件读 {len(wave_v4)} KP")

# 合并 v4: batch1 + wave
v4_map = {**batch1_v4, **wave_v4}
print(f"[v4 map] 总计 {len(v4_map)} (subj,kid) 块")
per_subj = {s: 0 for s in SUBJECTS}
for (s, k) in v4_map:
    per_subj[s] += 1
for s in SUBJECTS:
    print(f"  {s}: {per_subj[s]}")

# ============================================================
# 4. 同理处理 v5
# ============================================================
def parse_v5_blocks(path):
    """返回 [(kid, practice_lines), ...]"""
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    blocks = []
    i = 0
    while i < len(lines):
        m = kp_re.match(lines[i])
        if m:
            kid = m.group(1)
            j = i + 1
            plines = []
            found = False
            while j < len(lines) and not any_hdr.match(lines[j]):
                if practice_m.match(lines[j]):
                    k = j + 1
                    while k < len(lines) and not any_hdr.match(lines[k]):
                        plines.append(lines[k])
                        k += 1
                    found = True
                    break
                j += 1
            if found and plines:
                while plines and plines[-1].strip() == "":
                    plines.pop()
                blocks.append((kid, "\n".join(plines).strip()))
            i = j + 1 if found else i + 1
            continue
        i += 1
    return blocks

main_v5_blocks = parse_v5_blocks(V5_MAIN)
print(f"\n[主审核稿 v5] 总 KP 块: {len(main_v5_blocks)}")

queues5 = {s: list(subj_kids[s]) for s in SUBJECTS}
quota5_left = dict(BATCH1_QUOTA)
batch1_v5 = {}
i = 0
while i < len(main_v5_blocks) and any(v > 0 for v in quota5_left.values()):
    kid, ptext = main_v5_blocks[i]
    assigned = False
    for s in SUBJ_ORDER:
        if quota5_left[s] > 0 and queues5[s] and queues5[s][0] == kid:
            batch1_v5[(s, kid)] = ptext
            queues5[s].pop(0)
            quota5_left[s] -= 1
            assigned = True
            break
    if not assigned:
        break
    i += 1
print(f"[batch1 v5] 从主审核稿提取 {len(batch1_v5)} KP")

wave_v5 = {}
wave_v5_files = sorted(glob.glob("REVIEW_v5_*.txt"))
wave_v5_files = [b for b in wave_v5_files if "REVIEW_v5_practice" not in b]
for bf in wave_v5_files:
    m = v5_batch_re.match(os.path.basename(bf))
    if not m:
        continue
    subj = m.group(1)
    with open(bf, encoding="utf-8") as f:
        lines = f.read().split("\n")
    i = 0
    while i < len(lines):
        km = kp_re.match(lines[i])
        if km:
            kid = km.group(1)
            j = i + 1
            plines = []
            found = False
            while j < len(lines) and not any_hdr.match(lines[j]):
                if practice_m.match(lines[j]):
                    k = j + 1
                    while k < len(lines) and not any_hdr.match(lines[k]):
                        plines.append(lines[k])
                        k += 1
                    found = True
                    break
                j += 1
            if found and plines:
                while plines and plines[-1].strip() == "":
                    plines.pop()
                wave_v5[(subj, kid)] = "\n".join(plines).strip()
            i = j + 1 if found else i + 1
            continue
        i += 1
print(f"[wave v5] 从 {len(wave_v5_files)} 个 batch 文件读 {len(wave_v5)} KP")

v5_map = {**batch1_v5, **wave_v5}
print(f"[v5 map] 总计 {len(v5_map)} (subj,kid) 块")
per_subj5 = {s: 0 for s in SUBJECTS}
for (s, k) in v5_map:
    per_subj5[s] += 1
for s in SUBJECTS:
    print(f"  {s}: {per_subj5[s]}")

# ============================================================
# 5. 合并 v4 进原 IGCSE_*.txt
# ============================================================
print(f"\n=== v4 合并进 IGCSE_*.txt ===")
for subj, fname in SUBJECTS.items():
    bak = fname + BACKUP_SUFFIX
    if not os.path.exists(bak):
        shutil.copy2(fname, bak)

    with open(fname, encoding="utf-8") as f:
        lines = f.read().split("\n")

    out = []
    i = 0
    n = len(lines)
    replaced = kept = 0
    miss = []
    while i < n:
        m = kp_re.match(lines[i])
        if m:
            kid = m.group(1)
            j = i + 1
            while j < n and not any_hdr.match(lines[j]):
                j += 1
            key = (subj, kid)
            if key in v4_map:
                out.extend(v4_map[key])
                replaced += 1
            else:
                blk = lines[i:j]
                while blk and blk[-1].strip() == "":
                    blk.pop()
                out.extend(blk)
                kept += 1
                miss.append(kid)
            out.append("")
            i = j
            continue
        out.append(lines[i])
        i += 1

    with open(fname, "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")

    print(f"[{subj}] 替换 {replaced} / 保留 {kept}")
    if miss:
        print(f"  缺失: {miss}")

# ============================================================
# 6. v5 → practice_questions.json
# ============================================================
print(f"\n=== v5 输出 ===")
by_subj = {s: {} for s in SUBJECTS}
for (subj, kid), text in v5_map.items():
    by_subj[subj][kid] = text

out = {
    "meta": {
        "source": f"{V5_MAIN} + wave batches",
        "total_kps": len(v5_map),
        "subjects": {s: len(by_subj[s]) for s in SUBJECTS},
    },
    "practice": by_subj,
}
with open(V5_OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
for s in SUBJECTS:
    print(f"  {s}: {len(by_subj[s])} KPs")
print(f"  写入 {V5_OUT}")
print("=== 全部完成 ===")