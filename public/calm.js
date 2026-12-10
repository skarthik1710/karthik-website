/* calm.js: the only scripted motion on a calm page: the headline arrives word by word from behind
 * a mask, then the rest of the hero rises in sequence. Everything else is static or CSS. */
(function () {
    'use strict';
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var hero = document.querySelector('.page-hero');
    var h1 = hero && hero.querySelector('h1');
    if (!h1) return;
    var n = 0, last = null;
    (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
            if (c.nodeType === 3) {
                var frag = document.createDocumentFragment(), prevEl = c.previousSibling && c.previousSibling.nodeType === 1 ? c.previousSibling : null;
                c.textContent.split(/(\s+)/).forEach(function (part, pi) {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                    if (pi === 0 && prevEl && /^[,.;:!?)]/.test(part) && last) { last.textContent += part; return; }   // punctuation stays with its word
                    var w = document.createElement('span'), wi = document.createElement('span');
                    w.className = 'calm-w'; wi.className = 'calm-wi'; wi.style.setProperty('--i', n++);
                    wi.textContent = part; w.appendChild(wi); frag.appendChild(w); last = wi;
                });
                node.replaceChild(frag, c);
            } else if (c.nodeType === 1) split(c);
        });
    })(h1);
    h1.classList.add('calm-split');
    Array.prototype.slice.call(hero.querySelectorAll('.kicker, .page-hero p, .resume-dl, .calm-photo, .ph-side')).forEach(function (el, i) {
        el.classList.add('calm-rise'); el.style.setProperty('--r', i);
    });
})();
