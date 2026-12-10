/* home-gates.js: powers the four "Pick a door" cards on the homepage.
 *  - one WebGL canvas per card, running that page's season shader (shared with the inner pages
 *    through window.SeasonGL from season-gl.js); the cursor moves the light inside the card
 *  - a silhouette per season drawn as SVG at the foot of each card
 *  - staggered arrival, paused when off screen, one still frame under prefers-reduced-motion
 *  - on click, the card is named "sxhero" so the browser morphs it into the destination hero
 *    (cross-document View Transitions; browsers without support simply navigate)
 */
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function r(a, b) { return a + rnd() * (b - a); }
    function f(n) { return Math.round(n * 10) / 10; }
    var W = 400, H = 200;

    function hills(color, base, amp, shift) {
        var d = 'M0 ' + H;
        for (var x = 0; x <= W + 20; x += 20) d += ' L' + x + ' ' + f(base + Math.sin((x + shift) / 55) * amp + Math.sin((x + shift) / 23) * amp * 0.35);
        return '<path d="' + d + ' L' + W + ' ' + H + ' Z" fill="' + color + '"/>';
    }
    var SIL = {
        spring: function () {
            var s = hills('#17301f', 120, 14, 0) + hills('#0f2217', 160, 10, 120);
            s += '<path d="M300 200 C302 170 298 150 304 130 M304 140 C320 128 336 120 352 104 M302 150 C288 140 274 136 262 122" stroke="#3b2a24" stroke-width="5" fill="none" stroke-linecap="round"/>';
            [[262, 118, 22], [352, 100, 24], [306, 92, 26], [330, 118, 18], [284, 130, 16]].forEach(function (c) {
                for (var i = 0; i < 14; i++) s += '<circle cx="' + f(c[0] + r(-c[2], c[2])) + '" cy="' + f(c[1] + r(-c[2] * 0.7, c[2] * 0.7)) + '" r="' + f(r(3, 6)) + '" fill="' + (rnd() > 0.5 ? '#ffc2d8' : '#ffadc9') + '" opacity="' + f(r(0.6, 0.95)) + '"/>';
            });
            return s;
        },
        summer: function () {
            var s = hills('#3a2412', 118, 12, 80), x = 0;
            while (x < W) { var w = r(14, 30), h = r(24, 80); s += '<rect x="' + f(x) + '" y="' + f(176 - h) + '" width="' + f(w) + '" height="' + f(h + 30) + '" fill="#1f130a"/>'; x += w + r(1, 6); }
            return s + hills('#150d06', 192, 5, 300);
        },
        monsoon: function () {
            var s = '', x = 0;
            while (x < W) {
                var w = r(16, 36), h = r(40, 120);
                s += '<rect x="' + f(x) + '" y="' + f(190 - h) + '" width="' + f(w) + '" height="' + f(h + 20) + '" fill="#0a1117"/>';
                for (var wy = 190 - h + 8; wy < 184; wy += 10) for (var wx = x + 4; wx < x + w - 5; wx += 7) if (rnd() > 0.8) s += '<rect x="' + f(wx) + '" y="' + f(wy) + '" width="3" height="4" fill="' + (rnd() > 0.5 ? '#ffd88a' : '#9fd0ff') + '" opacity="' + f(r(0.4, 0.9)) + '"/>';
                x += w + r(0, 4);
            }
            return s + '<rect x="0" y="190" width="400" height="10" fill="#0a1117"/>';
        },
        winter: function () {
            var d = 'M0 200', x;
            for (x = 0; x <= 420; x += 30) d += ' L' + x + ' ' + f(150 - Math.abs(Math.sin(x / 50)) * 44 - rnd() * 8);
            var s = '<path d="' + d + ' L400 200 Z" fill="#16203a"/>';
            for (var i = 0; i < 16; i++) {
                var px = r(0, W), ph = r(28, 60), pw = ph * 0.42, py = 200;
                s += '<path d="M' + f(px) + ' ' + py + ' L' + f(px - pw / 2) + ' ' + f(py - ph * 0.45) + ' L' + f(px - pw / 4) + ' ' + f(py - ph * 0.8) + ' L' + f(px) + ' ' + f(py - ph) + ' L' + f(px + pw / 4) + ' ' + f(py - ph * 0.8) + ' L' + f(px + pw / 2) + ' ' + f(py - ph * 0.45) + ' Z" fill="#080c14"/>';
            }
            return s + '<rect x="0" y="194" width="400" height="6" fill="#e8f1ff" opacity="0.35"/>';
        }
    };

    function init() {
        var gates = Array.prototype.slice.call(document.querySelectorAll('.gate'));
        if (!gates.length) return;
        document.documentElement.classList.add('gate-js');
        var GL = window.SeasonGL;
        var cards = [], gatesInView = 0;

        gates.forEach(function (el, idx) {
            var season = el.getAttribute('data-season');
            var svg = el.querySelector('.gate-sil');
            if (svg && SIL[season]) { svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = SIL[season](); }

            var cv = el.querySelector('.gate-cv'), c = { el: el, season: season, cv: cv, gl: null, visible: false, mx: 0.5, my: 0.5, tx: 0.5, ty: 0.5, flash: 0 };
            if (GL && cv && GL.FRAG[season]) {
                var gl = cv.getContext('webgl', { antialias: false, alpha: false });
                if (gl) {
                    var vs = GL.compile(gl, gl.VERTEX_SHADER, GL.VERT), fs = GL.compile(gl, gl.FRAGMENT_SHADER, GL.COMMON + '\n' + GL.FRAG[season]);
                    if (vs && fs) {
                        var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
                        if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
                            gl.useProgram(pr);
                            var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
                            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
                            var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
                            c.gl = gl; c.U = {};
                            ['uR', 'uT', 'uM', 'uS', 'uF', 'uO'].forEach(function (n) { c.U[n] = gl.getUniformLocation(pr, n); });
                            c.t0 = performance.now() - idx * 1700;   // each sky starts at a different moment
                            el.classList.add('gl-on');
                        }
                    }
                }
            }
            el.addEventListener('pointermove', function (e) {
                var b = el.getBoundingClientRect();
                c.tx = (e.clientX - b.left) / b.width; c.ty = 1 - (e.clientY - b.top) / b.height;
            }, { passive: true });
            el.addEventListener('pointerleave', function () { c.tx = 0.5; c.ty = 0.5; });
            el.addEventListener('click', function () { el.style.viewTransitionName = 'sxhero'; });
            cards.push(c);
        });

        function size(c) {
            var dpr = Math.min(window.devicePixelRatio || 1, 1.25), b = c.el.getBoundingClientRect();
            var w = Math.max(2, Math.round(b.width * dpr)), h = Math.max(2, Math.round(b.height * dpr));
            if (c.cv.width !== w || c.cv.height !== h) { c.cv.width = w; c.cv.height = h; c.gl.viewport(0, 0, w, h); }
        }
        function draw(c, now) {
            if (!c.gl) return;
            size(c);
            c.mx += (c.tx - c.mx) * 0.07; c.my += (c.ty - c.my) * 0.07; c.flash *= 0.9;
            var gl = c.gl;
            gl.uniform2f(c.U.uR, c.cv.width, c.cv.height);
            gl.uniform2f(c.U.uO, 0, 0);
            gl.uniform1f(c.U.uT, (now - c.t0) / 1000);
            gl.uniform2f(c.U.uM, c.mx, c.my);
            gl.uniform1f(c.U.uS, 0);
            gl.uniform1f(c.U.uF, c.flash);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        var raf = 0, running = true;
        function loop(now) {
            raf = 0;
            if (!running) return;
            var any = false;
            cards.forEach(function (c) { if (c.visible) { draw(c, now); any = true; } });
            if (any) raf = requestAnimationFrame(loop);
        }
        function kick() { if (!raf && running && !reduce) raf = requestAnimationFrame(loop); }

        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (es) {
                es.forEach(function (en) {
                    var c = cards[gates.indexOf(en.target)];
                    c.visible = en.isIntersecting;
                    if (en.isIntersecting && !c.shown) {
                        c.shown = true;
                        setTimeout(function () { c.el.classList.add('in'); }, cards.indexOf(c) * 130);
                    }
                    if (reduce && en.isIntersecting) draw(c, c.t0 + 6000);
                });
                kick();
            }, { threshold: 0.08 });
            gates.forEach(function (g) { io.observe(g); });
        } else {
            gates.forEach(function (g) { g.classList.add('in'); });
        }
        document.addEventListener('visibilitychange', function () { running = !document.hidden; kick(); });
        window.addEventListener('resize', function () { if (reduce) cards.forEach(function (c) { if (c.visible) draw(c, c.t0 + 6000); }); });

        if (!reduce) {                                         // storm card gets the occasional lightning
            var storm = cards.filter(function (c) { return c.season === 'monsoon'; })[0];
            if (storm) (function strike() {
                setTimeout(function () {
                    if (storm.visible && running) { storm.flash = 1; setTimeout(function () { storm.flash = 0.8; }, 120); }
                    strike();
                }, 4000 + Math.random() * 6000);
            })();
        }
    }

    if (document.readyState !== 'loading') init();
    else document.addEventListener('DOMContentLoaded', init);
})();
