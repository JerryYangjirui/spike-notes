#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SpikeNotes Stage 2: 将 IGCSE 知识点 txt 解析为结构化 JSON。
字段约定: [topic, id, en_term, def_intl, examples, cn_ref, exam, viz, lab, pitfall, spike_prompt, story]
用法: python txt_to_json.py
"""
import json
import os
import re
import shutil

BASE = r"C:\Users\joelz\WorkBuddy\2026-08-17-22-52-26\SpikeNotes"
SRC = os.path.join(BASE, "knowledge")
OUT = os.path.join(BASE, "data")
# 前端 (Vite) 实际 import 的数据目录；必须保持同步，否则站点加载陈旧数据。
WEB_DATA = os.path.join(BASE, "web", "src", "data")

FIELD_MAP = {
    "英文术语": "en_term",
    "国际定义": "def_intl",
    "例题": "examples",
    "国内对照": "cn_ref",
    "考点": "exam",
    "可视化": "viz",
    "实验": "lab",
    "易错点": "pitfall",
    "Spike提示词": "spike_prompt",
    "趣味叙事": "story",
}
META_FIELDS = ["考纲", "角色", "用法", "国内对照基准"]

topic_re = re.compile(r"^== Topic (\d+): (.+?) ==$")
kp_re = re.compile(r"^== (\d+(?:\.\d+){1,3}) (.+?) ==$")
field_re = re.compile(r"^  ([一-龥A-Za-z]+)： ?(.*)$")
meta_re = re.compile(r"^([一-龥A-Za-z]+)： ?(.*)$")
file_re = re.compile(r"IGCSE_(\w+)_(\d+)\.txt$")


def parse_file(path):
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")

    meta = {}
    topics = []
    cur_topic = None
    cur_kp = None
    last_field = None

    for line in lines:
        s = line.strip()
        if s.startswith("== 文档结束"):
            cur_topic = None
            cur_kp = None
            last_field = None
            continue

        m = topic_re.match(s)
        if m:
            cur_topic = {"id": m.group(1), "name": m.group(2).strip(), "knowledge_points": []}
            topics.append(cur_topic)
            cur_kp = None
            last_field = None
            continue

        m = kp_re.match(s)
        if m:
            kid = m.group(1)
            cur_kp = {"id": kid, "name": m.group(2).strip()}
            for k in FIELD_MAP.values():
                cur_kp[k] = ""
            # parent 指向其父级 id：
            #   三级 id (N.M.x)   -> parent = N.M  （group，兼容旧格式）
            #   四级 id (N.M.x.y) -> parent = N.M.x（sub-group）
            parts = kid.split(".")
            if len(parts) == 3:
                cur_kp["parent"] = ".".join(parts[:2])
            elif len(parts) == 4:
                cur_kp["parent"] = ".".join(parts[:3])
            cur_topic["knowledge_points"].append(cur_kp)
            last_field = None
            continue

        # meta 块（任何 Topic 之前）
        if cur_topic is None:
            fm = meta_re.match(s)
            if fm and fm.group(1) in META_FIELDS:
                meta[fm.group(1)] = fm.group(2).strip()
            continue

        # 知识点字段行
        if cur_kp is not None:
            fm = field_re.match(line)
            if fm:
                key = fm.group(1)
                if key in FIELD_MAP:
                    val = fm.group(2).strip()
                    if key == "Spike提示词":
                        val = val.strip("「」")
                    cur_kp[FIELD_MAP[key]] = val
                    last_field = FIELD_MAP[key]
                else:
                    last_field = None
            else:
                # 续行（字段值跨行）
                if last_field and s:
                    cur_kp[last_field] += "\n" + s

    # 拆分 分组 / 子分组 / 知识点（支持 2/3/4 级）：
    #   两级（== N.M ==）无 10 字段 -> group
    #   三级（== N.M.x ==）无 10 字段 -> sub-group（parent=group），兼容旧：有字段则为 kp
    #   四级（== N.M.x.y ==）有且应有 10 字段 -> kp（parent=sub-group）
    two_level_re = re.compile(r"^\d+\.\d+$")
    three_level_re = re.compile(r"^\d+\.\d+\.\d+$")
    for t in topics:
        groups = []
        sub_groups = []
        kept = []
        for k in t["knowledge_points"]:
            has_field = any(str(k.get(v, "")).strip() for v in FIELD_MAP.values())
            kid = k["id"]
            if (not has_field) and two_level_re.match(kid):
                groups.append({"id": kid, "name": k["name"]})
            elif (not has_field) and three_level_re.match(kid):
                sub_groups.append({"id": kid, "name": k["name"], "parent": ".".join(kid.split(".")[:2])})
            else:
                kept.append(k)
        t["knowledge_points"] = kept
        t["groups"] = groups
        t["sub_groups"] = sub_groups
    return meta, topics


def main():
    os.makedirs(OUT, exist_ok=True)
    all_subjects = []
    stats = []

    for fn in sorted(os.listdir(SRC)):
        if not fn.endswith(".txt"):
            continue
        fm = file_re.search(fn)
        if not fm:
            continue
        subject, syllabus = fm.group(1), fm.group(2)
        meta, topics = parse_file(os.path.join(SRC, fn))

        kp_count = sum(len(t["knowledge_points"]) for t in topics)
        data = {
            "subject": subject,
            "syllabus": syllabus,
            "exam_board": "CAIE",
            "meta": meta,
            "topics": topics,
        }

        out_path = os.path.join(OUT, fn.replace(".txt", ".json"))
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

        all_subjects.append(data)
        stats.append((subject, syllabus, len(topics), kp_count, out_path))

    # 合并索引
    merged = {"exam_board": "CAIE", "subjects": all_subjects}
    merged_path = os.path.join(OUT, "all_knowledge.json")
    with open(merged_path, "w", encoding="utf-8") as f:
        json.dump(merged, f, ensure_ascii=False, indent=2)

    # 同步副本写入前端 Vite 数据目录，保持 web 端 import 永远是最新的
    os.makedirs(WEB_DATA, exist_ok=True)
    for fn in os.listdir(OUT):
        if fn.endswith(".json"):
            shutil.copy(os.path.join(OUT, fn), os.path.join(WEB_DATA, fn))

    # 报告
    total_kp = sum(s[3] for s in stats)
    print("=== Stage 2 解析报告 ===")
    for subject, syllabus, nt, nkp, p in stats:
        print(f"  {subject} {syllabus}: {nt} topics / {nkp} knowledge points -> {os.path.basename(p)}")
    print(f"  合并索引 -> all_knowledge.json (总知识点 {total_kp})")
    print("=== 完成 ===")


if __name__ == "__main__":
    main()
