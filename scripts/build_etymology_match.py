#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
解析《前缀后缀（含例词详解）》和《词根（含例词详解）》，
并把网站现有单词 (vocab.json) 与之做精确匹配，
生成"词根词缀记忆法对应表" txt 文档。

用法:
  python build_etymology_match.py [--out OUTPUT.txt] [--json debug.json]
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESKTOP = os.path.expanduser(r"C:\Users\joelz\Desktop")
PREFIX_SUFFIX = os.path.join(DESKTOP, "前缀后缀（含例词详解）.txt")
ROOT_WORDS = os.path.join(DESKTOP, "词根（含例词详解）.txt")
VOCAB_JSON = os.path.join(ROOT, "web", "src", "data", "vocab.json")


def read_text(path):
    """按 utf-8 读取，失败回退 gbk/gb18030。"""
    with open(path, "rb") as f:
        raw = f.read()
    for enc in ("utf-8", "gb18030", "gbk"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


SECTION_RE = re.compile(
    r"^【(前缀|后缀|词根)】([^=]+?)\s*=\s*(.+?)(?:（来源[:：].*?）)?\s*$"
)
# 例词行: "1. action  /ˈækʃən/"
ENTRY_RE = re.compile(r"^(\d+)\.\s+([A-Za-z][\w\-'/]*)\s*(/[^/]*/)?\s*$")
FIELD_RE = re.compile(r"^\s*(拆解|词性|词义)[：:]\s*(.*)$")


def parse_etymology(path):
    """返回 list[section]，每个 section 含 examples 列表。"""
    text = read_text(path)
    sections = []
    cur = None
    cur_entry = None
    for line in text.splitlines():
        m = SECTION_RE.match(line.strip())
        if m:
            if cur is not None:
                sections.append(cur)
            cur = {
                "type": m.group(1),
                "name": m.group(2).strip(),
                "meaning": m.group(3).strip(),
                "examples": [],
            }
            cur_entry = None
            continue
        if cur is None:
            continue
        em = ENTRY_RE.match(line.strip())
        if em:
            cur_entry = {
                "word": em.group(2).strip(),
                "phonetic": (em.group(3) or "").strip("/"),
                "breakdown": "",
                "pos": "",
                "gloss": "",
            }
            cur["examples"].append(cur_entry)
            continue
        if cur_entry is not None:
            fm = FIELD_RE.match(line.strip())
            if fm:
                key = fm.group(1)
                val = fm.group(2).strip()
                if key == "拆解":
                    cur_entry["breakdown"] = val
                elif key == "词性":
                    cur_entry["pos"] = val
                elif key == "词义":
                    cur_entry["gloss"] = val
    if cur is not None:
        sections.append(cur)
    return sections


def norm_word(w):
    """归一化单词用于匹配：小写、去首尾标点与空白。"""
    w = w.strip().lower()
    w = w.strip(".,;:()[]{}'\"-/")
    return w


def build_lookup(sections):
    """归一化 word -> 最完整的一条拆解记录（优先有 breakdown 的）。"""
    lookup = {}
    for s in sections:
        for ex in s["examples"]:
            key = norm_word(ex["word"])
            if not key:
                continue
            rec = {
                "type": s["type"],
                "affix": s["name"],
                "meaning": s["meaning"],
                "breakdown": ex["breakdown"],
                "pos": ex["pos"],
                "gloss": ex["gloss"],
            }
            existing = lookup.get(key)
            # 保留 breakdown 更完整（非空且更长）的
            if existing is None or (rec["breakdown"] and len(rec["breakdown"]) > len(existing["breakdown"])):
                lookup[key] = rec
    return lookup


def main():
    import argparse

    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(ROOT, "docs", "vocab_etymology_match.txt"))
    ap.add_argument("--json", default=os.path.join(ROOT, "docs", "vocab_etymology_match.json"))
    args = ap.parse_args()

    if not (os.path.exists(PREFIX_SUFFIX) and os.path.exists(ROOT_WORDS)):
        print(f"[error] 资料文件缺失:\n  {PREFIX_SUFFIX}\n  {ROOT_WORDS}", file=sys.stderr)
        sys.exit(1)

    ps_sections = parse_etymology(PREFIX_SUFFIX)
    rw_sections = parse_etymology(ROOT_WORDS)
    all_sections = ps_sections + rw_sections

    ps_count = sum(len(s["examples"]) for s in ps_sections)
    rw_count = sum(len(s["examples"]) for s in rw_sections)
    print(f"[解析] 前缀后缀: {len(ps_sections)} 章节 / {ps_count} 例词")
    print(f"[解析] 词根:     {len(rw_sections)} 章节 / {rw_count} 例词")
    print(f"[解析] 合计:     {len(all_sections)} 章节 / {ps_count + rw_count} 例词")

    lookup = build_lookup(all_sections)
    print(f"[建表] 归一化例词索引: {len(lookup)} 条")

    with open(VOCAB_JSON, "r", encoding="utf-8") as f:
        vocab = json.load(f)
    subjects = {k: v for k, v in vocab.items() if isinstance(v, list)}
    total = sum(len(v) for v in subjects.values())
    print(f"[单词] 网站现有单词: {total} 条，学科={list(subjects.keys())}")

    # 匹配 + 组装
    matched = 0
    by_subject = {}
    out_json = {"generated": "2026-08-22", "total": total, "matched": 0, "subjects": {}}
    for subj, entries in subjects.items():
        hit = 0
        rows = []
        for e in entries:
            en = e.get("en", "")
            cn = e.get("cn", "")
            defn = e.get("def", "")
            key = norm_word(en)
            rec = lookup.get(key)
            if rec:
                hit += 1
                rows.append({
                    "en": en, "cn": cn, "def": defn,
                    "etymology": {
                        "type": rec["type"], "affix": rec["affix"],
                        "meaning": rec["meaning"], "breakdown": rec["breakdown"],
                        "pos": rec["pos"], "gloss": rec["gloss"],
                    },
                })
            else:
                rows.append({"en": en, "cn": cn, "def": defn, "etymology": None})
        by_subject[subj] = (len(entries), hit)
        matched += hit
        out_json["subjects"][subj] = rows
    out_json["matched"] = matched

    print(f"[匹配] 命中 {matched}/{total} = {matched/total*100:.1f}%")
    for subj, (n, hit) in by_subject.items():
        print(f"  - {subj}: {hit}/{n} = {hit/n*100:.1f}%")

    # ---- 生成 txt（人读 + 审核，严格一一对应）----
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    lines = []
    lines.append("# 尖峰词汇 · 词根词缀记忆法对应表")
    lines.append(f"# 生成日期: 2026-08-22")
    lines.append("# 数据来源: 《前缀后缀（含例词详解）》+ 《词根（含例词详解）》")
    lines.append(f"# 网站现有单词: {total}  |  命中词根词缀解析: {matched} ({matched/total*100:.1f}%)")
    lines.append("# 格式: <学科> | <单词> | <类型> | <词素名=含义> | <拆解> | <词性> | <词义>")
    lines.append("# 未命中行: 类型/词素/拆解 标 '-'，词义列写 '暂无词根词缀解析'")
    lines.append("")

    subject_label = {"math": "数学", "physics": "物理", "chem": "化学"}
    for subj, entries in subjects.items():
        n, hit = by_subject[subj]
        lines.append(f"## {subj} ({subject_label.get(subj, subj)}) — 共 {n} 词, 命中 {hit}")
        for row in out_json["subjects"][subj]:
            en = row["en"]
            et = row["etymology"]
            if et:
                affix = f"{et['type']} {et['affix']}={et['meaning']}"
                breakdown = et["breakdown"] or "-"
                pos = et["pos"] or "-"
                gloss = et["gloss"] or "-"
                lines.append(f"{subj} | {en} | {et['type']} | {affix} | {breakdown} | {pos} | {gloss}")
            else:
                lines.append(f"{subj} | {en} | - | - | - | - | 暂无词根词缀解析")
        lines.append("")

    with open(args.out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"[写出] txt -> {args.out} ({len(lines)} 行)")

    with open(args.json, "w", encoding="utf-8") as f:
        json.dump(out_json, f, ensure_ascii=False, indent=1)
    print(f"[写出] json -> {args.json}")

    return out_json


if __name__ == "__main__":
    main()
