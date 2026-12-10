/* home-opening.js: homepage opening.
 *  1. masked word reveal on the headline, then the rest of the hero text rises in sequence
 *  2. a "just ask" entry: typed placeholder questions, and Enter/Ask hands straight to Skipper
 *     (window.Skipper.ask opens the chat and sends the question). The starter questions are the same
 *     ones Skipper already offers, so every answer is grounded in the documented career.
 * Plain content stays in the DOM; reduced motion skips all animation. */
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hero = document.querySelector('.hero');
    if (!hero) return;

    /* ---- 1. headline ---- */
    var h1 = hero.querySelector('h1');
    if (h1 && !reduce) {
        var n = 0, last = null;
        Array.prototype.slice.call(h1.childNodes).forEach(function (c) {
            if (c.nodeType !== 3) return;
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (part) {
                if (!part) return;
                if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                var w = document.createElement('span'), wi = document.createElement('span');
                w.className = 'ho-w'; wi.className = 'ho-wi'; wi.style.setProperty('--i', n++);
                wi.textContent = part; w.appendChild(wi); frag.appendChild(w); last = wi;
            });
            h1.replaceChild(frag, c);
        });
        var dot = h1.querySelector('.dot-accent');
        if (dot && last) last.appendChild(dot);          // the full stop stays glued to the last word
        h1.classList.add('ho-split');
        Array.prototype.slice.call(hero.querySelectorAll('.hero-role-tag, .hero-sub, .hero-actions, .hero-ask, .hero-metrics, .portrait-card')).forEach(function (el, i) {
            el.classList.add('ho-rise'); el.style.setProperty('--r', i);
        });
    }

    /* ---- 2. just ask ---- */
    var form = document.getElementById('hero-ask-form');
    var input = document.getElementById('hero-ask-input');
    if (!form || !input) return;
    var chips = Array.prototype.slice.call(form.parentNode.querySelectorAll('.ask-chip'));
    var starters = ['Why hire him as an AI leader?', 'What AI projects has he built?', 'How does he approach AI governance?', 'What did he do for Microsoft?'];

    function send(q) {
        q = (q || '').trim();
        if (!q) return;
        if (window.Skipper && window.Skipper.ask) { window.Skipper.ask(q); input.value = ''; }
        else { var fab = document.querySelector('#chat-launcher button'); if (fab) fab.click(); }
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value || input.placeholder.replace(/█$/, '')); });
    chips.forEach(function (c) { c.addEventListener('click', function () { send(c.textContent); }); });

    if (reduce) { input.placeholder = starters[0]; return; }
    var qi = 0, ci = 0, dir = 1, timer = 0, active = true;
    function tick() {
        if (!active) return;
        var q = starters[qi];
        ci += dir;
        input.placeholder = q.slice(0, ci) + (dir > 0 && ci < q.length ? '█' : '');
        var wait = 45;
        if (dir > 0 && ci >= q.length) { dir = -1; wait = 2200; }
        else if (dir < 0 && ci <= 0) { dir = 1; qi = (qi + 1) % starters.length; wait = 450; }
        else if (dir < 0) wait = 18;
        timer = setTimeout(tick, wait);
    }
    input.addEventListener('focus', function () { active = false; clearTimeout(timer); if (!input.value) input.placeholder = 'Ask about his work…'; });
    input.addEventListener('blur', function () { if (!input.value && !active) { active = true; tick(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(timer); } else if (active) { clearTimeout(timer); tick(); } });
    setTimeout(tick, 1400);
})();
