#!/usr/bin/env python3
"""Render content/playbook.md as the 15-chapter Enterprise AI Guide inside public/newsletter.html.

    python3 scripts/build_newsletter_guide.py

Replaces everything between <!--GUIDE_START--> and <!--GUIDE_END--> in public/newsletter.html.
"""
import html
import os
import re
import sys

import markdown

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "content", "playbook.md")
TARGET = os.path.join(ROOT, "public", "newsletter.html")

START_MARK = "<!--GUIDE_START-->"
END_MARK = "<!--GUIDE_END-->"


def slug(text: str) -> str:
    t = re.sub(r"<[^>]+>", "", text)
    t = re.sub(r"^\d+(\.\d+)*\.?\s*", "", html.unescape(t))
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def render_md(md_text: str) -> str:
    out = markdown.markdown(
        md_text,
        extensions=["tables", "fenced_code", "md_in_html", "sane_lists"],
    )
    # Wrap tables for horizontal scrolling on narrow screens
    out = re.sub(r"<table>", '<div class="guide-table-wrap"><table>', out)
    out = re.sub(r"</table>", "</table></div>", out)
    # Strip HTML comments (<!-- brief: ... -->, <!-- takeaways: ... -->)
    out = re.sub(r"<!--.*?-->", "", out, flags=re.S)
    # Link [12] citations to #ref-12 (skipping inside <a> or <code>)
    def _cite(m):
        n = m.group(1)
        return f'<a class="guide-cite" href="#ref-{n}" aria-label="Source {n}">[{n}]</a>'

    out = re.sub(r"(?<!\w)\[(\d{1,3})\](?!\()", _cite, out)
    # Add id="ref-N" to numbered list items in chapter 15 (Sources)
    return out


def build_guide_html(md_source: str) -> str:
    # Split off H1 + intro before first ## chapter
    parts = re.split(r"(?m)^(?=## )", md_source.strip())
    intro_raw = parts[0]
    chapters_raw = parts[1:]

    # Remove H1 title line and horizontal rule from intro
    intro_lines = []
    for line in intro_raw.splitlines():
        if line.startswith("# "):
            continue
        if line.strip() == "---":
            continue
        intro_lines.append(line)
    intro_md = "\n".join(intro_lines).strip()
    # Replace "playbook" phrasing in intro with "guide" so terminology is consistent
    intro_md = intro_md.replace("A practitioner's playbook", "A practitioner's guide")
    intro_md = intro_md.replace("This playbook is", "This guide is")
    intro_html = render_md(intro_md)

    chapters_html = []
    for idx, ch in enumerate(chapters_raw, 1):
        lines = ch.splitlines()
        heading = lines[0].lstrip("#").strip()
        body_md = "\n".join(lines[1:]).strip()
        # Strip leading number from heading for clean display
        m = re.match(r"^(\d+)\.\s+(.*)$", heading)
        if m:
            num = f"{int(m.group(1)):02d}"
            title = m.group(2).strip()
        else:
            num = f"{idx:02d}"
            title = heading
        ch_slug = slug(heading)
        body_html = render_md(body_md)

        # Add IDs to H3 headings so deep links work
        def _id_h3(hm):
            inner = hm.group(1)
            return f'<h3 id="{slug(inner)}">{inner}</h3>'

        body_html = re.sub(r"<h3>(.*?)</h3>", _id_h3, body_html, flags=re.S)

        # If this is Sources chapter, add id="ref-N" to each <li>
        if title.lower() == "sources":
            ref_i = [0]

            def _ref_li(lm):
                ref_i[0] += 1
                return f'<li id="ref-{ref_i[0]}">'

            body_html = re.sub(r"<li>", _ref_li, body_html)

        open_attr = " open" if idx == 1 else ""
        chapters_html.append(
            f'<details class="guide-ch" id="{ch_slug}"{open_attr}>\n'
            f'  <summary><span class="guide-ch-num">{num}</span>'
            f'<span class="guide-ch-title">{html.escape(title)}</span>'
            f'<span class="guide-ch-toggle" aria-hidden="true">+</span></summary>\n'
            f'  <div class="guide-ch-body">\n{body_html}\n  </div>\n'
            f'</details>'
        )

    return (
        '<div class="guide-head">\n'
        '  <div>\n'
        '    <div class="guide-kicker">Enterprise AI Guide · 15 Chapters</div>\n'
        '    <h2>Building Enterprise Agents That Survive Production</h2>\n'
        '    <p>A vendor-neutral reference guide covering architecture, production controls, security, governance, delivery, and cost.</p>\n'
        '  </div>\n'
        '  <div class="guide-controls">\n'
        '    <button type="button" class="guide-btn" onclick="toggleAllGuide(true)">Expand all</button>\n'
        '    <button type="button" class="guide-btn" onclick="toggleAllGuide(false)">Collapse all</button>\n'
        '  </div>\n'
        '</div>\n'
        f'<div class="guide-intro">\n{intro_html}\n</div>\n'
        '<div class="guide-list">\n'
        + "\n".join(chapters_html)
        + "\n</div>"
    )


def main():
    with open(SRC, encoding="utf-8") as f:
        md_source = f.read()
    with open(TARGET, encoding="utf-8") as f:
        page = f.read()

    if START_MARK not in page or END_MARK not in page:
        sys.exit(f"build_newsletter_guide: markers {START_MARK} / {END_MARK} not found in {TARGET}")

    guide_html = build_guide_html(md_source)
    pattern = re.compile(re.escape(START_MARK) + r".*?" + re.escape(END_MARK), re.S)
    updated = pattern.sub(lambda _: f"{START_MARK}\n{guide_html}\n        {END_MARK}", page, count=1)

    with open(TARGET, "w", encoding="utf-8") as f:
        f.write(updated)
    print(f"updated {os.path.relpath(TARGET, ROOT)} with 15-chapter Enterprise AI Guide ({len(guide_html):,} bytes)")


if __name__ == "__main__":
    main()
