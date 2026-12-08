/* ═══════════════════════════════════════════════════════════════════════
   scene3d.js — Bright Kinetic 3D Sculpture for karthikeyanselvam.com
   28 ceramic-and-glass 3D forms smoothly morphing across 3 leadership
   formations (Strategy & Deals, People & Adoption, Delivery at Scale).
   Requires Three.js r128 (loaded via cdnjs); degrades cleanly if unavailable.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var MODES = [
        {
            col: 'var(--cobalt)',
            text: 'Connecting executive priorities to real business cases \u2014 and being honest when a simple workflow beats AI.'
        },
        {
            col: 'var(--emerald)',
            text: 'Helping teams move from AI curiosity to everyday confidence through peer champions and practical coaching.'
        },
        {
            col: 'var(--vermilion)',
            text: '19+ years delivering complex enterprise programs on time, on budget, and ready for real-world operations.'
        }
    ];

    function initSculpture() {
        var stage = document.getElementById('sculpture-stage');
        if (!stage) return;

        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var activeMode = 0;

        var tabs = Array.prototype.slice.call(document.querySelectorAll('.morph-btn'));
        var cap = document.getElementById('sculpture-caption');
        tabs.forEach(function (btn, i) {
            btn.addEventListener('click', function () {
                activeMode = i;
                tabs.forEach(function (b, j) {
                    var on = j === i;
                    b.classList.toggle('active', on);
                    b.setAttribute('aria-selected', String(on));
                });
                if (cap && MODES[i]) {
                    cap.textContent = MODES[i].text;
                    cap.style.setProperty('--cap-col', MODES[i].col);
                }
            });
        });

        if (typeof window.THREE === 'undefined') return;
        var THREE = window.THREE;

        var renderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        } catch (e) {
            return;
        }

        var fb = stage.querySelector('.sculpture-fallback');
        if (fb) fb.style.display = 'none';

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(stage.clientWidth, stage.clientHeight, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        stage.appendChild(renderer.domElement);

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(35, Math.max(stage.clientWidth, 1) / Math.max(stage.clientHeight, 1), 0.1, 50);
        camera.position.set(0, 1.05, 6.9);
        camera.lookAt(0, 0, 0);

        // Bright Daylight Architectural Gallery Lighting
        scene.add(new THREE.HemisphereLight(0xFFFDF8, 0xDFD5C3, 1.15));
        var sun = new THREE.DirectionalLight(0xFFFBF2, 1.35);
        sun.position.set(5, 7, 6);
        scene.add(sun);
        var coolFill = new THREE.DirectionalLight(0xDCE9FF, 0.75);
        coolFill.position.set(-5, 3, -4);
        scene.add(coolFill);
        var warmBounce = new THREE.PointLight(0xFFE6C2, 0.9, 14);
        warmBounce.position.set(0, -3.2, 3);
        scene.add(warmBounce);

        var rig = new THREE.Group();
        rig.rotation.y = 0.35;
        rig.rotation.x = 0.16;
        scene.add(rig);

        // Luminous sculptural center core
        var coreMat = new THREE.MeshPhysicalMaterial({
            color: 0xFFF9EE, metalness: 0.08, roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.14
        });
        var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 2), coreMat);
        rig.add(core);

        // Warm brass sculptural halo
        var halo = new THREE.Mesh(
            new THREE.TorusGeometry(1.75, 0.025, 16, 80),
            new THREE.MeshStandardMaterial({ color: 0xD6B484, metalness: 0.72, roughness: 0.28 })
        );
        halo.rotation.x = Math.PI / 2.25;
        rig.add(halo);

        // 28 Tactile Ceramic & Glossy Colorful 3D Forms
        var palette = [0x1E54D6, 0x0C8C66, 0xE24A28, 0xE89B18, 0xFFFBF3, 0x3B7BF6, 0x16A67B];
        var geos = [
            new THREE.SphereGeometry(0.24, 24, 24),
            new THREE.BoxGeometry(0.38, 0.38, 0.38),
            new THREE.OctahedronGeometry(0.27, 0),
            new THREE.CylinderGeometry(0.18, 0.18, 0.44, 20)
        ];

        var pieces = [];
        var COUNT = 28;
        for (var i = 0; i < COUNT; i++) {
            var mat = new THREE.MeshPhysicalMaterial({
                color: palette[i % palette.length],
                metalness: i % 5 === 4 ? 0.12 : 0.16,
                roughness: i % 3 === 0 ? 0.18 : 0.34,
                clearcoat: 0.65,
                clearcoatRoughness: 0.2
            });
            var mesh = new THREE.Mesh(geos[i % geos.length], mat);

            // Formation 0: Strategy & Deals — Colorful 3D Arch / Bridge Constellation
            var u = (i / (COUNT - 1)) * 2 - 1;
            var bridgePos = new THREE.Vector3(
                u * 2.15,
                Math.cos(u * Math.PI * 0.55) * 1.15 - 0.15 + ((i % 3) - 1) * 0.26,
                Math.sin(i * 1.15) * 0.78
            );

            // Formation 1: People & Adoption — Warm Harmonic Double Orbit
            var ringIdx = i % 2;
            var a = (i / COUNT) * Math.PI * 2;
            var r = ringIdx === 0 ? 1.55 : 2.12;
            var orbitPos = new THREE.Vector3(
                Math.cos(a) * r,
                (ringIdx === 0 ? 0.35 : -0.35) + Math.sin(a * 2) * 0.32,
                Math.sin(a) * r
            );

            // Formation 2: Delivery at Scale — Stepped 3D Architectural Tower
            var layer = Math.floor(i / 7);
            var slot = i % 7;
            var sa = (slot / 7) * Math.PI * 2 + layer * 0.45;
            var sr = 1.48 - layer * 0.25;
            var towerPos = new THREE.Vector3(
                Math.cos(sa) * sr,
                (layer - 1.5) * 0.72,
                Math.sin(sa) * sr
            );

            mesh.position.copy(bridgePos);
            rig.add(mesh);
            pieces.push({
                mesh: mesh,
                targets: [bridgePos, orbitPos, towerPos],
                phase: i * 0.52,
                spin: 0.35 + (i % 4) * 0.18
            });
        }

        // Pointer drag orbit
        var dragging = false, lastX = 0, lastY = 0;
        var targetRotY = 0.35, targetRotX = 0.16;
        stage.addEventListener('pointerdown', function (e) {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            stage.classList.add('is-grabbing');
            try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        });
        stage.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            targetRotY += (e.clientX - lastX) * 0.0085;
            targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX + (e.clientY - lastY) * 0.0065));
            lastX = e.clientX;
            lastY = e.clientY;
        });
        function endDrag() {
            dragging = false;
            stage.classList.remove('is-grabbing');
        }
        stage.addEventListener('pointerup', endDrag);
        stage.addEventListener('pointercancel', endDrag);

        function resize() {
            var w = stage.clientWidth, h = stage.clientHeight;
            if (!w || !h) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        }
        window.addEventListener('resize', resize);
        if (typeof window.ResizeObserver !== 'undefined') {
            new window.ResizeObserver(resize).observe(stage);
        }

        var visible = true;
        if (typeof window.IntersectionObserver !== 'undefined') {
            new window.IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
            }, { threshold: 0.01 }).observe(stage);
        }

        var lastTime = performance.now();
        var scaleVec = new THREE.Vector3();
        function animate(now) {
            requestAnimationFrame(animate);
            if (!visible) { lastTime = now; return; }
            var dt = Math.min(0.05, (now - lastTime) / 1000);
            lastTime = now;
            var t = now * 0.001;

            if (!dragging && !reduceMotion) {
                targetRotY += dt * 0.18;
            }
            rig.rotation.y += (targetRotY - rig.rotation.y) * Math.min(1, dt * 6);
            rig.rotation.x += (targetRotX - rig.rotation.x) * Math.min(1, dt * 6);

            core.rotation.y += dt * 0.3;
            core.rotation.x += dt * 0.18;
            var cs = activeMode === 1 ? 1.18 : (activeMode === 2 ? 0.92 : 1.0);
            scaleVec.set(cs, cs, cs);
            core.scale.lerp(scaleVec, Math.min(1, dt * 5));
            halo.rotation.z += dt * 0.22;

            var lerpAmt = Math.min(1, dt * 4.5);
            for (var j = 0; j < pieces.length; j++) {
                var p = pieces[j];
                var dest = p.targets[activeMode];
                var bob = reduceMotion ? 0 : Math.sin(t * 1.4 + p.phase) * 0.08;
                p.mesh.position.x += (dest.x - p.mesh.position.x) * lerpAmt;
                p.mesh.position.y += (dest.y + bob - p.mesh.position.y) * lerpAmt;
                p.mesh.position.z += (dest.z - p.mesh.position.z) * lerpAmt;
                p.mesh.rotation.x += dt * p.spin;
                p.mesh.rotation.y += dt * p.spin * 0.8;
            }

            renderer.render(scene, camera);
        }
        requestAnimationFrame(animate);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSculpture);
    } else {
        initSculpture();
    }
})();
