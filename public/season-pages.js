/* season-pages.js: gives each inner page its own illustrated, animated identity.
 *
 * Reads <html data-season="spring|summer|monsoon|winter"> (same switch as seasons.js) and
 *   1. draws a full-bleed hero scene inside .page-hero (SVG, layered, parallax on scroll)
 *   3. adds a scroll meter on the right edge (vine / sun / rain gauge / frost)
 *   4. reveals section headings and cards as they enter the viewport
 *   5. season extras: cursor spotlight (summer), lightning (monsoon), twinkling stars (winter)
 * Pure presentation: no page text is changed. Under prefers-reduced-motion the scene is drawn
 * but nothing moves (CSS handles that). Styling lives in season-pages.css.
 */
(function () {
    'use strict';
    var root = document.documentElement;
    var season = root.getAttribute('data-season');
    if (!season) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var NS = 'http://www.w3.org/2000/svg';

    // deterministic random so the scene looks the same on every load
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function r(a, b) { return a + rnd() * (b - a); }
    function f(n) { return Math.round(n * 10) / 10; }


    /* ---------------- scene builders: each returns inner SVG markup ---------------- */
    var W = 1600, H = 700;

    function hills(color, base, amp, n, seedShift) {
        var d = 'M0 ' + H, x, y;
        for (x = 0; x <= W + 100; x += 100) {
            y = base + Math.sin((x + seedShift) / 230) * amp + Math.sin((x + seedShift) / 97) * amp * 0.35;
            d += ' L' + x + ' ' + f(y);
        }
        d += ' L' + W + ' ' + H + ' Z';
        return '<path d="' + d + '" fill="' + color + '"/>';
    }

    function blossomCluster(cx, cy, n, spread, cols) {
        var s = '';
        for (var i = 0; i < n; i++) {
            var a = rnd() * 6.283, d = Math.sqrt(rnd()) * spread;
            var x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.7, rr = r(7, 16);
            s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rr) + '" fill="' + cols[(rnd() * cols.length) | 0] + '" opacity="' + f(r(0.55, 0.95)) + '"/>';
        }
        return s;
    }

    function scene_spring() {
        var pinks = ['#ffc2d8', '#ffadc9', '#ffd7e6', '#f58fb4', '#ffe6ef'];
        var tree = '<path d="M1180 700 C1186 600 1176 520 1190 450 C1198 400 1170 360 1130 320 M1190 450 C1230 410 1290 400 1350 350 M1186 540 C1140 500 1070 500 1010 450 M1196 420 C1210 360 1250 300 1260 230 M1150 330 C1110 300 1090 250 1100 190" ' +
            'fill="none" stroke="#3b2a24" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>';
        var blooms = '';
        [[1130, 300, 70, 46], [1260, 220, 80, 50], [1350, 340, 70, 44], [1010, 440, 80, 52], [1100, 190, 70, 40],
         [1220, 150, 60, 38], [1180, 380, 70, 44], [1300, 280, 60, 36], [1060, 330, 60, 36]].forEach(function (c, i) {
            blooms += '<g class="sx-sway" style="animation-delay:' + (-i * 0.9) + 's">' + blossomCluster(c[0], c[1], c[3], c[2], pinks) + '</g>';
        });
        return '<g class="sx-l" data-d="0.10">' + hills('#17301f', 470, 40, 0, 0) + '</g>' +
            '<g class="sx-l" data-d="0.20">' + hills('#1c3a26', 540, 46, 0, 300) + '</g>' +
            '<g class="sx-l" data-d="0.34"><g transform="translate(300 40) scale(0.92)">' + tree + blooms + '</g></g>' +
            '<g class="sx-l" data-d="0.48">' + hills('#0f2217', 640, 30, 0, 700) + '</g>';
    }

    function scene_summer() {
        var dunes = '<g class="sx-l" data-d="0.10"><circle class="sx-sun" cx="1260" cy="250" r="120" fill="url(#sxSun)"/></g>' +
            '<g class="sx-l" data-d="0.18">' + hills('#3a2412', 480, 36, 0, 100) + '</g>' +
            '<g class="sx-l" data-d="0.30">' + hills('#2c1b0e', 545, 40, 0, 500) + '</g>';
        // a skyline of warm silhouettes
        var sky = '', x = 40;
        while (x < W) {
            var w = r(36, 90), h = r(60, 210);
            sky += '<rect x="' + f(x) + '" y="' + f(650 - h) + '" width="' + f(w) + '" height="' + f(h + 60) + '" fill="#1f130a"/>';
            x += w + r(2, 18);
        }
        return '<defs><radialGradient id="sxSun"><stop offset="0" stop-color="#fff2c8"/><stop offset="0.45" stop-color="#ffc062"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient></defs>' +
            dunes + '<g class="sx-l" data-d="0.42">' + sky + '</g>' +
            '<g class="sx-l" data-d="0.55">' + hills('#150d06', 668, 14, 0, 900) + '</g>';
    }

    function scene_monsoon() {
        var clouds = '';
        for (var i = 0; i < 9; i++) {
            clouds += '<ellipse class="sx-cloud" cx="' + f(r(0, W)) + '" cy="' + f(r(40, 230)) + '" rx="' + f(r(190, 380)) + '" ry="' + f(r(40, 90)) +
                '" fill="' + (i % 2 ? '#4a6378' : '#3a4f62') + '" opacity="' + f(r(0.55, 0.9)) + '" style="animation-delay:' + f(-i * 5) + 's;animation-duration:' + f(r(60, 110)) + 's"/>';
        }
        var bolt = '<path class="sx-bolt" d="M1180 60 L1130 230 L1186 232 L1120 430 L1230 210 L1170 208 L1230 60 Z" fill="#dff2ff"/>';
        var sky = '', x = 0;
        while (x < W) {
            var w = r(44, 110), h = r(90, 330);
            sky += '<rect x="' + f(x) + '" y="' + f(660 - h) + '" width="' + f(w) + '" height="' + f(h + 60) + '" fill="#0a1117"/>';
            for (var wy = 660 - h + 16; wy < 640; wy += 26) {
                for (var wx = x + 8; wx < x + w - 10; wx += 16) {
                    if (rnd() > 0.78) sky += '<rect x="' + f(wx) + '" y="' + f(wy) + '" width="6" height="9" fill="' + (rnd() > 0.5 ? '#ffd88a' : '#9fd0ff') + '" opacity="' + f(r(0.35, 0.85)) + '"/>';
                }
            }
            x += w + r(0, 10);
        }
        return '<g class="sx-l" data-d="0.08">' + clouds + '</g>' +
            '<g class="sx-l" data-d="0.14">' + bolt + '</g>' +
            '<g class="sx-l" data-d="0.34">' + sky + '</g>' +
            '<rect x="0" y="650" width="' + W + '" height="60" fill="#0a1117"/>' +
            '<g class="sx-l" data-d="0.5"><rect x="0" y="672" width="' + W + '" height="2" fill="#6fa6c8" opacity="0.25"/></g>';
    }

    function scene_winter() {
        var stars = '';
        for (var i = 0; i < 90; i++) {
            stars += '<circle class="sx-star" cx="' + f(r(0, W)) + '" cy="' + f(r(0, 360)) + '" r="' + f(r(0.6, 1.9)) + '" fill="#eaf3ff" style="animation-delay:' + f(-r(0, 6)) + 's;animation-duration:' + f(r(2.5, 6)) + 's"/>';
        }
        var aur = '<g class="sx-l" data-d="0.06" style="mix-blend-mode:screen">' +
            '<path class="sx-aur a1" d="M-100 260 C200 80 420 300 700 150 S1200 60 1700 220 L1700 420 L-100 420 Z" fill="url(#sxA1)"/>' +
            '<path class="sx-aur a2" d="M-100 320 C250 180 520 360 820 220 S1300 140 1700 300 L1700 480 L-100 480 Z" fill="url(#sxA2)"/></g>';
        function peaks(color, base, amp, step, shift) {
            var d = 'M0 ' + H;
            for (var x = 0; x <= W + step; x += step) {
                var y = base - Math.abs(Math.sin((x + shift) / 140)) * amp - rnd() * amp * 0.25;
                d += ' L' + x + ' ' + f(y);
            }
            return '<path d="' + d + ' L' + W + ' ' + H + ' Z" fill="' + color + '"/>';
        }
        var pines = '';
        for (var p = 0; p < 34; p++) {
            var px = r(0, W), ph = r(60, 130), pw = ph * 0.42, py = 690;
            pines += '<path d="M' + f(px) + ' ' + py + ' L' + f(px - pw / 2) + ' ' + f(py - ph * 0.45) + ' L' + f(px - pw / 3) + ' ' + f(py - ph * 0.45) + ' L' + f(px - pw / 4) + ' ' + f(py - ph * 0.8) +
                ' L' + f(px) + ' ' + f(py - ph) + ' L' + f(px + pw / 4) + ' ' + f(py - ph * 0.8) + ' L' + f(px + pw / 3) + ' ' + f(py - ph * 0.45) + ' L' + f(px + pw / 2) + ' ' + f(py - ph * 0.45) + ' Z" fill="#080c14"/>';
        }
        return '<defs>' +
            '<linearGradient id="sxA1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fffd0" stop-opacity="0.55"/><stop offset="1" stop-color="#6fffd0" stop-opacity="0"/></linearGradient>' +
            '<linearGradient id="sxA2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9bff" stop-opacity="0.5"/><stop offset="1" stop-color="#8f9bff" stop-opacity="0"/></linearGradient></defs>' +
            '<g class="sx-l" data-d="0.04">' + stars + '</g>' + aur +
            '<g class="sx-l" data-d="0.16">' + peaks('#16203a', 520, 150, 80, 0) + '</g>' +
            '<g class="sx-l" data-d="0.30">' + peaks('#0f1830', 600, 110, 70, 400) + '</g>' +
            '<g class="sx-l" data-d="0.46">' + pines + '<rect x="0" y="684" width="' + W + '" height="30" fill="#e8f1ff" opacity="0.3"/></g>';
    }

    var SCENES = { spring: scene_spring, summer: scene_summer, monsoon: scene_monsoon, winter: scene_winter };

    /* ---------------- build ---------------- */
    function build() {
        var hero = document.querySelector('.page-hero');
        var make = SCENES[season];
        if (hero && make) {
            var box = document.createElement('div');
            box.className = 'sx-scene sx-scene-' + season;
            box.setAttribute('aria-hidden', 'true');
            box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" xmlns="' + NS + '">' + make() + '</svg>' +
                '<div class="sx-glow"></div><div class="sx-scrim"></div>' +
                (season === 'monsoon' ? '<div class="sx-flash"></div>' : '');
            hero.insertBefore(box, hero.firstChild);
        }

        // masked word reveal on the hero headline, then a staggered rise for the rest of the hero text
        if (hero && !reduce) {
            var h1 = hero.querySelector('h1');
            if (h1 && !h1.querySelector('.sx-w')) {
                var n = 0;
                (function split(node) {
                    Array.prototype.slice.call(node.childNodes).forEach(function (c) {
                        if (c.nodeType === 3) {
                            var frag = document.createDocumentFragment();
                            var prevEl = c.previousSibling && c.previousSibling.nodeType === 1 ? c.previousSibling : null;
                            c.textContent.split(/(\s+)/).forEach(function (part, pi) {
                                if (!part) return;
                                if (pi === 0 && prevEl && !/^\s/.test(c.textContent) && /^[,.;:!?)\u2019\u201d]/.test(part)) {   // keep punctuation glued to the word before it
                                    var lw = prevEl.querySelectorAll('.sx-wi'); lw = lw[lw.length - 1];
                                    if (lw) { lw.textContent += part; return; }
                                }
                                if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                                var w = document.createElement('span'), wi = document.createElement('span');
                                w.className = 'sx-w'; wi.className = 'sx-wi'; wi.style.setProperty('--i', n++);
                                wi.textContent = part; w.appendChild(wi); frag.appendChild(w);
                            });
                            node.replaceChild(frag, c);
                        } else if (c.nodeType === 1) split(c);
                    });
                })(h1);
                h1.classList.add('sx-split');
            }
            Array.prototype.slice.call(hero.querySelectorAll('.kicker, p, .pb-meta, .resume-dl, .subscribe-form, .ph-side')).forEach(function (el, i) {
                el.classList.add('sx-rise'); el.style.setProperty('--r', i);
            });
        }

        var meter = document.createElement('div');
        meter.className = 'sx-meter';
        meter.setAttribute('aria-hidden', 'true');
        meter.innerHTML = '<span class="sx-meter-fill"></span><span class="sx-meter-dot"></span>';
        document.body.appendChild(meter);
        root.classList.add('sx-ready');

        var layers = Array.prototype.slice.call(document.querySelectorAll('.sx-scene .sx-l'));
        var ticking = false;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(function () {
                ticking = false;
                var y = window.scrollY || 0;
                var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                root.style.setProperty('--sx-p', Math.min(1, y / max).toFixed(4));
                if (!reduce && y < 1400) {
                    for (var i = 0; i < layers.length; i++) {
                        layers[i].style.transform = 'translate3d(0,' + (y * parseFloat(layers[i].getAttribute('data-d')) * 0.5).toFixed(1) + 'px,0)';
                    }
                }
            });
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        // reveal headings and cards (skip anything the page already reveals itself)
        var sel = '.sec-head, .pb-sec, .article-card, .pgrid-wrap > .wrap > h2, .pb-glance-h';
        var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
            return !el.classList.contains('reveal') && !el.hasAttribute('data-reveal');
        });
        if ('IntersectionObserver' in window && !reduce) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    if (en.isIntersecting) { en.target.classList.add('sx-in'); io.unobserve(en.target); }
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
            els.forEach(function (el) { el.classList.add('sx-rv'); io.observe(el); });
            // articles are injected later by newsletter.html
            var mo = new MutationObserver(function () {
                document.querySelectorAll('.article-card:not(.sx-rv)').forEach(function (el) { el.classList.add('sx-rv'); io.observe(el); });
            });
            var grid = document.querySelector('.articles-grid');
            if (grid) mo.observe(grid, { childList: true, subtree: true });
        }

        if (reduce) return;

        if (season === 'summer') {                       // warm spotlight follows the cursor on cards
            document.addEventListener('pointermove', function (e) {
                var c = e.target.closest && e.target.closest('.pcard, .pwv-card, .block');
                if (!c) return;
                var b = c.getBoundingClientRect();
                c.style.setProperty('--mx', (e.clientX - b.left) + 'px');
                c.style.setProperty('--my', (e.clientY - b.top) + 'px');
            }, { passive: true });
        }

        if (season === 'monsoon') {                      // a slow, irregular lightning flash
            var fl = document.querySelector('.sx-flash'), bolt = document.querySelector('.sx-bolt');
            (function strike() {
                setTimeout(function () {
                    if (!document.hidden && fl) {
                        fl.classList.add('on'); if (bolt) bolt.classList.add('on');
                        setTimeout(function () { fl.classList.remove('on'); if (bolt) bolt.classList.remove('on'); }, 160);
                        setTimeout(function () { fl.classList.add('on'); }, 260);
                        setTimeout(function () { fl.classList.remove('on'); }, 380);
                    }
                    strike();
                }, 5000 + Math.random() * 7000);
            })();
        }

        // gentle pointer parallax on the hero scene
        var sc = document.querySelector('.sx-scene svg');
        if (sc && window.matchMedia('(pointer: fine)').matches) {
            document.addEventListener('pointermove', function (e) {
                var x = (e.clientX / window.innerWidth - 0.5) * 14, y = (e.clientY / window.innerHeight - 0.5) * 6;
                sc.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(1.03)';
            }, { passive: true });
        }
    }

    if (document.readyState !== 'loading') build();
    else document.addEventListener('DOMContentLoaded', build);
})();
