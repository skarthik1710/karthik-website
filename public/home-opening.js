/* home-opening.js: homepage opening.
 * Masked word reveal on the headline, then the rest of the hero text rises in sequence.
 * Plain content stays in the DOM; reduced motion skips all animation.
 * (Chat lives only in the Skipper launcher; there is deliberately no second chat entry on the page.) */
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
        Array.prototype.slice.call(hero.querySelectorAll('.hero-role-tag, .hero-sub, .hero-actions, .hero-metrics, .portrait-card')).forEach(function (el, i) {
            el.classList.add('ho-rise'); el.style.setProperty('--r', i);
        });
    }
})();
