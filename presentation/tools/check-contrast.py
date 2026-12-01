"""WCAG AA check for every text and background pair in style-brief.md. Exits 1 on a failure."""
import sys


def luminance(hex_colour):
    h = hex_colour.lstrip("#")
    channels = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


LIGHT = {"bg": "#F6F8FA", "surface": "#FFFFFF"}
NAVY = {"bg": "#19294B", "surface": "#22355E"}
TEXT_PAIRS = [
    ("light", LIGHT, {
        "text": "#19294B", "muted": "#4A5875", "primary-ink": "#007D72", "deep": "#005476",
        "coral-ink": "#C8341F", "llm-ink": "#9A6400", "success": "#0F7B52", "warning": "#A85B00",
    }),
    ("navy", NAVY, {
        "text": "#F2F5F9", "muted": "#A9B6CC", "primary": "#2FD9C7", "llm": "#F5B83D",
        "coral": "#FF7A6E", "coral-ink": "#FF8E84",
    }),
]
EXTRA = [
    ("white on rule block top", "#FFFFFF", "#1F7C9F", 3.0),
    ("navy on local block top", "#19294B", "#33C7B9", 3.0),
    ("navy on LLM block top", "#19294B", "#FFD877", 3.0),
    ("navy on human block top", "#19294B", "#FF8278", 3.0),
    ("white on callout coral, large numeral", "#FFFFFF", "#FD4640", 3.0),
    ("white on deadline tag", "#FFFFFF", "#C8341F", 4.5),
    ("zone label on rejected band", "#F2F5F9", "#4A5D8A", 4.5),
    ("zone label on flagged band", "#F2F5F9", "#34497A", 4.5),
    ("muted title stops on navy band", "#A9B6CC", "#19294B", 4.5),
]

failed = 0
for theme, grounds, inks in TEXT_PAIRS:
    for ink_name, ink in inks.items():
        for ground_name, ground in grounds.items():
            value = ratio(ink, ground)
            ok = value >= 4.5
            failed += not ok
            print(f"{'ok  ' if ok else 'FAIL'} {value:5.2f}  {theme}: {ink_name} on {ground_name}")
for name, ink, ground, floor in EXTRA:
    value = ratio(ink, ground)
    ok = value >= floor
    failed += not ok
    print(f"{'ok  ' if ok else 'FAIL'} {value:5.2f}  {name} (floor {floor})")
print("failures:", failed)
sys.exit(1 if failed else 0)
