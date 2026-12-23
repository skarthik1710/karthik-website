#!/usr/bin/env python3
"""Build public/projects.html from content/projects/.

    python3 scripts/build_projects.py

Inputs (all in content/projects/):
  template.html              page frame with /*PROJECT_ALIASES*/{}, <!--ENTERPRISE_CARDS-->,
                             <!--PROJECT_CARDS-->, <!--PROJECT_DETAILS-->, <!--PROJECT_STATS-->,
                             and <!--PROJECT_COUNT--> markers
  enterprise-programs.json   6 flagship Enterprise Delivery & Transformation Programs (Left Page)
  projects.json              AI Agent Platforms & Agents specs + grouping (Right Page)
  legacy-<id>.html           earlier AI agent sections (playbook links stripped at build time)

The page renders as a clean 2-page side-by-side textbook spread on desktop (Enterprise Delivery
Programs on the left page, AI Agents & Governed Platforms on the right page) with a mobile tab
switcher on smaller screens. Clicking any card on either page opens its full detail view in a
dialog (deep-linkable by #id). Zero Playbook links appear on the page.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "content", "projects")
OUT = os.path.join(ROOT, "public", "projects.html")

E = lambda s: html.escape(str(s), quote=True)


def strip_playbook_refs(markup: str) -> str:
    """Strip any legacy /playbook.html links, playbook badges, and playbook footer blocks."""
    # Remove entire "Playbook sections this build uses" column inside foot-grid
    markup = re.sub(
        r'<div>\s*<div class="mini-k">Playbook sections[^<]*</div>\s*<div class="pb-chips">.*?</div>\s*</div>',
        "",
        markup,
        flags=re.S,
    )
    # Remove inline <a class="pb-link" ...>...</a>
    markup = re.sub(r'<a class="pb-link"[^>]*>.*?</a>', "", markup, flags=re.S)
    # Remove <a class="pb-chip" ...>...</a>
    markup = re.sub(r'<a class="pb-chip"[^>]*>.*?</a>', "", markup, flags=re.S)
    # Remove SVG playbook legend item
    markup = re.sub(
        r'<span><i class="lg-node pb"[^>]*></i>[^<]*</span>',
        "",
        markup,
        flags=re.S,
    )
    # Convert SVG <a class="dg-node pb" href="/playbook.html#...">...</a> into plain <g class="dg-node">...</g>
    def _unwrap_svg_link(m):
        inner = m.group(1)
        inner = re.sub(r'<text class="dg-pb"[^>]*>.*?</text>', "", inner, flags=re.S)
        inner = re.sub(r' — how to build this \(Playbook[^)]*\)', "", inner)
        return f'<g class="dg-node">{inner}</g>'

    markup = re.sub(
        r'<a class="dg-node pb"[^>]*href="/playbook\.html[^"]*"[^>]*>(.*?)</a>',
        _unwrap_svg_link,
        markup,
        flags=re.S,
    )
    # Remove orange pb class on component cards
    markup = markup.replace('class="comp-card pb"', 'class="comp-card"')
    # Clean any remaining mention of playbook in SVG <desc>
    markup = re.sub(
        r'\s*Components outlined in orange link to the playbook section[^<]*\.',
        "",
        markup,
    )
    return markup


def wrap(text, width, max_lines):
    words, lines, cur = str(text).split(), [], ""
    for w in words:
        if len(cur) + len(w) + (1 if cur else 0) <= width:
            cur = (cur + " " + w).strip()
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1][: max(0, width - 1)].rstrip() + "…"
    return lines


# ── diagram ──────────────────────────────────────────────────────────────────────────────
W, BX, BW, PAD, GAP, NH, ROWGAP, LABEL_H, BAND_GAP, PER_ROW = 1000, 18, 964, 14, 16, 100, 14, 30, 34, 4


def step_ids(p):
    """component id -> list of (data-step, badge label) in flow order."""
    hits = {}
    for flow in p["flows"]:
        prefix = flow.get("prefix", "")
        for i, st in enumerate(flow["steps"], 1):
            key, lab = (f"{prefix.lower()}{i}", f"{prefix}{i}")
            for nid in st.get("nodes", []):
                hits.setdefault(nid, []).append((key, lab))
    return hits


def diagram(p):
    pid, hits = p["id"], step_ids(p)
    parts, y = [], 14
    known = {c["id"] for L in p["layers"] for c in L["components"]}
    for flow in p["flows"]:
        for st in flow["steps"]:
            for nid in st.get("nodes", []):
                if nid not in known:
                    sys.exit(f"build_projects: {pid}: flow step references unknown component '{nid}'")
    for li, layer in enumerate(p["layers"], 1):
        comps = layer["components"]
        rows = [comps[i:i + PER_ROW] for i in range(0, len(comps), PER_ROW)]
        band_h = LABEL_H + len(rows) * NH + (len(rows) - 1) * ROWGAP + PAD
        parts.append(f'<rect class="dg-band" x="{BX}" y="{y}" width="{BW}" height="{band_h}" rx="12"/>')
        parts.append(
            f'<text class="dg-layer" x="{BX + PAD}" y="{y + 21}"><tspan class="dg-layer-n">{li:02d}</tspan>  {E(layer["name"].upper())}</text>'
        )
        for ri, row in enumerate(rows):
            n = len(row)
            nw = (BW - 2 * PAD - (n - 1) * GAP) / n
            ny = y + LABEL_H + ri * (NH + ROWGAP)
            for ci, c in enumerate(row):
                nx = BX + PAD + ci * (nw + GAP)
                name_lines = wrap(c["name"], int((nw - 24) / 7.1), 2)
                tech_lines = wrap(c.get("tech", ""), int((nw - 24) / 5.4), 2) if c.get("tech") else []
                inner = [f'<rect x="{nx:.1f}" y="{ny:.1f}" width="{nw:.1f}" height="{NH}" rx="9"/>']
                ty = ny + 26
                for ln in name_lines:
                    inner.append(f'<text class="dg-name" x="{nx + 12:.1f}" y="{ty:.1f}">{E(ln)}</text>')
                    ty += 16
                ty += 2
                for ln in tech_lines:
                    inner.append(f'<text class="dg-tech" x="{nx + 12:.1f}" y="{ty:.1f}">{E(ln)}</text>')
                    ty += 13
                parts.append(f'<g class="dg-node"><title>{E(c["name"])}</title>{"".join(inner)}</g>')
                badges = hits.get(c["id"], [])[:6]
                for bi, (key, lab) in enumerate(badges):
                    cx, cy = nx + nw - 14 - (len(badges) - 1 - bi) * 23, ny
                    parts.append(
                        f'<g class="dg-badge node" data-step="{key}"><circle cx="{cx:.1f}" cy="{cy:.1f}" r="10"/><text x="{cx:.1f}" y="{cy + 0.5:.1f}">{E(lab)}</text></g>'
                    )
        y += band_h
        if li < len(p["layers"]):
            parts.append(
                f'<path class="dg-edge" d="M {W / 2:.1f} {y + 3} L {W / 2:.1f} {y + BAND_GAP - 5}" marker-end="url(#{pid}-arr)"/>'
            )
            y += BAND_GAP
    h = y + 14
    names = ", ".join(L["name"] for L in p["layers"])
    ncomp = sum(len(L["components"]) for L in p["layers"])
    svg = (
        f'<svg class="dg" viewBox="0 0 {W} {h}" role="group" aria-labelledby="{pid}-dg-title {pid}-dg-desc">\n'
        f'<title id="{pid}-dg-title">{E(p["name"])}: layered architecture</title>\n'
        f'<desc id="{pid}-dg-desc">Layers from top to bottom: {E(names)}. Numbered badges on each component match the steps listed below the diagram.</desc>\n'
        f'<defs><marker id="{pid}-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0 1 L9 5 L0 9 z" class="dg-arrow"/></marker></defs>\n' + "\n".join(parts) + "\n</svg>"
    )
    return (
        f'<figure class="arch">\n<div class="arch-head"><span class="arch-dot" aria-hidden="true"></span><span>Architecture — layered view</span>'
        f'<span class="arch-stack">{len(p["layers"])} layers · {ncomp} components</span><span class="arch-swipe" aria-hidden="true">swipe →</span></div>\n'
        f'<div class="dg-scroll" tabindex="0" role="region" aria-label="{E(p["name"])} architecture diagram (scrolls sideways on small screens)">\n{svg}\n</div>\n'
        f'<figcaption class="arch-legend"><span><i class="lg-badge" aria-hidden="true">1</i> numbered badge = flow step</span></figcaption>\n</figure>'
    )


# ── agent section ────────────────────────────────────────────────────────────────────────
def section(p):
    pid = p["id"]
    chips = "".join(f'\n<span class="proj-chip">{E(c)}</span>' for c in p.get("chips", []))
    out = [
        f'<section class="proj" id="{pid}" aria-labelledby="{pid}-title">',
        f'<div class="proj-head">\n<div class="proj-meta"><span class="sec-idx">00 / 00</span>{chips}\n</div>',
        f'<h2 class="proj-title" id="{pid}-title">{E(p["name"])}</h2>',
        f'<p class="proj-tagline">{E(p["tagline"])}</p></div>',
    ]
    rel = p.get("related")
    if rel and "playbook.html" in rel.get("href", ""):
        rel = None
    rel_html = f'<p>{E(rel["text"])} <a class="inline-link" href="{E(rel["href"])}">{E(rel["label"])} →</a></p>' if rel else ""
    out.append(f'<div class="built-on"><h3>My role</h3><p>{E(p["role"])}</p>{rel_html}</div>')
    out.append(
        '<div class="pwv">'
        f'\n<div class="pwv-card problem"><h3>Problem</h3><p>{E(p["problem"])}</p></div>'
        f'\n<div class="pwv-card what-it-does"><h3>What it does</h3><p>{E(p["what"])}</p></div>'
        f'\n<div class="pwv-card value"><h3>Value</h3><p>{E(p["value"])}</p></div>\n</div>'
    )
    out.append(diagram(p))
    for flow in p["flows"]:
        prefix = flow.get("prefix", "")
        lis = []
        for i, st in enumerate(flow["steps"], 1):
            key, lab = f"{prefix.lower()}{i}", f"{prefix}{i}"
            lis.append(
                f'<li class="flow-step" data-step="{key}" tabindex="0"><span class="flow-n" aria-hidden="true">{E(lab)}</span>'
                f'<span class="flow-txt"><span class="sr-only">Step {E(lab)}: </span>{E(st["text"])}</span></li>'
            )
        out.append(
            f'<div class="block"><h3 class="block-title"><span class="bt-k">Flow</span>{E(flow["title"])}</h3>\n'
            f'<ol class="flow" data-proj="{pid}">\n' + "\n".join(lis) + "\n</ol></div>"
        )
    comp = ['<div class="block"><h3 class="block-title"><span class="bt-k">Components</span>What each part does</h3>']
    for li, layer in enumerate(p["layers"], 1):
        cards = []
        for c in layer["components"]:
            tech = f'<div class="comp-tech">{E(c["tech"])}</div>' if c.get("tech") else ""
            cards.append(f'<div class="comp-card"><h4>{E(c["name"])}</h4><p>{E(c["role"])}</p>{tech}</div>')
        comp.append(
            f'<div class="comp-layer"><div class="comp-layer-name"><span class="cl-n">{li:02d}</span> {E(layer["name"])}</div>'
            f'<div class="comp-grid">\n' + "\n".join(cards) + "\n</div></div>"
        )
    comp.append("</div>")
    out.append("\n".join(comp))
    rows = [
        f'<div class="scope-row"><div class="scope-key">{E(c["name"])}</div><div class="scope-val">{E(c["how"])}</div></div>'
        for c in p["controls"]
    ]
    if p.get("framework"):
        items = ", ".join(p["framework"])
        rows.insert(
            0,
            f'<div class="scope-row from-fw"><div class="scope-key">From the framework</div><div class="scope-val">{E(items)} '
            f'come from the <a class="inline-link" href="#agent-framework">governed agent framework →</a></div></div>',
        )
    title = "What this agent adds" if p.get("framework") else "Guardrails built in"
    out.append(
        f'<div class="block"><h3 class="block-title"><span class="bt-k">Controls</span>{title}</h3><div class="scope controls">\n'
        + "\n".join(rows)
        + "\n</div></div>"
    )
    out.append(
        '<div class="hitl"><div class="hitl-k"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/>'
        '<path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/></svg>Human in the loop</div>'
        f'<p>{E(p["hitl"])}</p></div>'
    )
    tags = "".join(f'<span class="timeline-tag">{E(t)}</span>' for t in p["stack"])
    out.append(f'<div class="foot-grid"><div><div class="mini-k">Stack</div><div class="timeline-tags">{tags}</div></div></div>')
    out.append('<a class="to-index" href="#project-index">↑ Back to projects</a>\n</section>')
    return "\n".join(out)


# ── enterprise program cards & details ───────────────────────────────────────────────────
def enterprise_card(prog, idx, total):
    pid = prog["id"]
    bullets = "".join(f'<li>{E(h)}</li>' for h in prog["highlights"])
    return (
        f'<li><a class="pcard pcard-ent fx-spot" data-reveal href="#{pid}" aria-haspopup="dialog" aria-controls="proj-dialog">'
        f'<span class="pc-top"><span class="pc-n">{idx:02d}</span><span class="pc-chips">'
        f'<span class="proj-chip">{E(prog["client"])}</span>'
        f'<span class="proj-chip pc-period">{E(prog["period"])}</span>'
        f'</span></span>'
        f'<h3 class="pc-name">{E(prog["name"])}</h3>'
        f'<span class="pc-tag">{E(prog["tagline"])}</span>'
        f'<ul class="pc-hl">{bullets}</ul>'
        f'<span class="pc-foot"><span>Enterprise delivery</span><span class="pc-go">Read case study <span aria-hidden="true">→</span></span></span>'
        f'</a></li>'
    )


def enterprise_detail(prog, idx, total):
    pid = prog["id"]
    tags = "".join(f'<span class="timeline-tag">{E(t)}</span>' for t in prog["stack"])
    hl_rows = "".join(f'<li>{E(h)}</li>' for h in prog["highlights"])
    return "\n".join([
        f'<article class="proj" id="{pid}" aria-labelledby="{pid}-title">',
        f'<div class="proj-head"><div class="proj-meta"><span class="sec-idx">{idx:02d} / {total:02d}</span>'
        f'<span class="proj-chip">{E(prog["client"])}</span><span class="proj-chip">{E(prog["period"])}</span></div>'
        f'<h2 class="proj-title" id="{pid}-title">{E(prog["name"])}</h2>'
        f'<p class="proj-tagline">{E(prog["tagline"])}</p></div>',
        f'<div class="built-on"><h3>My role</h3><p>{E(prog["role"])}</p></div>',
        '<div class="pwv">'
        f'<div class="pwv-card problem"><h3>Problem</h3><p>{E(prog["problem"])}</p></div>'
        f'<div class="pwv-card what-it-does"><h3>Approach &amp; governance</h3><p>{E(prog["what"])}</p></div>'
        f'<div class="pwv-card value"><h3>Outcome</h3><p>{E(prog["value"])}</p></div>'
        '</div>',
        f'<div class="block"><h3 class="block-title"><span class="bt-k">Highlights</span>Key deliverables</h3>'
        f'<ul class="ent-detail-list">{hl_rows}</ul></div>',
        f'<div class="foot-grid"><div><div class="mini-k">Platforms &amp; capabilities</div><div class="timeline-tags">{tags}</div></div></div>',
        '</article>',
    ])


# ── progressive disclosure: parse each rendered agent section into parts ─────────────────
def balanced_end(s, start, tag):
    depth = 0
    for m in re.finditer(rf"<{tag}\b|</{tag}>", s[start:]):
        depth += -1 if m.group(0).startswith("</") else 1
        if depth == 0:
            return start + m.end()
    raise ValueError(f"unbalanced <{tag}> at {start}")


class Parts:
    def __init__(self, sec, pid):
        self.pid, self.rest = pid, sec
        self.head = self.pull(r'<div class="proj-head">', "div")
        self.role = self.pull(r'<div class="built-on">', "div", required=False)
        self.pwv = self.pull(r'<div class="pwv">', "div")
        self.arch = self.pull(r'<figure class="arch">', "figure")
        self.flows, self.components, self.controls = [], None, None
        while True:
            b = self.pull(r'<div class="block">', "div", required=False)
            if b is None:
                break
            kind = re.search(r'<span class="bt-k">([^<]+)</span>', b).group(1)
            if kind == "Flow":
                self.flows.append(b)
            elif kind == "Components":
                self.components = b
            elif kind == "Controls":
                self.controls = b
            else:
                sys.exit(f"build_projects: {pid}: unknown block kind {kind!r}")
        self.hitl = self.pull(r'<div class="hitl">', "div", required=False)
        self.foot = self.pull(r'<div class="foot-grid">', "div", required=False)
        self.pull(r'<a class="to-index"', "a", required=False)
        left = re.sub(r"<section[^>]*>|</section>", "", self.rest)
        if re.sub(r"<[^>]+>", "", left).strip():
            sys.exit(f"build_projects: {pid}: content outside known parts: {left.strip()[:200]!r}")
        if not (self.flows and self.components and self.controls):
            sys.exit(f"build_projects: {pid}: missing flow, components or controls block")
        self.idx = re.search(r'<span class="sec-idx">([^<]+)</span>', self.head).group(1)
        meta = re.search(r'<div class="proj-meta">(.*?)</div>', self.head, re.S).group(1)
        self.chips = re.sub(r'<span class="sec-idx">[^<]*</span>', "", meta).strip()
        self.title = re.search(r'<h2 class="proj-title"[^>]*>(.*?)</h2>', self.head, re.S).group(1).strip()
        self.tagline = re.search(r'<p class="proj-tagline">(.*?)</p>', self.head, re.S).group(1).strip()
        self.layers = []
        comp = self.components
        for m in re.finditer(r'<div class="comp-layer">', comp):
            layer = comp[m.start():balanced_end(comp, m.start(), "div")]
            nm = re.search(r'<div class="comp-layer-name">', layer)
            name_html = layer[nm.end():balanced_end(layer, nm.start(), "div") - len("</div>")]
            name_html = re.sub(r'<span class="cl-n">[^<]*</span>\s*', "", name_html).strip()
            short = re.sub(r"<[^>]+>", "", re.sub(r'<span class="cl-sub">.*?</span>', "", name_html, flags=re.S)).strip()
            cards = []
            for cm in re.finditer(r'<div class="comp-card', layer):
                if cards and cm.start() < cards[-1][1]:
                    continue
                cards.append((cm.start(), balanced_end(layer, cm.start(), "div")))
            cards = [layer[a:b] for a, b in cards]
            names = [re.sub(r"<[^>]+>", "", re.search(r"<h4>(.*?)</h4>", c, re.S).group(1)).strip() for c in cards]
            self.layers.append({"name_html": name_html, "short": short, "cards": cards, "names": names})
        if not self.layers:
            sys.exit(f"build_projects: {pid}: no component layers found")

    def pull(self, opener, tag, required=True):
        m = re.search(opener, self.rest)
        if not m:
            if required:
                sys.exit(f"build_projects: {self.pid}: missing {opener}")
            return None
        e = balanced_end(self.rest, m.start(), tag)
        frag = self.rest[m.start():e]
        self.rest = self.rest[:m.start()] + self.rest[e:]
        return frag

    @property
    def ncomp(self):
        return sum(len(L["cards"]) for L in self.layers)


def card(p, display_num):
    chips = re.sub(r'<a class="proj-chip[^"]*"[^>]*>(.*?)</a>', r'<span class="proj-chip">\1</span>', p.chips, flags=re.S)
    return (
        f'<li><a class="pcard pcard-agent fx-spot" data-reveal href="#{p.pid}" aria-haspopup="dialog" aria-controls="proj-dialog">'
        f'<span class="pc-top"><span class="pc-n">{display_num:02d}</span><span class="pc-chips">{chips}</span></span>'
        f'<h3 class="pc-name">{p.title}</h3><span class="pc-tag">{p.tagline}</span>'
        f'<span class="pc-foot"><span>{len(p.layers)} layers · {p.ncomp} components</span>'
        f'<span class="pc-go">Explore <span aria-hidden="true">→</span></span></span></a></li>'
    )


def detail(p):
    pid = p.pid
    bands = []
    for i, L in enumerate(p.layers):
        names = " · ".join(E(x) for x in L["names"])
        bands.append(
            f'<li class="band" style="--i:{i}"><button type="button" class="band-btn" aria-expanded="true" aria-controls="{pid}-L{i + 1}">'
            f'<span class="band-n">{i + 1:02d}</span><span class="band-name">{L["name_html"]}</span>'
            f'<span class="band-comps">{names}</span>'
            f'<span class="band-count" aria-label="{len(L["cards"])} components">{len(L["cards"])}</span>'
            f'<span class="band-chev" aria-hidden="true"></span></button>'
            f'<div class="band-body" id="{pid}-L{i + 1}"><div class="comp-grid">\n' + "\n".join(L["cards"]) + "\n</div></div></li>"
        )
    hl = (
        f'<section class="hl-arch" aria-label="{E(re.sub(r"<[^>]+>", "", p.title))}: architecture at a glance">'
        f'<div class="hl-head"><span class="arch-dot" aria-hidden="true"></span><span>Architecture at a glance</span>'
        f'<span class="hl-stack">{len(p.layers)} layers · {p.ncomp} components</span>'
        f'<button type="button" class="hl-all" aria-pressed="false">Expand all layers</button></div>'
        f'<p class="hl-hint">Top to bottom, from the person using it down to data and delivery. Open a layer to see its components.</p>'
        f'<ol class="bands">\n' + "\n".join(bands) + "\n</ol></section>"
    )
    panels = [
        ("flow", "Request flow", p.arch + "\n" + "\n".join(p.flows)),
        ("controls", "Controls", p.controls),
    ]
    if p.hitl:
        panels.append(("hitl", "Human in the loop", p.hitl))
    if p.foot:
        panels.append(("stack", "Stack", p.foot))
    btns = "".join(
        f'<button type="button" class="dx-btn" aria-expanded="true" aria-controls="{pid}-p-{k}">{lab}</button>'
        for k, lab, _ in panels
    )
    bodies = "\n".join(
        f'<div class="dx-panel" id="{pid}-p-{k}" role="region" aria-label="{lab}">\n{body}\n</div>'
        for k, lab, body in panels
    )
    return "\n".join([
        f'<article class="proj" id="{pid}" aria-labelledby="{pid}-title">',
        p.head, p.role or "", p.pwv, hl,
        f'<div class="dx"><div class="dx-k">Go deeper</div><div class="dx-btns">{btns}</div></div>',
        bodies, "</article>",
    ])


def main():
    enterprise = json.load(open(os.path.join(SRC, "enterprise-programs.json"), encoding="utf-8"))
    spec = json.load(open(os.path.join(SRC, "projects.json"), encoding="utf-8"))
    new = {p["id"]: p for p in spec["projects"]}
    order = spec["order"]
    sections = []
    for pid in order:
        if pid in new:
            sections.append(section(new[pid]))
        else:
            path = os.path.join(SRC, f"legacy-{pid}.html")
            if not os.path.exists(path):
                sys.exit(f"build_projects: no spec or legacy section for '{pid}'")
            sections.append(strip_playbook_refs(open(path, encoding="utf-8").read()))

    n_ent = len(enterprise)
    n_agents = len(sections)
    total = n_ent + n_agents

    sections = [
        re.sub(r'<span class="sec-idx">\d+ / \d+</span>', f'<span class="sec-idx">{n_ent + i:02d} / {total:02d}</span>', s, count=1)
        for i, s in enumerate(sections, 1)
    ]
    parts = [Parts(s, pid) for s, pid in zip(sections, order)]
    by_id = {p.pid: p for p in parts}
    groups = spec.get("groups") or [{"title": "", "ids": order}]
    if [i for g in groups for i in g["ids"]] != order:
        sys.exit("build_projects: groups must list every project exactly once, in order")

    ent_cards = '<ol class="book-list">\n' + "\n".join(
        enterprise_card(prog, i, n_ent) for i, prog in enumerate(enterprise, 1)
    ) + "\n</ol>"

    agent_num = {}
    for i, pid in enumerate(order, 1):
        agent_num[pid] = i
    agent_cards = "\n".join(
        (f'<h3 class="pg-group">{E(g["title"])}</h3>\n' if g["title"] else "")
        + '<ol class="book-list">\n' + "\n".join(card(by_id[i], agent_num[i]) for i in g["ids"]) + "\n</ol>"
        for g in groups
    )

    ent_details = [enterprise_detail(prog, i, total) for i, prog in enumerate(enterprise, 1)]
    agent_details = [detail(p) for p in parts]
    details = "\n".join(ent_details + agent_details)

    stats = (
        f'<div class="ph-stat"><b>{n_ent}</b><span>enterprise programs</span></div>'
        f'<div class="ph-stat"><b>{n_agents}</b><span>AI agents &amp; platforms</span></div>'
        f'<div class="ph-stat"><b>{total}</b><span>total projects</span></div>'
    )

    tpl = open(os.path.join(SRC, "template.html"), encoding="utf-8").read()
    for marker in ("<!--ENTERPRISE_CARDS-->", "<!--PROJECT_CARDS-->", "<!--PROJECT_DETAILS-->", "<!--PROJECT_STATS-->", "<!--PROJECT_COUNT-->"):
        if marker not in tpl:
            sys.exit(f"build_projects: template is missing {marker}")
    aliases = spec.get("aliases", {})
    for old, new_id in aliases.items():
        if new_id not in order or old in order:
            sys.exit(f"build_projects: bad alias {old} -> {new_id}")
    tpl = tpl.replace("/*PROJECT_ALIASES*/{}", json.dumps(aliases, sort_keys=True))
    page = (
        tpl.replace("<!--ENTERPRISE_CARDS-->", ent_cards)
        .replace("<!--PROJECT_CARDS-->", agent_cards)
        .replace("<!--PROJECT_DETAILS-->", details)
        .replace("<!--PROJECT_STATS-->", stats)
        .replace("<!--PROJECT_COUNT-->", str(total))
    )
    if "/playbook.html" in page:
        sys.exit("build_projects: unexpected /playbook.html reference still present in output!")
    ids = re.findall(r'\sid="([^"]+)"', page)
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        sys.exit(f"build_projects: duplicate ids {dupes[:10]}")
    open(OUT, "w", encoding="utf-8").write(page)
    print(f"wrote {os.path.relpath(OUT, ROOT)}: {total} projects ({n_ent} enterprise programs + {n_agents} AI agents)")


if __name__ == "__main__":
    main()
