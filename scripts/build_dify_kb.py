#!/usr/bin/env python3
"""
build_dify_kb.py — 将 all_knowledge.json 转为 Dify 知识库 Markdown。

用法:
    python scripts/build_dify_kb.py

输出:
    output/dify_kb/          Dify 可直接上传的 Markdown 文件
        Dify_KB_Chemistry_0620.md
        Dify_KB_Mathematics_0580.md
        Dify_KB_Physics_0625.md

设计思路:
    - 每科一个 Markdown 文件，文件内按 Topic / Sub-topic / Knowledge Point 分层标题。
    - 每个知识点保留：定义（英）、例题、国内对照、考点、易错点、Spike 提示词。
    - 叙事/story 去掉（适合人机聊天但占检索上下文），viz/lab 压缩为参考链接。
    - Dify 知识库最佳实践：段落之间保持语义边界，标题层级清晰，方便检索分块。
"""

import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "all_knowledge.json"
OUT_DIR = ROOT / "output" / "dify_kb"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def clean_md(text: str) -> str:
    """清理多行文本，保留 Markdown 段落，移除多余空行。"""
    if not isinstance(text, str):
        return ""
    # 去掉首尾空白，统一换行
    text = text.strip().replace("\r\n", "\n").replace("\r", "\n")
    # 连续 3+ 空行压缩为 2 个
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text


def fmt_field(label: str, value: str) -> str:
    v = clean_md(value)
    if not v:
        return ""
    return f"**{label}：** {v}\n\n"


def build_subject_md(subject_obj: dict) -> str:
    lines: list[str] = []
    subject_name = subject_obj.get("subject", "Unknown")
    syllabus = subject_obj.get("syllabus", "")
    lines.append(f"# {subject_name} ({syllabus})\n")
    lines.append(f"考纲来源：CAIE IGCSE {syllabus} 2025–2026\n\n")
    lines.append("---\n\n")

    topics = subject_obj.get("topics") or []
    for topic in topics:
        topic_name = topic.get("name", "")
        if not topic_name:
            continue
        lines.append(f"## {topic_name}\n\n")

        kps = topic.get("knowledge_points") or []
        for kp in kps:
            kp_id = kp.get("id", "")
            kp_name = kp.get("name", "")
            if not kp_name:
                continue
            lines.append(f"### {kp_id} {kp_name}\n\n")

            lines.append(fmt_field("英文术语", kp.get("en_term", "")))
            lines.append(fmt_field("定义", kp.get("def_intl", "")))
            lines.append(fmt_field("例题", kp.get("examples", "")))
            lines.append(fmt_field("国内课程对照", kp.get("cn_ref", "")))
            lines.append(fmt_field("考点", kp.get("exam", "")))
            lines.append(fmt_field("易错点", kp.get("pitfall", "")))

            # Spike 提示词：保留，让 Dify 知道知识点与 AI 助教的对应
            lines.append(fmt_field("AI 助教引导", kp.get("spike_prompt", "")))

            # 可视化 / 实验：压缩为列表引用
            viz = clean_md(kp.get("viz", ""))
            lab = clean_md(kp.get("lab", ""))
            if viz or lab:
                lines.append("**参考资源：**\n")
                if viz:
                    lines.append(f"- 可视化：{viz}\n")
                if lab:
                    lines.append(f"- 实验仿真：{lab}\n")
                lines.append("\n")

            lines.append("---\n\n")

    return "".join(lines)


def main() -> int:
    if not SRC.exists():
        print(f"错误：找不到 {SRC}", file=sys.stderr)
        return 1

    data = json.loads(SRC.read_text(encoding="utf-8"))
    subjects = data.get("subjects") or []
    if not subjects:
        print("错误：all_knowledge.json 中无 subjects", file=sys.stderr)
        return 1

    for subj in subjects:
        name = subj.get("subject", "unknown")
        code = subj.get("syllabus", "")
        md = build_subject_md(subj)
        safe_name = name.replace(" ", "_").replace("/", "_")
        out_path = OUT_DIR / f"Dify_KB_{safe_name}_{code}.md"
        out_path.write_text(md, encoding="utf-8")
        print(f"  已生成 {out_path}  ({len(md)} 字符)")

    print(f"\n✅ 输出目录：{OUT_DIR}")
    print("提示：在 Dify 知识库 → 文档 → 上传文件，把这三个 .md 拖入即可。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
