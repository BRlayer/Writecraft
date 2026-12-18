"""Build the rhymes dictionary from hunspell-es.

Reads es_ES.dic + es_ES.aff, expands affixes (optional), and writes a grouped
JSON: { "<termination>": ["word1", "word2", ...] }.

Usage:
    uv run python scripts/build_rhymes_dict.py \
        --dic /path/to/es_ES.dic \
        --aff /path/to/es_ES.aff \
        --out frontend/src/toolkit/data/rhymes.json

Options:
    --no-expand-affixes   Skip affix expansion (faster, smaller, but misses
                          inflected forms like plurals or conjugated verbs).
    --min-length N        Ignore words shorter than N (default: 3).
    --max-words N         Keep at most N words (most common first, by length).
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

# Vowels (Spanish, including accented and ü).
VOWELS = set("aeiouáéíóúü")
STRONG_VOWELS = set("aeoáéó")
WEAK_VOWELS = set("iuüíú")
ACCENTED_VOWELS = set("áéíóú")

CLEAN_RE = re.compile(r"[^a-záéíóúüñ]")


# ---------- Affix expansion ----------


def parse_aff(aff_path: Path) -> dict[str, list[tuple[str, str, str]]]:
    """Parse the .aff file into PFX/SFX rules.

    Returns {"PFX": [(flag, strip, add), ...], "SFX": [...]}.
    """
    rules: dict[str, list[tuple[str, str, str]]] = {"PFX": [], "SFX": []}
    for line in aff_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) < 4:
            continue
        kind = parts[0].upper()
        if kind not in ("PFX", "SFX"):
            continue
        # Format: SFX flag strip add condition [morph]
        # Example: SFX S 0 s .     (add "s" to form plural)
        flag = parts[1]
        strip = parts[2]
        add = parts[3]
        if strip == "0":
            strip = ""
        if add == "0":
            add = ""
        rules[kind].append((flag, strip, add))
    return rules


def expand_word(word: str, flags: str, rules: dict[str, list[tuple[str, str, str]]]) -> list[str]:
    """Return the word plus all its affixed forms (PFX and SFX)."""
    forms = [word]
    for kind, rule_list in rules.items():
        for flag, strip, add in rule_list:
            if flag not in flags:
                continue
            if kind == "SFX":
                if word.endswith(strip):
                    base = word[: len(word) - len(strip)] if strip else word
                    forms.append(base + add)
            else:  # PFX
                if word.startswith(strip):
                    base = word[len(strip):] if strip else word
                    forms.append(add + base)
    # Deduplicate.
    return list(dict.fromkeys(forms))


# ---------- Syllable / rhyme helpers (mirror of poetry.js) ----------


def is_vowel(ch: str) -> bool:
    return ch in VOWELS


def stressed_vowel_index(word: str) -> int:
    """Return the index of the stressed vowel in a Spanish word."""
    if not word:
        return -1
    for i, ch in enumerate(word):
        if ch in ACCENTED_VOWELS:
            return i
    last_char = word[-1]
    is_llana = last_char in VOWELS or last_char in ("n", "s")
    # Find vowel clusters (nuclei).
    vowel_positions: list[int] = []
    i = 0
    while i < len(word):
        if is_vowel(word[i]):
            start = i
            while i < len(word) and is_vowel(word[i]):
                i += 1
            nucleus_idx = start
            for k in range(start, i):
                if word[k] in STRONG_VOWELS:
                    nucleus_idx = k
            vowel_positions.append(nucleus_idx)
        else:
            i += 1
    if not vowel_positions:
        return -1
    if is_llana:
        return vowel_positions[-2] if len(vowel_positions) >= 2 else vowel_positions[0]
    return vowel_positions[-1]


def consonante_ending(word: str) -> str:
    idx = stressed_vowel_index(word)
    return word[idx:] if idx >= 0 else word


def asonante_ending(word: str) -> str:
    idx = stressed_vowel_index(word)
    if idx < 0:
        return ""
    tail = word[idx:]
    return "".join(ch for ch in tail if ch in VOWELS)


# ---------- Main ----------


def load_words(dic_path: Path, aff_path: Path | None, expand: bool) -> list[str]:
    lines = dic_path.read_text(encoding="utf-8", errors="ignore").splitlines()
    if not lines:
        return []
    # First line is a count.
    try:
        int(lines[0].strip())
        lines = lines[1:]
    except ValueError:
        pass  # some .dic files omit the count

    rules = parse_aff(aff_path) if (expand and aff_path and aff_path.is_file()) else {}

    words: set[str] = set()
    for line in lines:
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        # Format: word/flags
        if "/" in line:
            word, flags = line.split("/", 1)
        else:
            word, flags = line, ""
        word = CLEAN_RE.sub("", word.lower())
        if not word:
            continue
        if expand and flags and rules:
            for form in expand_word(word, flags, rules):
                if form:
                    words.add(form)
        else:
            words.add(word)
    return sorted(words)


def build_dict(words: list[str], min_length: int = 3) -> dict[str, dict[str, list[str]]]:
    """Group words by consonant AND assonant endings."""
    groups_consonant: dict[str, list[str]] = {}
    groups_assonant: dict[str, list[str]] = {}
    for w in words:
        if len(w) < min_length:
            continue
        ce = consonante_ending(w)
        ae = asonante_ending(w)
        if ce:
            groups_consonant.setdefault(ce, []).append(w)
        if ae:
            groups_assonant.setdefault(ae, []).append(w)

    for groups in (groups_consonant, groups_assonant):
        for k in groups:
            groups[k] = sorted(set(groups[k]))

    return {
        "consonant": dict(sorted(groups_consonant.items(), key=lambda kv: (-len(kv[1]), kv[0]))),
        "assonant": dict(sorted(groups_assonant.items(), key=lambda kv: (-len(kv[1]), kv[0]))),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dic", required=True, type=Path)
    parser.add_argument("--aff", type=Path, default=None)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--no-expand-affixes", action="store_true")
    parser.add_argument("--min-length", type=int, default=3)
    args = parser.parse_args()

    expand = not args.no_expand_affixes
    print(f"Reading {args.dic} (expand affixes: {expand})…")
    words = load_words(args.dic, args.aff, expand=expand)
    print(f"  {len(words)} words loaded.")

    groups = build_dict(words, min_length=args.min_length)
    total = sum(len(v) for v in groups["consonant"].values())
    print(f"  {len(groups['consonant'])} consonant groups, {len(groups['assonant'])} assonant groups")
    print(f"  {total} words total.")

    payload = {
        "schema_version": 1,
        "source": "hunspell-es (LibreOffice dictionaries)",
        "consonant": groups["consonant"],
        "assonant": groups["assonant"],
    }
    args.out.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    size_kb = args.out.stat().st_size / 1024
    print(f"Wrote {args.out} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()