"""Unify all numeric corner radii to 12px across web/src.
Preserves rounded-full (999), circular (50%), and deliberate square (0)."""
import re, pathlib

ROOT = pathlib.Path(r"C:/Users/joelz/WorkBuddy/2026-08-17-22-52-26/SpikeNotes/web/src")

# Match `borderRadius:` followed by a 1-20 literal (optionally quoted, optionally 'px').
# Negative lookahead prevents partial matches of 999 / 100 and blocks 50%.
pattern = re.compile(
    r"(borderRadius\s*:\s*['\"]?)"      # pre incl. optional opening quote
    r"(?:[1-9]|1[0-9]|20)"              # number 1..20 only
    r"(px)?(['\"]?)"                     # px suffix + optional closing quote
    r"(?![\d%])"                         # not followed by digit or %
)

stats = {}
for p in ROOT.rglob("*"):
    if p.suffix not in (".ts", ".tsx"):
        continue
    text = p.read_text(encoding="utf-8")
    new, n = pattern.subn(
        lambda m: m.group(1) + "12" + (m.group(2) or "") + (m.group(3) or ""),
        text,
    )
    if n:
        stats[str(p)] = n
        p.write_text(new, encoding="utf-8")

print(f"changed files: {len(stats)}")
for f, n in sorted(stats.items()):
    print(f"  {n:3d}  {f}")
