"""Build the portfolio pages under work/ from the PROJECTS list below.

Each page frames one entry from the landing page's "How I see myself" list:
a preview, what it is, why it exists and how it's built, with a button that
opens the full standalone piece and links to the previous and next project,
so no page is a dead end.

    python3 tools/build_work.py        # run from the repo root

Since the browser editor (/edit/) arrived, the pages under work/ can be edited
live, so they may now be newer than this list. Running this overwrites them:
copy any edits back into PROJECTS first, or only use it to add a new page.
"""
from __future__ import annotations

import html
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "work"

ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4"/></svg>'

PROJECTS = [
    {
        "slug": "atriums",
        "as": "A builder",
        "title": "Atriums AI",
        "lede": "A room where a team talks through an idea and AI builds the first version before the meeting ends.",
        "cta": ("Visit atriums.ai", "https://www.atriums.ai/", "Opens the live product"),
        "shots": [
            ("atriums-1.jpg", "The front door: start a meeting, or join one with a code."),
            ("atriums-2.jpg", "Inside a room: an idea from the conversation lands on the board as a design, ready to hand to a coding agent."),
        ],
        "what": [
            "Two people talk. Atriums listens, distills the ideas worth building out of the conversation, and lands each one on a shared board as a design. You can also type an idea, or bring an existing project into the room.",
            "Hand a design to Build and your connected coding agent makes a working prototype while the meeting continues. Ideas move from the board to a list to live prototypes the whole room can open.",
        ],
        "why": [
            "Most meetings end with a list of things someone will build later. I wanted the meeting to end with the thing itself, so the next conversation starts from something real.",
            "It's the same pull I felt at Binghamton and the same stubbornness from the magic book, now with ten years of product work behind it.",
        ],
        "how": [
            "A FastAPI backend holds each room on a WebSocket: presence, transcript and the idea board. Coding agents run as sandboxed subprocesses and their prototypes are served back live. The frontend is React and Vite with WebRTC audio, there is an iOS app in Swift, and it all ships as one Docker container on Railway.",
        ],
        "facts": [("Role", "Founder, building after hours"), ("Status", "Live"), ("Made with", "Python, FastAPI, React, WebRTC, Swift, Claude Code, OpenAI Codex")],
    },
    {
        "slug": "ai-in-banking",
        "as": "An expert",
        "title": "AI in investment banking",
        "lede": "I bring AI into an investment bank and make it stick: from the firm's first LLM app to an agent the whole division uses.",
        "cta": ("View my LinkedIn", "https://www.linkedin.com/in/juliuscgonzalez", "Full history and recommendations"),
        "figs": [
            ("1st", "LLM-powered application at Jefferies, which I led to launch", True),
            ("10%", "more done by junior bankers after the Rogo AI agent rollout", False),
            ("1,500", "investment banking professionals using the products I lead", False),
            ("200+", "of them senior bankers", False),
            ("$2B+", "in M&A sell-side deals supported by my analysis", False),
        ],
        "what": [
            "As Product Strategist in Investment Banking at Jefferies, now Vice President, I set the strategy for a portfolio of internal and external fintech products used across the division.",
            "I led data scientists, engineers, delivery and business leaders to launch the firm's first LLM-powered application. I then led the division-wide rollout of Rogo, an AI agent for investment banking, owning the vendor partnership, the rollout and adoption. I'm now piloting an always-on AI agent for senior bankers ahead of a broader rollout.",
        ],
        "why": [
            "Bankers don't adopt tools because they're new; they adopt them when they save time on a live deal. The work is less about the model and more about fitting it into how a deal team actually runs.",
        ],
        "how": [
            "I started as a Data Analyst at Jefferies, running SQL and Python for sell-side deals and automating the team's reporting. Before that, at Avero, I owned a sales, onboarding and billing platform, cut new-customer churn by 11%, and moved the company onto Snowflake and Power BI so anyone could see live numbers without waiting for a report.",
        ],
        "heads": ("What I do", "How I think about it", "How I got here"),
        "facts": [("Where", "Jefferies, New York"), ("Since", "October 2021"), ("Before", "Avero, 2016 to 2021"), ("Strengths", "Product strategy, AI adoption, billing systems, SQL and Python")],
    },
    {
        "slug": "storybook",
        "as": "A storyteller",
        "title": "The storybook",
        "lede": "How I got here, told as a short illustrated book whose pages turn.",
        "cta": ("Open the storybook", "/story/", "Best on a laptop; works on a phone"),
        "shots": [
            ("story-1.jpg", "The frontispiece map and the title page, with contents."),
            ("story-2.jpg", "Finance and data, with the decade drawn to scale in Figure 2."),
        ],
        "what": [
            "Eighteen pages, from eleven years in the Dominican Republic to New York, community college, Binghamton, a magic book whose CTO quit, and the decade of product and data work after it.",
        ],
        "why": [
            "A resume lists what happened. A story explains why. I wanted something people would actually turn the pages of.",
            "The look borrows from Edward Tufte's books on information design, blended with a Tudor printed book: footnotes, a to-scale timeline, a leather cover and a hand-drawn chart of the route.",
        ],
        "how": [
            "One HTML file with no libraries. The pages turn with CSS 3D transforms and respond to clicks, swipes and the keyboard. The map is drawn on Mercator's projection from Natural Earth data, projected in Python, and the reader can switch between four typefaces.",
        ],
        "facts": [("Year", "2026"), ("Pages", "18"), ("Made with", "HTML, CSS, JavaScript, Python, Natural Earth data")],
    },
    {
        "slug": "codex",
        "as": "A tinkerer",
        "title": "The codex",
        "lede": "My work drawn like a page of Leonardo's notebooks, with the data inside the sentences.",
        "cta": ("Open the codex", "/codex/", "One page; scroll to read"),
        "shots": [
            ("codex-1.jpg", "Of time: the text wraps around a drawn ascent, and small bars sit inside the sentences."),
            ("codex-2.jpg", "A machine for turning talk into things: Atriums drawn as a lettered mechanism."),
        ],
        "what": [
            "One folio about my work where the graphics live inside the writing: lettered diagrams the text walks through, word-sized bars on a shared time scale, tally marks for customers, and 1,500 users drawn as a sunflower of dots.",
        ],
        "why": [
            "Tufte shows a page of Leonardo's notes where the drawings and the words share the same lines. I wanted to see whether a career could be told that way, with every number from my resume and none invented.",
        ],
        "how": [
            "Hand-written SVG with a slight pen wobble from an SVG filter. Text wraps around the drawings' real shapes with CSS shape-outside, the dots are placed by the golden angle, and the motto at the end is written backwards until you tap it.",
        ],
        "facts": [("Year", "2026"), ("Format", "Single page"), ("Made with", "HTML, CSS, hand-written SVG")],
    },
]


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def paras(ps: list[str]) -> str:
    return "".join(f"<p>{esc(p)}</p>" for p in ps)


def page(i: int, p: dict) -> str:
    n = len(PROJECTS)
    prev, nxt = PROJECTS[(i - 1) % n], PROJECTS[(i + 1) % n]
    label, href, note = p["cta"]
    external = href.startswith("http")
    tgt = ' target="_blank" rel="noopener"' if external else ""
    cta = f'<div class="cta"><a class="btn" href="{esc(href)}"{tgt}>{esc(label)} {ARROW}</a><span class="mute">{esc(note)}</span></div>'

    visual = ""
    for j, (img, cap) in enumerate(p.get("shots", [])[:1]):
        visual += f'<figure class="shot"><a href="{esc(href)}"{tgt} aria-label="{esc(label)}"><img src="/work/img/{img}" alt="{esc(cap)}" width="1600" height="1000"></a><figcaption>{esc(cap)}</figcaption></figure>'
    if "figs" in p:
        visual += '<div class="figs">' + "".join(
            f'<div><b{" class=acc" if acc else ""}>{esc(v)}</b><span>{esc(t)}</span></div>' for v, t, acc in p["figs"]
        ) + "</div>"
    second = ""
    if len(p.get("shots", [])) > 1:
        img, cap = p["shots"][1]
        second = f'<figure class="shot"><a href="{esc(href)}"{tgt} aria-label="{esc(label)}"><img src="/work/img/{img}" alt="{esc(cap)}" width="1600" height="1000" loading="lazy"></a><figcaption>{esc(cap)}</figcaption></figure>'

    h1, h2, h3 = p.get("heads", ("What it is", "Why", "How it's built"))
    facts = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in p["facts"])
    search = (
        f"A portfolio page for {p['title']}, one of the projects on a personal website. "
        "It shows a large preview, sections on what it is, why it was made and how it is built, a short list of facts, "
        "a button that opens the full piece, and links to the previous and next project. It resembles a case study page in a designer's portfolio."
    )
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(p['title'])} · Julius Gonzalez</title>
<meta name="description" content="{esc(p['lede'])}">
<link rel="canonical" href="https://juliuscgonzalez.com/work/{p['slug']}/">
<meta name="claude:search" content="{esc(search)}">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<main class="wrap wide">
  <nav class="top" aria-label="Site"><a href="/">&larr; Julius Gonzalez</a><span>{i + 1} of {n}</span></nav>
  <p class="kicker">{esc(p['as'])}</p>
  <h1>{esc(p['title'])}</h1>
  <p class="lede">{esc(p['lede'])}</p>
  {cta}
  {visual}
  <div class="cols">
    <div>
      <h2>{esc(h1)}</h2>{paras(p['what'])}
      <h2>{esc(h2)}</h2>{paras(p['why'])}
      <h2>{esc(h3)}</h2>{paras(p['how'])}
    </div>
    <aside><dl class="facts">{facts}</dl></aside>
  </div>
  {second}
  <div class="end">
    {cta}
    <nav class="pn" aria-label="More work">
      <a href="/work/{prev['slug']}/"><small>&larr; Previous</small>{esc(prev['title'])}</a>
      <a class="n" href="/work/{nxt['slug']}/"><small>Next &rarr;</small>{esc(nxt['title'])}</a>
    </nav>
  </div>
</main>
</body>
</html>
"""


def main() -> None:
    for i, p in enumerate(PROJECTS):
        d = OUT / p["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(page(i, p))
        print("wrote", d.relative_to(ROOT) / "index.html")


if __name__ == "__main__":
    main()
