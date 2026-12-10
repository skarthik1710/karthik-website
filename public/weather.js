/* weather.js: one shared weather layer for the whole site.
 *
 * Five seasons drift through a fixed WebGL layer: fresh green leaves (spring), sun (summer), rain (monsoon),
 * autumn leaves, snow (winter). Particles are simulated statelessly in the vertex shader (seed + time),
 * with real 3D rotation and perspective, so there is no per-frame CPU work per particle.
 *
 * Where we are in the year (u, 0..5, wrapping) = page start season + slow time drift + scroll position.
 * Neighbouring seasons cross-fade. A soft colour wash follows the season. A visible toggle turns it off
 * (remembered). Respects prefers-reduced-motion (no layer), pauses when hidden, lowers density on slow
 * devices. No dependencies. */
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var KEY = 'wx-off';
    var off = false; try { localStorage.removeItem(KEY); } catch (e) {}      // the old off switch is gone, so forget any stored choice
    var qs = new URLSearchParams(location.search), forced = qs.has('wxu') ? parseFloat(qs.get('wxu')) : null;

    var START = { '/experience.html': 0, '/projects.html': 1, '/playbook.html': 2, '/newsletter.html': 4 };
    var start = START[location.pathname] || 0;
    var TINT = [[198, 224, 178], [255, 214, 138], [155, 180, 207], [232, 160, 90], [201, 217, 242]];   // spring, summer, monsoon, autumn, winter
    var MAXC = [75, 0, 260, 75, 300];                                                                  // particle budget per season (summer is a light pass)

    var READ = location.pathname === '/playbook.html' ? 0.8 : 1;          // long reading page: lighter weather
    var tint = document.createElement('div'); tint.className = 'wx-tint'; tint.setAttribute('aria-hidden', 'true');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'wx-toggle';
    btn.innerHTML = '<i></i><span>Weather</span>';
    btn.setAttribute('aria-pressed', String(!off)); btn.title = 'Turn the seasonal weather on or off';
    document.body.appendChild(tint);   // no visible toggle: the layer is part of the design (still off under reduced motion)

    var cv = document.createElement('canvas'); cv.className = 'wx-canvas'; cv.setAttribute('aria-hidden', 'true');
    var gl = null, ready = false;

    var VS = '#version 300 es\nprecision highp float;\nin vec2 aCorner; in vec4 aSeed;\nuniform vec2 uR; uniform float uT, uType, uScroll, uCol, uMin; uniform vec4 uBox;\nout vec2 vUV; out float vShade; out vec4 vSeed; out float vFade;\nconst float TAU=6.2831853;\n' +
        'mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);}\nmat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0., -s,c,0., 0.,0.,1.);}\n' +
        'void main(){\n vec4 s=fract(aSeed+uType*0.37); float d=s.z; float W=uR.x,H=uR.y,t=uT; float span=H*1.25+200.; vec2 center=vec2(0.); vec2 local=vec2(0.); float shade=1.;\n' +
        ' if(uType<0.5){ float size=mix(6.,14.,d); float v=mix(22.,54.,d)*(0.7+0.6*s.w); float y=mod(s.y*span+t*v+uScroll*0.18*d,span)-100.;\n' +
        '   float x=mod(s.x*(W+300.)+t*mix(6.,20.,d)+sin(t*(0.5+s.w)+s.x*20.)*mix(18.,56.,d),W+300.)-150.; center=vec2(x,y);\n' +
        '   float a1=t*(0.6+s.w)+s.x*TAU, a2=t*(1.1+s.z)+s.y*TAU; vec3 p=rotZ(a1)*rotX(a2)*vec3(aCorner*size,0.); local=p.xy; shade=0.5+0.5*abs(cos(a2));\n' +
        ' } else if(uType<2.5 && uType>1.5){ float size=mix(7.,13.,d); float v=mix(150.,290.,d)*(0.85+0.3*s.w); float y=mod(s.y*span+t*v+uScroll*0.12*d,span)-100.;\n' +
        '   float x=mod(s.x*(W+500.)+0.08*y+sin(t*0.25+s.x*30.)*8.,W+500.)-250.; center=vec2(x,y); vec2 dir=normalize(vec2(0.08,1.)); vec2 perp=vec2(dir.y,-dir.x);\n' +
        '   float L=mix(11.,28.,d), w=mix(1.2,2.3,d); local=perp*aCorner.x*w+dir*aCorner.y*L*0.5;\n' +
        ' } else if(uType>2.5 && uType<3.5){ float size=mix(10.,22.,d); float v=mix(30.,74.,d)*(0.7+0.6*s.w); float y=mod(s.y*span+t*v+uScroll*0.2*d,span)-100.;\n' +
        '   float x=mod(s.x*(W+300.)+t*mix(10.,34.,d)+sin(t*(0.4+s.w)+s.x*17.)*mix(24.,70.,d),W+300.)-150.; center=vec2(x,y);\n' +
        '   float a1=t*(0.5+s.w)+s.x*TAU, a2=t*(0.9+s.z)+s.y*TAU; vec3 p=rotZ(a1)*rotX(a2)*vec3(aCorner*size,0.); local=p.xy; shade=0.5+0.5*abs(cos(a2));\n' +
        ' } else { float size=mix(3.,10.,d)*(0.7+0.6*s.w); float v=mix(18.,48.,d); float y=mod(s.y*span+t*v+uScroll*0.22*d,span)-100.;\n' +
        '   float x=mod(s.x*(W+300.)+sin(t*(0.3+s.w)+s.x*25.)*mix(14.,46.,d)+t*4.,W+300.)-150.; center=vec2(x,y); local=aCorner*size; }\n' +
        ' float fade=mix(uMin,1.,smoothstep(uCol-30.,uCol+90.,abs(center.x-W*0.5)));\n' +
        ' if(uBox.z>uBox.x){ vec2 dd=max(max(uBox.xy-center,center-uBox.zw),0.); fade*=smoothstep(10.,70.,length(dd)); }\n' +
        ' vec2 px=center+local; gl_Position=vec4(px.x/W*2.-1.,1.-px.y/H*2.,0.,1.); vUV=aCorner; vShade=shade; vSeed=s; vFade=fade; }';
    var FS = '#version 300 es\nprecision highp float;\nin vec2 vUV; in float vShade; in vec4 vSeed; in float vFade; uniform float uType, uA; out vec4 o;\n' +
        'void main(){ vec2 u=vUV; float a=0.; vec3 c=vec3(0.);\n' +
        ' if(uType<0.5){ vec2 p=vec2(u.x*0.9,u.y); float r=length(p*vec2(1.,0.78)); float body=smoothstep(1.,0.8,r); float cut=1.-smoothstep(0.32,0.1,length(p-vec2(0.,0.98)));\n' +
        '   a=body*cut; c=mix(vec3(0.30,0.52,0.27),vec3(0.80,0.90,0.60),smoothstep(-0.8,0.9,u.y)); c*=(0.72+0.28*vShade); a*=0.8*uA*(0.55+0.45*(1.-vSeed.z*0.5)); }\n' +
        ' else if(uType<2.5 && uType>1.5){ a=(1.-abs(u.x))*smoothstep(-1.,1.,u.y)*0.9; c=vec3(0.24,0.38,0.58); a*=uA*(0.45+0.55*vSeed.z); }\n' +
        ' else if(uType>2.5 && uType<3.5){ float y=u.y; float hw=0.52*(1.-pow(abs(y),1.7)); a=smoothstep(hw,hw-0.07,abs(u.x))*step(abs(y),1.); float k=fract(vSeed.w*7.);\n' +
        '   vec3 c1=vec3(0.76,0.33,0.12),c2=vec3(0.87,0.60,0.14),c3=vec3(0.58,0.21,0.09); c=k<0.4?c1:(k<0.75?c2:c3); c*=(0.62+0.38*vShade); float rib=smoothstep(0.06,0.,abs(u.x)); c=mix(c,c*0.55,rib*0.7); a*=0.85*uA; }\n' +
        ' else { float r=length(u); float soft=mix(0.75,0.12,vSeed.z); a=smoothstep(1.,soft,r); c=mix(vec3(0.58,0.69,0.90),vec3(1.),smoothstep(1.,0.35,r)); a*=0.95*uA*(0.5+0.5*vSeed.z); }\n' +
        ' o=vec4(c*a,a)*vFade; }';
    var SUN_VS = '#version 300 es\nin vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.,1.); }';
    var SUN_FS = '#version 300 es\nprecision highp float;\nin vec2 vP; uniform vec2 uR; uniform float uT, uA, uScroll, uCol, uMin; out vec4 o;\n' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' +
        'void main(){ vec2 uv=vP*0.5+0.5; float asp=uR.x/uR.y; vec2 sun=vec2(0.86,0.9-uScroll*0.00004); vec2 d=(uv-sun)*vec2(asp,1.); float r=length(d); float ang=atan(d.y,d.x);\n' +
        ' float rays=pow(0.5+0.5*sin(ang*9.+uT*0.12),3.)*pow(0.5+0.5*sin(ang*5.-uT*0.07),2.)*exp(-r*1.4);\n' +
        ' float glow=exp(-r*3.2)*0.9+exp(-r*9.)*0.8; vec3 col=vec3(1.,0.80,0.42)*(glow*0.55+rays*0.45);\n' +
        ' vec2 g=uv*vec2(asp,1.)*11.+vec2(uT*0.5,-uT*0.35); float mote=smoothstep(0.1,0.,length(fract(g)-0.5))*step(0.82,h(floor(g))); col+=vec3(1.,0.86,0.55)*mote*0.5;\n' +
        ' float a=clamp(max(col.r,max(col.g,col.b)),0.,1.)*uA; float fx=mix(max(uMin,0.45),1.,smoothstep(uCol-30.,uCol+90.,abs(uv.x-0.5)*uR.x)); o=vec4(col*uA*0.42,a*0.3)*fx; }';

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('weather:', gl.getShaderInfoLog(s)); return null; } return s; }
    function prog(v, f) { var a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); if (!a || !b) return null; var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; }

    var colHalf = 560, minA = 0.14, boxEl = document.querySelector('.portrait-card, .calm-photo');
    var P = null, SP = null, quad = null, seeds = null, U = {}, SU = {}, NS = 700, W = 0, H = 0, dpr = 1, q = 1, running = false, raf = 0, t0 = performance.now(), lastTint = 0, frames = 0, slow = 0, lastT = 0;
    function init() {
        gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
        if (!gl) return false;
        P = prog(VS, FS); SP = prog(SUN_VS, SUN_FS);
        if (!P) return false;
        gl.useProgram(P);
        var data = new Float32Array(NS * 4); for (var i = 0; i < data.length; i++) data[i] = Math.random();
        seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        ['uR', 'uT', 'uType', 'uScroll', 'uA', 'uCol', 'uMin', 'uBox'].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
        if (SP) ['uR', 'uT', 'uA', 'uScroll', 'uCol', 'uMin'].forEach(function (n) { SU[n] = gl.getUniformLocation(SP, n); });
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        document.body.insertBefore(cv, document.body.firstChild);
        return true;
    }
    function size() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth; H = window.innerHeight;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        gl.viewport(0, 0, cv.width, cv.height);
        // the reading column: weather stays full strength in the margins and thins out over text
        var colEl = document.querySelector('.page-hero .wrap, .hero .wrap, .wrap, .container');
        colHalf = colEl ? colEl.getBoundingClientRect().width / 2 : 560;
        minA = W < 760 ? 0.4 : 0.14;
    }
    function weights(u) {
        var w = [], tot = 0;
        for (var i = 0; i < 5; i++) { var d = Math.abs(((u - i + 7.5) % 5) - 2.5); var x = Math.max(0, 1 - d); x = x * x * (3 - 2 * x); w.push(x); tot += x; }
        return w;
    }
    function frame(now) {
        raf = 0; if (!running) return;
        var t = (now - t0) / 1000, y = window.scrollY || 0, max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var u = forced !== null ? forced : (start + t / 30 + (y / max) * 2.5);
        u = ((u % 5) + 5) % 5;
        var w = weights(u);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        var areaK = Math.min(1.4, (W * H) / (1440 * 900)) * q * READ;

        if (SP && w[1] > 0.02) {                               // summer: sun light and drifting motes
            gl.useProgram(SP);
            gl.bindBuffer(gl.ARRAY_BUFFER, quad); var ap = gl.getAttribLocation(SP, 'aP'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(ap, 0);
            gl.uniform2f(SU.uR, cv.width, cv.height); gl.uniform1f(SU.uT, t); gl.uniform1f(SU.uA, w[1]); gl.uniform1f(SU.uScroll, y); gl.uniform1f(SU.uCol, colHalf * dpr); gl.uniform1f(SU.uMin, minA);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.useProgram(P);
        var ac = gl.getAttribLocation(P, 'aCorner'), as = gl.getAttribLocation(P, 'aSeed');
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(ac); gl.vertexAttribPointer(ac, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(ac, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.enableVertexAttribArray(as); gl.vertexAttribPointer(as, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(as, 1);
        gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uT, t); gl.uniform1f(U.uScroll, y); gl.uniform1f(U.uCol, colHalf); gl.uniform1f(U.uMin, minA);
        var bx = boxEl ? boxEl.getBoundingClientRect() : null;                // keep the portrait clear
        if (bx && bx.bottom > 0 && bx.top < H) gl.uniform4f(U.uBox, bx.left, bx.top, bx.right, bx.bottom); else gl.uniform4f(U.uBox, 0, 0, 0, 0);
        var typeFor = [0, -1, 2, 3, 4];                         // spring=green leaf, monsoon=rain, autumn=leaf, winter=snow
        for (var i = 0; i < 5; i++) {
            if (typeFor[i] < 0 || w[i] < 0.02) continue;
            var n = Math.min(NS, Math.floor(MAXC[i] * areaK * Math.min(1, w[i] * 1.4)));
            if (n < 1) continue;
            gl.uniform1f(U.uType, typeFor[i]); gl.uniform1f(U.uA, Math.min(1, w[i] * 1.25));
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        }
        // colour wash follows the season
        if (now - lastTint > 120) {
            lastTint = now; var r = 0, g = 0, b = 0, tot = 0;
            for (var k = 0; k < 5; k++) { r += TINT[k][0] * w[k]; g += TINT[k][1] * w[k]; b += TINT[k][2] * w[k]; tot += w[k]; }
            tint.style.background = 'rgb(' + Math.round(r / tot) + ',' + Math.round(g / tot) + ',' + Math.round(b / tot) + ')';
        }
        // adapt: if frames are slow for a couple of seconds, thin the particles
        if (lastT) { var dt = now - lastT; if (dt > 30) slow++; else slow = Math.max(0, slow - 1); if (slow > 90 && q > 0.45) { q *= 0.7; slow = 0; } }
        lastT = now;
        raf = requestAnimationFrame(frame);
    }
    function start_() { if (running || !ready) return; running = true; lastT = 0; cv.style.display = ''; tint.style.display = ''; raf = requestAnimationFrame(frame); }
    function stop_() { running = false; cancelAnimationFrame(raf); raf = 0; cv.style.display = 'none'; tint.style.display = 'none'; }
    function apply() { btn.setAttribute('aria-pressed', String(!off)); document.documentElement.classList.toggle('wx-off', off); if (off) stop_(); else start_(); }

    btn.addEventListener('click', function () { off = !off; try { localStorage.setItem(KEY, off ? '1' : '0'); } catch (e) {} apply(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { running = false; cancelAnimationFrame(raf); } else if (!off && ready) { running = false; start_(); } });
    window.addEventListener('resize', function () { if (ready) size(); });

    if (reduce) { btn.style.display = 'none'; tint.style.display = 'none'; return; }
    try { ready = init(); } catch (e) { ready = false; }
    if (!ready) { btn.style.display = 'none'; tint.style.display = 'none'; return; }
    size(); apply();
})();
