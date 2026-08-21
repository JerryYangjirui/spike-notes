"""批量把全站 borderRadius: 12 / '12px' / "12px" 统一改成 8 / '8px' / "8px"。
保留 0（方形）、999（pill 早期遗留）、50%（圆形装饰球）。
"""
import re, pathlib
from collections import Counter

ROOT = pathlib.Path(r"C:/Users/joelz/WorkBuddy/2026-08-17-22-52-26/SpikeNotes/web/src")

changes = []
for p in ROOT.rglob("*"):
    if p.suffix not in (".tsx", ".ts"):
        continue
    s = p.read_text(encoding="utf-8")
    s2 = s
    s2 = re.sub(r"borderRadius:\s*12\b",  "borderRadius: 8",  s2)
    s2 = re.sub(r"borderRadius:\s*'12px'", "borderRadius: '8px'",  s2)
    s2 = re.sub(r'borderRadius:\s*"12px"', 'borderRadius: "8px"', s2)
    n = (
        s.count("borderRadius: 12")
        + s.count("borderRadius: '12px'")
        + s.count('borderRadius: "12px"')
    )
    if n:
        p.write_text(s2, encoding="utf-8")
        changes.append((str(p), n))

print(f"FILES_CHANGED: {len(changes)}  TOTAL_OCCURRENCES: {sum(n for _, n in changes)}")
for f, n in changes[:5]:
    print(f"  {f}: {n}")
if len(changes) > 5:
    print(f"  ... and {len(changes) - 5} more")

# 验证
c = Counter()
for p in ROOT.rglob("*"):
    if p.suffix not in (".tsx", ".ts"):
        continue
    for m in re.findall(
        r'borderRadius:\s*([0-9]+|999|50%|\'[0-9]+px\'|"[0-9]+px")',
        p.read_text(encoding="utf-8"),
    ):
        c[m] += 1
print("\n--- after ---")
for k, v in c.most_common():
    print(f"  {k}: {v}")