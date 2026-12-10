/* season-gl.js: a tiny WebGL runtime that paints each page's hero sky as a live shader.
 *
 *   winter   aurora curtains (fractal noise) with vertical rays and stars
 *   summer   low sun with heat haze and god-rays
 *   spring   light shafts and drifting pollen bokeh
 *   monsoon  storm clouds, depth-layered rain, lightning that lights the clouds
 *
 * Inputs to every shader: time, resolution, smoothed cursor (0..1), page scroll (0..1) and a
 * flash pulse (monsoon lightning). Renders only while the hero is on screen and the tab is
 * visible. Falls back silently to the SVG scene if WebGL is unavailable. Under
 * prefers-reduced-motion it draws one still frame. No dependencies.
 */
(function () {
    'use strict';
    var root = document.documentElement;
    var season = root.getAttribute('data-season');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var COMMON = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH','precision highp float;','#else','precision mediump float;','#endif',
        'uniform vec2 uR; uniform float uT; uniform vec2 uM; uniform float uS; uniform float uF; uniform vec2 uO;',
        'float h11(float n){return fract(sin(n)*43758.5453123);}',
        'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}',
        'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
        ' return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
        'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}'
    ].join('\n');

    var FRAG = {
        winter: [
            'void main(){',
            ' vec2 uv=(gl_FragCoord.xy-uO)/uR; float asp=uR.x/uR.y; vec2 p=vec2(uv.x*asp,uv.y);',
            ' float t=uT*.05;',
            ' vec3 col=mix(vec3(.015,.025,.07),vec3(.045,.08,.19),smoothstep(0.,1.,uv.y*1.1));',
            ' float sway=(uM.x-.5)*.35;',
            ' for(int i=0;i<3;i++){',
            '  float fi=float(i);',
            '  float c=fbm(vec2(p.x*1.1+t*(1.+fi*.6)+sway*(1.+fi*.4),fi*4.7+t*.7));',
            '  float y0=.56+.10*fi+.20*c-uS*.05;',
            '  float d=(uv.y-y0);',
            '  float band=exp(-pow(d*(5.5-fi),2.))*smoothstep(-.02,.18,d+.12);',
            '  float ray=fbm(vec2(p.x*(16.+fi*6.)+fi*9.,t*3.+fi));',
            '  float fall=smoothstep(.0,.55,uv.y-y0+.5)*(1.-smoothstep(.0,.55,uv.y-y0));',
            '  vec3 ac=fi<.5?vec3(.25,1.,.72):(fi<1.5?vec3(.35,.78,1.):vec3(.62,.50,1.));',
            '  col+=ac*(band*(.30+.95*ray)+fall*.10*ray)*(.55+.45*vn(vec2(t*4.+fi,p.x)));',
            ' }',
            ' vec2 g=floor(gl_FragCoord.xy/3.);',
            ' float s=step(.9965,h21(g));',
            ' col+=vec3(.9,.95,1.)*s*(.4+.6*sin(uT*2.+h21(g+7.)*50.))*smoothstep(.25,.9,uv.y);',
            ' col+=vec3(.25,.4,.8)*.14*exp(-length((uv-vec2(uM.x,.7))*vec2(asp,1.))*2.4);',
            ' gl_FragColor=vec4(col,1.);',
            '}'
        ].join('\n'),

        summer: [
            'void main(){',
            ' vec2 uv=(gl_FragCoord.xy-uO)/uR; float asp=uR.x/uR.y;',
            ' float t=uT*.25;',
            ' vec2 sun=vec2(.80+(uM.x-.5)*.04,.34+(uM.y-.5)*.03);',
            ' float hz=smoothstep(.55,.0,uv.y);',
            ' vec2 q=uv; q.x+=(fbm(vec2(uv.y*40.,t))-.5)*.006*hz*(1.+uS*2.); q.y+=(fbm(vec2(uv.x*30.,t*.8))-.5)*.003*hz;',
            ' vec3 col=mix(vec3(.10,.05,.03),vec3(.55,.24,.08),smoothstep(.0,.62,q.y));',
            ' col=mix(col,vec3(.98,.55,.18),smoothstep(.35,.0,abs(q.y-.30))*.6);',
            ' vec2 d=(q-sun)*vec2(asp,1.); float r=length(d);',
            ' col+=vec3(1.,.78,.40)*.55*exp(-r*3.2);',
            ' col+=vec3(1.,.93,.70)*smoothstep(.07,.062,r);',
            ' float a=atan(d.y,d.x);',
            ' float ray=fbm(vec2(a*5.+t*.4,r*1.5-t*.2));',
            ' col+=vec3(1.,.72,.36)*pow(ray,2.4)*exp(-r*1.7)*.8;',
            ' vec2 g=uv*vec2(asp,1.)*14.+vec2(t*.8,-t*.6);',
            ' float mote=smoothstep(.07,.0,length(fract(g)-.5))*step(.8,h21(floor(g)));',
            ' col+=vec3(1.,.8,.5)*mote*.5*(.4+.6*sin(uT+h21(floor(g))*30.));',
            ' gl_FragColor=vec4(col,1.);',
            '}'
        ].join('\n'),

        spring: [
            'void main(){',
            ' vec2 uv=(gl_FragCoord.xy-uO)/uR; float asp=uR.x/uR.y; vec2 p=vec2(uv.x*asp,uv.y);',
            ' float t=uT*.08;',
            ' vec3 col=mix(vec3(.05,.10,.07),vec3(.20,.30,.24),smoothstep(0.,1.,uv.y));',
            ' col=mix(col,vec3(.55,.34,.42),smoothstep(.2,1.,uv.y)*.45);',
            ' vec2 lp=vec2(.84+(uM.x-.5)*.06,1.05);',
            ' vec2 d=(uv-lp)*vec2(asp,1.); float a=atan(d.x,-d.y); float r=length(d);',
            ' float shaft=pow(fbm(vec2(a*7.+t*.5,t*.6)),2.2)*exp(-r*1.2);',
            ' col+=vec3(1.,.78,.86)*shaft*.9+vec3(1.,.82,.9)*.18*exp(-r*2.);',
            ' for(int k=0;k<3;k++){',
            '  float fk=float(k); float sc=7.+fk*6.;',
            '  vec2 g=p*sc+vec2(t*(1.+fk)*1.4+(uM.x-.5)*fk,-t*(.8+fk*.7)+uS*sc*.5);',
            '  vec2 id=floor(g); vec2 f=fract(g)-.5; float rnd=h21(id+fk*13.);',
            '  float on=step(.62,rnd);',
            '  vec2 o=vec2(sin(uT*.6+rnd*20.),cos(uT*.5+rnd*17.))*.18;',
            '  float dd=length(f-o);',
            '  float core=smoothstep(.16-.03*fk,.0,dd), halo=smoothstep(.5,.0,dd)*.25;',
            '  col+=mix(vec3(1.,.72,.84),vec3(1.,.93,.7),rnd)*(core+halo)*on*(.35+.35*fk);',
            ' }',
            ' gl_FragColor=vec4(col,1.);',
            '}'
        ].join('\n'),

        monsoon: [
            'float rain(vec2 uv,float asp,float t,float sc,float spd,float w){',
            ' vec2 p=vec2(uv.x*asp*sc+uv.y*sc*.35,uv.y*sc*.12);',
            ' p.y+=t*spd; vec2 id=floor(p*vec2(1.,6.)); vec2 f=fract(p*vec2(1.,6.));',
            ' float on=step(.55,h21(id)); float x=abs(f.x-.5-(h21(id+3.)-.5)*.6);',
            ' return on*smoothstep(w,.0,x)*smoothstep(.0,.2,f.y)*smoothstep(1.,.5,f.y);}',
            'void main(){',
            ' vec2 uv=(gl_FragCoord.xy-uO)/uR; float asp=uR.x/uR.y; vec2 p=vec2(uv.x*asp,uv.y);',
            ' float t=uT*.04;',
            ' float c=fbm(vec2(p.x*1.4+t*2.,uv.y*2.6-t*.4)+fbm(p*2.+t)*.9);',
            ' vec3 col=mix(vec3(.04,.07,.10),vec3(.17,.25,.32),smoothstep(.1,1.,uv.y));',
            ' col=mix(col,vec3(.07,.11,.15),smoothstep(.35,.8,c)*smoothstep(.2,.9,uv.y));',
            ' col+=vec3(.55,.72,.95)*uF*(.35+.9*c)*smoothstep(.15,1.,uv.y)*.9;',
            ' col+=vec3(.75,.88,1.)*uF*.35*exp(-length((uv-vec2(.74,.82))*vec2(asp,1.))*3.);',
            ' float r=rain(uv,asp,uT*.9,60.,6.,.07)*.18+rain(uv,asp,uT*1.2,34.,9.,.09)*.28+rain(uv,asp,uT*1.6,20.,13.,.11)*.38;',
            ' col+=vec3(.62,.78,.98)*r*(.7+uF);',
            ' col+=vec3(.20,.32,.44)*.55*exp(-abs(uv.y-.24)*5.5);',
            ' gl_FragColor=vec4(col,1.);',
            '}'
        ].join('\n')
    };

    var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

    function compile(gl, type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('season-gl:', gl.getShaderInfoLog(s)); return null; }
        return s;
    }

    function start() {
        var hero = document.querySelector('.page-hero');
        var scene = hero && hero.querySelector('.sx-scene');
        var src = FRAG[season];
        if (!scene || !src) return;

        var cv = document.createElement('canvas');
        cv.className = 'sx-gl-canvas';
        cv.setAttribute('aria-hidden', 'true');
        var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
        if (!gl) return;
        var vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, COMMON + '\n' + src);
        if (!vs || !fs) return;
        var pr = gl.createProgram();
        gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr);

        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(pr, 'a');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        var U = {};
        ['uR', 'uT', 'uM', 'uS', 'uF'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

        scene.insertBefore(cv, scene.firstChild);
        scene.classList.add('sx-gl');

        var mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, flash = 0, scroll = 0, w = 0, h = 0;
        var visible = true, running = true, raf = 0, t0 = performance.now();

        function size() {
            var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
            var b = hero.getBoundingClientRect();
            w = Math.max(2, Math.round(b.width * dpr)); h = Math.max(2, Math.round(b.height * dpr));
            if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        }
        function draw(now) {
            if (cv.width !== Math.max(2, Math.round(hero.getBoundingClientRect().width * Math.min(window.devicePixelRatio || 1, 1.25))) || cv.height !== Math.max(2, Math.round(hero.getBoundingClientRect().height * Math.min(window.devicePixelRatio || 1, 1.25)))) size();
            mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
            flash *= 0.9;
            gl.uniform2f(U.uR, w, h);
            gl.uniform1f(U.uT, (now - t0) / 1000);
            gl.uniform2f(U.uM, mx, my);
            gl.uniform1f(U.uS, scroll);
            gl.uniform1f(U.uF, flash);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        function loop(now) {
            raf = 0;
            if (!visible || !running) return;
            draw(now);
            raf = requestAnimationFrame(loop);
        }
        function kick() { if (!raf && visible && running && !reduce) raf = requestAnimationFrame(loop); }

        size();
        if (reduce) { draw(t0 + 6000); }
        window.addEventListener('resize', function () { size(); if (reduce) draw(t0 + 6000); });
        if ('ResizeObserver' in window) {                      // the hero grows once fonts and content settle
            new ResizeObserver(function () { size(); draw(performance.now()); }).observe(hero);   // redraw in the same task so a resize never shows a blank frame
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }, { threshold: 0 }).observe(hero);
        }
        document.addEventListener('visibilitychange', function () { running = !document.hidden; kick(); });
        if (!reduce) {
            window.addEventListener('pointermove', function (e) {
                var b = hero.getBoundingClientRect();
                tx = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
                ty = Math.min(1, Math.max(0, 1 - (e.clientY - b.top) / b.height));
            }, { passive: true });
            window.addEventListener('scroll', function () { scroll = Math.min(1, (window.scrollY || 0) / Math.max(1, hero.offsetHeight)); }, { passive: true });
            if (season === 'monsoon') {                       // lightning lights the clouds
                (function strike() {
                    setTimeout(function () {
                        if (visible && running) {
                            flash = 1;
                            setTimeout(function () { flash = 0.85; }, 120);
                            setTimeout(function () { flash = 0.6; }, 300);
                        }
                        strike();
                    }, 5000 + Math.random() * 7000);
                })();
            }
        }
        kick();
    }

    window.SeasonGL = { COMMON: COMMON, FRAG: FRAG, VERT: VERT, compile: compile };   // reused by home-gates.js
    if (!season) return;

    if (document.readyState !== 'loading') requestAnimationFrame(function () { setTimeout(start, 0); });
    else document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); });
})();
