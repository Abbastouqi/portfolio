/* Main experience: renderer, journey timeline, cameras, panels, manual driving, audio cues.
   The whole journey is a pure function of one clock J (seconds), so seeking and filming are exact. */
(function () {
  const qs = new URLSearchParams(location.search);
  const FILM = qs.has('film');
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (x, a, b) => clamp((x - a) / (b - a));
  const smooth = x => x * x * (3 - 2 * x);
  const lerp = (a, b, t) => a + (b - a) * t;

  function setLoad(p, msg) {
    const f = $('#ldFill'), m = $('#ldMsg'), n = $('#ldPct');
    if (f) f.style.width = Math.round(p * 100) + '%';
    if (n) n.textContent = Math.round(p * 100) + '%';
    if (m && msg) m.textContent = msg;
  }
  const frame = () => new Promise(r => requestAnimationFrame(() => r()));

  async function loadFonts() {
    const list = ['900 40px Cinzel', '700 40px Cinzel', '400 20px Inter', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter',
      '500 20px "JetBrains Mono"', '700 20px "JetBrains Mono"', '700 40px "Noto Nastaliq Urdu"', '400 20px "Noto Nastaliq Urdu"'];
    try { await Promise.race([Promise.all(list.map(f => document.fonts.load(f, 'AaBb\u0627\u0631'))), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
  }

  /* ---------- static fallback (no WebGL / CDN blocked) ---------- */
  window.PFFallback = function (reason) {
    const CV = window.CV; const el = $('#fallback'); if (!el || !CV) return;
    $('#loader') && ($('#loader').style.display = 'none');
    el.style.display = 'block';
    el.innerHTML = `<div class="fb"><p class="fbnote">The 3D journey could not start here (${reason}). Here is the same portfolio as a page.</p>
      <h1>${CV.name}</h1><h3>${CV.title} \u00b7 ${CV.tagline}</h3><p>${CV.summary}</p>
      ${STOPS_HTML().join('')}</div>`;
  };
  function STOPS_HTML() { return window.STOPS.map((s, k) => k === 0 ? "" : `<section><h2>${s.title}</h2>${panelBody(k)}</section>`); }   // stop 0 (intro) = the header above

  /* ---------- panel content (all from CV) ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function link(url, label) { const href = /^https?:/.test(url) ? url : 'https://' + url; return `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label || url)}</a>`; }
  function panelBody(k) {
    const CV = window.CV, s = window.STOPS[k];
    if (s.kind === 'intro') return `<p class="stg lead">${esc(CV.summary)}</p>
      <div class="stats">${CV.stats.map(([a, b]) => `<div class="stg"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>
      <p class="stg muted">IEEE-published in low-resource NLP \u00b7 MPhil Computer Science, Quaid-i-Azam University \u00b7 ${esc(CV.location)}</p>`;
    if (s.kind === 'edu') return CV.education.map(e => `<div class="item stg"><div class="when">${esc(e.when)}</div><h4>${esc(e.degree)}</h4>
      <div class="org">${esc(e.school)}, ${esc(e.place)}</div>${e.focus ? `<p>Focus: ${esc(e.focus)}</p>` : ''}${e.note ? `<p class="muted">${esc(e.note)}</p>` : ''}</div>`).join('');
    if (s.kind === 'exp') return CV.experience.slice().reverse().map(e => `<div class="item stg"><div class="when">${esc(e.when)}</div><h4>${esc(e.role)}</h4>
      <div class="org">${esc(e.org)} \u00b7 ${esc(e.where)}</div><ul>${e.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('');
    if (s.kind === 'live') return `<p class="stg muted">Systems built by Touqeer that are publicly live and serving real users.</p>` + CV.live.map(l => `<div class="item stg live"><span class="pill">LIVE</span><h4>${esc(l.name)}</h4>
      <div class="org">${l.url.includes('.') ? link(l.url) : link('huggingface.co/abbasNoway', l.url)}</div><p>${esc(l.what)}</p></div>`).join('');
    if (s.kind === 'skills') return CV.skills.map(g => `<div class="item stg"><h4>${esc(g.group)}</h4><div class="tags">${g.items.map(i => `<span>${esc(i)}</span>`).join('')}</div></div>`).join('');
    if (s.kind === 'project') {
      const p = CV.projects.find(x => x.id === s.pid), n = CV.projects.indexOf(p) + 1;
      return `<div class="metric stg"><b>${esc(p.metric)}</b><span>Project ${n} of 6 \u00b7 ${esc(p.sub)}</span></div>
        <p class="stg lead">${esc(p.text)}</p><div class="tags stg">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
    }
    if (s.kind === 'research') {
      const R = CV.research;
      return `<div class="item stg paper"><div class="when">${esc(R.paper.venue)}</div><h4>\u201c${esc(R.paper.title)}\u201d</h4>
        <div class="org">${esc(R.paper.authors)}</div><p>DOI: ${link('https://doi.org/' + R.paper.doi, R.paper.doi)}</p></div>
        <div class="stats">${R.numbers.map(([a, b]) => `<div class="stg"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>
        ${R.more.map(([a, b]) => `<div class="item stg"><div class="when">${esc(a)}</div><p>${esc(b)}</p></div>`).join('')}`;
    }
    if (s.kind === 'contact') return `<p class="stg lead">Thanks for taking the ride. Reach out on any of these:</p>
      <div class="contacts">${CV.contact.map(c => `<a class="stg" href="${esc(c.href)}" target="_blank" rel="noopener"><b>${esc(c.k)}</b><span>${esc(c.v)}</span></a>`).join('')}</div>
      <p class="stg muted small">Built with Three.js. Every sound, including the truck horn and the music, is synthesised live in code.</p>`;
    return '';
  }

  /* =================================================================== */
  async function start(L) {
    const THREE = L.THREE;
    const CV = window.CV, STOPS = window.STOPS;
    setLoad(0.05, 'Loading fonts');
    await loadFonts();
    setLoad(0.15, 'Starting the renderer');
    await frame();

    const W0 = +(qs.get('w') || 1920), H0 = +(qs.get('h') || 1080);
    const canvas = $('#scene');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: FILM });
    } catch (e) { window.PFFallback('WebGL is not available'); return; }
    let HQ = !(qs.get('q') === 'low');
    const dpr = () => FILM ? 1 : Math.min(window.devicePixelRatio || 1, HQ ? 1.75 : 1);
    renderer.setPixelRatio(dpr());
    const size = () => FILM ? [W0, H0] : [window.innerWidth, window.innerHeight];
    renderer.setSize(...size());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0503);
    scene.fog = new THREE.FogExp2(0x1a0e07, 0.0056);
    const camera = new THREE.PerspectiveCamera(50, size()[0] / size()[1], 0.5, 2600);

    const hemi = new THREE.HemisphereLight(0x7a5232, 0x0d0604, 0.6); scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xffd6a8, 0.75);
    moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 260 });
    moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02;
    scene.add(moon, moon.target);

    /* ---------- layout ---------- */
    const GAP = 86, S0 = 72;
    const stopS = STOPS.map((_, k) => S0 + GAP * k);
    const LEN = stopS[stopS.length - 1] + 90;
    setLoad(0.25, 'Laying the road');
    await frame();

    // station centres alternate sides of the road; scenery keeps clear of them
    const sides = STOPS.map((_, k) => (k % 2 ? 1 : -1));
    const centers = [];
    const world = window.PFWorld(THREE, scene, {
      length: LEN, maxAniso,
      avoid: (pth) => {
        stopS.forEach((s, k) => {
          const p = pth.pose(s), d = (STOPS[k].kind === 'project' ? 22.5 : 26) * sides[k];
          centers.push({ x: p.x + p.lx * d, z: p.z + p.lz * d, rx: p.x, rz: p.z });
        });
        return centers.map(c => ({ x: c.x, z: c.z, r: 25 }));
      }
    });
    const path = world.path;
    setLoad(0.45, 'Building the stations');
    await frame();

    /* ---------- stations ---------- */
    const build = window.PFStations(THREE, { maxAniso });
    const stations = [];
    for (let k = 0; k < STOPS.length; k++) {
      const st = build(STOPS[k], k);
      const c = centers[k];
      st.group.position.set(c.x, 0, c.z);
      st.group.rotation.y = Math.atan2(c.rx - c.x, c.rz - c.z);
      st.center = new THREE.Vector3(c.x, 0, c.z);
      st.road = new THREE.Vector3(c.rx, 0, c.rz);
      st.dir = new THREE.Vector3(c.rx - c.x, 0, c.rz - c.z).normalize();
      st.perp = new THREE.Vector3(st.dir.z, 0, -st.dir.x);
      st.k = k; st.s = stopS[k];
      // showcase camera: 22 degrees off-axis, on the side that keeps the parked truck at the left of the frame
      for (const sg of [1, -1]) {
        const a = sg * 22 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        const d = new THREE.Vector3(st.dir.x * ca + st.dir.z * sa, 0, -st.dir.x * sa + st.dir.z * ca);
        const right = new THREE.Vector3(d.z, 0, -d.x);
        const C = st.center.clone().addScaledVector(d, st.cam.dist);
        if (st.road.clone().sub(C).dot(right) < 0 || sg === -1) { st.showDir = d; st.showRight = right; break; }
      }
      st.hit.userData.k = k;
      scene.add(st.group);
      stations.push(st);
      st.update(0, 0);
      setLoad(0.45 + 0.3 * (k + 1) / STOPS.length, `Building: ${STOPS[k].label}`);
      if (k % 3 === 2) await frame();
    }

    /* ---------- truck ---------- */
    const truck = window.PFTruck(THREE, maxAniso);
    scene.add(truck.group);

    /* ---------- stage rig (lights that follow the active station) ---------- */
    const rig = [0, 1].map(() => { const s = new THREE.SpotLight(0xffc27a, 0, 90, 0.55, 0.6, 1.5); scene.add(s, s.target); return s; });
    const rigFill = new THREE.PointLight(0xffa04a, 0, 60, 1.6); scene.add(rigFill);

    /* ---------- post-processing ---------- */
    let composer = null, bloom = null;
    try {
      composer = new L.EffectComposer(renderer);
      composer.addPass(new L.RenderPass(scene, camera));
      bloom = new L.UnrealBloomPass(new THREE.Vector2(...size()), 0.8, 0.55, 0.82);
      composer.addPass(bloom);
      composer.addPass(new L.OutputPass());
      composer.setPixelRatio(dpr()); composer.setSize(...size());
    } catch (e) { composer = null; }
    const render = () => { if (composer && HQ) composer.render(); else renderer.render(scene, camera); };

    /* ---------- journey timeline ---------- */
    const CRUISE = 15, ACC = 5.2, T_IGN = 3.4, BUILD = 4.4;
    const HOLD = k => STOPS[k].kind === 'intro' ? 13 : STOPS[k].kind === 'project' ? 11 : STOPS[k].kind === 'contact' ? 1e6 : 12.5;
    function driveProfile(D) {
      const v = CRUISE, a = ACC, ta = v / a, da = v * v / (2 * a);
      if (D >= 2 * da) { const tc = (D - 2 * da) / v; return { T: 2 * ta + tc, at(t) { if (t < ta) return [0.5 * a * t * t, a * t, a]; if (t < ta + tc) return [da + v * (t - ta), v, 0]; const u = Math.max(0, 2 * ta + tc - t); return [D - 0.5 * a * u * u, a * u, -a]; } }; }
      const tp = Math.sqrt(D / a); return { T: 2 * tp, at(t) { if (t < tp) return [0.5 * a * t * t, a * t, a]; const u = Math.max(0, 2 * tp - t); return [D - 0.5 * a * u * u, a * u, -a]; } };
    }
    const SEG = [], STOP_T = [];
    {
      let J = T_IGN, s = 0;
      STOPS.forEach((_, k) => {
        const D = stopS[k] - s, pr = driveProfile(D);
        SEG.push({ type: 'drive', j0: J, j1: J + pr.T, s0: s, pr, k });
        J += pr.T; s = stopS[k];
        const hold = HOLD(k);
        STOP_T.push({ arrive: J, horn: J + 0.5, open: J + 1.7, panel: J + 2.6, leave: J + hold });
        SEG.push({ type: 'stop', j0: J, j1: J + hold, k });
        J += hold;
      });
    }
    const END_J = STOP_T[STOP_T.length - 1].open + BUILD + 6;
    function stateAt(J) {
      if (J < T_IGN) return { s: 0, v: 0, a: 0, stop: -1, drive: 0, ign: true };
      for (const g of SEG) {
        if (J >= g.j0 && J < g.j1) {
          if (g.type === 'drive') { const [ds, v, a] = g.pr.at(J - g.j0); return { s: g.s0 + ds, v, a, stop: -1, drive: g.k }; }
          return { s: stopS[g.k], v: 0, a: 0, stop: g.k, local: J - g.j0 };
        }
      }
      const k = STOPS.length - 1; return { s: stopS[k], v: 0, a: 0, stop: k, local: J - STOP_T[k].arrive };
    }

    /* ---------- state ---------- */
    let J = 0, playing = false, started = false, mode = 'journey', camMode = 'cinema', inspectK = null;
    let lastJ = 0, clockT = 0, manualT = 0;
    const manualOpen = new Array(STOPS.length).fill(-1);   // real time a station was opened by manual driving
    let manualPanelK = null, manualPanelT = 0;
    const manualLamp = new Array(world.lamps.length).fill(-1);
    const audio = new window.PFAudio();
    const drive = { x: 0, z: 0, th: 0, v: 0, steer: 0, dist: 0 };
    const keys = {};
    let controls = null;
    if (!FILM && L.OrbitControls) {
      controls = new L.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.enabled = false; controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 8; controls.maxDistance = 140;
    }

    /* ---------- per-frame scene update ---------- */
    const P = {}, P2 = {}, P3 = {};
    const tmpV = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), showPos = new THREE.Vector3(), showLook = new THREE.Vector3();
    const chasePos = new THREE.Vector3(), chaseLook = new THREE.Vector3();
    const flick = x => x <= 0 ? 0 : x < .12 ? x / .12 * .8 : x < .22 ? .1 : x < .36 ? .9 : x < .46 ? .2 : x < .6 ? 1 : x < .66 ? .55 : 1;

    function stationP(k, J, now) {
      let p = seg(J, STOP_T[k].open, STOP_T[k].open + BUILD);
      if (manualOpen[k] >= 0) p = Math.max(p, seg(now, manualOpen[k], manualOpen[k] + BUILD));
      return p;
    }

    function update(J, now, dt) {
      const animT = FILM ? J : now;
      let st, tx, tz, th, v, accel, steer, brake, lights, dist;
      if (mode === 'drive') {
        st = { stop: -1 };
        tx = drive.x; tz = drive.z; th = drive.th; v = drive.v; accel = 0; steer = drive.steer; dist = drive.dist;
        brake = keys.brake ? 1 : (v > 0.5 && !keys.up ? 0.35 : 0); lights = 1;
      } else {
        st = stateAt(J);
        path.pose(st.s, P);
        tx = P.x; tz = P.z; th = P.th; v = st.v; accel = st.a; dist = st.s;
        steer = Math.atan(6.4 * P.k) * clamp(v / 3, 0.25, 1);
        brake = st.a < 0 ? 1 : st.stop >= 0 ? (st.local < 2.5 ? 0.6 : 0.2) : 0;
        lights = st.ign ? flick(seg(J, 0.7, 2.1)) : 1;
      }
      truck.group.position.set(tx, 0, tz);
      truck.group.rotation.y = th;
      truck.update({ t: animT, dist, speed: v, steer, brake, lights, accel, roll: -v * v * (mode === 'drive' ? Math.tan(steer) / 6.4 : P.k || 0) * 0.0035, idle: v < 0.3 });
      const truckS = mode === 'drive' ? path.nearest(tx, tz).s : st.s;

      // street lamps
      world.lamps.forEach((l, i) => {
        let b;
        if (mode === 'drive' || manualLamp[i] >= 0) {
          if (manualLamp[i] < 0 && (l.base.x - tx) ** 2 + (l.base.z - tz) ** 2 < 60 * 60) manualLamp[i] = now;
          b = manualLamp[i] >= 0 ? flick((now - manualLamp[i]) / 1.4) : 0;
          if (mode !== 'drive') b = Math.max(b, journeyLamp(l));
        } else b = journeyLamp(l);
        if (b > 0.5 && l.b <= 0.5 && playing && !FILM) audio.play('clunk');
        world.lamps.api.set(i, b);
      });
      function journeyLamp(l) {
        const d = truckS + 58 - l.s;
        if (J < T_IGN) return l.s < 70 ? flick(seg(J, 1.0, 2.6) * 1.0 - (l.s / 70) * 0.25) : 0;
        return d <= 0 ? 0 : flick(d / 14);
      }

      // camera
      if (camMode === 'cinema' && !(controls && controls.enabled)) {
        if (mode === 'drive') {
          const fx = Math.cos(th), fz = -Math.sin(th);
          chasePos.set(tx - fx * 17, 7.5, tz - fz * 17);
          chaseLook.set(tx + fx * 7, 2.4, tz + fz * 7);
          const k = 1 - Math.exp(-dt * 3.2);
          camPos.lerp(chasePos, k); camLook.lerp(chaseLook, k);
          camera.fov = 55;
        } else {
          const ls = Math.max(st.s - 15.5, -15.5);
          path.pose(ls, P2); path.pose(st.s + 9, P3);
          camPos.set(P2.x + P2.lx * 2.6, 7.3, P2.z + P2.lz * 2.6);
          camLook.set(P3.x, 2.6, P3.z);
          if (J < T_IGN + 1.5) {   // ignition: low hero shot in front of the truck
            const fx = Math.cos(th), fz = -Math.sin(th), lx = -Math.sin(th), lz = -Math.cos(th);
            const hx = tx + fx * 12.5 - lx * 6.5, hz = tz + fz * 12.5 - lz * 6.5;
            const w = smooth(seg(J, T_IGN - 0.6, T_IGN + 1.5));
            // swing AROUND the truck (polar blend, radius >= 11) so the camera never passes through the cab
            const a0 = Math.atan2(hz - tz, hx - tx), r0 = Math.hypot(hx - tx, hz - tz);
            const a1 = Math.atan2(camPos.z - tz, camPos.x - tx), r1 = Math.hypot(camPos.x - tx, camPos.z - tz);
            let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
            const ca = a0 + da * w, cr = Math.max(11, lerp(r0, r1, w)), cy = lerp(2.1, camPos.y, w) + Math.sin(w * Math.PI) * 2.5;
            camPos.set(tx + Math.cos(ca) * cr, cy, tz + Math.sin(ca) * cr);
            camLook.set(lerp(tx + fx * 1.5, camLook.x, w), lerp(2.6, camLook.y, w), lerp(tz + fz * 1.5, camLook.z, w));
          }
          let fov = 50;
          // blend into the station showcase shot around each stop
          STOP_T.forEach((T, k) => {
            const w = smooth(seg(J, T.arrive - 1.6, T.arrive + 1.4)) * (1 - smooth(seg(J, T.leave - 0.8, T.leave + 1.6)));
            if (w <= 0) return;
            const S = stations[k], u = J - T.arrive;
            const dist = S.cam.dist * (1 - 0.07 * clamp(u / 12));
            const sway = Math.sin(u * 0.16 + k) * 2.5 + u * 0.22;
            const mob = !FILM && window.innerWidth < 760;              // phones: panel is a bottom sheet, keep the station in the top half
            const shift = mob ? 0 : 5.5;                                 // desktop: panel on the right, frame the station left of centre
            showPos.copy(S.center).addScaledVector(S.showDir, dist * (mob ? 1.3 : 1)).addScaledVector(S.showRight, sway); showPos.y = S.cam.h + (mob ? 9 : 0) + Math.sin(u * 0.2) * 0.6;
            showLook.copy(S.center).addScaledVector(S.showRight, shift + sway * 0.3); showLook.y = S.cam.look - (mob ? 9 : 0);
            camPos.lerp(showPos, w); camLook.lerp(showLook, w);
            fov = lerp(fov, 46, w);
          });
          camera.fov = fov;
        }
        if (!FILM && window.innerWidth < 760) camera.fov += 14;
        camera.position.copy(camPos); camera.lookAt(camLook);
        camera.updateProjectionMatrix();
      } else if (controls && controls.enabled) {
        controls.update();
      }

      // stations
      let focus = -1, focusW = 0;
      stations.forEach((S, k) => {
        const dx = S.center.x - camera.position.x, dz = S.center.z - camera.position.z;
        const far = dx * dx + dz * dz > 320 * 320;
        S.group.visible = !far;
        const p = stationP(k, J, now);
        if (!far) S.update(p, animT);
        const near = (S.center.x - tx) ** 2 + (S.center.z - tz) ** 2;
        const w = p > 0 ? p * clamp(1 - Math.sqrt(near) / 110) : 0;
        if (w > focusW) { focusW = w; focus = k; }
      });
      if (focus >= 0) {
        const S = stations[focus];
        rig.forEach((s, i) => {
          tmpV.copy(S.center).addScaledVector(S.dir, 16).addScaledVector(S.perp, i ? 16 : -16); tmpV.y = 24;
          s.position.copy(tmpV); s.target.position.set(S.center.x, 4, S.center.z); s.intensity = 520 * focusW;
        });
        rigFill.position.set(S.center.x, 9, S.center.z); rigFill.intensity = 160 * focusW;
      } else { rig.forEach(s => s.intensity = 0); rigFill.intensity = 0; }

      moon.position.set(tx - 60, 110, tz + 40); moon.target.position.set(tx, 0, tz);
      world.update(animT, camera, truck.group.position);
      return { st, v, truckS };
    }

    /* ---------- UI ---------- */
    const panel = $('#panel'), pKick = $('#pKick'), pTitle = $('#pTitle'), pBody = $('#pBody');
    let panelK = -2;
    function setPanel(k, alpha, localT) {
      if (FILM && document.body.classList.contains('noui')) alpha = 0;
      if (k !== panelK) {
        panelK = k;
        if (k >= 0) {
          const s = STOPS[k];
          pKick.textContent = `STOP ${String(k + 1).padStart(2, '0')} / ${STOPS.length}  \u00b7  ${s.label.toUpperCase()}`;
          pTitle.textContent = s.title; pBody.innerHTML = panelBody(k); pBody.scrollTop = 0;
          $('#bContinue').innerHTML = k === STOPS.length - 1 ? 'Ride again &#8634;' : 'Continue journey &rsaquo;';
          panel.dataset.kind = s.kind;
        }
      }
      panel.style.opacity = alpha.toFixed(3);
      panel.style.transform = `translateX(${((1 - alpha) * 40).toFixed(1)}px)`;
      panel.style.pointerEvents = alpha > 0.5 ? 'auto' : 'none';
      panel.classList.toggle('on', alpha > 0.01);
      if (alpha > 0.01) pBody.querySelectorAll('.stg').forEach((el, i) => {
        const q = clamp((localT - 0.35 - i * 0.09) / 0.4);
        el.style.opacity = q.toFixed(3); el.style.transform = `translateY(${((1 - q) * 10).toFixed(1)}px)`;
      });
    }
    // dock dots
    const dots = $('#dots');
    STOPS.forEach((s, k) => {
      const d = document.createElement('button'); d.className = 'dot'; d.style.left = (stopS[k] / LEN * 100) + '%';
      d.dataset.k = k; d.innerHTML = `<i></i><em>${String(k + 1).padStart(2, '0')} \u00b7 ${s.label}</em>`;
      d.addEventListener('click', e => { e.stopPropagation(); jump(k); });
      dots.appendChild(d);
    });
    const menuList = $('#menuList');
    STOPS.forEach((s, k) => {
      const b = document.createElement('button'); b.innerHTML = `<span>${String(k + 1).padStart(2, '0')}</span>${s.label}`;
      b.addEventListener('click', () => { $('#menu').classList.remove('open'); jump(k); });
      menuList.appendChild(b);
    });
    const dotEls = [...dots.children];
    function updateDock(info) {
      $('#truckMark').style.left = (clamp(info.truckS / LEN) * 100) + '%';
      $('#trackFill').style.width = (clamp(info.truckS / LEN) * 100) + '%';
      dotEls.forEach((d, k) => { const p = stationP(k, J, clockT); d.classList.toggle('done', p >= 1); d.classList.toggle('cur', info.st.stop === k); });
      $('#speedo b').textContent = Math.round(Math.abs(info.v) * 3.6);
      $('#bPlay').classList.toggle('paused', !playing);
      $('#bPlay').title = playing ? 'Pause (Space)' : 'Resume (Space)';
    }

    function fadeTo(fn) {
      const f = $('#fade'); f.classList.add('on');
      setTimeout(() => { fn(); lastJ = J; setTimeout(() => f.classList.remove('on'), 80); }, 380);
    }
    function jump(k) {
      inspectK = null;
      fadeTo(() => {
        if (mode === 'drive') setMode('journey');
        J = Math.max(T_IGN, STOP_T[k].arrive - 2.4); lastJ = J; playing = true;
        if (controls) controls.enabled = false; camMode = 'cinema'; $('#bCam').classList.remove('on');
        snapCam = true;
      });
    }
    let snapCam = false;
    function next() {
      const st = stateAt(J);
      if (st.stop === STOPS.length - 1) { fadeTo(() => { J = 0; lastJ = 0; playing = true; manualOpen.fill(-1); }); return; }
      if (st.stop >= 0 && st.stop < STOPS.length - 1) { J = STOP_T[st.stop].leave - 0.3; lastJ = J; playing = true; }
      else if (st.stop < 0 && st.drive < STOPS.length) jump(st.drive);
    }
    function prev() {
      const st = stateAt(J); const k = st.stop >= 0 ? st.stop - 1 : st.drive - 1;
      if (k >= 0) jump(k);
    }
    function setMode(m) {
      if (m === mode) return;
      if (m === 'drive') {
        const st = stateAt(J); path.pose(st.s, P);
        Object.assign(drive, { x: P.x, z: P.z, th: P.th, v: 0, steer: 0, dist: st.s });
        camPos.copy(camera.position);
        mode = 'drive'; inspectK = null;
        $('#bDrive').classList.add('on'); document.body.classList.add('driving');
        toast('Drive mode: W A S D or arrow keys \u00b7 H = horn \u00b7 Space = brake');
      } else {
        mode = 'journey'; manualPanelK = null;
        $('#bDrive').classList.remove('on'); document.body.classList.remove('driving');
      }
    }
    let toastT = 0;
    function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

    function togglePlay() {
      if (!started) return;
      if (mode === 'drive') { setMode('journey'); returnToJourney(); return; }
      if (inspectK !== null) { inspectK = null; playing = true; return; }
      playing = !playing;
    }
    function returnToJourney() {
      let best = 0, bd = 1e12;
      stations.forEach((S, k) => { const d = (S.road.x - drive.x) ** 2 + (S.road.z - drive.z) ** 2; if (d < bd) { bd = d; best = k; } });
      jump(best);
    }

    if (!FILM) {
      $('#bPlay').addEventListener('click', togglePlay);
      $('#bNext').addEventListener('click', () => { if (mode === 'drive') returnToJourney(); else next(); });
      $('#bPrev').addEventListener('click', prev);
      $('#bContinue').addEventListener('click', () => { if (mode === 'drive') { manualPanelK = null; return; } if (inspectK !== null) { inspectK = null; playing = true; } else next(); });
      $('#bClose').addEventListener('click', () => { if (mode === 'drive') { manualPanelK = null; return; } if (inspectK !== null) { inspectK = null; playing = true; } else { closedK = stateAt(J).stop; } });
      $('#bMusic').addEventListener('click', () => { audio.setMusic(!audio.musicOn); $('#bMusic').classList.toggle('off', !audio.musicOn); });
      $('#bSfx').addEventListener('click', () => { audio.setSfx(!audio.sfxOn); $('#bSfx').classList.toggle('off', !audio.sfxOn); });
      $('#bHorn').addEventListener('click', () => { audio.init(); audio.play('horn', Math.floor(clockT) % 4); });
      $('#bCam').addEventListener('click', () => {
        if (!controls) return;
        controls.enabled = !controls.enabled; $('#bCam').classList.toggle('on', controls.enabled);
        if (controls.enabled) { controls.target.copy(camLook); toast('Explore camera: drag to orbit, scroll to zoom. Press C to go back.'); }
        else camMode = 'cinema';
      });
      $('#bDrive').addEventListener('click', () => { if (!started) return; if (mode === 'drive') { setMode('journey'); returnToJourney(); } else { setMode('drive'); playing = false; } });
      $('#bQuality').addEventListener('click', () => { HQ = !HQ; applyQuality(); });
      $('#bMenu').addEventListener('click', () => $('#menu').classList.toggle('open'));
      $('#menuClose').addEventListener('click', () => $('#menu').classList.remove('open'));
      addEventListener('keydown', e => {
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
        const c = e.code;
        if (mode === 'drive') {
          if (c === 'ArrowUp' || c === 'KeyW') keys.up = true;
          if (c === 'ArrowDown' || c === 'KeyS') keys.down = true;
          if (c === 'ArrowLeft' || c === 'KeyA') keys.left = true;
          if (c === 'ArrowRight' || c === 'KeyD') keys.right = true;
          if (c === 'ShiftLeft' || c === 'ShiftRight') keys.boost = true;
          if (c === 'Space') { keys.brake = true; e.preventDefault(); }
          if (c.startsWith('Arrow')) e.preventDefault();
          if (c === 'Escape') { setMode('journey'); returnToJourney(); }
        } else {
          if (c === 'Space') { e.preventDefault(); togglePlay(); }
          if (c === 'KeyN' || c === 'ArrowRight') next();
          if (c === 'KeyP' || c === 'ArrowLeft') prev();
          if (c === 'KeyD' && started) { setMode('drive'); playing = false; }
          if (c === 'Escape') { inspectK = null; $('#menu').classList.remove('open'); }
        }
        if (c === 'KeyH') { audio.init(); audio.play('horn', Math.floor(clockT) % 4); }
        if (c === 'KeyM') $('#bMusic').click();
        if (c === 'KeyC') $('#bCam').click();
      });
      addEventListener('keyup', e => {
        const c = e.code;
        if (c === 'ArrowUp' || c === 'KeyW') keys.up = false;
        if (c === 'ArrowDown' || c === 'KeyS') keys.down = false;
        if (c === 'ArrowLeft' || c === 'KeyA') keys.left = false;
        if (c === 'ArrowRight' || c === 'KeyD') keys.right = false;
        if (c === 'ShiftLeft' || c === 'ShiftRight') keys.boost = false;
        if (c === 'Space') keys.brake = false;
      });
      document.querySelectorAll('#touch [data-k]').forEach(b => {
        const k = b.dataset.k;
        b.addEventListener('pointerdown', e => { keys[k] = true; b.setPointerCapture(e.pointerId); e.preventDefault(); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => keys[k] = false));
      });
      // pick stations with the mouse
      const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hits = stations.map(s => s.hit);
      let downAt = null;
      renderer.domElement.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
      renderer.domElement.addEventListener('pointermove', e => {
        mouse.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
        ray.setFromCamera(mouse, camera);
        const h = ray.intersectObjects(hits, false)[0], tip = $('#tip');
        if (h) { const k = h.object.userData.k; tip.textContent = `${String(k + 1).padStart(2, '0')} \u00b7 ${STOPS[k].label}` + (stationP(k, J, clockT) >= .6 ? '  \u2014  click for details' : '  \u2014  click to drive there'); tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px'; tip.classList.add('on'); renderer.domElement.style.cursor = 'pointer'; }
        else { tip.classList.remove('on'); renderer.domElement.style.cursor = ''; }
      });
      renderer.domElement.addEventListener('pointerup', e => {
        if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6 || !started) return;
        mouse.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
        ray.setFromCamera(mouse, camera);
        const h = ray.intersectObjects(hits, false)[0]; if (!h) return;
        const k = h.object.userData.k;
        if (stationP(k, J, clockT) >= .6) { inspectK = k; inspectT = clockT; if (mode !== 'drive') playing = false; }
        else jump(k);
      });
      addEventListener('resize', onResize);
    }
    let inspectT = 0, closedK = -1;
    function onResize() {
      const [w, h] = size();
      renderer.setPixelRatio(dpr()); renderer.setSize(w, h);
      if (composer) { composer.setPixelRatio(dpr()); composer.setSize(w, h); }
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    function applyQuality() {
      renderer.shadowMap.enabled = HQ; scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => x.needsUpdate = true); } });
      $('#bQuality').textContent = HQ ? 'HQ' : 'FAST'; onResize();
      toast(HQ ? 'High quality: bloom + shadows on' : 'Fast mode: bloom + shadows off');
    }

    /* ---------- audio cues from the timeline ---------- */
    function cues(a, b) {
      if (b <= a || b - a > 1.0) return;
      if (a < 0.15 && b >= 0.15) audio.play('ignition');
      STOP_T.forEach((T, k) => {
        if (a < T.arrive - 0.15 && b >= T.arrive - 0.15) audio.play('brake');
        if (a < T.horn && b >= T.horn) audio.play('horn', k % 4);
        if (a < T.open && b >= T.open) audio.play('reveal');
      });
    }
    function audioSpec(dur) {   // the same cues as data, for rendering the video soundtrack offline
      const ev = [{ t: 0.15, name: 'ignition' }], eng = [[0, 0, false], [1.1, 0, true]], lvl = [[0, 1]];
      STOP_T.forEach((T, k) => { ev.push({ t: T.arrive - 0.15, name: 'brake' }, { t: T.horn, name: 'horn', arg: k % 4 }, { t: T.open, name: 'reveal' }); });
      for (let t = 1.2; t < dur; t += 0.25) { const s = stateAt(t); eng.push([t, s.v / CRUISE, true]); }
      SEG.forEach(g => lvl.push([g.j0, g.type === 'drive' ? 2 : 1]));
      return { duration: dur, events: ev.filter(e => e.t < dur), engine: eng, level: lvl.sort((a, b) => a[0] - b[0]) };
    }

    /* ---------- manual driving physics ---------- */
    function stepDrive(dt) {
      const steerT = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      drive.steer = lerp(drive.steer, steerT * 0.5, 1 - Math.exp(-dt * 5));
      const top = keys.boost ? 30 : 21;
      if (keys.up) drive.v += 7.5 * dt;
      if (keys.down) drive.v -= (drive.v > 0 ? 16 : 5) * dt;
      if (keys.brake) drive.v *= Math.exp(-dt * 3.5);
      if (!keys.up && !keys.down) drive.v *= Math.exp(-dt * 0.5);
      drive.v = clamp(drive.v, -7, top);
      drive.th += drive.v * Math.tan(drive.steer) / 6.4 * dt;
      let nx = drive.x + Math.cos(drive.th) * drive.v * dt, nz = drive.z - Math.sin(drive.th) * drive.v * dt;
      stations.forEach(S => {   // bump off platforms
        const dx = nx - S.center.x, dz = nz - S.center.z, d = Math.hypot(dx, dz), R = S.radius + 3.2;
        if (d < R) { nx = S.center.x + dx / d * R; nz = S.center.z + dz / d * R; drive.v *= 0.4; }
      });
      const nr = path.nearest(nx, nz);
      if (nr.d > 170) { drive.v *= -0.3; nx = drive.x; nz = drive.z; toast('Too far from the road. Turn back!'); }
      drive.x = nx; drive.z = nz; drive.dist += drive.v * dt;
      stations.forEach((S, k) => {
        if (manualOpen[k] >= 0 && clockT - manualOpen[k] > BUILD + 2) {
          if (manualPanelK === k && (S.road.x - drive.x) ** 2 + (S.road.z - drive.z) ** 2 > 55 * 55) manualPanelK = null;
          return;
        }
        if (manualOpen[k] < 0 && (S.road.x - drive.x) ** 2 + (S.road.z - drive.z) ** 2 < 24 * 24 && stationP(k, J, clockT) < 1) {
          manualOpen[k] = clockT + 1.2; audio.play('horn', k % 4); setTimeout(() => audio.play('reveal'), 1200);
          manualPanelK = k; manualPanelT = clockT + 2.0;
        } else if (stationP(k, J, clockT) >= 1 && (S.road.x - drive.x) ** 2 + (S.road.z - drive.z) ** 2 < 20 * 20 && manualPanelK !== k && Math.abs(drive.v) < 4) {
          manualPanelK = k; manualPanelT = clockT;
        }
      });
    }

    /* ---------- main loop ---------- */
    let prevT = performance.now(), fpsAcc = 0, fpsN = 0, fpsChecked = false;
    function tick() {
      const now = performance.now(), dt = Math.min(0.05, (now - prevT) / 1000); prevT = now;
      clockT += dt;
      if (started && playing && mode === 'journey') {
        J = Math.min(J + dt, END_J + 1e5);
        cues(lastJ, J); lastJ = J;
      }
      if (mode === 'drive') stepDrive(dt);
      if (snapCam) { snapCam = false; }
      const info = update(J, clockT, dt);
      if (started) {
        if (mode === 'drive') audio.setEngine(Math.abs(drive.v) / 20, true);
        else audio.setEngine(info.v / CRUISE, J > 1.1);
        audio.setLevel(mode === 'drive' ? (Math.abs(drive.v) > 3 ? 2 : 1) : (info.st.stop >= 0 || !playing ? 1 : 2));
      }
      // panel
      let pk = -1, alpha = 0, lt = 0;
      if (inspectK !== null) { pk = inspectK; alpha = clamp((clockT - inspectT) / 0.35); lt = clockT - inspectT; }
      else if (mode === 'drive') { if (manualPanelK !== null) { pk = manualPanelK; lt = clockT - manualPanelT; alpha = clamp(lt / 0.4); } }
      else if (info.st.stop >= 0 && info.st.stop !== closedK) {
        const T = STOP_T[info.st.stop]; pk = info.st.stop; lt = J - T.panel;
        alpha = clamp(lt / 0.45) * (1 - clamp((J - (T.leave - 0.5)) / 0.45));
      }
      if (info.st.stop !== closedK && info.st.stop >= 0) { } else if (info.st.stop < 0) closedK = -1;
      if (pk < 0) alpha = 0;
      setPanel(pk < 0 ? panelK : pk, alpha, lt);
      updateDock(info);
      render();
      if (started && !fpsChecked && HQ) { fpsAcc += dt; fpsN++; if (fpsAcc > 4) { fpsChecked = true; if (fpsN / fpsAcc < 24) { HQ = false; applyQuality(); toast('Switched to fast mode for smoother driving (press the HQ button to change).'); } } }
      requestAnimationFrame(tick);
    }

    /* ---------- go ---------- */
    setLoad(0.85, 'Warming up the engine');
    camPos.set(0, 6, 20); camLook.set(0, 2, 0);
    update(0, 0, 0.016);
    try { renderer.compile(scene, camera); } catch (e) { }
    render();
    setLoad(1, 'Ready');

    if (FILM) {
      document.body.classList.add('film');
      if (qs.get('ui') === '0') document.body.classList.add('noui');
      window.__film = {
        duration: END_J, stops: STOP_T.map((T, k) => ({ id: STOPS[k].id, label: STOPS[k].label, ...T })), T_IGN, BUILD,
        seek(t) {
          J = t;
          const info = update(J, J, 1 / 30);
          let pk = -1, alpha = 0, lt = 0;
          if (info.st.stop >= 0) { const T = STOP_T[info.st.stop]; pk = info.st.stop; lt = J - T.panel; alpha = clamp(lt / 0.45) * (1 - clamp((J - (T.leave - 0.5)) / 0.45)); }
          setPanel(pk < 0 ? panelK : pk, pk < 0 ? 0 : alpha, lt);
          updateDock(info);
          render();
          return { stop: info.st.stop, s: info.truckS };
        },
        audioSpec,
        async renderAudio(dur, opt = {}) {
          const blob = await window.PFAudio.renderOffline({ ...audioSpec(dur), ...opt });
          const buf = new Uint8Array(await blob.arrayBuffer());
          let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          return btoa(bin);
        }
      };
      window.__pf = { THREE, scene, camera, renderer, stations, render, path, truck };
      started = true; playing = false;
      $('#loader').style.display = 'none';
      window.__film.ready = true;
      return;
    }

    // interactive: wait for the start button (also unlocks audio)
    const go = $('#ldGo');
    go.classList.add('ready'); go.disabled = false;
    $('#ldMsg').textContent = 'Turn your sound on';
    requestAnimationFrame(tick);
    go.addEventListener('click', () => {
      audio.init(); audio.setLevel(1);
      $('#loader').classList.add('gone');
      setTimeout(() => $('#loader').style.display = 'none', 1200);
      started = true; playing = true; J = 0; lastJ = 0;
      document.body.classList.add('started');
      setTimeout(() => toast('Space = pause \u00b7 N = next stop \u00b7 D = drive yourself \u00b7 H = horn'), 4200);
    }, { once: true });
  }

  window.PFApp = { start };
})();
