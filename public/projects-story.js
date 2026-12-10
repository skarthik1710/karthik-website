/* projects-story.js: drives the pinned "Every agent is a stack" section.
 * Builds the 3D stack, maps scroll progress through the section onto eight steps (six layers, the
 * control plane, the delivery plane), and keeps the copy and the stack in step. Does nothing (the
 * section stays a plain list) when the user prefers reduced motion. */
(function () {
    'use strict';
    var sec = document.getElementById('stack-story');
    if (!sec) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var steps = Array.prototype.slice.call(sec.querySelectorAll('.ps-step'));
    var scene = sec.querySelector('.ps-scene');
    if (!scene || !steps.length) return;
    document.documentElement.classList.add('ps-on');

    // layers top to bottom: channels (1) .. knowledge (6); z grows upward
    var LAYERS = 6, GAP = 58, slabs = [];
    var chips = [[28, 40], [96, 40], [164, 40], [232, 40], [60, 190], [140, 190], [220, 190], [100, 290], [190, 290]];
    scene.innerHTML = '';
    var base = document.createElement('div'); base.className = 'ps-base'; scene.appendChild(base);
    for (var p = 0; p < 2; p++) { var pk = document.createElement('div'); pk.className = 'ps-packet'; scene.appendChild(pk); }
    for (var k = 0; k < LAYERS; k++) {
        var s = document.createElement('div'); s.className = 'ps-slab';
        s.style.setProperty('--z', (LAYERS - 1 - k) * GAP);
        var n = 3 + ((k * 2) % 4);
        for (var c = 0; c < n; c++) { var ch = document.createElement('i'); ch.className = 'ps-chip'; ch.style.left = chips[(c + k) % chips.length][0] + 'px'; ch.style.top = chips[(c + k) % chips.length][1] + 'px'; ch.style.animationDelay = (c * 0.25) + 's'; s.appendChild(ch); }
        var num = document.createElement('span'); num.className = 'ps-num'; num.textContent = '0' + (k + 1); s.appendChild(num);
        scene.appendChild(s); slabs.push(s);
    }
    var cage = document.createElement('div'); cage.className = 'ps-cage';
    var H = (LAYERS - 1) * GAP + 70;
    [[0, 0], [377, 0], [0, 377], [377, 377]].forEach(function (xy) { var po = document.createElement('i'); po.className = 'ps-post'; po.style.left = xy[0] + 'px'; po.style.top = (xy[1] - H) + 'px'; po.style.setProperty('--h', H + 'px'); cage.appendChild(po); });
    var ring = document.createElement('div'); ring.className = 'ps-ring'; ring.style.transform = 'translateZ(' + (H) + 'px)'; cage.appendChild(ring);
    scene.appendChild(cage);

    var cur = -1, ticking = false;
    function show(i) {
        if (i === cur) return;
        cur = i;
        steps.forEach(function (el, j) { el.classList.toggle('on', j === i); el.classList.toggle('past', j < i); el.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
        slabs.forEach(function (el, j) { el.classList.toggle('on', j === i); });
        scene.classList.toggle('ps-all', i >= LAYERS);
        cage.classList.toggle('on', i === LAYERS);          // control plane
        base.classList.toggle('on', i === LAYERS + 1);      // delivery plane
        var cnt = sec.querySelector('.ps-count b'); if (cnt) cnt.textContent = '0' + (i + 1);
    }
    function update() {
        ticking = false;
        var r = sec.getBoundingClientRect(), vh = window.innerHeight;
        var total = r.height - vh;
        var p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
        sec.style.setProperty('--ps-p', p.toFixed(4));
        var i = Math.min(steps.length - 1, Math.floor(p * (steps.length + 0.35)));
        show(i);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    steps.forEach(function (el) { el.setAttribute('aria-hidden', 'true'); });
    update();
})();
