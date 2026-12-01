"""Diagramme de Gantt du projet : sprints, user stories et jalons."""
import datetime as dt

import matplotlib
matplotlib.use("Agg")
import matplotlib.dates as mdates
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

D = lambda s: dt.date(2026, int(s[:2]), int(s[3:]))
INK, GRID, MUTED = "#1F2D3D", "#D5DCE5", "#5B6B7D"

PHASES = [
    ("Design Sprint de cadrage", "07-02", "07-08", "#E8772E", [
        ("Comprendre, diverger, décider", "07-02", "07-07"),
        ("Maquettes et Product Backlog", "07-07", "07-08"),
    ]),
    ("Sprint 1 : socle et collecte", "07-09", "07-22", "#2F6DB5", [
        ("Mise en place du socle", "07-09", "07-14"),
        ("US-01  Lancer une collecte", "07-09", "07-20"),
        ("US-03  Import manuel", "07-14", "07-21"),
        ("US-04  Déduplication", "07-15", "07-21"),
        ("US-02  Suivre une collecte", "07-17", "07-21"),
    ]),
    ("Sprint 2 : compréhension, scoring, suivi", "07-23", "08-05", "#149A9B", [
        ("US-06  Extraction et OCR", "07-23", "07-30"),
        ("US-07  Scoring explicable", "07-23", "07-30"),
        ("US-08  Consultation des AO", "07-23", "07-28"),
        ("US-09  Tableau de bord", "07-29", "07-30"),
        ("US-05  Planification", "07-31", "08-04"),
        ("US-10  Notifications", "07-31", "08-04"),
        ("US-11  Supervision des sources", "07-31", "08-04"),
    ]),
    ("Sprint 3 : CV, matching et sélection", "08-06", "08-19", "#6B5BC9", [
        ("US-13  Import des CV", "08-06", "08-11"),
        ("US-15  Indexation sémantique", "08-06", "08-13"),
        ("US-16  Matching AO", "08-06", "08-13"),
        ("US-14  Gestion des CV", "08-11", "08-11"),
        ("US-22  Chronologie de carrière", "08-12", "08-18"),
        ("US-20  Sélection figée", "08-14", "08-18"),
        ("US-21  Gabarits de documents", "08-14", "08-18"),
    ]),
    ("Sprint 4 : fiche de poste, génération, finalisation", "08-20", "09-02", "#C9452F", [
        ("US-17  Recherche par fiche de poste", "08-20", "08-21"),
        ("US-19  Confidentialité (anonymisation)", "08-20", "08-21"),
        ("US-18  Filtres structurés", "08-21", "08-24"),
        ("US-12  Administration du scoring", "08-24", "08-24"),
        ("US-22  Génération des documents", "08-24", "08-27"),
        ("US-23  Adaptation contrôlée (LLM)", "08-24", "08-27"),
        ("US-24  Validation et référentiel", "08-26", "08-27"),
        ("US-25  Export et audit", "08-27", "08-27"),
        ("Tests, observabilité et rapport", "08-28", "09-02"),
    ]),
]
MILESTONES = [("Maquettes validées", "07-08"), ("Revue sprint 1", "07-22"), ("Revue sprint 2", "08-05"),
              ("Revue sprint 3", "08-19"), ("Démo finale", "09-02")]

rows = []  # (label, start, end, color, kind)
for name, s, e, color, items in PHASES:
    rows.append((name, D(s), D(e), color, "phase"))
    rows += [(lab, D(a), D(b), color, "task") for lab, a, b in items]
rows.append(("Jalons", None, None, INK, "ms"))

START, END = D("07-01"), D("09-04")
n = len(rows)
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(7.6, 10.6), dpi=220)

# Week-ends en fond, grille hebdomadaire
d = START
while d <= END:
    if d.weekday() >= 5:
        ax.axvspan(d, d + dt.timedelta(1), color="#F1F3F6", lw=0, zorder=0)
    d += dt.timedelta(1)
for d in mdates.drange(D("07-06"), END, dt.timedelta(7)):
    ax.axvline(d, color=GRID, lw=0.7, zorder=1)

for i, (label, s, e, color, kind) in enumerate(rows):
    y = n - 1 - i
    if kind == "phase":
        ax.axhspan(y - 0.5, y + 0.5, color=color, alpha=0.07, lw=0, zorder=0)
        left, width = mdates.date2num(s), (e - s).days + 1
        ax.add_patch(FancyBboxPatch((left, y - 0.32), width, 0.64, boxstyle="round,pad=0,rounding_size=0.25",
                                    fc=color, ec="none", zorder=3, mutation_aspect=0.25))
        ax.text(left + width + 0.4, y, f"{s:%d/%m} – {e:%d/%m}", va="center", ha="left",
                fontsize=7.8, color=color, fontweight="bold", zorder=4)
    elif kind == "task":
        left, width = mdates.date2num(s), (e - s).days + 1
        ax.add_patch(FancyBboxPatch((left + 0.08, y - 0.24), width - 0.16, 0.48,
                                    boxstyle="round,pad=0,rounding_size=0.2", fc=color, alpha=0.72,
                                    ec="none", zorder=3, mutation_aspect=0.25))
    else:
        for lab, day in MILESTONES:
            x = mdates.date2num(D(day)) + 0.5
            ax.scatter([x], [y], marker="D", s=34, color=INK, zorder=4)
            ax.text(x, y - 0.45, lab.replace(" ", chr(10), 1), ha="center", va="top", fontsize=7.4,
                    color=INK, linespacing=1.0)
            ax.axvline(x, color=INK, lw=0.6, ls=(0, (2, 2)), alpha=0.35, zorder=1)

ax.set_yticks(range(n))
ax.set_yticklabels([r[0] for r in reversed(rows)])
for tick, r in zip(ax.get_yticklabels(), list(reversed(rows))):
    if r[4] == "phase":
        tick.set_fontweight("bold"); tick.set_color(r[3]); tick.set_fontsize(9)
    elif r[4] == "ms":
        tick.set_fontweight("bold"); tick.set_color(INK); tick.set_fontsize(9)
    else:
        tick.set_fontsize(8.6); tick.set_color(INK)
ax.tick_params(axis="y", length=0, pad=6)
ax.set_ylim(-1.6, n - 0.3)

# Axe des dates en haut : lundi de chaque semaine + numéro de semaine du stage
ax.set_xlim(START, END)
ax.xaxis.tick_top()
mondays = [D("07-06") + dt.timedelta(7 * k) for k in range(9)]
ax.set_xticks(mondays)
ax.set_xticklabels([f"{m:%d/%m}" for m in mondays], fontsize=8, color=MUTED)
ax.tick_params(axis="x", length=0, pad=3)
for sp in ax.spines.values():
    sp.set_visible(False)

fig.tight_layout()
fig.savefig("diag/01_gantt.png", dpi=220, facecolor="white")
print("ok")
