import re

path = r"C:/Users/joelz/WorkBuddy/2026-08-17-22-52-26/SpikeNotes/knowledge/REVIEW_v5_chem_batch1.txt"

with open(path, encoding="utf-8") as f:
    content = f.read()

lines = content.split("\n")
trailing_nl = content.endswith("\n")

out = []
kp_count = 0
inserted = 0
deleted_titles = 0
state = "normal"

title_re = re.compile(r"^==\s+(\S.*?)\s*==\s*$")
id_re = re.compile(r"\d+\.\d+\.\d+\.\d+")
q_re = re.compile(r"^\s*Q\d+\.")
a_re = re.compile(r"^\s*答：")

for idx, line in enumerate(lines):
    m = title_re.match(line)
    if m:
        inner = m.group(1)
        if id_re.search(inner):
            out.append(line)
            kp_count += 1
            state = "in_kp"
            j = idx + 1
            if j < len(lines) and lines[j].rstrip() == "  练习题：":
                pass
            else:
                out.append("  练习题：")
                inserted += 1
        else:
            deleted_titles += 1
            state = "header_desc"
        continue

    if state == "header_desc":
        if line.strip() == "":
            out.append(line)
            state = "normal"
            continue
        out.append("「" + line.strip() + "」")
        continue

    if q_re.match(line):
        out.append("    " + line.lstrip())
        continue
    if a_re.match(line):
        out.append("        " + line.lstrip())
        continue
    if line.rstrip() == "  练习题：":
        out.append(line)
        continue

    out.append(line)

result = "\n".join(out)
if trailing_nl:
    result += "\n"

with open(path, "w", encoding="utf-8") as f:
    f.write(result)

print("kp=%d inserted=%d deleted_titles=%d" % (kp_count, inserted, deleted_titles))
