/* practice-band.js: the 12-week Copilot enablement tabs, moved here from the homepage.
 * Each phase takes one season's colour: spring (mobilise), summer (skills), monsoon (embedded), winter (sustain). */
(function () {
    'use strict';
    var btns = Array.prototype.slice.call(document.querySelectorAll('.practice .gantt-phase'));
    if (!btns.length) return;
    var phases = [
      { tag: 'PHASE 01 \u00b7 MOBILIZE (WEEKS 1\u20132)', col: '#3E6B3A', text: 'Measure team readiness, align executive sponsors, identify credible peer champions inside each department, and pick real daily workflows (email, meetings, briefs) instead of generic prompt classes.' },
      { tag: 'PHASE 02 \u00b7 BUILD SKILL FOUNDATION (WEEKS 3\u20136)', col: '#94650F', text: 'Introduce Copilot through the work people already do \u2014 including where it falls short, how to guide it clearly, and how company permissions shape results.' },
      { tag: 'PHASE 03 \u00b7 EMBEDDED ACTION (WEEKS 6\u20139)', col: '#3F6479', text: 'Apply it directly to live emails, documents, and client deliverables in small working sessions that remove friction and normalize AI-assisted work across teams.' },
      { tag: 'PHASE 04 \u00b7 SUSTAIN & REVIEW (WEEKS 10\u201312)', col: '#4B54A8', text: 'Peer champions and leaders model usage visibly, backed by real adoption metrics and business outcomes \u2014 sustained by influence rather than mandates.' }
    ];
    var box = document.getElementById('gantt-detail');
    var tag = document.getElementById('gantt-tag');
    var txt = document.getElementById('gantt-text');
    box.style.setProperty('--gcol', phases[0].col);
    btns.forEach(function (b, i) {
        b.addEventListener('click', function () {
            btns.forEach(function (x, j) { x.classList.toggle('active', j === i); x.setAttribute('aria-selected', String(j === i)); });
            box.style.setProperty('--gcol', phases[i].col);
            tag.textContent = phases[i].tag;
            txt.textContent = phases[i].text;
        });
    });
})();
