/* The 13 stops. Each one is built hidden and "materialises" as its build progress p goes 0 -> 1.
   Local frame: platform centre at the origin, +Z faces the road, Y up. All text comes from window.CV. */
window.PFStations = function (THREE, opts) {
  const CV = window.CV;
  const maxAniso = opts.maxAniso || 4;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeBack = x => { if (x <= 0) return 0; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const TAU = Math.PI * 2;
  let sd = 424242; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };

  /* ---------- canvas + text ---------- */
  function tex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  }
  function font(wt, size, fam) {
    const fb = fam === 'Cinzel' ? 'Georgia, serif' : fam === 'JetBrains Mono' ? 'Consolas, monospace' : fam === 'Noto Nastaliq Urdu' ? 'serif' : 'Segoe UI, Arial, sans-serif';
    return `${wt} ${size}px "${fam}", ${fb}`;
  }
  function drawText(g, str, x, y, o = {}) {
    let s = o.size || 48; const fam = o.family || 'Inter', wt = o.weight || 700;
    g.font = font(wt, s, fam);
    g.letterSpacing = (o.letter || 0) + 'px';
    g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
    if (o.maxW) while (g.measureText(str).width > o.maxW && s > 8) { s -= 2; g.font = font(wt, s, fam); }
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.blur || s * 0.45; }
    if (o.grad) {
      const gr = g.createLinearGradient(0, y - s * 0.55, 0, y + s * 0.55);
      o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr;
    } else g.fillStyle = o.color || '#fff';
    g.fillText(str, x, y);
    if (o.stroke) { g.shadowBlur = 0; g.lineWidth = o.stroke; g.strokeStyle = o.strokeColor || 'rgba(0,0,0,.5)'; g.strokeText(str, x, y); }
    g.shadowBlur = 0; g.shadowColor = 'transparent'; g.letterSpacing = '0px';
    return s;
  }
  function wrap(g, str, maxW) {
    const words = str.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function textPlane(w, h, draw, ppu = 64) {
    const cw = Math.round(w * ppu), ch = Math.round(h * ppu);
    const m = new THREE.MeshBasicMaterial({ map: tex(cw, ch, (g) => draw(g, cw, ch)), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.renderOrder = 2;
    return mesh;
  }
  function chip(text, o = {}) {
    const size = o.size || 54, fam = o.family || 'Inter', wt = o.weight || 700;
    const c0 = document.createElement('canvas').getContext('2d'); c0.font = font(wt, size, fam); c0.letterSpacing = (o.letter || 0) + 'px';
    const tw = c0.measureText(text).width, pad = size * 0.7, cw = Math.ceil(tw + pad * 2 + (o.dot ? size : 0)), ch = Math.ceil(size * 1.75);
    const t = tex(cw, ch, (g) => {
      rr(g, 3, 3, cw - 6, ch - 6, (ch - 6) / 2);
      g.fillStyle = o.bg || 'rgba(24,14,7,0.88)'; g.fill();
      g.lineWidth = 4; g.strokeStyle = o.border || '#d9a441'; g.stroke();
      let x = cw / 2;
      if (o.dot) { g.fillStyle = o.dot; g.beginPath(); g.arc(pad * 0.9 + size * 0.2, ch / 2, size * 0.22, 0, TAU); g.fill(); x += size * 0.45; }
      drawText(g, text, x, ch / 2 + 2, { size, family: fam, weight: wt, color: o.color || '#f6e3bd', letter: o.letter || 0 });
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    const hh = o.h || 0.8; sp.scale.set(hh * cw / ch, hh, 1); sp.renderOrder = 3;
    return sp;
  }
  function card(lines, o = {}) {
    const W = o.px || 900, lh = o.lh || 64, pad = 46;
    const c0 = document.createElement('canvas').getContext('2d');
    const rows = [];
    lines.forEach((ln, i) => {
      const st = i === 0 ? { size: o.titleSize || 58, family: 'Cinzel', weight: 900, color: '#ffd27a' } : { size: o.bodySize || 40, family: 'Inter', weight: i === 1 ? 700 : 500, color: i === 1 ? '#f6e3bd' : '#d8c3a0' };
      c0.font = font(st.weight, st.size, st.family);
      wrap(c0, ln, W - pad * 2).forEach(t => rows.push({ t, st }));
    });
    const H = pad * 2 + rows.reduce((a, r) => a + r.st.size * 1.32, 0);
    const t = tex(W, Math.ceil(H), (g, w, h) => {
      rr(g, 4, 4, w - 8, h - 8, 26);
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,24,12,0.94)'); gr.addColorStop(1, 'rgba(16,9,4,0.94)');
      g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#d9a441'; g.stroke();
      g.fillStyle = '#d9a441'; g.fillRect(pad, pad + rows[0].st.size * 1.32 - 8, 90, 4);
      let y = pad;
      rows.forEach((r, i) => { y += r.st.size * 0.66; drawText(g, r.t, pad, y, { ...r.st, align: 'left' }); y += r.st.size * 0.66; if (i === 0) y += 8; });
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    const ww = o.w || 7; sp.scale.set(ww, ww * H / W, 1); sp.renderOrder = 3;
    return sp;
  }

  /* ---------- materials + shapes ---------- */
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .3, ...o });
  const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const boxB = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };
  const cylB = (r1, r2, h, s = 24) => { const g = new THREE.CylinderGeometry(r1, r2, h, s); g.translate(0, h / 2, 0); return g; };
  const PAD_Y = 0.5;
  const M = {
    bronze: std(0x6b4423, { metalness: .75, roughness: .35 }),
    gold: std(0xd9a03f, { metalness: .85, roughness: .28, emissive: 0x2a1600, emissiveIntensity: .4 }),
    dark: std(0x1c130c, { metalness: .6, roughness: .5 }),
    stone: std(0xb89a72, { metalness: .05, roughness: .85 }),
    cream: std(0xe9d9b8, { metalness: 0, roughness: .8 })
  };

  /* ---------- reveal registry ---------- */
  function Rev() {
    const items = [];
    return {
      add(o, a, b, kind = 'grow', ex = {}) { o.userData.rev = { a, b, kind, pos: o.position.clone(), sc: o.scale.clone(), ...ex }; items.push(o); return o; },
      apply(p) {
        for (const o of items) {
          const r = o.userData.rev, q = seg(p, r.a, r.b);
          o.visible = q > 0.001;
          if (!o.visible) continue;
          switch (r.kind) {
            case 'grow': o.scale.set(r.sc.x, r.sc.y * Math.max(1e-3, easeOut(q)), r.sc.z); break;
            case 'pop': { const e = Math.max(1e-3, easeBack(q)); o.scale.set(r.sc.x * e, r.sc.y * e, r.sc.z * e); break; }
            case 'rise': o.position.y = r.pos.y - (1 - easeOut(q)) * (r.dy || 6); break;
            case 'drop': o.position.y = r.pos.y + (1 - easeOut(q)) * (r.dy || 10); break;
            case 'wipe': o.scale.set(r.sc.x * Math.max(1e-3, easeOut(q)), r.sc.y, r.sc.z); break;
            case 'fade': o.material.opacity = q * (r.op || 1); o.position.y = r.pos.y - (1 - easeOut(q)) * (r.dy || 0.6); break;
            case 'crt': { const a = seg(q, 0, .35), b = seg(q, .3, 1); o.scale.set(r.sc.x * Math.max(.02, easeOut(a)), r.sc.y * Math.max(.015, easeOut(b)), 1); break; }
          }
        }
      }
    };
  }

  /* ---------- common station frame ---------- */
  function ringTexture(label, r) {
    return tex(1024, 1024, (g, w, h) => {
      const c = w / 2;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff';
      g.lineWidth = 10; g.beginPath(); g.arc(c, c, 500, 0, TAU); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(c, c, 470, 0, TAU); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(c, c, 372, 0, TAU); g.stroke();
      g.globalAlpha = .55; g.lineWidth = 2; g.beginPath(); g.arc(c, c, 250, 0, TAU); g.stroke(); g.globalAlpha = 1;
      for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r1 = i % 5 ? 455 : 440; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.lineTo(c + Math.cos(a) * 470, c + Math.sin(a) * 470); g.stroke(); }
      const str = (label + '  \u2022  ').repeat(3);
      g.font = font(700, 40, 'Cinzel'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const total = g.measureText(str).width, rad = 418, per = total / (rad * TAU) * TAU;
      let a = -Math.PI / 2 - per / 2;
      for (const ch of str) { const cw = g.measureText(ch).width, da = cw / rad; a += da / 2; g.save(); g.translate(c + Math.cos(a) * rad, c + Math.sin(a) * rad); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); a += da / 2; }
    });
  }
  function frame(stop, index, r) {
    const g = new THREE.Group(), rev = Rev();
    const disc = add(g, new THREE.CylinderGeometry(r, r + 0.5, PAD_Y, 72), std(0x22160d, { metalness: .55, roughness: .5 }), 0, PAD_Y / 2, 0);
    disc.castShadow = false;
    const rt = ringTexture(`STOP ${String(index + 1).padStart(2, '0')}  \u00b7  ${stop.label.toUpperCase()}`, r);
    rt.colorSpace = THREE.NoColorSpace;
    const topMat = std(0x2a1b10, { metalness: .5, roughness: .45, emissiveMap: rt, emissive: 0xffb347, emissiveIntensity: 0 });
    const top = add(g, new THREE.CircleGeometry(r - 0.05, 72), topMat, 0, PAD_Y + 0.01, 0);
    top.rotation.x = -Math.PI / 2; top.castShadow = false;
    const rimMat = glow(0x3a2410);
    const rim = add(g, new THREE.TorusGeometry(r + 0.28, 0.12, 8, 144), rimMat, 0, PAD_Y, 0);
    rim.rotation.x = Math.PI / 2; rim.castShadow = false;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(r + 1, r + 1, 16, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 8; g.add(hit);
    const gold = new THREE.Color(0xffc35a), off = new THREE.Color(0x3a2410);
    return {
      g, rev, hit,
      base(p) {
        const k = seg(p, 0, .25);
        topMat.emissiveIntensity = 1.25 * easeOut(k);
        rimMat.color.copy(off).lerp(gold, k).multiplyScalar(1 + 1.2 * k);
      }
    };
  }
  function titleSign(S, stop, index, y, z, w = 18) {
    const s = textPlane(w, 3.6, (g, cw, ch) => {
      drawText(g, `STOP ${String(index + 1).padStart(2, '0')}`, cw / 2, ch * 0.2, { size: ch * 0.17, family: 'JetBrains Mono', weight: 700, color: '#e8b04a', letter: 10 });
      drawText(g, stop.title.toUpperCase(), cw / 2, ch * 0.6, { size: ch * 0.4, family: 'Cinzel', weight: 900, grad: ['#fff1c9', '#ffc95c', '#c8862c'], glow: 'rgba(255,170,60,.85)', letter: 6, maxW: cw * 0.96 });
    });
    s.position.set(0, y, z); S.g.add(s);
    S.rev.add(s, 0.12, 0.42, 'fade', { dy: 1.2 });
    return s;
  }

  /* ================= INTRO ================= */
  function buildIntro(S, stop, index) {
    const g = S.g, anims = [];
    for (const x of [-11.5, 11.5]) {
      const pil = add(g, boxB(1.6, 14, 1.6), M.bronze, x, PAD_Y, -6.5);
      S.rev.add(pil, 0.0, 0.25, 'grow');
      const cap = add(g, boxB(2.4, .6, 2.4), M.gold, x, PAD_Y + 14, -6.5); S.rev.add(cap, .2, .32, 'pop');
      const strip = add(g, boxB(.25, 12.5, .1), glow(0xffb64a), x + (x < 0 ? .9 : -.9), PAD_Y + .8, -5.65); S.rev.add(strip, .15, .4, 'grow');
    }
    const beam = add(g, new THREE.BoxGeometry(24.6, 1.1, 1.8), M.gold, 0, PAD_Y + 15.1, -6.5); S.rev.add(beam, .22, .4, 'wipe');
    const back = add(g, boxB(21.4, 12.6, .4), std(0x120a05, { roughness: .9 }), 0, PAD_Y + .9, -7.1); S.rev.add(back, .05, .3, 'grow');
    const name = textPlane(20, 3.6, (c, w, h) => drawText(c, CV.name.toUpperCase(), w / 2, h * .56, { size: h * .62, family: 'Cinzel', weight: 900, grad: ['#fff4d6', '#ffcf6a', '#b97a2a'], glow: 'rgba(255,165,50,.9)', letter: 10, maxW: w * .97 }));
    name.position.set(0, PAD_Y + 10.4, -6.8); g.add(name); S.rev.add(name, .3, .52, 'wipe');
    const role = textPlane(16, 1.6, (c, w, h) => drawText(c, CV.title.toUpperCase(), w / 2, h / 2, { size: h * .58, family: 'Inter', weight: 800, color: '#f6e3bd', letter: 18, maxW: w * .95 }));
    role.position.set(0, PAD_Y + 8.0, -6.8); g.add(role); S.rev.add(role, .44, .6, 'fade');
    const tag = textPlane(20, 1.2, (c, w, h) => drawText(c, CV.tagline, w / 2, h / 2, { size: h * .5, family: 'Inter', weight: 600, color: '#e8b04a', maxW: w * .96 }));
    tag.position.set(0, PAD_Y + 6.5, -6.8); g.add(tag); S.rev.add(tag, .5, .66, 'fade');
    const loc = textPlane(12, .9, (c, w, h) => drawText(c, CV.location.toUpperCase(), w / 2, h / 2, { size: h * .5, family: 'JetBrains Mono', weight: 700, color: '#c9a77a', letter: 12, maxW: w * .95 }));
    loc.position.set(0, PAD_Y + 5.3, -6.8); g.add(loc); S.rev.add(loc, .56, .7, 'fade');
    const line = add(g, new THREE.BoxGeometry(14, .06, .05), glow(0xffc35a), 0, PAD_Y + 8.9, -6.75); S.rev.add(line, .42, .6, 'wipe');
    // stat pillars
    CV.stats.forEach(([big, small], k) => {
      const x = -9 + k * 6, h = 2.2 + k * .45;
      const pil = add(g, cylB(1.25, 1.4, h, 6), M.dark, x, PAD_Y, 3.6); S.rev.add(pil, .58 + k * .06, .78 + k * .06, 'grow');
      const ring = add(g, new THREE.TorusGeometry(1.32, .07, 6, 6), glow(0xffc35a), x, PAD_Y + h, 3.6); ring.rotation.x = Math.PI / 2; S.rev.add(ring, .7 + k * .06, .82 + k * .06, 'pop');
      const c = card([big, small], { w: 4.2, titleSize: 96, bodySize: 38, px: 620 });
      c.position.set(x, PAD_Y + h + 1.6, 3.6); g.add(c); S.rev.add(c, .74 + k * .05, .9 + k * .05, 'pop');
    });
    // sweeping searchlights
    const beamTex = tex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,170,0.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const lights = [];
    [[-13, -8], [13, -8], [-13, 8], [13, 8]].forEach(([x, z], k) => {
      const piv = new THREE.Group(); piv.position.set(x, PAD_Y + .3, z); g.add(piv);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 70, 32, 1, true), window.PFBeam(THREE, 0xffe0a8, 0));
      cone.geometry.translate(0, -35, 0); cone.rotation.x = Math.PI; // apex at pivot, opening upwards
      piv.add(cone);
      add(g, cylB(.7, .9, .8, 12), M.dark, x, PAD_Y, z);
      lights.push({ piv, cone, k });
    });
    // spark burst
    const NS = 260, sp = new Float32Array(NS * 3), vel = [];
    for (let i = 0; i < NS; i++) { const a = rnd() * TAU, u = rnd(); vel.push([Math.cos(a) * (3 + u * 9), 10 + rnd() * 12, Math.sin(a) * (3 + u * 9) * .5]); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffc35a, size: .32, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    sparks.frustumCulled = false; g.add(sparks);
    return {
      update(p, t) {
        lights.forEach(({ piv, cone, k }) => {
          cone.material.opacity = .55 * easeOut(seg(p, .12, .4));
          piv.rotation.z = Math.sin(t * .45 + k * 1.7) * .45 + (k % 2 ? .18 : -.18);
          piv.rotation.x = Math.cos(t * .38 + k) * .3 + (k < 2 ? -.2 : .2);
        });
        const b = seg(p, .32, .92);
        sparks.visible = b > 0 && b < 1;
        if (sparks.visible) {
          for (let i = 0; i < NS; i++) { const T = b * 2.2; sp[i * 3] = vel[i][0] * T; sp[i * 3 + 1] = PAD_Y + 10.4 + vel[i][1] * T - 9.8 * T * T; sp[i * 3 + 2] = -6 + vel[i][2] * T; }
          sg.attributes.position.needsUpdate = true; sparks.material.opacity = 1 - b;
        }
      }
    };
  }

  /* ================= EDUCATION ================= */
  function windowsTex(cols, rows, lit) {
    return tex(256, 256, (c, w, h) => {
      c.fillStyle = lit ? '#000' : '#cdb38a'; c.fillRect(0, 0, w, h);
      const cw = w / cols, ch = h / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        c.fillStyle = lit ? `rgba(255,${190 + ((i * 7 + j * 3) % 5) * 12},110,1)` : '#3b2a1a';
        c.fillRect(i * cw + cw * .25, j * ch + ch * .22, cw * .5, ch * .56);
      }
    });
  }
  function campus(S, x, w, d, h, ncol, kind, sign, cardLines, t0) {
    const g = new THREE.Group(); g.position.set(x, PAD_Y, -2); S.g.add(g);
    const steps1 = add(g, boxB(w + 3, .4, d + 6), M.stone, 0, 0, .8); S.rev.add(steps1, t0, t0 + .12, 'grow');
    const steps2 = add(g, boxB(w + 2, .4, d + 5), M.stone, 0, .4, .6); S.rev.add(steps2, t0 + .04, t0 + .16, 'grow');
    const winMap = windowsTex(5, 4, false), winEm = windowsTex(5, 4, true); winEm.colorSpace = THREE.NoColorSpace;
    const side = std(0xffffff, { map: winMap, emissiveMap: winEm, emissive: 0xffb050, emissiveIntensity: 0, roughness: .8, metalness: 0 });
    const plain = std(0xc4a77c, { roughness: .85, metalness: 0 });
    const block = add(g, boxB(w, h, d), [side, side, plain, plain, side, side], 0, .8, 0); S.rev.add(block, t0 + .06, t0 + .3, 'grow');
    const colH = h * .78;
    for (let i = 0; i < ncol; i++) {
      const cx = -w / 2 + .7 + i * (w - 1.4) / (ncol - 1);
      const col = add(g, cylB(.34, .4, colH, 16), M.cream, cx, .8, d / 2 + 1.7); S.rev.add(col, t0 + .12 + i * .015, t0 + .32 + i * .015, 'grow');
    }
    const roof = add(g, boxB(w + 1, .5, 3.8), M.cream, 0, .8 + colH, d / 2 + 1.6); S.rev.add(roof, t0 + .28, t0 + .38, 'wipe');
    const tri = new THREE.Shape(); tri.moveTo(-(w + 1) / 2, 0); tri.lineTo((w + 1) / 2, 0); tri.lineTo(0, 2.1); tri.closePath();
    const ped = add(g, new THREE.ExtrudeGeometry(tri, { depth: 3.6, bevelEnabled: false }), M.cream, 0, .8 + colH + .5, d / 2 - .2); S.rev.add(ped, t0 + .32, t0 + .42, 'pop');
    const sg = textPlane(w * .86, .95, (c, cw, ch) => drawText(c, sign, cw / 2, ch / 2, { size: ch * .62, family: 'Cinzel', weight: 900, color: '#3b2210', maxW: cw * .96 }));
    sg.position.set(0, .8 + colH + .25, d / 2 + 3.56); g.add(sg); S.rev.add(sg, t0 + .36, t0 + .46, 'fade', { dy: .2 });
    if (kind === 'dome') {
      const drum = add(g, cylB(2.4, 2.4, 1.4, 32), M.stone, 0, .8 + h, -.5); S.rev.add(drum, t0 + .3, t0 + .4, 'grow');
      const dome = add(g, new THREE.SphereGeometry(2.6, 32, 16, 0, TAU, 0, Math.PI / 2), M.gold, 0, .8 + h + 1.4, -.5); S.rev.add(dome, t0 + .36, t0 + .48, 'pop');
      const fin = add(g, cylB(.08, .08, 1.4, 8), M.gold, 0, .8 + h + 3.9, -.5); S.rev.add(fin, t0 + .44, t0 + .5, 'grow');
    } else {
      const tw = add(g, boxB(2.6, 5.4, 2.6), plain, w / 2 - 1.8, .8 + h, -d / 2 + 1.6); S.rev.add(tw, t0 + .3, t0 + .44, 'grow');
      const pyr = add(g, new THREE.ConeGeometry(2.2, 2.2, 4), M.gold, w / 2 - 1.8, .8 + h + 5.4 + 1.1, -d / 2 + 1.6); pyr.rotation.y = Math.PI / 4; S.rev.add(pyr, t0 + .4, t0 + .5, 'pop');
      const clock = add(g, new THREE.CircleGeometry(.75, 32), glow(0xffd58a), w / 2 - 1.8, .8 + h + 3.9, -d / 2 + 2.92); S.rev.add(clock, t0 + .44, t0 + .52, 'pop');
    }
    const cd = card(cardLines, { w: 9.6, px: 940 });
    cd.position.set(0, .8 + h + (kind === 'dome' ? 7.6 : 9.4), 0); g.add(cd); S.rev.add(cd, t0 + .5, t0 + .66, 'pop');
    return { side, t0 };
  }
  function buildEdu(S) {
    const [m, b] = CV.education;
    const A = campus(S, -6.6, 10, 6, 6.5, 6, 'dome', 'QUAID-I-AZAM UNIVERSITY', [m.degree, m.focus + ' \u00b7 ' + m.when, m.school + ', ' + m.place], 0.06);
    const B = campus(S, 7.4, 8.4, 5.6, 5.4, 5, 'tower', 'UET PESHAWAR', [b.degree, b.when, 'UET, ' + b.place], 0.2);
    // floating graduation cap
    const cap = new THREE.Group(); cap.position.set(.4, PAD_Y + 12.5, 3); S.g.add(cap);
    add(cap, new THREE.BoxGeometry(3.2, .16, 3.2), M.dark, 0, 0, 0).rotation.y = Math.PI / 4;
    add(cap, cylB(1.05, 1.05, .9, 24), M.dark, 0, -.95, 0);
    const btn = add(cap, new THREE.SphereGeometry(.14, 12, 8), M.gold, 0, .12, 0);
    const tassel = add(cap, new THREE.CylinderGeometry(.05, .05, 1.6, 6), glow(0xffc35a), 1.5, -.7, 0);
    S.rev.add(cap, .7, .9, 'pop');
    return {
      update(p, t) {
        [A, B].forEach(X => { const k = seg(p, X.t0 + .4, X.t0 + .7); X.side.emissiveIntensity = k > 0 ? 1.5 * k * (k < 1 ? (0.7 + 0.3 * Math.sin(t * 40 + X.t0 * 9)) : 1) : 0; });
        cap.rotation.y = t * .6; cap.position.y = PAD_Y + 12.5 + Math.sin(t * 1.4) * .35;
        tassel.rotation.z = Math.sin(t * 2) * .15;
      }
    };
  }

  /* ================= EXPERIENCE ================= */
  function buildExp(S) {
    const xs = [-10.5, -3.5, 3.5, 10.5], hs = [7, 10, 13, 17];
    const shortOrg = ['WELLTIME \u00b7 UVOCORP', 'PTCL', 'QUAID-I-AZAM UNI', 'RIPHAH INT\u2019L UNI'];
    const years = ['2020 \u2013 2022', '2022 \u2013 2024', '2024 \u2013 2026', '2026 \u2013 NOW'];
    const fills = [], beacons = [];
    const dimTex = windowsTex(3, 2, false);
    CV.experience.forEach((e, i) => {
      const x = xs[i], h = hs[i], t0 = .04 + i * .1;
      const dt = dimTex.clone(); dt.needsUpdate = true; dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.repeat.set(1, h / 2.4);
      const twMat = std(0x8a7a6a, { map: dt, metalness: .7, roughness: .3, color: 0x4a3a2c });
      const tw = add(S.g, boxB(4.2, h, 4.2), [twMat, twMat, M.dark, M.dark, twMat, twMat], x, PAD_Y, -1.5); S.rev.add(tw, t0, t0 + .26, 'grow');
      const lt = windowsTex(3, 2, true); lt.colorSpace = THREE.NoColorSpace; lt.wrapS = lt.wrapT = THREE.RepeatWrapping;
      const fillMat = new THREE.MeshBasicMaterial({ map: lt, color: 0xffb050, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const fill = new THREE.Mesh(boxB(4.26, h, 4.26), fillMat); fill.position.set(x, PAD_Y, -1.5); S.g.add(fill);
      fills.push({ fill, lt, h, a: .34 + i * .09 });
      const roof = add(S.g, boxB(4.6, .4, 4.6), M.gold, x, PAD_Y + h, -1.5); S.rev.add(roof, t0 + .22, t0 + .3, 'pop');
      const bc = add(S.g, new THREE.SphereGeometry(.32, 12, 8), glow(0xff4a2a), x, PAD_Y + h + 1.2, -1.5); bc.castShadow = false;
      const mast = add(S.g, cylB(.06, .06, 1, 6), M.dark, x, PAD_Y + h + .4, -1.5);
      S.rev.add(bc, t0 + .26, t0 + .32, 'pop'); S.rev.add(mast, t0 + .24, t0 + .3, 'grow');
      beacons.push(bc);
      const plate = textPlane(4.1, 1.05, (c, w, hh) => {
        c.fillStyle = 'rgba(18,10,5,.92)'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#d9a441'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, hh - 6);
        drawText(c, shortOrg[i], w / 2, hh / 2, { size: hh * .42, family: 'Cinzel', weight: 900, color: '#ffd27a', maxW: w * .9 });
      });
      plate.position.set(x, PAD_Y + h - 1.4, .64); S.g.add(plate); S.rev.add(plate, t0 + .3, t0 + .4, 'fade', { dy: .3 });
      const yr = textPlane(3.6, .8, (c, w, hh) => drawText(c, years[i], w / 2, hh / 2, { size: hh * .55, family: 'JetBrains Mono', weight: 700, color: '#f6e3bd', maxW: w * .95 }));
      yr.position.set(x, PAD_Y + .7, .64); S.g.add(yr); S.rev.add(yr, t0 + .3, t0 + .4, 'fade', { dy: .2 });
      const c = card([e.role, e.when], { w: 6.6, px: 820, titleSize: 50, bodySize: 38 });
      c.position.set(x, PAD_Y + h + 3.6, -1.5); S.g.add(c); S.rev.add(c, .62 + i * .06, .78 + i * .06, 'pop');
    });
    // career growth line linking the rooftops
    const pts = [new THREE.Vector3(-14, PAD_Y + 3, 1.2)];
    xs.forEach((x, i) => pts.push(new THREE.Vector3(x, PAD_Y + hs[i] + .6, 1.2)));
    pts.push(new THREE.Vector3(14, PAD_Y + 20.5, 1.2));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = add(S.g, new THREE.TubeGeometry(curve, 160, .13, 8), glow(0xffc35a), 0, 0, 0); tube.castShadow = false;
    const count = tube.geometry.index.count;
    const head = add(S.g, new THREE.ConeGeometry(.5, 1.2, 12), glow(0xffd58a), 0, 0, 0); head.castShadow = false;
    return {
      update(p, t) {
        fills.forEach(F => {
          const k = easeInOut(seg(p, F.a, F.a + .32));
          F.fill.visible = k > 0.01;
          F.fill.scale.y = Math.max(.001, k); F.lt.repeat.set(1, Math.max(.001, k) * F.h / 2.4);
          F.fill.material.opacity = .9;
        });
        beacons.forEach((b, i) => b.material.color.setHex(((t * 1.2 + i * .3) % 1) < .5 ? 0xff5a2a : 0x401008));
        const k = easeInOut(seg(p, .5, .92));
        tube.visible = k > 0; tube.geometry.setDrawRange(0, Math.floor(count * k / 6) * 6);
        head.visible = k > .02;
        if (head.visible) { const u = Math.min(.999, k), P = curve.getPointAt(u), T = curve.getTangentAt(u); head.position.copy(P); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), T); }
      }
    };
  }

  /* ================= LIVE SYSTEMS ================= */
  function drawIcon(c, kind, x, y, s, t) {
    c.strokeStyle = '#ffc35a'; c.fillStyle = '#ffc35a'; c.lineWidth = s * .06; c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'wave') { for (let i = 0; i < 9; i++) { const hh = s * (.15 + .35 * Math.abs(Math.sin(i * 1.3 + 1))); c.beginPath(); c.moveTo(x - s * .48 + i * s * .12, y - hh); c.lineTo(x - s * .48 + i * s * .12, y + hh); c.stroke(); } }
    if (kind === 'chat') { rr(c, x - s * .5, y - s * .38, s * .8, s * .5, s * .1); c.stroke(); rr(c, x - s * .2, y - s * .02, s * .7, s * .42, s * .1); c.fill(); }
    if (kind === 'home') { c.beginPath(); c.moveTo(x - s * .45, y); c.lineTo(x, y - s * .42); c.lineTo(x + s * .45, y); c.stroke(); c.strokeRect(x - s * .32, y, s * .64, s * .4); c.fillRect(x - s * .08, y + s * .14, s * .16, s * .26); }
    if (kind === 'nodes') { const P = [[0, -.36], [-.38, .22], [.38, .22], [0, .05]]; c.beginPath(); P.forEach(([a, b]) => { c.moveTo(x, y + s * .05); c.lineTo(x + a * s, y + b * s); }); c.stroke(); P.forEach(([a, b]) => { c.beginPath(); c.arc(x + a * s, y + b * s, s * .1, 0, TAU); c.fill(); }); }
    if (kind === 'window') { c.strokeRect(x - s * .48, y - s * .36, s * .96, s * .72); c.fillRect(x - s * .48, y - s * .36, s * .96, s * .14); c.fillRect(x - s * .36, y - s * .1, s * .3, s * .32); c.fillRect(x - s * .0, y - s * .1, s * .36, s * .08); c.fillRect(x - s * .0, y + s * .06, s * .3, s * .08); }
    if (kind === 'emoji') { c.font = `${s * .5}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u{1F602}', x - s * .25, y - s * .1); c.fillText('\u2764\uFE0F', x + s * .28, y - s * .12); c.fillText('\u{1F525}', x, y + s * .3); }
  }
  function buildLive(S) {
    const scr = [], C = new THREE.Vector3(0, 0, 8), R = 13.5;
    CV.live.forEach((L, i) => {
      const a = (-50 + i * 20) * Math.PI / 180;
      const g = new THREE.Group(); g.position.set(Math.sin(a) * R, PAD_Y, C.z - Math.cos(a) * R); g.rotation.y = -a; S.g.add(g);
      const post = add(g, cylB(.18, .22, 2.2, 8), M.dark, 0, 0, 0); S.rev.add(post, .08 + i * .05, .2 + i * .05, 'grow');
      const fr = add(g, new THREE.BoxGeometry(5.9, 3.7, .35), M.bronze, 0, 4.1, 0); S.rev.add(fr, .14 + i * .06, .28 + i * .06, 'pop');
      const disp = textPlane(5.5, 3.3, (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24160b'); gr.addColorStop(1, '#0c0703'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(255,195,90,.12)'; c.fillRect(0, 0, w, h * .14);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.arc(w * .04 + k * w * .035, h * .07, h * .025, 0, TAU); c.fill(); });
        drawText(c, L.url, w * .56, h * .07, { size: h * .065, family: 'JetBrains Mono', weight: 500, color: '#e8d2a8', maxW: w * .66 });
        drawIcon(c, L.icon, w * .2, h * .5, h * .42, 0);
        c.textAlign = 'left';
        drawText(c, L.name, w * .38, h * .36, { size: h * .1, family: 'Cinzel', weight: 900, color: '#ffd27a', align: 'left', maxW: w * .58 });
        c.font = font(500, h * .066, 'Inter'); const lines = wrap(c, L.what, w * .56);
        lines.slice(0, 3).forEach((ln, k) => drawText(c, ln, w * .38, h * (.52 + k * .1), { size: h * .066, family: 'Inter', weight: 500, color: '#e6d3b3', align: 'left' }));
        rr(c, w * .74, h * .82, w * .2, h * .11, h * .055); c.fillStyle = 'rgba(40,200,90,.18)'; c.fill(); c.strokeStyle = '#3ddc6e'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#3ddc6e'; c.beginPath(); c.arc(w * .775, h * .875, h * .022, 0, TAU); c.fill();
        drawText(c, 'LIVE', w * .865, h * .878, { size: h * .06, family: 'JetBrains Mono', weight: 700, color: '#3ddc6e' });
      }, 120);
      disp.position.set(0, 4.1, .19); g.add(disp); S.rev.add(disp, .22 + i * .07, .4 + i * .07, 'crt');
      const led = add(g, new THREE.SphereGeometry(.13, 10, 8), glow(0x3ddc6e), 2.6, 6.15, .2); led.castShadow = false; S.rev.add(led, .4 + i * .07, .46 + i * .07, 'pop');
      scr.push(led);
    });
    // signal mast
    const mast = add(S.g, cylB(.22, .32, 11, 10), M.dark, 0, PAD_Y, -7); S.rev.add(mast, 0, .2, 'grow');
    const dish = add(S.g, new THREE.SphereGeometry(1.7, 24, 12, 0, TAU, 0, Math.PI * .38), M.gold, 0, PAD_Y + 11.6, -7); dish.rotation.x = Math.PI * .85; S.rev.add(dish, .16, .3, 'pop');
    const tip = add(S.g, new THREE.SphereGeometry(.22, 10, 8), glow(0xffd58a), 0, PAD_Y + 12.6, -6.6); S.rev.add(tip, .26, .32, 'pop');
    const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 6, 48), glow(0xffc35a, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.set(0, PAD_Y + 12.6, -6.6); S.g.add(r); return r; });
    return {
      update(p, t) {
        const on = seg(p, .4, .6);
        rings.forEach((r, k) => { const u = (t * .45 + k / 3) % 1; r.scale.setScalar(1 + u * 9); r.material.opacity = on * (1 - u) * .8; r.rotation.x = Math.PI / 2 + .25; });
        scr.forEach((l, i) => l.material.color.setHex(((t * 1.1 + i * .17) % 1) < .55 ? 0x3ddc6e : 0x0d3a1a));
      }
    };
  }

  /* ================= SKILLS ================= */
  function buildSkills(S) {
    const g = S.g;
    const ped = add(g, cylB(2.4, 2.9, 1.6, 8), M.bronze, 0, PAD_Y, 0); S.rev.add(ped, 0, .14, 'grow');
    const core = new THREE.Group(); core.position.set(0, PAD_Y + 6, 0); g.add(core);
    add(core, new THREE.IcosahedronGeometry(2.3, 1), std(0x3a2412, { metalness: .8, roughness: .25, emissive: 0xff9a2a, emissiveIntensity: .35, flatShading: true }));
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.55, 1), glow(0xffc35a, { wireframe: true, transparent: true, opacity: .75 })); core.add(wire);
    S.rev.add(core, .08, .3, 'pop');
    const coreLbl = chip('AI \u00b7 ML ENGINEERING', { h: .95, family: 'Cinzel', weight: 900, color: '#ffd27a' }); coreLbl.position.set(0, PAD_Y + 9.6, 0); g.add(coreLbl); S.rev.add(coreLbl, .25, .38, 'pop');
    const geos = [new THREE.OctahedronGeometry(1.15), new THREE.TorusKnotGeometry(.68, .22, 64, 8), new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.CylinderGeometry(.9, .9, 1.5, 24), new THREE.TetrahedronGeometry(1.35), new THREE.TorusGeometry(.9, .32, 12, 32)];
    const sats = [];
    const lineGeo = new THREE.BufferGeometry(); const lp = new Float32Array(6 * 6); lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xffc35a, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    lines.frustumCulled = false; g.add(lines);
    CV.skills.forEach((grp, i) => {
      const s = new THREE.Group(); g.add(s);
      const m = add(s, geos[i], std(0xc8902f, { metalness: .9, roughness: .25, emissive: 0x6a3a08, emissiveIntensity: .5 }));
      const lbl = chip(grp.group.toUpperCase(), { h: .9, family: 'Cinzel', weight: 900, color: '#ffd27a', bg: 'rgba(36,20,8,.92)' }); lbl.position.y = 2.2; s.add(lbl);
      const chips = grp.items.slice(0, 6).map((it, j) => { const c = chip(it, { h: .62, weight: 600 }); s.add(c); return c; });
      sats.push({ s, m, lbl, chips, a0: i * TAU / 6, y: 4.2 + (i % 2) * 3.2, i });
    });
    return {
      update(p, t) {
        core.rotation.y = t * .35; core.rotation.x = Math.sin(t * .4) * .2; wire.rotation.y = -t * .2;
        sats.forEach(({ s, m, lbl, chips, a0, y, i }) => {
          const k = easeOut(seg(p, .26 + i * .045, .56 + i * .045));
          s.visible = k > 0.001;
          const a = a0 + t * .08, R = 10 * k;
          s.position.set(Math.sin(a) * R, PAD_Y + 6 + (y - 6) * k, Math.cos(a) * R);
          s.scale.setScalar(Math.max(.001, k));
          m.rotation.set(t * .7 + i, t * .5, 0);
          chips.forEach((c, j) => {
            const q = easeBack(seg(p, .52 + i * .05 + j * .018, .62 + i * .05 + j * .018));
            c.visible = q > 0.001;
            const b = t * .5 + j * TAU / chips.length;
            c.position.set(Math.cos(b) * 3.1, -1.1 + Math.sin(b * 1) * .2 + (j % 2) * .5, Math.sin(b) * 3.1);
            c.material.opacity = Math.min(1, q);
          });
          const o = i * 6; lp[o] = 0; lp[o + 1] = PAD_Y + 6; lp[o + 2] = 0; lp[o + 3] = s.position.x; lp[o + 4] = s.position.y; lp[o + 5] = s.position.z;
        });
        lineGeo.attributes.position.needsUpdate = true; lines.visible = p > .3;
      }
    };
  }

  /* ================= PROJECT LABS (3D-printed) ================= */
  function lab(S, stop, proj, pi) {
    const g = S.g, plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const mats = [];
    const LM = (c, o = {}) => { const m = std(c, { ...o, clippingPlanes: [plane] }); mats.push(m); return m; };
    const LG = (c, o = {}) => { const m = glow(c, { ...o, clippingPlanes: [plane] }); mats.push(m); return m; };
    const wireMat = new THREE.LineBasicMaterial({ color: 0xffc35a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const wire = (mesh, thr = 20) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), wireMat); mesh.add(e); return mesh; };
    const P = (geo, mat, x, y, z) => wire(add(g, geo, mat, x, y, z));
    const anim = [];
    let top = 8;
    const metal = LM(0x3b2716, { metalness: .8, roughness: .3 }), goldM = LM(0xd9a03f, { metalness: .9, roughness: .25, emissive: 0x3a2000, emissiveIntensity: .5 });
    const darkM = LM(0x1a110a, { metalness: .6, roughness: .45 });
    const lit = []; // [material, target emissive intensity]

    if (proj.id === 'voice') {
      top = 10.4;
      P(cylB(2.4, 2.8, .4, 32), metal, 0, PAD_Y, 0);
      P(cylB(.16, .16, 4.6, 12), goldM, 0, PAD_Y + .4, 0);
      const yoke = P(new THREE.TorusGeometry(1.95, .13, 8, 32, Math.PI), goldM, 0, PAD_Y + 7.4, 0); yoke.rotation.z = Math.PI;
      const grille = tex(256, 256, (c, w, h) => { c.fillStyle = '#5a4430'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a120a'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { c.beginPath(); c.arc(i * 16 + 8 + (j % 2) * 8, j * 16 + 8, 5, 0, TAU); c.fill(); } });
      grille.wrapS = grille.wrapT = THREE.RepeatWrapping; grille.repeat.set(4, 2);
      const capM = LM(0xffffff, { map: grille, metalness: .85, roughness: .35 });
      P(new THREE.CapsuleGeometry(1.45, 1.8, 8, 24), capM, 0, PAD_Y + 7.6, 0);
      const band = P(new THREE.TorusGeometry(1.52, .15, 10, 40), goldM, 0, PAD_Y + 7.6, 0); band.rotation.x = Math.PI / 2;
      const bars = [];
      for (let i = 0; i < 18; i++) {
        const a = (-75 + i * (150 / 17)) * Math.PI / 180;
        const bm = LG(0xffb347);
        const b = add(g, boxB(.5, 1, .5), bm, Math.sin(a) * 6.6, PAD_Y, -Math.cos(a) * 6.6 + 1); b.rotation.y = -a; bars.push(b);
      }
      const rings = [0, 1, 2, 3].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.7, .05, 6, 48), glow(0xffc35a, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.set(0, PAD_Y + 7.6, 0); g.add(r); return r; });
      anim.push((p, t) => {
        bars.forEach((b, i) => b.scale.y = .5 + 3.4 * Math.abs(Math.sin(t * 3.1 + i * .7) * Math.sin(t * 1.7 + i * .31)) * seg(p, .7, 1) + .01);
        const on = seg(p, .8, 1);
        rings.forEach((r, k) => { const u = (t * .6 + k / 4) % 1; r.position.z = 1.6 + u * 7; r.scale.setScalar(1 + u * 1.8); r.material.opacity = on * (1 - u) * .9; });
      });
    } else if (proj.id === 'llm') {
      top = 9.2;
      const slabs = [];
      for (let i = 0; i < 6; i++) {
        const em = LM(0x2a1a10, { metalness: .5, roughness: .4, emissive: 0xff9a2a, emissiveIntensity: 0 });
        const s = P(boxB(7.6, .5, 4.4), em, 0, PAD_Y + 1.2 + i * 1.32, -.5); slabs.push(em);
        add(g, boxB(7.7, .1, .1), LG(0xffc35a), 0, PAD_Y + 1.42 + i * 1.32, 1.72);
        lit.push([em, .25 + i * .05]);
      }
      const threads = new THREE.BufferGeometry(), tp = [];
      for (let i = 0; i < 5; i++) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if ((a * 7 + b * 3 + i) % 4 === 0) tp.push(-3 + a * 1.2, PAD_Y + 1.7 + i * 1.32, -.5 + ((a + i) % 3 - 1) * 1.2, -3 + b * 1.2, PAD_Y + 2.52 + i * 1.32, -.5 + ((b + i) % 3 - 1) * 1.2);
      threads.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
      const thr = new THREE.LineSegments(threads, new THREE.LineBasicMaterial({ color: 0xffc35a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, clippingPlanes: [plane] }));
      g.add(thr);
      const pulses = [];
      for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), glow(0xfff0c0)); s.position.set(-3 + (k % 6) * 1.2, 0, -.5 + (k % 3 - 1) * 1.2); g.add(s); pulses.push(s); }
      const tokA = P(new THREE.BoxGeometry(1.3, 1.3, 1.3), goldM, -3, PAD_Y + .9, 3.6), tokB = P(new THREE.BoxGeometry(1.3, 1.3, 1.3), goldM, 3, PAD_Y + .9, 3.6);
      const la = chip('\u0627\u0631\u062f\u0648', { h: 1.1, family: 'Noto Nastaliq Urdu', weight: 700, size: 60 }); la.position.set(-3, PAD_Y + 2.6, 3.6); g.add(la); S.rev.add(la, .82, .92, 'pop');
      const lb = chip('English', { h: .8 }); lb.position.set(3, PAD_Y + 2.4, 3.6); g.add(lb); S.rev.add(lb, .84, .94, 'pop');
      anim.push((p, t) => {
        const on = seg(p, .75, 1);
        thr.material.opacity = .45 * on * (.7 + .3 * Math.sin(t * 3));
        pulses.forEach((s, k) => { const u = (t * .45 + k * .113) % 1; s.position.y = PAD_Y + 1.2 + u * 7.4; s.visible = on > 0; s.scale.setScalar(on * (1 - Math.abs(u - .5))); });
        tokA.rotation.y = t * .8; tokB.rotation.y = -t * .8;
      });
    } else if (proj.id === 'mcp') {
      top = 8.2;
      const hubM = LM(0x3a2414, { metalness: .8, roughness: .25, emissive: 0xff9a2a, emissiveIntensity: 0 }); lit.push([hubM, .6]);
      const hub = P(new THREE.DodecahedronGeometry(2.1), hubM, 0, PAD_Y + 5.4, 0);
      const inner = add(g, new THREE.IcosahedronGeometry(1.05, 0), LG(0xffd58a), 0, PAD_Y + 5.4, 0);
      add(g, cylB(.5, .9, 3.3, 8), metal, 0, PAD_Y, 0);
      const names = ['URDU STT', 'URDU TTS', 'DOCKER', 'MONITORING'];
      const curves = [], pulses = [];
      names.forEach((nm, i) => {
        const a = (45 + i * 90) * Math.PI / 180, x = Math.sin(a) * 6.6, z = Math.cos(a) * 6.6;
        P(boxB(2.6, 2.3, 2.6), darkM, x, PAD_Y, z);
        P(boxB(1.2, .5, .5), goldM, x, PAD_Y + 2.3, z);
        const scr = add(g, new THREE.PlaneGeometry(1.9, .9), LG(0xffb347), x, PAD_Y + 1.25, z); scr.lookAt(x * 2, PAD_Y + 1.25, z * 2);
        const c = chip(nm, { h: .7 }); c.position.set(x, PAD_Y + 4.1, z); g.add(c); S.rev.add(c, .82 + i * .03, .92 + i * .03, 'pop');
        const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, PAD_Y + 5.4, 0), new THREE.Vector3(x * .45, PAD_Y + 6.8, z * .45), new THREE.Vector3(x, PAD_Y + 2.8, z)]);
        P(new THREE.TubeGeometry(cv, 40, .13, 6), metal, 0, 0, 0);
        curves.push(cv);
        for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), glow(0xfff0c0)); g.add(s); pulses.push({ s, cv, k, i }); }
      });
      anim.push((p, t) => {
        const on = seg(p, .78, 1);
        hub.rotation.y = t * .3; inner.rotation.set(t, t * .7, 0);
        pulses.forEach(({ s, cv, k, i }) => { const u = (t * .5 + k / 3 + i * .1) % 1; s.position.copy(cv.getPointAt(i % 2 ? u : 1 - u)); s.visible = on > 0; s.scale.setScalar(on); });
      });
    } else if (proj.id === 'legal') {
      top = 9.6;
      P(boxB(12.4, .6, 3.6), LM(0xc9ad84, { roughness: .85, metalness: 0 }), 0, PAD_Y, -5);
      const stoneM = LM(0xd8c09a, { roughness: .8, metalness: 0 });
      for (let i = 0; i < 5; i++) P(cylB(.38, .44, 6, 16), stoneM, -4.8 + i * 2.4, PAD_Y + .6, -5);
      P(boxB(12.4, .8, 3.6), stoneM, 0, PAD_Y + 6.6, -5);
      const tri = new THREE.Shape(); tri.moveTo(-6.4, 0); tri.lineTo(6.4, 0); tri.lineTo(0, 2.2); tri.closePath();
      P(new THREE.ExtrudeGeometry(tri, { depth: 3.4, bevelEnabled: false }), stoneM, 0, PAD_Y + 7.4, -6.7);
      const sg = textPlane(10, .7, (c, w, h) => drawText(c, 'SUPREME COURT JUDGMENTS', w / 2, h / 2, { size: h * .6, family: 'Cinzel', weight: 900, color: '#3b2210', maxW: w * .96 }));
      sg.position.set(0, PAD_Y + 7, -3.18); g.add(sg); S.rev.add(sg, .8, .9, 'fade', { dy: .1 });
      P(cylB(.13, .13, 5.2, 10), goldM, 0, PAD_Y, 1.8);
      P(cylB(.9, 1.1, .3, 24), goldM, 0, PAD_Y, 1.8);
      const beamG = new THREE.Group(); beamG.position.set(0, PAD_Y + 5.3, 1.8); g.add(beamG);
      const bm = new THREE.Mesh(new THREE.BoxGeometry(5.2, .16, .16), goldM); bm.castShadow = true; beamG.add(bm); wire(bm);
      const pans = [-2.5, 2.5].map(x => { const pg = new THREE.Group(); g.add(pg); const pan = new THREE.Mesh(new THREE.CylinderGeometry(1, .7, .14, 24), goldM); pg.add(pan); wire(pan); const ch = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 3, 1, true), new THREE.MeshBasicMaterial({ color: 0xd9a03f, wireframe: true, clippingPlanes: [plane] })); ch.position.y = 1; pg.add(ch); return { pg, x }; });
      const paperM = LM(0xefe3c8, { roughness: .9, metalness: 0 });
      [[-4.6, 3, 14], [4.6, 3, 11], [-2.4, 4.6, 7], [2.6, 4.8, 9]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) { const d = add(g, new THREE.BoxGeometry(1.7, .07, 2.2), paperM, x + Math.sin(i * 2.1) * .08, PAD_Y + .05 + i * .08, z); d.rotation.y = Math.sin(i * 1.3) * .12; } });
      const scan = new THREE.Mesh(new THREE.PlaneGeometry(.12, 2.2), glow(0xffc35a, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      scan.rotation.y = Math.PI / 2; g.add(scan);
      ['TF-IDF', 'BM25', 'ELASTICSEARCH'].forEach((nm, i) => { const c = chip(nm, { h: .7 }); c.position.set(-4.5 + i * 4.5, PAD_Y + 2.3, 5.4); g.add(c); S.rev.add(c, .84 + i * .03, .94 + i * .03, 'pop'); });
      anim.push((p, t) => {
        const tilt = Math.sin(t * .9) * .12; beamG.rotation.z = tilt;
        pans.forEach(({ pg, x }) => pg.position.set(x * Math.cos(tilt), PAD_Y + 5.3 + x * Math.sin(tilt) - 2.1, 1.8));
        const on = seg(p, .8, 1), u = (t * .35) % 1;
        scan.position.set(-6 + u * 12, PAD_Y + 1.2, 3.6); scan.scale.y = 1.4; scan.material.opacity = on * .8;
      });
    } else if (proj.id === 'rag') {
      top = 6.4;
      const dbM = LM(0x3a2616, { metalness: .8, roughness: .3, emissive: 0xff9a2a, emissiveIntensity: 0 }); lit.push([dbM, .35]);
      for (let i = 0; i < 3; i++) {
        P(cylB(2.4, 2.4, 1.25, 40), dbM, 0, PAD_Y + i * 1.5, -1.2);
        const r = add(g, new THREE.TorusGeometry(2.42, .07, 6, 64), LG(0xffc35a), 0, PAD_Y + 1.25 + i * 1.5 + .12, -1.2); r.rotation.x = Math.PI / 2;
      }
      const ring = add(g, new THREE.TorusGeometry(8.4, .14, 8, 120), goldM, 0, PAD_Y + .3, 0); ring.rotation.x = Math.PI / 2; wire(ring);
      const boxes = [];
      for (let k = 0; k < 12; k++) { const b = add(g, new THREE.BoxGeometry(.7, .7, .7), k % 3 ? metal : goldM, 0, 0, 0); boxes.push(b); }
      const paperT = tex(128, 160, (c, w, h) => { c.fillStyle = '#f2e6cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#a58a62'; for (let i = 0; i < 9; i++) c.fillRect(14, 18 + i * 15, w - 28 - (i % 3) * 18, 6); });
      const docs = [];
      for (let k = 0; k < 7; k++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: paperT, side: THREE.DoubleSide, toneMapped: false })); g.add(d); docs.push(d); }
      const ans = card(['Cited answer', 'retrieved in < 100 ms'], { w: 4.6, px: 700, titleSize: 54, bodySize: 38 });
      ans.position.set(6.4, PAD_Y + 6.2, 1.2); g.add(ans); S.rev.add(ans, .86, .96, 'pop');
      [['FAISS', -6.6, 1.6], ['CI/CD \u00b7 AWS', 0, 6.4], ['DRIFT DETECTION', -4.6, 5.2], ['SCHEDULED REINDEXING', 4.4, 5.6]].forEach(([nm, x, z], i) => { const c = chip(nm, { h: .66 }); c.position.set(x, PAD_Y + 1.6, z); g.add(c); S.rev.add(c, .8 + i * .03, .9 + i * .03, 'pop'); });
      const from = new THREE.Vector3(-8, PAD_Y + 3, 3), ctrl = new THREE.Vector3(-4, PAD_Y + 9, 1), to = new THREE.Vector3(0, PAD_Y + 4.6, -1.2), v = new THREE.Vector3();
      anim.push((p, t) => {
        const on = seg(p, .78, 1);
        boxes.forEach((b, k) => { const a = t * .35 + k * TAU / 12; b.position.set(Math.cos(a) * 8.4, PAD_Y + .75, Math.sin(a) * 8.4); b.rotation.y = -a; b.visible = on > 0; b.scale.setScalar(Math.max(.001, on)); });
        docs.forEach((d, k) => {
          const u = (t * .3 + k / 7) % 1, a = 1 - u;
          v.copy(from).multiplyScalar(a * a).addScaledVector(ctrl, 2 * a * u).addScaledVector(to, u * u);
          d.position.copy(v); d.position.x += (k % 3 - 1) * .8; d.rotation.set(Math.sin(t + k) * .4, t * 1.5 + k, 0);
          d.scale.setScalar(Math.max(.001, on * (1 - u * .8))); d.visible = on > 0;
        });
      });
    } else if (proj.id === 'health') {
      top = 8.2;
      P(boxB(3.6, 1, 3.6), metal, 0, PAD_Y, -1);
      const crossM = LM(0xa8222c, { metalness: .3, roughness: .35, emissive: 0xff2a2a, emissiveIntensity: 0 }); lit.push([crossM, .55]);
      P(boxB(1.7, 5.6, 1.3), crossM, 0, PAD_Y + 1, -1);
      P(new THREE.BoxGeometry(5.6, 1.7, 1.3), crossM, 0, PAD_Y + 1 + 3.4, -1);
      const mon = new THREE.Group(); mon.position.set(6.4, PAD_Y, 0); mon.rotation.y = -.55; g.add(mon);
      const stand = add(mon, cylB(.14, .2, 2.4, 8), metal, 0, 0, 0); wire(stand);
      const fr = add(mon, new THREE.BoxGeometry(5.4, 3.3, .3), darkM, 0, 4, 0); wire(fr);
      const scr = add(mon, new THREE.PlaneGeometry(5, 2.9), LG(0x0b1a10), 0, 4, .16);
      const N = 140, ep = new Float32Array(N * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
      const ecg = new THREE.Line(eg, new THREE.LineBasicMaterial({ color: 0x5cff8a, toneMapped: false, transparent: true, opacity: 0 })); ecg.position.set(0, 4, .2); ecg.frustumCulled = false; mon.add(ecg);
      const tot = new THREE.Group(); tot.position.set(-6.4, PAD_Y, 0); tot.rotation.y = .55; g.add(tot);
      wire(add(tot, boxB(1.5, 5.2, 1.3), darkM, 0, 0, 0));
      const lamps = [0x3ddc6e, 0xffb020, 0xff3b30].map((c, i) => { const m = LG(c); const s = add(tot, new THREE.SphereGeometry(.45, 16, 12), m, 0, 1.2 + i * 1.4, .6); return { m, c: new THREE.Color(c) }; });
      ['MEDICAL NER', 'INTENT', 'URGENCY'].forEach((nm, i) => { const c = chip(nm, { h: .7 }); c.position.set(-4.4 + i * 4.4, PAD_Y + 1.5, 5.4); g.add(c); S.rev.add(c, .82 + i * .03, .92 + i * .03, 'pop'); });
      const pulse = new THREE.Mesh(new THREE.TorusGeometry(3.2, .06, 6, 64), glow(0xff6a5a, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); pulse.position.set(0, PAD_Y + 4.4, -1); g.add(pulse);
      const beat = x => { const f = x % 1; return f < .1 ? 0 : f < .14 ? -.25 : f < .18 ? 1.2 : f < .22 ? -.5 : f < .27 ? 0 : f < .4 ? .2 * Math.sin((f - .27) / .13 * Math.PI) : 0; };
      anim.push((p, t) => {
        const on = seg(p, .8, 1);
        for (let i = 0; i < N; i++) { const x = i / (N - 1); ep[i * 3] = -2.4 + x * 4.8; ep[i * 3 + 1] = beat(x * 3 - t * .9) * 1.0; ep[i * 3 + 2] = 0; }
        eg.attributes.position.needsUpdate = true; ecg.material.opacity = on;
        const act = Math.floor(t / 1.3) % 3;
        lamps.forEach(({ m, c }, i) => m.color.copy(c).multiplyScalar(on * (i === act ? 1.6 : .18) + .02));
        const u = (t * .9) % 1; pulse.scale.setScalar(1 + u * 1.6); pulse.material.opacity = on * (1 - u) * .8;
      });
    }

    // scan disc that rides on the print height
    const scanT = tex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,200,110,0.05)'); gr.addColorStop(.86, 'rgba(255,200,110,0.35)'); gr.addColorStop(.97, 'rgba(255,230,170,1)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const scan = new THREE.Mesh(new THREE.CircleGeometry(10.5, 64), new THREE.MeshBasicMaterial({ map: scanT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    scan.rotation.x = -Math.PI / 2; g.add(scan);
    const badge = card([proj.metric, proj.name], { w: 5.2, px: 760, titleSize: 92, bodySize: 36 });
    badge.position.set(-7.6, PAD_Y + 7.8, 2.4); g.add(badge); S.rev.add(badge, .86, .98, 'pop');
    return {
      update(p, t) {
        const h = top * easeInOut(seg(p, .14, .8));
        plane.constant = p >= .8 ? 1000 : h;
        scan.visible = p > .12 && p < .82; scan.position.y = Math.max(PAD_Y + .05, h);
        wireMat.opacity = .9 * seg(p, 0, .14) * (1 - .8 * seg(p, .8, 1));
        const k = seg(p, .8, 1);
        lit.forEach(([m, v]) => m.emissiveIntensity = v * k * (1 + .25 * Math.sin(t * 2)));
        anim.forEach(f => f(p, t));
      }
    };
  }

  /* ================= RESEARCH ================= */
  function buildResearch(S) {
    const g = S.g, R = CV.research;
    const mono = new THREE.Group(); mono.position.set(-3, PAD_Y, -3); mono.rotation.x = -.1; g.add(mono);
    add(mono, boxB(8.2, 11.2, .6), M.bronze, 0, 0, 0);
    const paper = textPlane(7.6, 10.6, (c, w, h) => {
      c.fillStyle = '#f3e8cf'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#8a5a2b'; c.fillRect(0, 0, w, h * .012);
      drawText(c, R.paper.venue.toUpperCase(), w * .08, h * .06, { size: h * .028, family: 'JetBrains Mono', weight: 700, color: '#8a5a2b', align: 'left', letter: 6 });
      c.font = font(900, h * .042, 'Cinzel');
      const tl = wrap(c, R.paper.title, w * .84);
      tl.forEach((ln, i) => drawText(c, ln, w / 2, h * (.13 + i * .055), { size: h * .042, family: 'Cinzel', weight: 900, color: '#2a1608', maxW: w * .9 }));
      const y0 = .13 + tl.length * .055 + .03;
      drawText(c, R.paper.authors, w / 2, h * y0, { size: h * .024, family: 'Inter', weight: 600, color: '#5a3a1c', maxW: w * .9 });
      drawText(c, 'DOI: ' + R.paper.doi, w / 2, h * (y0 + .04), { size: h * .022, family: 'JetBrains Mono', weight: 500, color: '#8a5a2b', maxW: w * .9 });
      c.fillStyle = 'rgba(90,60,30,.25)';
      for (let i = 0; i < 16; i++) { const yy = h * (y0 + .1 + i * .028), half = i < 8 ? 0 : 1; c.fillRect(w * (.08 + half * 0), yy, w * (i % 5 === 4 ? .5 : .84), h * .008); }
      c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 3; c.strokeRect(w * .08, h * .8, w * .84, h * .14);
      [.3, .55, .72].forEach((v, i) => { c.fillStyle = i === 2 ? '#c8862c' : 'rgba(90,60,30,.45)'; c.fillRect(w * (.2 + i * .22), h * (.93 - .11 * v), w * .12, h * .11 * v); });
    }, 90);
    paper.position.set(0, 5.6, .32); mono.add(paper);
    S.rev.add(mono, .04, .34, 'grow');
    const em = ['\u{1F602}', '\u2764\uFE0F', '\u{1F60D}', '\u{1F525}', '\u{1F44D}', '\u{1F622}', '\u{1F64F}', '\u{1F60A}', '\u{1F4AF}', '\u{1F60E}', '\u{1F914}', '\u{1F44F}', '\u{1F970}', '\u{1F62D}', '\u2728', '\u{1F389}', '\u{1F494}', '\u{1F339}'];
    const emos = em.map((e, i) => {
      const t = tex(128, 128, (c, w, h) => { c.font = '96px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, w / 2, h / 2 + 6); });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(1.25); g.add(s); return s;
    });
    // bar chart: RoBERTa 55% vs SSEP 72%
    add(g, boxB(7.4, .3, 3.2), M.dark, 7.4, PAD_Y, 0);
    const b1 = add(g, boxB(2, 5.5, 2), M.bronze, 6, PAD_Y + .3, 0); S.rev.add(b1, .4, .6, 'grow');
    const b2m = std(0xd9a03f, { metalness: .85, roughness: .25, emissive: 0xff9a2a, emissiveIntensity: .45 });
    const b2 = add(g, boxB(2, 7.2, 2), b2m, 8.8, PAD_Y + .3, 0); S.rev.add(b2, .5, .72, 'grow');
    const l1 = chip('RoBERTa \u00b7 55%', { h: .7 }); l1.position.set(6, PAD_Y + 6.6, 0); g.add(l1); S.rev.add(l1, .6, .7, 'pop');
    const l2 = chip('SSEP \u00b7 72%', { h: .78, color: '#ffd27a' }); l2.position.set(8.8, PAD_Y + 8.4, 0); g.add(l2); S.rev.add(l2, .7, .8, 'pop');
    const plus = chip('+17 POINTS', { h: 1.05, family: 'Cinzel', weight: 900, color: '#1a0f06', bg: 'rgba(255,200,90,.96)', border: '#fff1c9' }); plus.position.set(7.4, PAD_Y + 10.2, 0); g.add(plus); S.rev.add(plus, .78, .9, 'pop');
    const nums = card(['1.14M tweets', '2,114 emoji labels \u00b7 Urdu'], { w: 5, px: 760, titleSize: 64, bodySize: 38 }); nums.position.set(7.4, PAD_Y + 2.2, 3.4); g.add(nums); S.rev.add(nums, .72, .86, 'pop');
    R.more.forEach(([a, b], i) => { const c = card([a, b], { w: 5.6, px: 900, titleSize: 44, bodySize: 30 }); c.position.set(-11.2, PAD_Y + 2.6 + i * 3, 1.4 - i * .8); g.add(c); S.rev.add(c, .8 + i * .05, .92 + i * .05, 'pop'); });
    return {
      update(p, t) {
        emos.forEach((s, i) => {
          const q = easeBack(seg(p, .36 + i * .02, .5 + i * .02)), a = t * .25 + i * TAU / emos.length;
          s.visible = q > 0.001; s.scale.setScalar(1.3 * Math.max(.001, q));
          s.position.set(-3 + Math.cos(a) * 7.2, PAD_Y + 6 + Math.sin(a * 2 + i) * 1.2 + Math.sin(a) * 2.2, -3 + Math.sin(a) * 4.2);
        });
      }
    };
  }

  /* ================= CONTACT ================= */
  function buildContact(S) {
    const g = S.g;
    const stripes = tex(64, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e9d9b8' : '#7a4a24'; c.fillRect(0, i * h / 8, w, h / 8); } });
    const tower = add(g, cylB(1.5, 2.3, 12.5, 32), std(0xffffff, { map: stripes, roughness: .6, metalness: .1 }), 0, PAD_Y, -6.5); S.rev.add(tower, 0, .3, 'grow');
    const gal = add(g, cylB(2.2, 2.2, .3, 32), M.dark, 0, PAD_Y + 12.5, -6.5); S.rev.add(gal, .26, .34, 'pop');
    const lan = add(g, cylB(1.15, 1.15, 1.8, 24), glow(0xffd58a), 0, PAD_Y + 12.8, -6.5); S.rev.add(lan, .3, .4, 'grow');
    const cap = add(g, new THREE.ConeGeometry(1.6, 1.5, 24), M.gold, 0, PAD_Y + 15.35, -6.5); S.rev.add(cap, .36, .44, 'pop');
    const beamTex = tex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,170,0.95)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const rot = new THREE.Group(); rot.position.set(0, PAD_Y + 13.7, -6.5); g.add(rot);
    const beams = [0, Math.PI].map(a => { const m = new THREE.Mesh(new THREE.ConeGeometry(3.4, 46, 32, 1, true), window.PFBeam(THREE, 0xffe0a8, 0)); m.geometry.translate(0, -23, 0); m.rotation.z = Math.PI / 2; const holder = new THREE.Group(); holder.rotation.y = a; holder.add(m); rot.add(holder); return m; });
    CV.contact.forEach((c, i) => {
      const x = -10.4 + i * 5.2, z = 4.2 - Math.abs(x) * .16;
      const post = add(g, cylB(.12, .14, 3.4, 8), M.gold, x, PAD_Y, z); S.rev.add(post, .3 + i * .06, .42 + i * .06, 'grow');
      const board = textPlane(5.0, 1.9, (cx, w, h) => {
        rr(cx, 4, 4, w - 8, h - 8, 22); const gr = cx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(46,28,13,.96)'); gr.addColorStop(1, 'rgba(18,10,4,.96)'); cx.fillStyle = gr; cx.fill(); cx.lineWidth = 6; cx.strokeStyle = '#d9a441'; cx.stroke();
        drawText(cx, c.k.toUpperCase(), w / 2, h * .32, { size: h * .2, family: 'Cinzel', weight: 900, color: '#ffd27a', letter: 6 });
        drawText(cx, c.v, w / 2, h * .66, { size: h * .17, family: 'JetBrains Mono', weight: 600, color: '#f6e3bd', maxW: w * .9 });
      }, 110);
      board.position.set(x, PAD_Y + 4.3, z); board.rotation.y = -x * .03; g.add(board); S.rev.add(board, .38 + i * .07, .56 + i * .07, 'pop');
    });
    const thanks = textPlane(13, 1.4, (c, w, h) => {
      rr(c, 4, 4, w - 8, h - 8, (h - 8) / 2); c.fillStyle = 'rgba(16,9,4,.9)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#d9a441'; c.stroke();
      drawText(c, 'THANK YOU FOR RIDING ALONG', w / 2, h / 2 + 2, { size: h * .42, family: 'Inter', weight: 800, color: '#f6e3bd', letter: 12, maxW: w * .9 });
    });
    thanks.position.set(0, PAD_Y + 7.2, 6.2); g.add(thanks); S.rev.add(thanks, .78, .92, 'fade', { dy: .4 });
    const NF = 4, NP = 110, fp = new Float32Array(NF * NP * 3), fv = [];
    for (let i = 0; i < NF * NP; i++) { const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1); fv.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const fw = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffc35a, size: .42, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    fw.frustumCulled = false; g.add(fw);
    const centers = [[-9, 20, -10], [8, 23, -12], [0, 27, -16], [-4, 18, -8]];
    return {
      update(p, t) {
        rot.rotation.y = t * .55; beams.forEach(m => m.material.opacity = .6 * seg(p, .35, .55));
        const on = seg(p, .7, .9); fw.visible = on > 0;
        if (fw.visible) {
          let alpha = 0;
          for (let f = 0; f < NF; f++) {
            const u = ((t + f * .65) % 2.6) / 2.6, C = centers[f], r = easeOut(u) * 7;
            for (let i = 0; i < NP; i++) { const k = (f * NP + i), v = fv[k]; fp[k * 3] = C[0] + v[0] * r; fp[k * 3 + 1] = C[1] + v[1] * r - u * u * 4; fp[k * 3 + 2] = C[2] + v[2] * r; }
            alpha = Math.max(alpha, 1 - u);
          }
          fg.attributes.position.needsUpdate = true; fw.material.opacity = on * .9;
        }
      }
    };
  }

  /* ---------- factory ---------- */
  return function build(stop, index) {
    const isProject = stop.kind === 'project';
    const r = isProject ? 11.5 : 15;
    const S = frame(stop, index, r);
    let inner, signY = 18.5, cam = { dist: 46, h: 13, look: 6.5 };
    if (stop.kind === 'intro') { inner = buildIntro(S, stop, index); signY = 20.5; cam = { dist: 44, h: 10, look: 8 }; }
    else if (stop.kind === 'edu') { inner = buildEdu(S, stop, index); cam = { dist: 44, h: 12, look: 7 }; }
    else if (stop.kind === 'exp') { inner = buildExp(S, stop, index); signY = 26; cam = { dist: 48, h: 13, look: 10 }; }
    else if (stop.kind === 'live') { inner = buildLive(S, stop, index); signY = 16.5; cam = { dist: 42, h: 11, look: 6 }; }
    else if (stop.kind === 'skills') { inner = buildSkills(S, stop, index); signY = 17.5; cam = { dist: 44, h: 13, look: 6.5 }; }
    else if (isProject) { inner = lab(S, stop, CV.projects.find(p => p.id === stop.pid), index - 5); signY = 15; cam = { dist: 38, h: 10, look: 5.5 }; }
    else if (stop.kind === 'research') { inner = buildResearch(S, stop, index); signY = 17.5; cam = { dist: 44, h: 11, look: 6.5 }; }
    else if (stop.kind === 'contact') { inner = buildContact(S, stop, index); signY = 21; cam = { dist: 46, h: 12, look: 8 }; }
    if (stop.kind !== 'intro') titleSign(S, stop, index, signY, isProject ? -6 : -8, isProject ? 15 : 18);
    if (isProject) {
      const sub = textPlane(12, .9, (c, w, h) => drawText(c, `PROJECT ${index - 4} / 6  \u00b7  ${CV.projects[index - 5].sub.toUpperCase()}`, w / 2, h / 2, { size: h * .5, family: 'JetBrains Mono', weight: 700, color: '#c9a77a', letter: 8, maxW: w * .96 }));
      sub.position.set(0, signY - 2.3, -6); S.g.add(sub); S.rev.add(sub, .3, .5, 'fade', { dy: .4 });
    }
    S.g.traverse(o => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });
    let last = -1;
    return {
      group: S.g, hit: S.hit, radius: r, cam,
      update(p, t) {
        S.base(p);
        if (p !== last || p < 1) { S.rev.apply(p); last = p; }
        if (inner && inner.update) inner.update(p, t);
      }
    };
  };
};
