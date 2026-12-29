/* The night playground: winding road, street lamps that switch on, dry field, hills, stars and moon. */
window.PFWorld = function (THREE, scene, opts) {
  const maxAniso = opts.maxAniso || 4;
  const L = opts.length;

  /* ---------- deterministic random ---------- */
  let seed = 20260101;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  /* ---------- road path (arc-length parametrised) ---------- */
  const DS = 0.5, N = Math.ceil(L / DS) + 2;
  const th0 = 0.6 * Math.sin(0.4) + 0.35 * Math.sin(1.3);
  const theta = s => 0.6 * Math.sin(s / 90 + 0.4) + 0.35 * Math.sin(s / 37 + 1.3) - th0;
  const kappa = s => 0.6 / 90 * Math.cos(s / 90 + 0.4) + 0.35 / 37 * Math.cos(s / 37 + 1.3);
  const PX = new Float32Array(N), PZ = new Float32Array(N);
  for (let i = 1; i < N; i++) {
    const t = theta((i - 0.5) * DS);
    PX[i] = PX[i - 1] + Math.cos(t) * DS;
    PZ[i] = PZ[i - 1] - Math.sin(t) * DS;
  }
  const path = {
    length: L,
    pose(s, out = {}) {
      const c = Math.max(0, Math.min(L, s)), f = c / DS, i = Math.min(N - 2, Math.floor(f)), u = f - i;
      const th = theta(c);
      out.x = PX[i] + (PX[i + 1] - PX[i]) * u;
      out.z = PZ[i] + (PZ[i + 1] - PZ[i]) * u;
      // allow positions past the ends by extrapolating straight
      if (s < 0 || s > L) { const d = s < 0 ? s : s - L; out.x += Math.cos(th) * d; out.z -= Math.sin(th) * d; }
      out.th = th; out.k = kappa(c);
      out.dx = Math.cos(th); out.dz = -Math.sin(th);      // forward
      out.lx = -Math.sin(th); out.lz = -Math.cos(th);     // left normal
      return out;
    },
    nearest(x, z) {                                       // coarse arc length nearest to a point
      let best = 1e18, bi = 0;
      for (let i = 0; i < N; i += 4) { const dx = PX[i] - x, dz = PZ[i] - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
      for (let i = Math.max(0, bi - 4); i < Math.min(N, bi + 5); i++) { const dx = PX[i] - x, dz = PZ[i] - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
      return { s: bi * DS, d: Math.sqrt(best) };
    }
  };

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }

  /* ---------- sky ---------- */
  const sky = new THREE.Group(); scene.add(sky);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x030102) }, mid: { value: new THREE.Color(0x120803) }, bot: { value: new THREE.Color(0x3a1d0b) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h < 0.0 ? bot : mix(bot, mid, smoothstep(0.0, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.7, h)); gl_FragColor = vec4(c, 1.0); }'
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyMat);
  skyMesh.renderOrder = -10; sky.add(skyMesh);
  {
    const n = 1600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, y = 0.06 + Math.pow(rnd(), 0.7) * 0.94, r = Math.sqrt(1 - y * y);
      pos[i * 3] = Math.cos(a) * r * 1400; pos[i * 3 + 1] = y * 1400; pos[i * 3 + 2] = Math.sin(a) * r * 1400;
      const b = 0.4 + rnd() * 0.6, warm = rnd();
      col[i * 3] = b; col[i * 3 + 1] = b * (0.85 + 0.15 * warm); col[i * 3 + 2] = b * (0.6 + 0.4 * warm);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true, opacity: 0.9 }));
    stars.renderOrder = -9; sky.add(stars);
    const moonTex = canvasTex(256, 256, (g2, w, h) => {
      const gr = g2.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(0.16, 'rgba(255,226,180,1)'); gr.addColorStop(0.2, 'rgba(255,200,140,0.35)');
      gr.addColorStop(0.5, 'rgba(200,120,60,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
    });
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    moon.position.set(-0.45, 0.42, -0.79).multiplyScalar(1300); moon.scale.setScalar(420); moon.renderOrder = -8; sky.add(moon);
  }

  /* ---------- ground ---------- */
  const groundTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3a2516'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * w, y = rnd() * h, r = rnd() * 2.2 + 0.3, l = rnd();
      g.fillStyle = l < 0.5 ? `rgba(20,10,4,${0.25 + rnd() * 0.3})` : `rgba(120,84,50,${0.12 + rnd() * 0.25})`;
      g.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 5;
      g.fillStyle = `rgba(${90 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},${50 + rnd() * 20 | 0},0.5)`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill();
    }
  }, true);
  const mid = path.pose(L / 2);
  groundTex.repeat.set(110, 110);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshStandardMaterial({ map: groundTex, color: 0x9a7a5c, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(mid.x, 0, mid.z); ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- road ---------- */
  const HW = 5.5;
  const roadTex = canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#231b16'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) { const v = rnd(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.2 + rnd() * 0.3})` : `rgba(140,110,90,${0.06 + rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    g.fillStyle = '#d9a441'; g.fillRect(12, 0, 7, h); g.fillRect(w - 19, 0, 7, h);
    g.fillRect(w / 2 - 4, 0, 8, h * 0.42);
  }, true);
  const roadEm = canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(12, 0, 7, h); g.fillRect(w - 19, 0, 7, h); g.fillRect(w / 2 - 4, 0, 8, h * 0.42);
  }, true);
  roadEm.colorSpace = THREE.NoColorSpace;
  {
    const step = 2, n = Math.ceil(L / step) + 1, vs = [], uvs = [], idx = [], p = {};
    for (let i = 0; i < n; i++) {
      const s = Math.min(L, i * step); path.pose(s, p);
      vs.push(p.x + p.lx * HW, 0.03, p.z + p.lz * HW, p.x - p.lx * HW, 0.03, p.z - p.lz * HW);
      uvs.push(0, s / 16, 1, s / 16);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: roadTex, emissiveMap: roadEm, emissive: 0xffb347, emissiveIntensity: 0.55, roughness: 0.82, metalness: 0.05 }));
    road.receiveShadow = true; scene.add(road);
  }

  /* ---------- reflector posts ---------- */
  {
    const pts = [], p = {};
    for (let s = 6; s < L; s += 11) for (const side of [-1, 1]) { path.pose(s, p); pts.push([p.x + p.lx * side * 6.6, p.z + p.lz * side * 6.6]); }
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.8, 0.16), new THREE.MeshStandardMaterial({ color: 0xcbb89a, roughness: 0.7 }), pts.length);
    const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), new THREE.MeshBasicMaterial({ color: 0xffa53a }), pts.length);
    const m = new THREE.Matrix4();
    pts.forEach(([x, z], i) => { m.makeTranslation(x, 0.4, z); post.setMatrixAt(i, m); m.makeTranslation(x, 0.75, z); cap.setMatrixAt(i, m); });
    scene.add(post, cap);
  }

  /* ---------- street lamps (switched on by the app) ---------- */
  const lamps = [];
  {
    const p = {};
    let side = 1;
    for (let s = 18; s < L - 4; s += 30) {
      path.pose(s, p);
      const bx = p.x + p.lx * side * 8.2, bz = p.z + p.lz * side * 8.2;
      const hx = p.x + p.lx * side * 6.1, hz = p.z + p.lz * side * 6.1;
      lamps.push({ s, side, base: new THREE.Vector3(bx, 0, bz), head: new THREE.Vector3(hx, 7.3, hz), pool: new THREE.Vector3(p.x + p.lx * side * 3.6, 0.06, p.z + p.lz * side * 3.6), ang: Math.atan2(hx - bx, hz - bz), b: 0 });
      side = -side;
    }
    const n = lamps.length;
    const metal = new THREE.MeshStandardMaterial({ color: 0x2b2018, metalness: 0.6, roughness: 0.45 });
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8), metal, n);
    const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 2.3), metal, n);
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.16, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    const poolTex = canvasTex(256, 256, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), n);
    const glowTex = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    lamps.forEach((l, i) => {
      m.makeTranslation(l.base.x, 3.8, l.base.z); poles.setMatrixAt(i, m);
      e.set(0, l.ang, 0); q.setFromEuler(e);
      v.set((l.base.x + l.head.x) / 2, 7.5, (l.base.z + l.head.z) / 2); m.compose(v, q, sc); arms.setMatrixAt(i, m);
      v.copy(l.head); m.compose(v, q, sc); heads.setMatrixAt(i, m);
      e.set(-Math.PI / 2, 0, 0); q.setFromEuler(e); m.compose(l.pool, q, sc); pools.setMatrixAt(i, m);
      v.set(l.head.x, l.head.y - 0.15, l.head.z); e.set(0, 0, 0); q.setFromEuler(e); m.compose(v, q, sc); glows.setMatrixAt(i, m);
      heads.setColorAt(i, new THREE.Color(0x221810)); pools.setColorAt(i, new THREE.Color(0)); glows.setColorAt(i, new THREE.Color(0));
    });
    poles.castShadow = true;
    scene.add(poles, arms, heads, pools, glows);
    const c = new THREE.Color(), lampCol = new THREE.Color(0xffc46b), off = new THREE.Color(0x221810);
    lamps.api = {
      set(i, b) {
        if (Math.abs(lamps[i].b - b) < 0.004) return;
        lamps[i].b = b;
        c.copy(off).lerp(lampCol, Math.min(1, b)).multiplyScalar(1 + b * 1.6); heads.setColorAt(i, c);
        c.copy(lampCol).multiplyScalar(0.5 * b); pools.setColorAt(i, c);
        c.copy(lampCol).multiplyScalar(0.55 * b); glows.setColorAt(i, c);
        this.dirty = true;
      },
      flush(cam) {
        if (cam) { // billboard the glow sprites towards the camera
          for (let i = 0; i < n; i++) {
            const l = lamps[i]; if (l.b <= 0.01) continue;
            v.set(l.head.x, l.head.y - 0.15, l.head.z); q.copy(cam.quaternion); m.compose(v, q, sc); glows.setMatrixAt(i, m);
          }
          glows.instanceMatrix.needsUpdate = true;
        }
        if (!this.dirty) return; this.dirty = false;
        heads.instanceColor.needsUpdate = pools.instanceColor.needsUpdate = glows.instanceColor.needsUpdate = true;
      }
    };
  }
  // three real point lights follow the nearest lit lamps so the truck is lit as it passes
  const lampLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffc46b, 0, 26, 1.6); scene.add(l); return l; });

  /* ---------- scenery ---------- */
  const avoid = typeof opts.avoid === 'function' ? opts.avoid(path) : (opts.avoid || []);   // [{x,z,r}] station areas
  function freeSpot(minD, maxD) {
    for (let tries = 0; tries < 30; tries++) {
      const s = rnd() * L, p = path.pose(s), side = rnd() < 0.5 ? -1 : 1, d = minD + rnd() * (maxD - minD);
      const x = p.x + p.lx * side * d + (rnd() - 0.5) * 10, z = p.z + p.lz * side * d + (rnd() - 0.5) * 10;
      if (path.nearest(x, z).d < minD) continue;
      if (avoid.some(a => (a.x - x) ** 2 + (a.z - z) ** 2 < a.r * a.r)) continue;
      return [x, z];
    }
    return null;
  }
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    // trees
    const NT = 170;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x24160c, roughness: 1 }), NT);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshStandardMaterial({ color: 0x2a2412, roughness: 1, flatShading: true }), NT);
    let k = 0;
    for (let i = 0; i < NT; i++) {
      const sp = freeSpot(26, 150); if (!sp) continue;
      const s = 0.7 + rnd() * 0.9;
      v.set(sp[0], 1.6 * s, sp[1]); sc.set(s, s, s); e.set(0, rnd() * 6, 0); q.setFromEuler(e); m.compose(v, q, sc); trunks.setMatrixAt(k, m);
      v.set(sp[0], (3.6 + rnd()) * s, sp[1]); sc.set(s * (0.9 + rnd() * 0.4), s * (1.1 + rnd() * 0.6), s * (0.9 + rnd() * 0.4)); m.compose(v, q, sc); crowns.setMatrixAt(k, m);
      k++;
    }
    trunks.count = crowns.count = k; trunks.castShadow = crowns.castShadow = true;
    scene.add(trunks, crowns);
    // rocks
    const NR = 160;
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.95, flatShading: true }), NR);
    k = 0;
    for (let i = 0; i < NR; i++) {
      const sp = freeSpot(9, 120); if (!sp) continue;
      const s = 0.3 + rnd() * rnd() * 1.6;
      v.set(sp[0], s * 0.35, sp[1]); sc.set(s * (1 + rnd()), s * (0.5 + rnd() * 0.5), s * (1 + rnd())); e.set(rnd(), rnd() * 6, rnd()); q.setFromEuler(e); m.compose(v, q, sc);
      rocks.setMatrixAt(k++, m);
    }
    rocks.count = k; rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
    // dry grass
    const NG = 1600;
    const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.28, 0.9, 4), new THREE.MeshStandardMaterial({ color: 0x6e5428, roughness: 1 }), NG);
    k = 0;
    for (let i = 0; i < NG; i++) {
      const sp = freeSpot(7.5, 70); if (!sp) continue;
      const s = 0.5 + rnd() * 0.9;
      v.set(sp[0], 0.4 * s, sp[1]); sc.set(s, s * (0.7 + rnd() * 0.8), s); e.set((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4); q.setFromEuler(e); m.compose(v, q, sc);
      grass.setMatrixAt(k++, m);
    }
    grass.count = k; scene.add(grass);
    // distant hills
    const NH = 70;
    const hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1d120a, roughness: 1, flatShading: true }), NH);
    for (let i = 0; i < NH; i++) {
      const s = (i / NH) * (L + 400) - 200, p = path.pose(s), side = i % 2 ? 1 : -1;
      const h = 30 + rnd() * 55, r = 70 + rnd() * 80;
      let d = 260 + rnd() * 220, hx = 0, hz = 0;
      for (let tries = 0; tries < 30; tries++, d += 40) {     // the road winds: keep every hill well clear of all of it
        hx = p.x + p.lx * side * d; hz = p.z + p.lz * side * d;
        if (path.nearest(hx, hz).d > r + 70 && !avoid.some(a => Math.hypot(a.x - hx, a.z - hz) < r + 60)) break;
      }
      v.set(hx, -3, hz); sc.set(r, h, r); e.set(0, rnd() * 6, 0); q.setFromEuler(e); m.compose(v, q, sc);
      hills.setMatrixAt(i, m);
    }
    scene.add(hills);
  }

  /* ---------- floating dust / fireflies ---------- */
  const motes = (() => {
    const n = 900, pos = new Float32Array(n * 3), base = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const s = rnd() * L, p = path.pose(s), side = (rnd() - 0.5) * 2, d = side * 40;
      base[i * 4] = p.x + p.lx * d; base[i * 4 + 1] = 0.5 + rnd() * 9; base[i * 4 + 2] = p.z + p.lz * d; base[i * 4 + 3] = rnd() * 100;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tex = canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: 0.45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc070, opacity: 0.7 }));
    pts.frustumCulled = false;
    scene.add(pts);
    return { n, pos, base, g };
  })();

  return {
    path, lamps, HW,
    update(t, camera, truckPos) {
      sky.position.copy(camera.position);
      for (let i = 0; i < motes.n; i++) {
        const b = i * 4, ph = motes.base[b + 3];
        motes.pos[i * 3] = motes.base[b] + Math.sin(t * 0.3 + ph) * 1.5;
        motes.pos[i * 3 + 1] = motes.base[b + 1] + Math.sin(t * 0.5 + ph * 1.7) * 0.8;
        motes.pos[i * 3 + 2] = motes.base[b + 2] + Math.cos(t * 0.27 + ph) * 1.5;
      }
      motes.g.attributes.position.needsUpdate = true;
      // nearest lit lamps get the three real lights
      const near = lamps.map((l, i) => [i, l.b > 0.05 ? (l.head.x - truckPos.x) ** 2 + (l.head.z - truckPos.z) ** 2 : 1e12]).sort((a, b) => a[1] - b[1]);
      lampLights.forEach((lt, k) => {
        const [i, d] = near[k] || [0, 1e12];
        if (d > 1e11) { lt.intensity = 0; return; }
        const l = lamps[i]; lt.position.set(l.head.x, 6.6, l.head.z); lt.intensity = 55 * l.b;
      });
      lamps.api.flush(camera);
    }
  };
};
