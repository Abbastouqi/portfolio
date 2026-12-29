/* Soft volumetric-looking light cone: bright at the apex (uv.y = 1), fades along its length and at silhouette edges. */
window.PFBeam = function (THREE, color, opacity) {
  const u = { uCol: { value: new THREE.Color(color) }, uOp: { value: opacity } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vV; varying vec3 vN; varying vec3 vView; void main(){ vV = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vV; varying vec3 vN; varying vec3 vView; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vView))), 1.8); float a = uOp * e * pow(clamp(vV, 0.0, 1.0), 1.7); gl_FragColor = vec4(uCol * a, a); }'
  });
  Object.defineProperty(m, 'opacity', { get() { return u.uOp.value; }, set(v) { if (u) u.uOp.value = v; }, configurable: true });
  return m;
};

/* Pakistani truck-art lorry.
   The model and painted textures are ported from truck.html (Claude Sonnet 5.6's answer in video 39),
   rebuilt so the front wheels steer, the lights switch, and it can drive along a road. Front faces +X. */
window.PFTruck = function (THREE, maxAniso) {
  const COL = ['#e6194b', '#ffd000', '#0aa64f', '#1463d6', '#ff6a00', '#00b5c9', '#d1149a', '#ffffff'];

  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso || 4;
    return t;
  }
  function circle(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function flower(g, x, y, r, petal, center) {
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(x, y); g.rotate(i * Math.PI / 4);
      g.fillStyle = petal; g.beginPath(); g.ellipse(r * .62, 0, r * .45, r * .22, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    circle(g, x, y, r * .32, center); circle(g, x, y, r * .14, '#c4002f');
  }
  function border(g, w, h) {
    g.lineWidth = 14; g.strokeStyle = '#c4002f'; g.strokeRect(7, 7, w - 14, h - 14);
    g.lineWidth = 8; g.strokeStyle = '#ffd000'; g.strokeRect(19, 19, w - 38, h - 38);
    const step = 30;
    for (let x = 38; x < w - 30; x += step) [[x, 34], [x, h - 34]].forEach(([a, b], j) => circle(g, a, b, 8, COL[(Math.round(x / step) + j) % 7]));
    for (let y = 64; y < h - 55; y += step) [[34, y], [w - 34, y]].forEach(([a, b]) => circle(g, a, b, 8, COL[Math.round(y / step) % 7]));
  }
  function text(g, str, x, y, size, fill, stroke = '#3a0050', maxW) {
    g.font = `900 ${size}px "Noto Nastaliq Urdu","Jameel Noori Nastaleeq",Arial,sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = stroke;
    g.strokeText(str, x, y, maxW); g.fillStyle = fill; g.fillText(str, x, y, maxW);
  }
  function latin(g, str, x, y, size, fill, stroke = '#3a0050', maxW) {
    g.font = `900 ${size}px "Cinzel","Georgia",serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = stroke;
    g.strokeText(str, x, y, maxW); g.fillStyle = fill; g.fillText(str, x, y, maxW);
  }
  function peacock(g, x, y, s, dir) {
    g.save(); g.translate(x, y); g.scale(dir * s, s);
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.62 + i * 0.075), px = Math.cos(a) * 95, py = Math.sin(a) * -95;
      g.strokeStyle = '#0aa64f'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 20); g.lineTo(px, py); g.stroke();
      circle(g, px, py, 17, '#0aa64f'); circle(g, px, py, 11, '#ffd000'); circle(g, px, py, 6, '#1463d6');
    }
    g.fillStyle = '#1463d6'; g.beginPath(); g.ellipse(5, 25, 30, 22, 0, 0, 7); g.fill();
    g.strokeStyle = '#1463d6'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(20, 20); g.quadraticCurveTo(50, -5, 34, -35); g.stroke();
    circle(g, 36, -38, 12, '#1463d6'); circle(g, 40, -40, 3, '#fff');
    g.fillStyle = '#ff6a00'; g.beginPath(); g.moveTo(46, -42); g.lineTo(64, -36); g.lineTo(45, -32); g.fill();
    g.restore();
  }
  function scenery(g, x, y, w, h) {
    g.save(); g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, 7); g.clip();
    g.fillStyle = '#69c8ff'; g.fillRect(x - w / 2, y - h / 2, w, h);
    circle(g, x + w * .22, y - h * .2, h * .11, '#ffd000');
    [[-.3, '#566a9e'], [0, '#3d4f86'], [.28, '#6778ad']].forEach(([o, c]) => {
      const mx = x + o * w;
      g.fillStyle = c; g.beginPath(); g.moveTo(mx - w * .28, y + h * .25); g.lineTo(mx, y - h * .3); g.lineTo(mx + w * .28, y + h * .25); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(mx - w * .08, y - h * .14); g.lineTo(mx, y - h * .3); g.lineTo(mx + w * .08, y - h * .14); g.fill();
    });
    g.fillStyle = '#0aa64f'; g.fillRect(x - w / 2, y + h * .2, w, h);
    g.fillStyle = '#1e9bd8'; g.beginPath(); g.ellipse(x, y + h * .36, w * .3, h * .08, 0, 0, 7); g.fill();
    g.restore();
    g.lineWidth = 12; g.strokeStyle = '#ffd000'; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, 7); g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#c4002f'; g.beginPath(); g.ellipse(x, y, w / 2 + 9, h / 2 + 9, 0, 0, 7); g.stroke();
  }

  const sideTex = canvasTex(1280, 512, (g, w, h) => {
    g.fillStyle = '#10307a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const x = 50 + i * 118;
      g.fillStyle = COL[i % 7]; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 59, 120); g.lineTo(x + 118, 70); g.fill();
      g.beginPath(); g.moveTo(x, h - 70); g.lineTo(x + 59, h - 120); g.lineTo(x + 118, h - 70); g.fill();
    }
    scenery(g, w / 2, h / 2, 430, 270);
    peacock(g, 300, 270, 1, 1); peacock(g, w - 300, 270, 1, -1);
    [[105, 165], [105, 345], [w - 105, 165], [w - 105, 345]].forEach(([x, y], i) => flower(g, x, y, 58, COL[[0, 4, 6, 1][i]], '#fff'));
    border(g, w, h);
  });
  const backTex = canvasTex(640, 512, (g, w, h) => {
    g.fillStyle = '#c4002f'; g.fillRect(0, 0, w, h);
    scenery(g, w / 2, 220, 420, 220);
    latin(g, 'HORN PLEASE', w / 2, 75, 54, '#ffd000');
    text(g, 'پھر ملیں گے', w / 2, 385, 54, '#fff');
    text(g, 'ماں کی دعا', w / 2, 450, 38, '#00e5ff');
    flower(g, 85, 440, 45, '#ffd000', '#fff'); flower(g, w - 85, 440, 45, '#ffd000', '#fff');
    border(g, w, h);
  });
  const crownTex = canvasTex(768, 384, (g, w, h) => {
    g.fillStyle = '#0b6e3b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) flower(g, 64 + i * 80, 330, 34, COL[i % 7], '#fff');
    peacock(g, 150, 190, .85, 1); peacock(g, w - 150, 190, .85, -1);
    text(g, 'ماشاءاللہ', w / 2, 120, 80, '#ffd000', '#c4002f', 300);
    latin(g, 'PORTFOLIO', w / 2, 235, 50, '#fff', '#c4002f', 280);
    border(g, w, h);
  });
  const cabSideTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e6194b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd000'; g.fillRect(0, 285, w, 70);
    for (let i = 0; i < 9; i++) circle(g, 30 + i * 57, 320, 22, COL[2 + i % 4]);
    flower(g, w / 2, 430, 62, '#00b5c9', '#fff');
    flower(g, 95, 430, 40, '#ffd000', '#fff'); flower(g, w - 95, 430, 40, '#ffd000', '#fff');
    text(g, 'شیرِ پاکستان', w / 2, 245, 52, '#fff');
    border(g, w, h);
  });
  const bumperTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#ffd000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = i % 2 ? '#c4002f' : '#0aa64f';
      g.beginPath(); g.moveTo(i * 56, 0); g.lineTo(i * 56 + 28, 38); g.lineTo(i * 56 + 56, 0); g.fill();
      g.beginPath(); g.moveTo(i * 56, h); g.lineTo(i * 56 + 28, h - 38); g.lineTo(i * 56 + 56, h); g.fill();
    }
    text(g, 'دعاؤں میں یاد رکھنا', w / 2, h / 2, 46, '#fff', '#10307a');
  });

  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .15, ...o });
  const chrome = mat(0xe8e8ee, { metalness: .85, roughness: .22 });
  const gold = mat(0xffc21a, { metalness: .7, roughness: .3 });
  const black = mat(0x141416, { roughness: .9 });
  const glass = mat(0x274a66, { metalness: .6, roughness: .1 });
  const painted = t => new THREE.MeshStandardMaterial({ map: t, roughness: .45, metalness: .1 });
  function add(geo, m, x, y, z, parent) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);

  const truck = new THREE.Group();
  const body = new THREE.Group();
  truck.add(body);
  const red = mat(0xc4002f), green = mat(0x0aa64f), blue = mat(0x1463d6), yellow = mat(0xffd000);

  box(10.4, .35, 1.8, black, 0, 1.15, 0, body);
  box(6.6, 3, 3.2, [red, painted(backTex), green, black, painted(sideTex), painted(sideTex)], -1.9, 2.85, 0, body);
  for (const z of [-1.62, 1.62]) {
    box(6.75, .14, .1, gold, -1.9, 4.35, z, body);
    box(6.75, .14, .1, chrome, -1.9, 1.38, z, body);
    for (const x of [-5.2, 1.4]) box(.14, 3, .1, gold, x, 2.85, z, body);
  }
  for (const z of [-1.55, 1.55]) {
    box(6.6, .08, .08, chrome, -1.9, 4.95, z, body);
    for (let x = -5.2; x <= 1.4; x += .825) box(.08, .6, .08, chrome, x, 4.65, z, body);
  }
  const cabSide = painted(cabSideTex);
  box(2.6, 1.55, 3.1, [red, red, yellow, black, cabSide, cabSide], 2.95, 2.1, 0, body);
  box(2.3, 1.3, 3.0, blue, 2.8, 3.52, 0, body);
  box(2.6, .22, 3.25, yellow, 2.95, 4.27, 0, body);
  for (const z of [-.72, .72]) {
    box(.06, .9, 1.3, glass, 3.97, 3.52, z, body);
    box(.08, .2, 1.3, mat(0xd1149a), 4.0, 3.9, z, body);
  }
  box(.1, 1.0, .1, chrome, 4.0, 3.52, 0, body);
  // warm cab interior glow so the windows read at night
  const cabGlow = mat(0x221100, { emissive: 0xffa040, emissiveIntensity: 0 });
  box(2.0, .8, 2.8, cabGlow, 2.85, 3.45, 0, body).castShadow = false;
  for (const z of [-1.52, 1.52]) {
    box(1.4, .85, .06, glass, 2.95, 3.52, z, body);
    box(1.55, .07, .09, gold, 2.95, 3.99, z, body);
    box(1.55, .07, .09, gold, 2.95, 3.05, z, body);
  }
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-1.75, 0); crownShape.lineTo(1.75, 0); crownShape.lineTo(1.75, .9);
  crownShape.quadraticCurveTo(1.3, 1.5, .8, 1.35);
  crownShape.quadraticCurveTo(0, 2.45, -.8, 1.35);
  crownShape.quadraticCurveTo(-1.3, 1.5, -1.75, .9);
  crownShape.closePath();
  const crown = new THREE.Group();
  crown.position.set(3.75, 4.35, 0); crown.rotation.z = -0.1; body.add(crown);
  const slab = add(new THREE.ExtrudeGeometry(crownShape, { depth: .35, bevelEnabled: false }), red, -.35, 0, 0, crown);
  slab.rotation.y = Math.PI / 2;
  const fGeo = new THREE.ShapeGeometry(crownShape, 24);
  const pos = fGeo.attributes.position, uv = fGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 1.75) / 3.5, pos.getY(i) / 1.9);
  const face = add(fGeo, painted(crownTex), .02, 0, 0, crown);
  face.rotation.y = Math.PI / 2;
  add(new THREE.SphereGeometry(.17, 16, 12), gold, -.17, 2.1, 0, crown);

  box(.12, 1.2, 1.7, black, 4.28, 2.05, 0, body);
  for (let i = -3; i <= 3; i++) box(.08, 1.15, .07, chrome, 4.37, 2.05, i * .23, body);
  box(.14, .14, 1.85, gold, 4.36, 2.7, 0, body);
  add(new THREE.TorusGeometry(.24, .06, 10, 24), gold, 4.45, 2.2, 0, body).rotation.y = Math.PI / 2;
  box(.45, .55, 3.55, [painted(bumperTex), chrome, chrome, chrome, chrome, chrome], 4.5, 1.05, 0, body);

  // headlights + real spot lights + a soft visible beam
  const lamps = [], lampMats = [], beams = [];
  const beamTex = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    // canvas top = cone apex (at the lamp): bright there, fading out towards the wide end
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.45, 'rgba(255,225,160,0.35)'); gr.addColorStop(1, 'rgba(255,230,170,0.0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  for (const z of [-1.2, 1.2]) {
    add(new THREE.TorusGeometry(.27, .06, 10, 24), chrome, 4.3, 1.95, z, body).rotation.y = Math.PI / 2;
    const lm = mat(0xfff6c0, { emissive: 0xffe680, emissiveIntensity: .2 });
    lampMats.push(lm);
    const l = add(new THREE.SphereGeometry(.24, 20, 14), lm, 4.26, 1.95, z, body);
    l.scale.x = .55;
    const spot = new THREE.SpotLight(0xffe2a8, 0, 70, .42, .55, 1.1);
    spot.position.set(4.5, 1.95, z);
    spot.target.position.set(20, 0, z * 1.6);
    body.add(spot, spot.target);
    lamps.push(spot);
    const bm = window.PFBeam(THREE, 0xffe2a8, 0);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 24, 1, true), bm);
    beam.rotation.z = Math.PI / 2;            // apex points to -x, base to +x
    beam.position.set(4.5 + 8, 1.4, z * 1.15);
    beam.castShadow = beam.receiveShadow = false;
    body.add(beam); beams.push(bm);
  }
  const blink = [];
  function bulb(x, y, z, i, r = .085) {
    const c = new THREE.Color(COL[i % 7]);
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
    add(new THREE.SphereGeometry(r, 10, 8), m, x, y, z, body).castShadow = false;
    blink.push({ m, i });
  }
  for (let i = 0; i < 13; i++) bulb(4.3, 4.27, -1.5 + i * .25, i);
  for (let i = 0; i < 22; i++) for (const z of [-1.66, 1.66]) bulb(-5.05 + i * .3, 4.5, z, i, .07);
  for (let i = 0; i < 9; i++) bulb(-5.26, 4.45, -1.4 + i * .35, i);
  const brakeMat = mat(0x550006, { emissive: 0xff0010, emissiveIntensity: .5 });
  for (const z of [-1.3, 1.3]) box(.1, .25, .45, brakeMat, -5.25, 1.55, z, body);
  const brakeLight = new THREE.PointLight(0xff1020, 0, 9, 2);
  brakeLight.position.set(-6, 1.6, 0); body.add(brakeLight);

  const danglers = [];
  function dangler(x, y, z, i, len) {
    const g = new THREE.Group(); g.position.set(x, y, z); body.add(g);
    add(new THREE.CylinderGeometry(.012, .012, len, 5), chrome, 0, -len / 2, 0, g);
    add(new THREE.ConeGeometry(.08, .16, 8), i % 3 ? chrome : gold, 0, -len - .05, 0, g);
    danglers.push({ g, i });
  }
  for (let i = 0; i < 22; i++) dangler(4.62, .8, -1.65 + i * .157, i, .22 + .1 * Math.abs(Math.sin(i * .9)));
  for (let i = 0; i < 20; i++) for (const z of [-1.64, 1.64]) dangler(-5 + i * .33, 1.35, z, i, .25);

  for (const z of [-1, 1]) {
    box(.08, .08, .55, chrome, 3.9, 3.3, z * 1.78, body);
    box(.14, .65, .35, red, 3.9, 3.3, z * 2.1, body);
    box(.04, .55, .27, glass, 3.81, 3.3, z * 2.1, body);
    const horn = add(new THREE.ConeGeometry(.2, .75, 16, 1, true), mat(0xffc21a, { metalness: .7, roughness: .3, side: THREE.DoubleSide }), 3.3, 4.55, z * 1.05, body);
    horn.rotation.z = Math.PI / 2;
  }
  add(new THREE.CylinderGeometry(.13, .13, 3, 12), chrome, 1.52, 2.8, -1.4, body);
  const flags = [];
  for (const z of [-1.55, 1.55]) {
    add(new THREE.CylinderGeometry(.025, .025, 1.5, 8), chrome, 1.55, 4.95, z, body);
    const ft = canvasTex(192, 128, (g, w, h) => {
      g.fillStyle = '#01411c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(0, 0, 48, h);
      circle(g, 120, 64, 36, '#fff'); circle(g, 132, 54, 32, '#01411c');
      g.save(); g.translate(140, 44); g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.fill(); g.restore();
    });
    const geo = new THREE.PlaneGeometry(.95, .62, 12, 1);
    geo.translate(-.475, 0, 0);
    add(geo, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide }), 1.55, 5.38, z, body);
    flags.push({ geo, base: geo.attributes.position.array.slice() });
  }

  // wheels: steer group -> spin group -> meshes
  const spins = [], steers = [];
  const tyreGeo = new THREE.CylinderGeometry(.82, .82, .55, 32);
  function wheel(x, z, front) {
    const s = new THREE.Group(); s.position.set(x, .82, z); truck.add(s);
    const g = new THREE.Group(); s.add(g);
    const side = Math.sign(z);
    add(tyreGeo, black, 0, 0, 0, g).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(.48, .48, .06, 24), red, 0, 0, side * .29, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      add(new THREE.SphereGeometry(.085, 10, 8), i % 2 ? yellow : green, Math.cos(a) * .32, Math.sin(a) * .32, side * .33, g);
    }
    add(new THREE.SphereGeometry(.16, 16, 10), chrome, 0, 0, side * .33, g);
    spins.push(g);
    if (front) steers.push(s);
    const guard = add(new THREE.TorusGeometry(.98, .09, 8, 24, Math.PI), yellow, x, .82, z, body);
    guard.scale.z = 3;
  }
  for (const x of [3.2, -2.4, -4.2]) for (const z of [-1.55, 1.55]) wheel(x, z, x > 0);

  // dust behind the rear wheels (truck-local)
  const puffs = [];
  for (let i = 0; i < 26; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a6a48, transparent: true, depthWrite: false, opacity: 0 }));
    p.userData = { t: i / 26, z: (i % 2 ? 1 : -1) * (1.4 + (i * 0.37 % 0.5)) };
    truck.add(p); puffs.push(p);
  }

  truck.traverse(o => { if (o.isMesh) o.frustumCulled = true; });

  return {
    group: truck,
    length: 10.4,
    /* s: {t, dist, speed (u/s), steer (rad), brake 0..1, lights 0..1, accel} */
    update(s) {
      const sp = Math.min(1, Math.abs(s.speed) / 16);
      spins.forEach(w => w.rotation.z = -s.dist / .82);
      steers.forEach(w => w.rotation.y = s.steer);
      body.position.y = (Math.sin(s.t * 11) * .025 + Math.sin(s.t * 5.3) * .02) * (0.25 + sp) + (s.idle ? Math.sin(s.t * 38) * .006 : 0);
      body.rotation.x = Math.sin(s.t * 3.1) * .006 * sp + (s.roll || 0);
      body.rotation.z = -(s.accel || 0) * 0.004;
      danglers.forEach(({ g, i }) => {
        g.rotation.z = -.3 * sp + (s.accel || 0) * .02 + Math.sin(s.t * 7 + i * .7) * .18 * (.3 + sp);
        g.rotation.x = Math.sin(s.t * 4 + i) * .1 + (s.roll || 0) * 4;
      });
      const step = Math.floor(s.t * 4);
      blink.forEach(({ m, i }) => m.emissiveIntensity = (i + step) % 3 === 0 ? 2.2 * s.lights + .3 : .25);
      for (const { geo, base } of flags) {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 7 + s.t * 12) * .12 * -x * (.25 + sp)); }
        p.needsUpdate = true;
      }
      const L = s.lights;
      lamps.forEach(l => l.intensity = 160 * L);
      lampMats.forEach(m => m.emissiveIntensity = .2 + 3.2 * L);
      beams.forEach(m => m.opacity = .5 * L);
      cabGlow.emissiveIntensity = .9 * L;
      brakeMat.emissiveIntensity = .4 + 1.0 * L + 4 * s.brake;
      brakeLight.intensity = 6 * s.brake + 1.2 * L;
      puffs.forEach(p => {
        const u = (p.userData.t + s.t * .9) % 1;
        p.position.set(-5.2 - u * 6, .3 + u * 1.1, p.userData.z * (1 + u * .4));
        p.scale.setScalar(.4 + u * 2);
        p.material.opacity = (1 - u) * .22 * sp;
      });
    }
  };
};
