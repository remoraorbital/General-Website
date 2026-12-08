/* Remora Orbital — site behaviour. No dependencies. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return motionQuery.matches; }

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(n);
    return n;
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- Year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Menu';
    };
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---------- Current-section marker in nav ---------- */
  // The active link is the last section whose top has passed just below the sticky header.
  // This matches where in-page links land (scroll-padding-top), so clicking 02 marks 02.
  if (nav) {
    var navLinks = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var targets = navLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var header = document.querySelector('.site-header');
    var ticking = false;
    var markCurrent = function () {
      ticking = false;
      var line = (header ? header.offsetHeight : 60) + 48;
      var current = -1;
      targets.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top <= line) current = i; });
      // at the very bottom of the page, the last section counts as current
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        targets.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top < window.innerHeight) current = Math.max(current, i); });
      }
      navLinks.forEach(function (a, i) {
        if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(markCurrent); } }, { passive: true });
    window.addEventListener('resize', markCurrent);
    window.addEventListener('hashchange', markCurrent);
    markCurrent();
  }

  /* ---------- Contact form ---------- */
  (function contactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var TO = 'info@remoraorbital.co.uk';
    var ENDPOINT = 'https://formsubmit.co/ajax/' + TO;
    var status = document.getElementById('f-status');
    var send = document.getElementById('f-send');
    var fields = [
      { el: form.querySelector('#f-first'), err: '#e-first', msg: 'Please enter your name.' },
      { el: form.querySelector('#f-last'), err: '#e-last', msg: 'Please enter your surname.' },
      { el: form.querySelector('#f-email'), err: '#e-email', msg: 'Please enter a valid email address.' },
      { el: form.querySelector('#f-msg'), err: '#e-msg', msg: 'Please write your inquiry.' }
    ];
    function check(f) {
      var v = f.el.value.trim();
      var ok = v.length > 0 && (f.el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
      form.querySelector(f.err).textContent = ok ? '' : f.msg;
      if (ok) f.el.removeAttribute('aria-invalid'); else f.el.setAttribute('aria-invalid', 'true');
      return ok;
    }
    fields.forEach(function (f) {
      f.el.addEventListener('blur', function () { if (f.el.value.trim()) check(f); });
      f.el.addEventListener('input', function () { if (f.el.getAttribute('aria-invalid')) check(f); });
    });
    function mailtoHref(d) {
      var body = 'Name: ' + d.name + ' ' + d.surname + '\nCompany: ' + (d.company || '-') + '\nEmail: ' + d.email + '\n\n' + d.inquiry;
      return 'mailto:' + TO + '?subject=' + encodeURIComponent('Website enquiry') + '&body=' + encodeURIComponent(body);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      fields.forEach(function (f) { if (!check(f) && !firstBad) firstBad = f.el; });
      if (firstBad) { firstBad.focus(); status.textContent = ''; return; }
      if (form.querySelector('#f-honey').value) return; // bot
      var d = {
        name: form.querySelector('#f-first').value.trim(),
        surname: form.querySelector('#f-last').value.trim(),
        company: form.querySelector('#f-company').value.trim(),
        email: form.querySelector('#f-email').value.trim(),
        inquiry: form.querySelector('#f-msg').value.trim(),
        _subject: 'Website enquiry: ' + form.querySelector('#f-first').value.trim() + ' ' + form.querySelector('#f-last').value.trim(),
        _template: 'table',
        _replyto: form.querySelector('#f-email').value.trim()
      };
      send.disabled = true;
      status.classList.remove('is-error');
      status.textContent = 'Sending…';
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(d)
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== 'true') {
            var m = String((res.j && res.j.message) || '');
            if (/activat/i.test(m)) {
              // FormSubmit's first message: it emails an activation link to the inbox instead of delivering.
              send.disabled = false;
              status.classList.remove('is-error');
              status.textContent = 'This form is being switched on. An activation email has been sent to ' + TO + '. Once it is confirmed, messages will be delivered.';
              return;
            }
            var err = new Error('not sent'); err.detail = m; throw err;
          }
          var done = document.createElement('div');
          done.className = 'form-sent';
          done.setAttribute('role', 'status');
          done.setAttribute('tabindex', '-1');
          var h = document.createElement('h3'); h.textContent = 'Thank you, ' + d.name + '.';
          var p = document.createElement('p'); p.textContent = 'Your message has been sent. We will reply to ' + d.email + '.';
          done.appendChild(h); done.appendChild(p);
          form.replaceWith(done);
          done.focus();
        })
        .catch(function (err) {
          send.disabled = false;
          status.classList.add('is-error');
          status.textContent = '';
          status.appendChild(document.createTextNode('The message could not be sent' + (err && err.detail ? ' (' + err.detail + ')' : '') + '. '));
          var a = document.createElement('a');
          a.href = mailtoHref(d);
          a.textContent = 'Email it to ' + TO + ' instead';
          status.appendChild(a);
          status.appendChild(document.createTextNode('; your text is already filled in.'));
        });
    });
  })();

  /* ---------- Hero drawing ---------- */
  (function hero() {
    var svg = document.getElementById('hero-svg');
    if (!svg) return;
    var arcsG = svg.querySelector('#hero-arcs');
    var custG = svg.querySelector('#hero-customers');
    var nodesG = svg.querySelector('#hero-nodes');

    function ell(t, rx, ry, deg) {
      var th = deg * Math.PI / 180, x = rx * Math.cos(t), yy = ry * Math.sin(t);
      return [280 + x * Math.cos(th) - yy * Math.sin(th), 250 + x * Math.sin(th) + yy * Math.cos(th)];
    }
    var A = function (t) { return ell(t, 232, 80, -16); };
    var B = function (t) { return ell(t, 252, 150, 28); };

    [0.5, 1.2, 3.6, 4.4, 5.9].forEach(function (t) {
      var p = B(t);
      svgEl('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 3.5, 'class': 'customer' }, custG);
    });

    var nodes = [
      { t: 0.10, id: 'RO-200 · N03', sub: 'on station', leader: [40, 34], text: [56, 60], anchor: 'end', ph: 0 },
      { t: 1.15, id: 'RO-200 · N07', sub: 'on station', leader: [34, 62], text: [32, 76], anchor: 'start', ph: 2.1 },
      { t: 2.60, id: 'RO-300 · N11', sub: 'on station', leader: [-24, 52], text: [-80, 68], anchor: 'start', ph: 4.2 }
    ];
    nodes.forEach(function (n) {
      n.arc = svgEl('polyline', { 'class': 'cover' }, arcsG);
      n.g = svgEl('g', {}, nodesG);
      svgEl('line', { 'class': 'leader', x1: 0, y1: 0, x2: n.leader[0], y2: n.leader[1] }, n.g);
      svgEl('rect', { x: -4.5, y: -4.5, width: 9, height: 9, 'class': 'guard' }, n.g);
      var t1 = svgEl('text', { x: n.text[0], y: n.text[1], 'class': 'node-label', 'text-anchor': n.anchor }, n.g);
      t1.textContent = n.id;
      var t2 = svgEl('text', { x: n.text[0], y: n.text[1] + 13, 'class': 'node-sub', 'text-anchor': n.anchor }, n.g);
      t2.textContent = n.sub;
    });

    function draw(time) {
      nodes.forEach(function (n) {
        var t = n.t + (reduced() ? 0 : 0.05 * Math.sin(time / 4200 + n.ph));
        var p = A(t);
        n.g.setAttribute('transform', 'translate(' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ')');
        var pts = [];
        for (var i = 0; i <= 16; i++) { var q = A(t - 0.22 + 0.44 * i / 16); pts.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
        n.arc.setAttribute('points', pts.join(' '));
      });
    }

    var visible = true, raf = 0;
    function loop(ts) { draw(ts); raf = visible && !reduced() ? requestAnimationFrame(loop) : 0; }
    draw(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (visible && !raf && !reduced()) raf = requestAnimationFrame(loop);
      }).observe(svg);
    } else if (!reduced()) { raf = requestAnimationFrame(loop); }
    motionQuery.addEventListener && motionQuery.addEventListener('change', function () {
      if (!reduced() && visible && !raf) raf = requestAnimationFrame(loop); else draw(0);
    });
  })();

  /* ---------- Zone-defence simulation ---------- */
  (function zone() {
    var svg = document.getElementById('zone-svg');
    if (!svg) return;
    var C = 300, R = 210;
    var rotG = svg.querySelector('#zone-rot');
    var arcsG = svg.querySelector('#zone-arcs');
    var custG = svg.querySelector('#zone-customers');
    var guardsG = svg.querySelector('#zone-guards');
    var fxG = svg.querySelector('#zone-fx');
    var ticksG = svg.querySelector('#zone-ticks');
    var runBtn = document.getElementById('run-intercept');
    var statusEl = document.getElementById('sim-status');
    var roCust = document.getElementById('ro-customers');
    var roGuards = document.getElementById('ro-guards');
    var ladder = document.getElementById('ladder');
    var rungs = ladder ? Array.prototype.slice.call(ladder.querySelectorAll('li')) : [];

    function polar(a, r) {
      var t = a * Math.PI / 180;
      return [C + r * Math.sin(t), C - r * Math.cos(t)];
    }
    function norm(a) { return ((a % 360) + 360) % 360; }
    function delta(a, b) { var d = norm(b - a); return d > 180 ? d - 360 : d; }
    function f(n) { return n.toFixed(2); }

    // ticks
    for (var a = 0; a < 360; a += 10) {
      var major = a % 30 === 0;
      var p1 = polar(a, 272), p2 = polar(a, major ? 261 : 266);
      svgEl('line', { x1: f(p1[0]), y1: f(p1[1]), x2: f(p2[0]), y2: f(p2[1]), 'class': major ? 'tick' : 'tick-minor' }, ticksG);
      if (a % 90 === 0) {
        var lp = polar(a, 287);
        var tx = svgEl('text', { x: f(lp[0]), y: f(lp[1] + 4), 'class': 'tick-label', 'text-anchor': 'middle' }, ticksG);
        tx.textContent = ('00' + a).slice(-3) + '°';
      }
    }

    var guards = [45, 135, 225, 315].map(function (ang, i) {
      var s = polar(ang - 44, R), e = polar(ang + 44, R);
      svgEl('path', { d: 'M' + f(s[0]) + ',' + f(s[1]) + ' A' + R + ',' + R + ' 0 0 1 ' + f(e[0]) + ',' + f(e[1]), 'class': 'cover-zone' }, arcsG);
      var g = svgEl('g', {}, guardsG);
      svgEl('rect', { x: -6, y: -6, width: 12, height: 12, 'class': 'guard' }, g);
      var lab = svgEl('text', { x: 12, y: -10, 'class': 'node-label' }, g);
      lab.textContent = 'N' + (i + 1);
      return { home: ang, a: ang, r: R, g: g };
    });

    var customers = [];
    function addCustomerAt(ang, isNew) {
      var p = polar(ang, R);
      var c = svgEl('circle', { cx: f(p[0]), cy: f(p[1]), r: 5.5, 'class': isNew ? 'customer customer-new' : 'customer' }, custG);
      var obj = { a: ang, el: c };
      customers.push(obj);
      if (isNew) setTimeout(function () { c.setAttribute('class', 'customer'); }, 1800);
      return obj;
    }
    [12, 74, 104, 168, 201, 284].forEach(function (ang) { addCustomerAt(ang, false); });

    // effects layer
    var threat = svgEl('path', { d: 'M0 -9 L8 6 L-8 6 Z', 'class': 'threat', visibility: 'hidden' }, fxG);
    var track = svgEl('polyline', { 'class': 'threat-track', visibility: 'hidden' }, fxG);
    var ring = svgEl('circle', { r: 20, 'class': 'inspect-ring', visibility: 'hidden' }, fxG);
    var targetRing = svgEl('circle', { r: 11, 'class': 'inspect-ring', visibility: 'hidden' }, fxG);
    var clamp = svgEl('line', { 'class': 'clamp', visibility: 'hidden' }, fxG);
    var tLabel = svgEl('text', { 'class': 'fx-label', visibility: 'hidden' }, fxG);
    tLabel.textContent = 'Unknown';
    fxG.parentNode.appendChild(guardsG); // guards above the effects layer

    var offset = 0;
    var running = false;
    var visible = true;
    var raf = 0, last = 0;
    var seq = null;

    /* --- onboard camera screen: one rendered clip per rung --- */
    var NAMES = { 1: 'Inspect', 2: 'Shadow', 3: 'Capture', 4: 'De-orbit' };
    var vid = document.getElementById('screen-video');
    var vidLabel = document.getElementById('screen-label');
    var vidStep = 1, vidVisible = false;
    function showClip(step, loop) {
      if (!vid) return;
      vidLabel.textContent = 'R' + step + ' · ' + NAMES[step];
      if (step !== vidStep) {
        vidStep = step;
        vid.poster = 'assets/video/r' + step + '-poster.jpg';
        vid.src = 'assets/video/r' + step + '.mp4';
      }
      vid.loop = !!loop;
      try { vid.currentTime = 0; } catch (e) {}
      if (reduced()) { vid.pause(); vid.controls = true; return; }
      vid.controls = false;
      if (vidVisible) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
    }
    if (vid) {
      vid.loop = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          vidVisible = e[0].isIntersecting;
          if (vidVisible && !reduced()) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } else vid.pause();
        }, { threshold: 0.25 }).observe(vid);
      } else { vidVisible = true; }
      if (reduced()) vid.controls = true;
    }
    Array.prototype.forEach.call(document.querySelectorAll('.rung-play'), function (btn) {
      btn.addEventListener('click', function () {
        if (running) return;
        var st = +btn.getAttribute('data-step');
        setStep(st);
        setStatus('R' + st + ' · ' + NAMES[st] + '. Rendered view of this step.', false);
        showClip(st, true);
      });
    });

    function setStatus(msg, active) {
      statusEl.textContent = msg;
      statusEl.classList.toggle('is-active', !!active);
    }
    function setStep(step) {
      rungs.forEach(function (li) {
        var s = +li.getAttribute('data-step');
        li.classList.toggle('is-current', s === step);
        li.classList.toggle('is-done', step > 0 && s < step || step === 99);
        if (s === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    }
    function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

    function place(el, a, r) {
      var p = polar(a, r);
      el.setAttribute('transform', 'translate(' + f(p[0]) + ' ' + f(p[1]) + ')');
      return p;
    }
    function drawGuards() { guards.forEach(function (g) { place(g.g, g.a + offset, g.r); }); }
    function drawRotation() { rotG.setAttribute('transform', 'rotate(' + f(offset) + ' ' + C + ' ' + C + ')'); }

    /* --- the intercept sequence --- */
    var PHASES = [
      { step: 1, dur: 4000, msg: 'R1 · Inspect. Nearest guard node approaches and identifies the object.' },
      { step: 2, dur: 4000, msg: 'R2 · Shadow. Keeping distance and tracking the object.' },
      { step: 3, dur: 6000, msg: 'R3 · Capture. Net deployed. Target captured.' },
      { step: 4, dur: 8000, msg: 'R4 · De-orbit. Drag sail deployed. Both descend and re-enter together.' },
      { step: 5, dur: 2200, msg: 'Both gone from orbit. No debris left behind.' }
    ];

    function buildSequence() {
      var target = customers[Math.floor(Math.random() * customers.length)];
      var aT = target.a + offset;
      var gi = 0, best = 999;
      guards.forEach(function (g, i) { var d = Math.abs(delta(g.home + offset, aT)); if (d < best) { best = d; gi = i; } });
      var g = guards[gi];
      var aG = g.home + offset;
      var d = delta(aG, aT) >= 0 ? 1 : -1; // direction the guard travels
      // keyframes: [threatAngle, threatR, guardAngle, guardR] at the END of each phase
      // separation keeps the guard ~20px from the object whatever the radius
      function sep(r) { return (20 / (r * Math.PI / 180)) * d; }
      var k0 = { ta: aT + 34 * d, tr: 300, ga: aG, gr: R };
      var k = [
        { ta: aT + 16 * d, tr: 256, ga: aT + 24 * d, gr: 238 },
        { ta: aT + 12 * d, tr: 248, ga: aT + 12 * d + sep(248) * 1.6, gr: 248 },
        { ta: aT + 10 * d, tr: 246, ga: aT + 10 * d + sep(246) * 1.4, gr: 246 },
        { ta: aT + 50 * d, tr: 160, ga: aT + 50 * d + sep(160) * 1.4, gr: 160 },
        { ta: aT + 74 * d, tr: 96, ga: aT + 74 * d + sep(96) * 1.4, gr: 96 }
      ];
      return { target: target, aT: aT, guard: g, d: d, k0: k0, k: k, phase: 0, t0: 0, path: [] };
    }

    function frameSequence(now) {
      var s = seq;
      var ph = PHASES[s.phase];
      var u = Math.min(1, (now - s.t0) / ph.dur);
      var e = reduced() ? 1 : ease(u);
      var from = s.phase === 0 ? s.k0 : s.k[s.phase - 1];
      var to = s.k[s.phase];
      // guard and object stay tethered from capture onwards and re-enter together
      var ta = lerp(from.ta, to.ta, e), tr = lerp(from.tr, to.tr, e);
      var ga = lerp(from.ga, to.ga, e), gr = lerp(from.gr, to.gr, e);
      var tp = place(threat, ta, tr);
      threat.setAttribute('transform', 'translate(' + f(tp[0]) + ' ' + f(tp[1]) + ') rotate(' + f(ta + 180 + 90 * s.d) + ')');
      s.guard.a = ga - offset; s.guard.r = gr;
      drawGuards();
      var gp = polar(ga, gr);

      if (s.phase <= 1) {
        ring.setAttribute('cx', f(tp[0])); ring.setAttribute('cy', f(tp[1]));
        var inward = tp[0] < C ? 1 : -1; tLabel.setAttribute('x', f(tp[0] + 26 * inward)); tLabel.setAttribute('y', f(tp[1] + 5)); tLabel.setAttribute('text-anchor', inward > 0 ? 'start' : 'end');
      }
      if (s.phase <= 3) {
        s.path.push(f(tp[0]) + ',' + f(tp[1]));
        if (s.path.length > 400) s.path.shift();
        track.setAttribute('points', s.path.join(' '));
      }
      if (s.phase >= 2) {
        clamp.setAttribute('x1', f(tp[0])); clamp.setAttribute('y1', f(tp[1]));
        clamp.setAttribute('x2', f(gp[0])); clamp.setAttribute('y2', f(gp[1]));
      }
      if (s.phase === 4) {
        threat.style.opacity = clamp.style.opacity = s.guard.g.style.opacity = String(1 - e);
      }

      if (u >= 1) {
        s.phase++;
        s.t0 = now;
        if (s.phase >= PHASES.length) { endSequence(); return; }
        enterPhase(s.phase);
      }
    }

    function enterPhase(i) {
      var ph = PHASES[i];
      setStatus(ph.msg, true);
      setStep(ph.step <= 4 ? ph.step : 99);
      if (ph.step <= 4) showClip(ph.step, false);
      if (i === 1) { tLabel.setAttribute('visibility', 'hidden'); }
      if (i === 2) { ring.setAttribute('visibility', 'hidden'); clamp.setAttribute('visibility', 'visible'); threat.classList.add('is-captured'); }
      if (i === 3) { track.setAttribute('visibility', 'hidden'); targetRing.setAttribute('visibility', 'hidden'); }
      if (i === 4) { roGuards.textContent = '3'; bump(roGuards); }
    }

    function startSequence() {
      if (running) return;
      running = true;
      runBtn.disabled = true;
      seq = buildSequence();
      var tp = polar(seq.aT, R);
      targetRing.setAttribute('cx', f(tp[0])); targetRing.setAttribute('cy', f(tp[1]));
      [threat, track, ring, targetRing, tLabel].forEach(function (n) { n.setAttribute('visibility', 'visible'); });
      threat.classList.remove('is-captured');
      threat.style.opacity = clamp.style.opacity = '1';
      seq.t0 = performance.now();
      enterPhase(0);
      kick();
    }

    function endSequence() {
      var g = seq.guard;
      [threat, track, ring, targetRing, clamp, tLabel].forEach(function (n) { n.setAttribute('visibility', 'hidden'); });
      seq = null;
      setStep(99);
      setStatus('Threat removed with its guard node. No debris created.', false);
      // a replacement node takes the empty station
      g.a = g.home; g.r = R; drawGuards();
      setTimeout(function () {
        g.g.style.transition = 'opacity .8s ease';
        g.g.style.opacity = '1';
        roGuards.textContent = '4'; bump(roGuards);
        setStatus('Replacement guard node on station. Zone secure.', false);
        running = false;
        runBtn.disabled = false;
        runBtn.textContent = 'Run again';
        if (vid) vid.loop = true;
        setTimeout(function () { g.g.style.transition = ''; }, 900);
      }, reduced() ? 0 : 1400);
    }

    function loop(now) {
      var dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (!running && !reduced()) { offset = norm(offset + dt * 0.0022); drawRotation(); drawGuards(); }
      if (running && seq) frameSequence(now);
      raf = (visible && (running || !reduced())) ? requestAnimationFrame(loop) : 0;
      if (!raf) last = 0;
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }

    drawRotation(); drawGuards();
    runBtn.addEventListener('click', startSequence);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) kick(); }).observe(svg);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', kick);
    kick();
  })();
})();
