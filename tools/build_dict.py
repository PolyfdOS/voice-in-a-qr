"""Turn cmudict.dict into the compact data/dict.txt used by src/frontend.js.

Usage: python3 tools/build_dict.py path/to/cmudict.dict
Each phoneme becomes one letter; a digit before a vowel is its stress (1 primary, 2 secondary).
"""
import re
import sys
from pathlib import Path

CODES = dict(zip(
    "AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH".split(),
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLM",
))
out = []
for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    word, _, phones = line.split("#")[0].strip().partition(" ")
    if not re.fullmatch(r"[a-z][a-z']*", word):  # skips variants such as "read(2)" and abbreviations
        continue
    code = ""
    for p in phones.split():
        stress = p[-1] if p[-1] in "12" else ""
        code += stress + CODES[p.rstrip("012")]
    out.append(f"{word} {code}")
Path(__file__).parent.parent.joinpath("data/dict.txt").write_text("\n".join(out) + "\n")
print(len(out), "words")
