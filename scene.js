/* =====================================================================
   อาคารโรงผลิตกระสุน  (แบบเลขที่ 12058/64 – สำนักงานตำรวจแห่งชาติ)
   โมเดล 3 มิติสร้างจากแบบ: ผังพื้น (แผ่น 5), รูปด้าน (7-8), รูปตัด (9-11),
   แปลนครุภัณฑ์ (17), รายการครุภัณฑ์ (18-25)
   พิกัด: x = ทิศตะวันออก (C1→C5), z = ทิศใต้ (ก→ง), y = สูง, ดินเดิม y=0, พื้นอาคาร y=+1.00
   ===================================================================== */
const Q = new URLSearchParams(location.hash.slice(1));
const FL = 1.0, FY = 1.05, H = 3.5;       // ระดับพื้น, ผิวพื้นห้อง, ความสูงผนัง (ถึง +4.50)
const RIDGE = 6.12, EAVE_TOP = 4.7, RIDGE_Z = 9.5, BW = 30.8, BD = 19.0, OVH = 0.65;
const SLIDE_Z = 17.9;                      // กึ่งกลางประตูบานเลื่อน ป11 (ห้องทดสอบกระสุน → ตู้ยิง 25 หลา)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe3f3);
const stat = new THREE.Group(), env = new THREE.Group(), roofG = new THREE.Group(),
      furn = new THREE.Group(), labelsG = new THREE.Group(), lightsG = new THREE.Group();
env.position.y = FL;
[stat, env, roofG, furn, labelsG, lightsG].forEach(g => scene.add(g));

/* ---------- materials ---------- */
const _mc = {};
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!_mc[k]) _mc[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o));
  return _mc[k];
}
const mWall = M(0xeeeae0), mWallIn = M(0xf5f3ee), mConc = M(0xbdbab2), mConcD = M(0x9d9a93),
      mCol = M(0xdedbd2), mFasc = M(0xf6f6f2), mGut = M(0x555b60),
      mGlass = new THREE.MeshStandardMaterial({ color: 0x8fc4de, transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.2, depthWrite: false }),
      mAlu = M(0xc4c9ce, { metalness: 0.5, roughness: 0.4 }), mAluD = M(0x4c5258, { metalness: 0.5, roughness: 0.45 }),
      mDoorSteel = M(0x8f979e, { metalness: 0.3, roughness: 0.6 }), mDoorWood = M(0xa9794d),
      mACP = M(0xd3d7db, { metalness: 0.1, roughness: 0.5 }), mACPseam = M(0x7f868d),
      mSteelGray = M(0xc7cacc, { metalness: 0.25, roughness: 0.55 }), mSteelDark = M(0x4a525a, { metalness: 0.45, roughness: 0.5 });

/* แผงอลูมิเนียมคอมโพสิตสีแดง (ตามภาพถ่ายหน้าอาคารจริง) + แผ่นเหล็ก/ทรายของตู้ยิง */
const mRed = new THREE.MeshStandardMaterial({ color: 0xb7101a, roughness: 0.3, metalness: 0.2 }),
      mRedSeam = M(0xf2c9c4, { roughness: 0.6 }),
      mPlate = M(0xb4bbc2, { metalness: 0.2, roughness: 0.5 }),
      mSand = M(0xd9c08a, { roughness: 1 }),
      mLamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 1.1 });

/* ท้องฟ้าไล่สี + สภาพแวดล้อมสำหรับสะท้อนบนผิวมัน (เฉพาะวัสดุที่กำหนด ไม่กระทบแสงส่วนอื่น) */
{
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6fa8de'); gr.addColorStop(0.55, '#b9d8f0'); gr.addColorStop(1, '#e9f2f8');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  scene.background = new THREE.CanvasTexture(c);
  const e = document.createElement('canvas'); e.width = 256; e.height = 128; const h = e.getContext('2d');
  const eg = h.createLinearGradient(0, 0, 0, 128);
  eg.addColorStop(0, '#8fbbe8'); eg.addColorStop(0.5, '#e6f0f8'); eg.addColorStop(0.52, '#8a8f86'); eg.addColorStop(1, '#6b7060');
  h.fillStyle = eg; h.fillRect(0, 0, 256, 128);
  h.fillStyle = 'rgba(255,255,255,.85)'; [[60, 28, 40], [150, 20, 55], [210, 34, 35]].forEach(p => { h.beginPath(); h.ellipse(p[0], p[1], p[2], 9, 0, 0, 7); h.fill(); });
  window.__envSrc = new THREE.CanvasTexture(e); window.__envSrc.mapping = THREE.EquirectangularReflectionMapping;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}
/* หลังคาเมทัลชีท (สันลอน) */
const roofTex = canvasTex(64, 8, (g, w, h) => {
  g.fillStyle = '#5f7686'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) { g.fillStyle = '#4a6070'; g.fillRect(i * 32, 0, 5, h); g.fillStyle = '#7a909f'; g.fillRect(i * 32 + 5, 0, 3, h); }
}, [32.1 / 0.38 / 2, 1]);
const mRoofTop = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.55, metalness: 0.25 });
const mSoffit = M(0xe8e6e0);
const mRoofSide = M(0xf0f0ec);
const mGableE = new THREE.MeshStandardMaterial({
  map: canvasTex(64, 8, (g, w, h) => { g.fillStyle = '#e8e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9b7b0'; for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 2, h); }, [19 / 0.3 / 4, 1]),
  roughness: 0.6, metalness: 0.2 });

function floorMat(color, pat, w, d) {
  const t = canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = color; g.fillRect(0, 0, W, Hh);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
    if (pat === 'wood') {
      for (let i = 0; i < 8; i++) { const y = i * 32; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        const off = (i % 3) * 70 + 20; g.beginPath(); g.moveTo(off, y); g.lineTo(off, y + 32); g.stroke(); g.beginPath(); g.moveTo(off + 128, y); g.lineTo(off + 128, y + 32); g.stroke(); }
    } else if (pat === 'tile') {
      for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, Hh); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(W, i * 128); g.stroke(); }
    } else if (pat === 'tile2') {
      g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, Hh); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); }
    } else if (pat === 'conc') {
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(0, 0, W, Hh);
    }
  }, [Math.max(1, w / 1.2), Math.max(1, d / 1.2)]);
  return new THREE.MeshStandardMaterial({ map: t, roughness: pat === 'tile' || pat === 'tile2' ? 0.35 : 0.8, metalness: 0 });
}

/* ---------- geometry helpers ---------- */
function B(x0, y0, z0, x1, y1, z1, mat, parent = stat, shadow = true) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  if (w < 1e-5 || h < 1e-5 || d < 1e-5) return null;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; } else m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(r, h, x, y, z, mat, parent, seg = 20, sx = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.set(x, y + h / 2, z); m.scale.set(sx, 1, sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

/* ---------- walls with openings ---------- */
function Bw(horiz, c0, a0, a1, y0, y1, d0, d1, mat, shadow = true) {
  // y0,y1 = ระดับเทียบพื้น (env local)
  if (y0 < 0) {  // ส่วนใต้พื้น -> static (ไม่ถูกย่อเมื่อตัดผนัง)
    const yb = Math.min(y1, 0);
    horiz ? B(a0, y0 + FL, c0 + d0, a1, yb + FL, c0 + d1, mat, stat, shadow) : B(c0 + d0, y0 + FL, a0, c0 + d1, yb + FL, a1, mat, stat, shadow);
    y0 = 0; if (y1 <= 0) return;
  }
  horiz ? B(a0, y0, c0 + d0, a1, y1, c0 + d1, mat, env, shadow) : B(c0 + d0, y0, a0, c0 + d1, y1, a1, mat, env, shadow);
}
function glazing(horiz, c0, s, e, y0, y1, o) {
  const nx = o.nx || 1, ny = o.ny || 1, ft = o.ft || 0.05, fm = o.fm || mAlu, dp = o.dp || 0.045;
  Bw(horiz, c0, s, e, y0, y1, -0.012, 0.012, mGlass, false);
  Bw(horiz, c0, s, e, y0, y0 + ft, -dp, dp, fm); Bw(horiz, c0, s, e, y1 - ft, y1, -dp, dp, fm);
  Bw(horiz, c0, s, s + ft, y0, y1, -dp, dp, fm); Bw(horiz, c0, e - ft, e, y0, y1, -dp, dp, fm);
  for (let i = 1; i < nx; i++) { const a = s + (e - s) * i / nx; Bw(horiz, c0, a - ft / 2, a + ft / 2, y0, y1, -dp, dp, fm); }
  const ys = o.ys || Array.from({ length: ny - 1 }, (_, j) => y0 + (y1 - y0) * (j + 1) / ny);
  ys.forEach(y => Bw(horiz, c0, s, e, y - ft / 2, y + ft / 2, -dp, dp, fm));
}
function fillOpening(horiz, c0, o, s, e, y0, y1) {
  if (o.k === 'win') glazing(horiz, c0, s, e, y0, y1, o);
  else if (o.k === 'gdoor') glazing(horiz, c0, s, e, y0, y1, Object.assign({ ft: 0.07, dp: 0.06 }, o));
  else if (o.k === 'door') {
    const n = o.dbl ? 2 : 1, lw = (e - s) / n, mat = o.dm || mDoorSteel;
    for (let i = 0; i < n; i++) {
      Bw(horiz, c0, s + i * lw + 0.012, s + (i + 1) * lw - 0.012, y0, y1 - 0.02, -0.03, 0.03, mat);
      const hx = i === 0 && n === 2 ? s + lw - 0.12 : (n === 2 ? s + lw + 0.12 : e - 0.12);
      Bw(horiz, c0, hx - 0.02, hx + 0.02, 1.0, 1.1, -0.06, 0.06, mAluD);
    }
    Bw(horiz, c0, s - 0.04, s, y0, y1, -0.1, 0.1, mAluD); Bw(horiz, c0, e, e + 0.04, y0, y1, -0.1, 0.1, mAluD);
    Bw(horiz, c0, s - 0.04, e + 0.04, y1 - 0.02, y1 + 0.03, -0.1, 0.1, mAluD);
  } else if (o.k === 'louver') {
    const n = Math.floor((y1 - y0) / 0.13);
    Bw(horiz, c0, s, e, y0, y1, -0.01, 0.01, mAluD, false);
    for (let i = 0; i < n; i++) { const y = y0 + 0.04 + i * (y1 - y0 - 0.06) / n; Bw(horiz, c0, s + 0.03, e - 0.03, y, y + 0.07, -0.075, 0.075, o.lm || mACP); }
    Bw(horiz, c0, s, s + 0.04, y0, y1, -0.09, 0.09, mAluD); Bw(horiz, c0, e - 0.04, e, y0, y1, -0.09, 0.09, mAluD);
  }
}
function wall(x1, z1, x2, z2, t, mat, ops = [], opt = {}) {
  const horiz = Math.abs(z2 - z1) < 1e-6;
  const a = horiz ? Math.min(x1, x2) : Math.min(z1, z2), b = horiz ? Math.max(x1, x2) : Math.max(z1, z2);
  const c0 = horiz ? z1 : x1, yb = opt.y0 !== undefined ? opt.y0 : 0, h = opt.h || H;
  const seg = (s, e, ya, yz, m) => { if (e - s > 1e-4 && yz - ya > 1e-4) Bw(horiz, c0, s, e, ya, yz, -t / 2, t / 2, m); };
  ops = ops.slice().sort((p, q) => p.c - q.c);
  let cur = a;
  for (const o of ops) {
    const s = o.c - o.w / 2, e = o.c + o.w / 2;
    seg(cur, s, yb, h, mat); seg(s, e, yb, o.y0, mat); seg(s, e, o.y1, h, mat);
    fillOpening(horiz, c0, o, s, e, o.y0, o.y1); cur = e;
  }
  seg(cur, b, yb, h, mat);
}

/* ===================================================================
   สิ่งแวดล้อม / ที่ตั้ง
   =================================================================== */
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M(0x6f9457, { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  // ลานคอนกรีต (ผังบริเวณ)
  B(-10, -0.06, -7.4, 37.4, 0.012, 26, M(0xaeaca6), stat, false);
  // ถนน คสล. ด้านใต้
  B(-10, -0.06, 20.5, 37.4, 0.02, 26, M(0x93928d), stat, false);
  // ฟุตบาทรอบอาคาร (ปูตัวหนอน)
  const pv = M(0xa8998a), r = (x0, z0, x1, z1) => B(x0, 0, z0, x1, 0.05, z1, pv, stat, false);
  r(-1.8, -1.8, 32.6, -0.65); r(-1.8, 19.65, 32.6, 20.8); r(31.45, -0.65, 32.6, 19.65); r(-1.8, -0.65, -0.65, 19.65);
  // คันดิน สูง 2.50 ม.
  function berm(len, x, z, dir) {
    const bw = 5.2, tw = 0.8, h = 2.5, sh = new THREE.Shape();
    sh.moveTo(-bw / 2, 0); sh.lineTo(bw / 2, 0); sh.lineTo(tw / 2, h); sh.lineTo(-tw / 2, h); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }), M(0x6f9a4f, { roughness: 1 }));
    m.position.set(x, 0, z); m.rotation.y = dir; m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }
  berm(26.5, 13.7, -10.2, Math.PI / 2); berm(22, 39.6, -10.2, 0);
  // เสาไฟ LED ล้อมอาคาร
  const pole = (x, z) => { cyl(0.05, 3.2, x, 0, z, mSteelDark, stat, 8); B(x - 0.25, 3.2, z - 0.1, x + 0.1, 3.28, z + 0.1, mSteelDark); B(x - 0.25, 3.17, z - 0.08, x - 0.05, 3.2, z + 0.08, M(0xfff6c8, { emissive: 0xfff2b0, emissiveIntensity: 0.6 }), stat, false); };
  [[-6, -4], [8, -4], [22, -4], [34, -4], [34, 10], [34, 22], [20, 22], [6, 22], [-6, 9]].forEach(p => pole(p[0], p[1]));
}

/* ===================================================================
   โครงสร้าง: ฐาน/พื้น, เสา, ทางลาด, บันได
   =================================================================== */
{
  const mPl = M(0xcfcdc6);
  B(2.85, 0, 0, BW, FL, BD, mPl); B(0, 0, 7, 2.85, FL, 12.2, mPl); B(1.3, 0, 12.2, 2.85, FL, 14.1, mPl); B(0, 0, 14.1, 2.85, FL, BD, mPl);
  // บัวปูนรอบพื้นอาคาร สูง 20 ซม.
  const bd = M(0xf3f2ee), bt = 0.06;
  B(2.85 - bt, FL - 0.2, -bt, BW + bt, FL, 0, bd); B(BW, FL - 0.2, -bt, BW + bt, FL, BD + bt, bd); B(-bt, FL - 0.2, BD, BW + bt, FL, BD + bt, bd);
  B(-bt, FL - 0.2, 7, 0, FL, BD + bt, bd);
  // พื้นห้อง (ผิว +1.05)
  const rooms = [
    // [x0,z0,x1,z1,color,pattern,label,fontScale]
    [2.95, 0, 10.7, 7, '#c9a678', 'wood', 'สำนักงาน'],
    [10.7, 0, 14.85, 7, '#9aa4ad', 'tile', 'ห้องประชุม'],
    [14.85, 0, 18.9, 7, '#8b9096', 'tile', 'ห้องเก็บกระสุน\nขนาด .38 นิ้ว'],
    [18.9, 0, 22.85, 7, '#8b9096', 'tile', 'ห้องเก็บกระสุน\nขนาด 9 มม.'],
    [22.85, 0, 26.9, 7, '#8b9096', 'tile', 'ห้องเก็บกล่อง\nบรรจุกระสุน'],
    [26.9, 0, 30.8, 3.6, '#8b9096', 'tile', 'ห้องเก็บดินปืน\n(ชั่วคราว)'],
    [26.9, 3.6, 30.8, 7, '#8b9096', 'tile', 'ห้องเตรียมดิน'],
    [8, 7, 14.9, 12, '#d9d4c9', 'tile', 'โถง'],
    [14.9, 7, 30.8, 12, '#cdc8be', 'tile', 'โถง (ทางเดินกลาง)'],
    [0, 7, 8, 12.2, '#b49b7a', 'wood', 'ลานพักหน้าอาคาร'],
    [1.3, 12.2, 8, 14.1, '#b49b7a', 'wood', ''],
    [8, 12, 11.5, 16.7, '#cfe2e8', 'tile2', 'สุขาหญิง'],
    [11.5, 12, 14.9, 16.7, '#cfe2e8', 'tile2', 'สุขาชาย'],
    [5.4, 14.1, 8, 16.7, '#9a9a96', 'tile', 'ห้องงานระบบ'],
    [0.1, 14.1, 5.4, 19, '#cdbba0', 'wood', 'ห้องทดสอบกระสุน'],
    [14.9, 12, 19, 16.7, '#8b9096', 'tile', 'ห้องเก็บเครื่องมือ'],
    [19, 12, 22.9, 16.7, '#8b9096', 'tile', 'ห้องเก็บหัวกระสุน/\nปลอกกระสุน'],
    [22.9, 12, 30.8, 16.7, '#86a38d', 'tile', 'ห้องผลิตกระสุน/ตรวจสอบคุณภาพ'],
    [5.4, 16.7, 30.8, 19, '#aaa69f', 'conc', ''],
  ];
  window.ROOMS = rooms;   // ใช้สำหรับคลิกดูข้อมูลห้อง
  rooms.forEach(r => { B(r[0], FL, r[1], r[2], FY, r[3], floorMat(r[4], r[5], r[2] - r[0], r[3] - r[1]), stat, false); });
  // ทางลาด ขนาดกว้าง 2.85 ม. ยาว 7.0 ม.
  {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(7, 0); sh.lineTo(7, FL); sh.closePath();
    const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.85, bevelEnabled: false }), M(0xc3c0b8));
    ramp.rotation.y = -Math.PI / 2; ramp.position.set(2.85, 0, 0); ramp.castShadow = ramp.receiveShadow = true; stat.add(ramp);
    // (rotation.y=-90° : local x→ world z, local z→ world -x)
    const th = Math.atan2(FL, 7), L = Math.hypot(7, FL);
    // ราวกันตกสูง 0.90 ม. ขนานไปกับความลาดของทางลาด (ฝั่งตะวันตกเป็นแผงตะแกรงเหล็กฉีก)
    const rail = (x, mesh) => {
      const holder = new THREE.Group(); holder.position.set(x, 0, 0); holder.rotation.x = -th; stat.add(holder);
      B(-0.025, 0.93, 0, 0.025, 0.98, L, mAluD, holder);
      B(-0.025, 0.45, 0, 0.025, 0.5, L, mAluD, holder);
      B(-0.025, 0, 0, 0.025, 0.05, L, mAluD, holder);
      if (mesh) B(-0.012, 0.05, 0.02, 0.012, 0.93, L - 0.02, M(0x5a6168, { transparent: true, opacity: 0.8, metalness: 0.4 }), holder, false);
      for (let i = 0; i <= 5; i++) { const z0 = Math.min(i * L / 5, L - 0.05); B(-0.03, 0, z0, 0.03, 0.98, z0 + 0.05, mAluD, holder); }
    };
    rail(0.03, true); rail(2.82, false);
  }
  // ชานพัก +0.20 และบันไดขึ้นสู่ระเบียง (+1.00)
  B(-1.8, 0, 12.2, 0.0, 0.2, 14.1, M(0xbdbab2));
  [0.4, 0.6, 0.8].forEach((h, i) => B(i * 0.43, 0, 12.2, (i + 1) * 0.43, h, 14.1, M(0xc9c6be)));
  // เสา 0.30x0.30 ตามกริด (ก,ข,ค,ง × C1..C5)
  [0, 7.8, 14.8, 22.8, 30.8].forEach(x => [0, 7, 12, 19].forEach(z => {
    B(x - 0.15, 0, z - 0.15, x + 0.15, FL, z + 0.15, mCol); B(x - 0.15, 0, z - 0.15, x + 0.15, H, z + 0.15, mCol, env);
  }));
}

/* ===================================================================
   ผนัง / ประตู / หน้าต่าง
   =================================================================== */
{
  const W = (c, w, y0, y1, k, e = {}) => Object.assign({ c, w, y0, y1, k }, e);
  // ----- ผนังด้านเหนือ (z=0) -----
  wall(2.95, 0, BW, 0, 0.2, mWall, [
    W(3.9, 1.4, 0.9, 2.7, 'win', { nx: 2, ny: 2 }), W(6.9, 1.4, 0.9, 2.7, 'win', { nx: 2, ny: 2 }), W(8.7, 1.4, 0.9, 2.7, 'win', { nx: 2, ny: 2 }),
    W(11.4, 0.8, 0.5, 2.8, 'win', { nx: 1, ny: 3 }), W(12.75, 1.3, 0.3, 3.2, 'louver'), W(14.1, 0.8, 0.5, 2.8, 'win', { nx: 1, ny: 3 }),
    W(16.85, 3.6, 2.0, 2.8, 'win', { nx: 4, ny: 2 }), W(20.75, 3.6, 2.0, 2.8, 'win', { nx: 4, ny: 2 }),
    W(24.8, 3.6, 2.0, 2.8, 'win', { nx: 4, ny: 2 }), W(28.85, 3.5, 2.0, 2.8, 'win', { nx: 4, ny: 2 })]);
  // ----- ผนังด้านตะวันตกของสำนักงาน (x=2.95) กระจกเต็มช่วง ก–ข -----
  wall(2.95, 0, 2.95, 7, 0.2, mWall, [W(3.5, 6.4, 0.4, 2.9, 'win', { nx: 8, ny: 2, ft: 0.06 })]);
  // ----- ผนังด้านตะวันออก (x=30.8) -----
  wall(BW, 0, BW, 16.7, 0.2, mWall, [
    W(1.8, 3.2, 2.0, 2.8, 'win', { nx: 4, ny: 2 }), W(5.2, 3.2, 2.0, 2.8, 'win', { nx: 4, ny: 2 }),
    W(7.7, 1.0, 0, 2.2, 'door'), W(10.2, 3.2, 0.2, 3.3, 'louver'),
    W(14.45, 3.3, 2.0, 2.8, 'win', { nx: 4, ny: 2 })]);
  // ----- ผนังด้านใต้ (z=16.7) -----
  wall(5.45, 16.7, BW, 16.7, 0.2, mWall, []);
  // ----- แนว z=7 (ใต้ห้องแถวบน) -----
  wall(2.95, 7, BW, 7, 0.15, mWallIn, [
    W(9.7, 1.8, 0, 2.2, 'door', { dbl: true, dm: mDoorWood }), W(11.7, 1.0, 0, 2.2, 'door', { dm: mDoorWood }),
    W(17.1, 1.6, 0, 2.2, 'door', { dbl: true }), W(20.9, 1.6, 0, 2.2, 'door', { dbl: true }), W(24.85, 1.6, 0, 2.2, 'door', { dbl: true }), W(27.9, 0.9, 0, 2.2, 'door')]);
  // ----- แนว z=12 (เหนือห้องแถวล่าง) -----
  wall(8, 12, BW, 12, 0.15, mWallIn, [
    W(9.9, 0.9, 0, 2.1, 'door', { dm: mDoorWood }), W(12.9, 0.9, 0, 2.1, 'door', { dm: mDoorWood }),
    W(17.1, 1.6, 0, 2.2, 'door', { dbl: true }), W(20.9, 1.6, 0, 2.2, 'door', { dbl: true }), W(24.8, 1.6, 0, 2.2, 'door', { dbl: true }), W(28.4, 1.6, 0, 2.2, 'door', { dbl: true })]);
  // ----- โถงทางเข้า -----
  wall(8, 7, 8, 12, 0.15, mWallIn, [W(9.5, 4.4, 0, 3.4, 'gdoor', { nx: 4, ys: [2.4], ft: 0.07 })]);
  wall(14.9, 7, 14.9, 12, 0.15, mWallIn, [W(9.5, 1.8, 0, 2.2, 'door', { dbl: true })]);
  // ----- ผนังกั้นห้องแถวบน -----
  [10.7, 14.85, 18.9, 22.85, 26.9].forEach(x => wall(x, 0, x, 7, 0.15, mWallIn, []));
  wall(26.9, 3.6, 30.8, 3.6, 0.15, mWallIn, [W(29.85, 0.9, 0, 2.1, 'door')]);
  // ----- ห้องน้ำ / งานระบบ / ห้องเก็บแถวล่าง -----
  wall(8, 12, 8, 16.7, 0.15, mWallIn, []);
  wall(11.5, 12, 11.5, 16.7, 0.15, mWallIn, []);
  wall(14.9, 12, 14.9, 16.7, 0.15, mWallIn, []);
  wall(19, 12, 19, 16.7, 0.15, mWallIn, []);
  wall(22.9, 12, 22.9, 16.7, 0.15, mWallIn, []);
  wall(5.4, 14.1, 8, 14.1, 0.15, mWallIn, [W(6.7, 0.9, 0, 2.1, 'door')]);
  // ----- ห้องทดสอบกระสุน (หอผนังอลูมิเนียมคอมโพสิต สูง +6.50) -----
  const TH = 5.5, TY = -1;
  wall(-0.33, 13.95, -0.33, 19.7, 0.7, mRed, [], { y0: TY, h: TH });                       // ด้านตะวันตก
  wall(-0.68, 19.35, 5.6, 19.35, 0.7, mRed, [W(2.1, 3.5, 1.6, 2.4, 'win', { nx: 6, ny: 1 })], { y0: TY, h: TH }); // ด้านใต้ + หน้าต่าง u8
  wall(-0.68, 14.1, 5.6, 14.1, 0.2, mRed, [W(4.5, 1.6, 0, 2.2, 'door', { dbl: true })], { y0: TY, h: TH });       // ด้านเหนือ (ติดระเบียง)
  // ด้านตะวันออก = ผนังกั้นห้องทดสอบ/ตู้ยิง 25 หลา มีช่องประตูบานเลื่อน ป11 (บานประตูสร้างด้านล่าง)
  wall(5.45, 14.1, 5.45, 19.7, 0.3, mRed, [W(SLIDE_Z, 1.8, 0.0, 2.3, 'slide')], { y0: TY, h: TH });
  // ร่องแผ่น ACP
  {
    const ys = [1.1, 2.3, 3.5, 4.7];
    ys.forEach(y => { B(-0.69, y, 14.0, -0.675, y + 0.02, 19.7, mRedSeam, env, false); B(-0.68, y, 19.69, 5.6, y + 0.02, 19.705, mRedSeam, env, false); });
    for (let z = 15.2; z < 19.7; z += 1.2) B(-0.69, -1.0 + FL, z, -0.675, TH, z + 0.02, mRedSeam, env, false);
    for (let x = 0.5; x < 5.6; x += 1.2) B(x, -0.0, 19.69, x + 0.02, TH, 19.705, mRedSeam, env, false);
  }
  // บุผิวภายในหอห้องทดสอบเป็นสีขาว (ผนัง ACP สีแดงอยู่ด้านนอก)
  {
    const Lw = (x0, y0, z0, x1, y1, z1) => B(x0, y0, z0, x1, y1, z1, mWallIn, env, false), T = 5.3;
    Lw(0.02, 0, 14.2, 0.04, T, 19.0);                                                   // ผนังตะวันตก
    Lw(0.04, 0, 14.2, 3.7, T, 14.22); Lw(3.7, 2.2, 14.2, 5.3, T, 14.22);                // ผนังเหนือ + เหนือประตูคู่
    Lw(0.04, 0, 18.98, 0.35, T, 19.0); Lw(3.85, 0, 18.98, 5.3, T, 19.0);               // ผนังใต้ (เว้นหน้าต่าง u8)
    Lw(0.35, 0, 18.98, 3.85, 1.6, 19.0); Lw(0.35, 2.4, 18.98, 3.85, T, 19.0);
    Lw(5.28, 0, 14.2, 5.30, T, SLIDE_Z - 0.9); Lw(5.28, 0, SLIDE_Z + 0.9, 5.30, T, 19.0); Lw(5.28, 2.3, SLIDE_Z - 0.9, 5.30, T, SLIDE_Z + 0.9);  // ผนังตะวันออก (เว้นช่องประตู ป11)
  }
  // ป้ายชื่ออาคาร : ตราสัญลักษณ์ + ตัวอักษรสแตนเลสบนผนัง ACP สีแดง (ตามภาพถ่ายจริง)
  const sign = canvasTex(2048, 760, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    const silver = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#f4f4f4'); gr.addColorStop(0.5, '#b9bdc2'); gr.addColorStop(1, '#8c9197'); return gr; };
    g.shadowColor = 'rgba(70,0,0,.65)'; g.shadowOffsetX = 5; g.shadowOffsetY = 6; g.shadowBlur = 4;
    g.font = 'bold 188px "Leelawadee UI","Tahoma","Sarabun",sans-serif'; g.fillStyle = silver(280, 520); g.fillText('อาคารโรงผลิตกระสุน', w / 2, 400);
    g.font = 'bold 108px "Leelawadee UI","Tahoma","Sarabun",sans-serif'; g.fillStyle = silver(560, 720); g.fillText('กองบัญชาการตำรวจตระเวนชายแดน', w / 2, 620);
  });
  sign.wrapS = sign.wrapT = THREE.ClampToEdgeWrapping;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.97), new THREE.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false }));
  sg.rotation.y = -Math.PI / 2; sg.position.set(-0.7, 2.35, 16.85); sg.renderOrder = 5; env.add(sg);
  // ตราสัญลักษณ์กองบัญชาการ (วงกลมสีเงิน-น้ำตาลแดง พร้อมกริช)
  const crest = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.translate(128, 128);
    g.shadowColor = 'rgba(70,0,0,.6)'; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.shadowBlur = 3;
    g.fillStyle = '#7a5560'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = '#d7d9dc'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.stroke();
    g.fillStyle = '#c9ccd0'; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill();
    g.fillStyle = '#8a6a75'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-4, -72, 8, 18); g.restore(); }
    g.rotate(-0.62); g.fillStyle = '#e6e8ea'; g.fillRect(-150, -7, 300, 14); g.fillStyle = '#9aa0a6'; g.fillRect(-150, -2, 300, 4); g.fillRect(-60, -16, 14, 32);
  });
  crest.wrapS = crest.wrapT = THREE.ClampToEdgeWrapping;
  const cr = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: crest, transparent: true, depthWrite: false }));
  cr.rotation.y = -Math.PI / 2; cr.position.set(-0.7, 3.75, 16.85); cr.renderOrder = 5; env.add(cr);
}

/* ===================================================================
   หลังคา (โครงหลังคาจั่ว – สันตามแนวแกน x ที่ z=9.5)
   =================================================================== */
{
  const s = (RIDGE - EAVE_TOP) / RIDGE_Z, th = Math.atan(s), t = 0.22, W = BW + 2 * OVH;
  const run = RIDGE_Z + OVH, Lr = run / Math.cos(th);
  const mats = [mRoofSide, mRoofSide, mRoofTop, mSoffit, mRoofSide, mRoofSide];
  const mk = (zc, rot) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, t, Lr), mats);
    // ผิวบนที่กึ่งกลางแผ่น = ค่าเฉลี่ยของระดับปลายชายคากับสันหลังคา
    m.position.set(BW / 2, (EAVE_TOP - OVH * s + RIDGE) / 2 - t * 0.5 / Math.cos(th), zc);
    m.rotation.x = rot; m.castShadow = m.receiveShadow = true; roofG.add(m);
  };
  // เหนือ: ลาดขึ้นตาม +z => rotation.x = -th ; ใต้: ลาดขึ้นตาม -z => +th
  mk((-OVH + RIDGE_Z) / 2, -th); mk((RIDGE_Z + BD + OVH) / 2, th);
  // ครอบสัน
  B(-OVH, RIDGE - 0.02, RIDGE_Z - 0.2, BW + OVH, RIDGE + 0.1, RIDGE_Z + 0.2, mFasc, roofG);
  // ปั้นลม / รางน้ำฝน UPVC / ครีบ
  const ez = (z) => EAVE_TOP + s * (z < RIDGE_Z ? z : BD - z);
  B(-OVH, ez(-OVH) - 0.34, -OVH - 0.06, BW + OVH, ez(-OVH) - 0.02, -OVH, mFasc, roofG);
  B(-OVH, ez(-OVH) - 0.5, -OVH - 0.14, BW + OVH, ez(-OVH) - 0.32, -OVH - 0.04, mGut, roofG);
  B(-OVH, ez(BD + OVH) - 0.34, BD + OVH, BW + OVH, ez(BD + OVH) - 0.02, BD + OVH + 0.06, mFasc, roofG);
  B(-OVH, ez(BD + OVH) - 0.5, BD + OVH + 0.04, BW + OVH, ez(BD + OVH) - 0.32, BD + OVH + 0.14, mGut, roofG);
  // หน้าจั่ว (ตะวันตก = ACP, ตะวันออก = เมทัลชีท)
  [[0.1, mRed], [BW + 0.1, mGableE]].forEach(([xp, mt]) => {
    const sh = new THREE.Shape(); sh.moveTo(0, H + FL); sh.lineTo(BD, H + FL); sh.lineTo(RIDGE_Z, RIDGE - 0.15); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), mt);
    m.rotation.y = -Math.PI / 2; m.position.set(xp, 0, 0); m.castShadow = m.receiveShadow = true; roofG.add(m);
  });
  // หลังคาหอห้องทดสอบ (ดาดฟ้า +6.50)
  B(-0.68, 6.34, 13.95, 5.6, 6.5, 19.7, mRed, roofG); B(-0.68, 6.5, 13.95, 5.6, 6.6, 14.05, mRed, roofG);
  // ผนัง ACP สีแดงด้านหน้า (กันลาด) เหนือชายคาโถงทางเข้า สูงถึง ~+6.30 ตามภาพถ่ายจริง : เตี้ยกว่าหอ ACP เล็กน้อย
  B(-0.06, 4.4, -0.1, 0.16, 6.3, 14.0, mRed, roofG);
  for (let z = 1.4; z < 14; z += 1.4) B(-0.075, 4.4, z, -0.06, 6.3, z + 0.025, mRedSeam, roofG, false);
  B(-0.075, 5.35, -0.1, -0.06, 5.375, 14.0, mRedSeam, roofG, false);
}

/* ===================================================================
   เฟอร์นิเจอร์ตามแบบแปลนครุภัณฑ์ (แผ่น 17-25)
   =================================================================== */
const mTopMaple = M(0xdcc7a1), mTopWhite = M(0xefece6), mFrame = M(0x4d535a, { metalness: 0.5, roughness: 0.45 }),
      mBlack = M(0x24282c), mMesh = M(0x2f3439), mFab = M(0x2d4764), mLeather = M(0x1d1f22, { roughness: 0.5 }),
      mWhite = M(0xf6f8f9, { roughness: 0.25 }), mCab = M(0xc9ccce, { metalness: 0.2, roughness: 0.5 }), mCabD = M(0x8d9296),
      mShelfPost = M(0x2d5c8c, { metalness: 0.35, roughness: 0.5 }), mShelf = M(0xd2d6d9, { metalness: 0.3, roughness: 0.5 }),
      mPeg = new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#9aa4ad'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d666e'; for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) g.fillRect(x, y, 2, 2); }, [4, 2]), roughness: 0.6 });

function place(g, x, z, a, y = FY) { g.position.set(x, y, z); g.rotation.y = a || 0; furn.add(g); return g; }

/* โต๊ะทำงาน T1 / T2 : ท็อปไม้เมลามีน ขาเหล็ก ตู้ลิ้นชัก 3 ชั้น (หันหน้าผู้นั่ง = +z) */
function desk(x, z, w, d, h, a, ped /* 'L' | 'R' | null */) {
  const g = new THREE.Group();
  B(-w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, mTopMaple, g);
  [-1, 1].forEach(sx => {
    const xx = sx * (w / 2 - 0.06);
    B(xx - 0.025, 0, -d / 2 + 0.05, xx + 0.025, h - 0.03, -d / 2 + 0.1, mFrame, g); B(xx - 0.025, 0, d / 2 - 0.1, xx + 0.025, h - 0.03, d / 2 - 0.05, mFrame, g);
    B(xx - 0.02, 0.04, -d / 2 + 0.05, xx + 0.02, 0.08, d / 2 - 0.05, mFrame, g);
  });
  B(-w / 2 + 0.08, h - 0.38, -d / 2 + 0.04, w / 2 - 0.08, h - 0.03, -d / 2 + 0.06, mTopWhite, g);
  if (ped) {
    const px = (ped === 'L' ? -1 : 1) * (w / 2 - 0.3);
    B(px - 0.2, 0.05, -d / 2 + 0.06, px + 0.2, h - 0.03, d / 2 - 0.05, mCab, g);
    for (let i = 0; i < 3; i++) { const y0 = 0.1 + i * (h - 0.2) / 3; B(px - 0.18, y0, d / 2 - 0.055, px + 0.18, y0 + (h - 0.2) / 3 - 0.02, d / 2 - 0.04, mCabD, g); B(px - 0.05, y0 + 0.1, d / 2 - 0.04, px + 0.05, y0 + 0.12, d / 2 - 0.02, mAluD, g); }
  }
  return place(g, x, z, a);
}
/* เก้าอี้ทำงาน C1 (พนักพิงสูง) / C2 (มีเท้าแขน) */
function chairOffice(x, z, a, tall) {
  const g = new THREE.Group(), bm = tall ? mLeather : mMesh;
  cyl(0.025, 0.3, 0, 0.08, 0, mFrame, g, 8);
  for (let i = 0; i < 5; i++) { const an = i * Math.PI * 2 / 5; const l = B(-0.02, 0.04, 0, 0.02, 0.07, 0.3, mFrame, g); l.rotation.y = an; l.geometry.translate(0, 0, 0); l.position.set(Math.sin(an) * 0.15, 0.055, Math.cos(an) * 0.15); }
  B(-0.23, 0.4, -0.22, 0.23, 0.47, 0.24, tall ? mLeather : mFab, g);
  const bk = new THREE.Group(); bk.position.set(0, 0.5, -0.22); bk.rotation.x = -0.16; g.add(bk);
  B(-0.22, 0, -0.025, 0.22, tall ? 0.78 : 0.52, 0.025, bm, bk);
  if (tall) B(-0.2, 0.62, -0.04, 0.2, 0.86, 0.02, mLeather, bk);
  [-1, 1].forEach(s => { B(s * 0.25 - 0.015, 0.47, -0.12, s * 0.25 + 0.015, 0.66, -0.09, mFrame, g); B(s * 0.25 - 0.025, 0.65, -0.18, s * 0.25 + 0.025, 0.68, 0.12, mBlack, g); });
  return place(g, x, z, a);
}
/* เก้าอี้รับแขกขาตาย C3 */
function chairVisitor(x, z, a) {
  const g = new THREE.Group();
  B(-0.22, 0.42, -0.2, 0.22, 0.47, 0.22, mFab, g);
  const bk = new THREE.Group(); bk.position.set(0, 0.47, -0.2); bk.rotation.x = -0.12; g.add(bk); B(-0.2, 0, -0.02, 0.2, 0.42, 0.02, mMesh, bk);
  [-1, 1].forEach(s => { B(s * 0.2 - 0.012, 0, -0.18, s * 0.2 + 0.012, 0.42, -0.15, mFrame, g); B(s * 0.2 - 0.012, 0, 0.19, s * 0.2 + 0.012, 0.42, 0.22, mFrame, g); B(s * 0.2 - 0.012, 0.0, -0.18, s * 0.2 + 0.012, 0.03, 0.22, mFrame, g); });
  return place(g, x, z, a);
}
/* โต๊ะประชุมต่อตรง T3 4000×1200×750 */
function meetingTable(x, z) {
  const g = new THREE.Group(), sh = new THREE.Shape();
  [[-0.6, -1.5], [-0.38, -2.0], [0.38, -2.0], [0.6, -1.5], [0.6, 1.5], [0.38, 2.0], [-0.38, 2.0], [-0.6, 1.5]].forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
  const top = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), mTopMaple);
  top.rotation.x = -Math.PI / 2; top.position.y = 0.71; top.castShadow = top.receiveShadow = true; g.add(top);
  [-1.3, 0, 1.3].forEach(zz => { [-1, 1].forEach(s => B(s * 0.45 - 0.03, 0, zz - 0.03, s * 0.45 + 0.03, 0.71, zz + 0.03, mFrame, g)); B(-0.45, 0.02, zz - 0.02, 0.45, 0.06, zz + 0.02, mFrame, g); });
  B(-0.42, 0.66, -1.7, -0.38, 0.71, 1.7, mFrame, g); B(0.38, 0.66, -1.7, 0.42, 0.71, 1.7, mFrame, g);
  return place(g, x, z, 0);
}
/* ตู้เก็บเอกสาร CB2 914×457×900 */
function cb2(x, z, a) {
  const g = new THREE.Group();
  B(-0.457, 0, -0.2285, 0.457, 0.9, 0.2285, mCab, g);
  B(-0.004, 0.02, 0.2285, 0.004, 0.88, 0.2305, mCabD, g);
  B(-0.07, 0.4, 0.2285, -0.03, 0.5, 0.245, mAluD, g); B(0.03, 0.4, 0.2285, 0.07, 0.5, 0.245, mAluD, g);
  return place(g, x, z, a);
}
/* ชุดตู้บานเลื่อน CB1 880×406×877 + ฐาน 76 */
function cb1(x, z, a, glass) {
  const g = new THREE.Group();
  B(-0.44, 0, -0.2, 0.44, 0.076, 0.2, mCabD, g);
  B(-0.44, 0.076, -0.203, 0.44, 0.877, 0.203, mCab, g);
  B(-0.43, 0.09, 0.203, 0.0, 0.86, 0.213, glass ? mGlass : M(0xb9bdc0), g, !glass);
  B(0.0, 0.09, 0.213, 0.43, 0.86, 0.223, glass ? mGlass : M(0xb9bdc0), g, !glass);
  B(-0.02, 0.4, 0.223, 0.0, 0.55, 0.235, mAluD, g); B(0.0, 0.4, 0.213, 0.02, 0.55, 0.225, mAluD, g);
  return place(g, x, z, a);
}
/* ชั้นเจาะรูเหล็ก F2 1200×600×2100 (6 ชั้น) */
function shelfF2(x, z, a, w = 1.2, d = 0.6, h = 2.1) {
  const g = new THREE.Group();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => B(sx * (w / 2 - 0.02) - 0.02, 0, sz * (d / 2 - 0.02) - 0.02, sx * (w / 2 - 0.02) + 0.02, h, sz * (d / 2 - 0.02) + 0.02, mShelfPost, g));
  for (let i = 0; i < 6; i++) { const y = 0.06 + i * (h - 0.1) / 5; B(-w / 2, y, -d / 2, w / 2, y + 0.025, d / 2, mShelf, g); }
  B(-w / 2, 0.2, -d / 2 + 0.01, w / 2, h - 0.2, -d / 2 + 0.015, M(0xb7bcc0), g, false);
  return place(g, x, z, a);
}
/* โต๊ะทำงานช่าง WS1 (มีชั้นวางเครื่องมือ 1105) / WS2 (750) + แผ่นเจาะรูแขวนอุปกรณ์ — ด้านหลังโต๊ะ = -z */
function workbench(x, z, a, hutch) {
  const g = new THREE.Group(), w = 1.8, d = hutch ? 0.75 : 0.7, h = 0.75;
  B(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, mSteelGray, g);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => B(sx * (w / 2 - 0.05) - 0.025, 0, sz * (d / 2 - 0.05) - 0.025, sx * (w / 2 - 0.05) + 0.025, h - 0.04, sz * (d / 2 - 0.05) + 0.025, mFrame, g));
  B(-w / 2 + 0.05, 0.14, -d / 2 + 0.05, w / 2 - 0.05, 0.17, d / 2 - 0.05, mSteelGray, g);
  [-1, 1].forEach(s => { B(s * 0.55 - 0.2, h - 0.2, -d / 2 + 0.05, s * 0.55 + 0.2, h - 0.04, d / 2 - 0.05, mCab, g); B(s * 0.55 - 0.1, h - 0.14, d / 2 - 0.05, s * 0.55 + 0.1, h - 0.1, d / 2 - 0.03, mAluD, g); });
  const pegW = 1.8, pegY0 = hutch ? 1.0 : 0.95;
  B(-pegW / 2, pegY0, -d / 2 - 0.02, pegW / 2, pegY0 + 0.9, -d / 2, mPeg, g);
  if (hutch) { B(-w / 2, 1.05 - 0.03 - 0.0, -d / 2, w / 2, 1.05, -d / 2 + 0.3, mSteelGray, g); [-1, 1].forEach(s => B(s * (w / 2) - (s > 0 ? 0.03 : 0), h, -d / 2, s * w / 2 + (s > 0 ? 0 : 0.03), 1.05, -d / 2 + 0.3, mCab, g)); }
  return place(g, x, z, a);
}
/* พาร์ทิชันครึ่งกระจก P1 750 / P2 1000 (สูง 1600) */
function partition(x0, z0, x1, z1, len) {
  const g = new THREE.Group(), horiz = Math.abs(z1 - z0) < 1e-6;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const L = len || Math.hypot(x1 - x0, z1 - z0);
  B(-L / 2, 0, -0.0275, L / 2, 1.0, 0.0275, M(0xd9dcde), g);
  B(-L / 2, 1.0, -0.0275, L / 2, 1.05, 0.0275, mAluD, g); B(-L / 2, 1.55, -0.0275, L / 2, 1.6, 0.0275, mAluD, g);
  B(-L / 2, 1.05, -0.01, L / 2, 1.55, 0.01, mGlass, g, false);
  B(-L / 2, 1.05, -0.0275, -L / 2 + 0.04, 1.55, 0.0275, mAluD, g); B(L / 2 - 0.04, 1.05, -0.0275, L / 2, 1.55, 0.0275, mAluD, g);
  return place(g, cx, cz, horiz ? 0 : Math.PI / 2);
}
/* สุขภัณฑ์ */
function wc(x, z, a) { const g = new THREE.Group(); B(-0.19, 0.3, -0.34, 0.19, 0.8, -0.2, mWhite, g); cyl(0.17, 0.4, 0, 0, -0.02, mWhite, g, 20, 1, 1.45); B(-0.17, 0.4, -0.2, 0.17, 0.44, 0.25, mWhite, g); return place(g, x, z, a); }
function urinal(x, z, a) { const g = new THREE.Group(); B(-0.16, 0.55, -0.15, 0.16, 1.05, 0.0, mWhite, g); B(-0.12, 0.6, 0, 0.12, 0.9, 0.1, mWhite, g); return place(g, x, z, a); }
function sink(x, z, a) { const g = new THREE.Group(); B(-0.3, 0.75, -0.25, 0.3, 0.8, 0.25, M(0xb7bcc0), g); B(-0.25, 0.8, -0.18, 0.25, 0.86, 0.18, mWhite, g); B(-0.015, 0.86, -0.2, 0.015, 1.0, -0.18, mAlu, g); B(-0.28, 0.0, -0.22, 0.28, 0.75, 0.22, mCab, g, false); B(-0.3, 1.1, -0.26, 0.3, 1.8, -0.25, M(0xd6e9f2, { metalness: 0, roughness: 0.1 }), g); return place(g, x, z, a); }
function divider(x0, z0, x1, z1) { // ฉากกั้นห้องน้ำสูง 1.8 ลอยเหนือพื้น 0.15
  const horiz = Math.abs(z1 - z0) < 1e-6;
  horiz ? B(Math.min(x0, x1), FY + 0.15, z0 - 0.015, Math.max(x0, x1), FY + 1.85, z0 + 0.015, M(0x9fc3d6), furn) : B(x0 - 0.015, FY + 0.15, Math.min(z0, z1), x0 + 0.015, FY + 1.85, Math.max(z0, z1), M(0x9fc3d6), furn);
}

/* ---- สำนักงาน (x 2.95–10.7, z 0–7) ---- */
{
  // ห้องผู้บังคับบัญชา: พาร์ทิชัน P2×2 + P1×4
  partition(5.55, 0.3, 5.55, 1.3, 1.0); partition(5.55, 1.3, 5.55, 2.3, 1.0);
  partition(5.55, 2.3, 5.55, 3.05, 0.75); partition(5.55, 3.05, 5.55, 3.8, 0.75);
  partition(4.8, 4.0, 5.55, 4.0, 0.75); partition(4.05, 4.0, 4.8, 4.0, 0.75);
  desk(3.75, 1.85, 1.5, 0.8, 0.75, Math.PI, 'L');                     // T1
  chairOffice(3.75, 1.1, 0, true);                              // C1
  chairVisitor(3.3, 2.65, Math.PI); chairVisitor(4.2, 2.65, Math.PI);  // C3×2
  cb1(3.55, 0.31, 0, false); cb1(4.5, 0.31, 0, true);           // CB1×2
  [6.5, 7.5, 8.6, 9.7].forEach((x, i) => cb1(x, 0.31, 0, i % 2 === 1));                 // CB1×4
  // T2×4 + C2×4 ; เก้าอี้รับแขก C3 มีเฉพาะโต๊ะแถวล่าง (z=4.0) ตามแปลนครุภัณฑ์ แผ่น 17
  // รวม C3 ทั้งอาคาร = 2 (ผบ.) + 4 (T2 แถวล่าง) + 2 (ห้องทดสอบ) = 8 ตัว ตรงตามรายการแผ่น 18
  [[6.85, 1.9], [9.85, 1.9], [7.0, 4.0], [9.9, 4.0]].forEach(p => {
    desk(p[0], p[1], 1.2, 0.6, 0.75, Math.PI, p[0] > 8 ? 'R' : 'L');
    chairOffice(p[0], p[1] - 0.78, 0, false);
    if (p[1] > 3) { chairVisitor(p[0] - 0.4, p[1] + 0.72, Math.PI); chairVisitor(p[0] + 0.4, p[1] + 0.72, Math.PI); }
  });
  [3.5, 4.45, 5.4].forEach(x => cb2(x, 6.7, Math.PI));          // CB2×3
}
/* ---- ห้องประชุม (x 10.7–14.85) ---- */
{
  meetingTable(12.86, 3.3);
  chairOffice(12.86, 0.95, 0, true);
  for (let i = 0; i < 7; i++) { const zz = 1.55 + i * 0.58; chairOffice(11.85, zz, Math.PI / 2, false); chairOffice(13.87, zz, -Math.PI / 2, false); }
  // ชุดห้องประชุม: C2 รวม 14 ตัวรอบโต๊ะ + C1 หัวโต๊ะ
}
/* ---- ห้องเก็บของ ---- */
{
  [0.7, 1.9, 3.1, 4.3].forEach(z => { shelfF2(15.23, z, Math.PI / 2); shelfF2(19.28, z, Math.PI / 2); });  // F2 ×8
  [0.7, 1.9].forEach(z => { shelfF2(27.28, z, Math.PI / 2); shelfF2(30.4, z, -Math.PI / 2); });          // F2 ×4 ห้องเก็บดินปืน
  [14.9, 16.0].forEach(z => { shelfF2(15.28, z, Math.PI / 2); shelfF2(18.625, z, -Math.PI / 2); shelfF2(19.375, z, Math.PI / 2); shelfF2(22.525, z, -Math.PI / 2); }); // F2 ×8
}
/* ---- ห้องผลิตกระสุน / ตรวจสอบคุณภาพ ---- */
{
  workbench(23.95, 16.25, Math.PI, false);   // WS2
  workbench(25.75, 16.22, Math.PI, true);    // WS1
  workbench(28.0, 16.22, Math.PI, true);     // WS1
  workbench(29.8, 16.25, Math.PI, false);    // WS2
  [12.65, 13.7].forEach(z => { cb2(23.2, z, Math.PI / 2); cb2(30.47, z, -Math.PI / 2); });   // CB2×4
  // เส้นประพื้นที่วางเครื่องจักร
  const my = M(0xe6b422);
  [[24.2, 13.2, 29.8, 13.2], [24.2, 15.2, 29.8, 15.2]].forEach(l => { for (let x = l[0]; x < l[2]; x += 0.5) B(x, FY, l[1] - 0.02, x + 0.3, FY + 0.006, l[1] + 0.02, my, furn, false); });
  [24.2, 29.8].forEach(x => { for (let z = 13.2; z < 15.2; z += 0.5) B(x - 0.02, FY, z, x + 0.02, FY + 0.006, z + 0.3, my, furn, false); });
}
/* ---- ห้องทดสอบกระสุน (SW) ---- */
{
  desk(2.2, 15.0, 1.5, 0.8, 0.75, -Math.PI / 2, 'R');           // T1 (หันหน้าเก้าอี้ไปทางตะวันตก)
  chairOffice(1.25, 15.0, Math.PI / 2, false);                 // C2
  chairVisitor(3.1, 14.6, -Math.PI / 2); chairVisitor(3.1, 15.4, -Math.PI / 2);  // C3×2
  [16.35, 17.3].forEach(z => cb2(0.33, z, Math.PI / 2));      // CB2×2
  workbench(1.75, 18.65, Math.PI, false); // WS2 (ที่ 5)
  chairOffice(1.75, 17.95, 0, false);                          // C2 ตัวที่ 2 ของห้อง (หน้าโต๊ะ WS2) → C2 รวมทั้งอาคาร = 20 ตัว
}
/* ---- ห้องน้ำ ---- */
{
  // หญิง: ส้วม 4 ห้องริมผนังตะวันตก + อ่างล้างหน้า 3 ที่
  [13.0, 13.9, 14.8, 15.7, 16.6].forEach(z => divider(8.075, z, 9.4, z));
  [13.45, 14.35, 15.25, 16.15].forEach(z => wc(8.43, z, Math.PI / 2));
  [13.3, 14.3, 15.3].forEach(z => sink(11.15, z, -Math.PI / 2));
  // ชาย: โถปัสสาวะ 4, ส้วม 2, อ่างล้างหน้า 3
  [13.4, 14.2, 15.0, 15.8].forEach(z => urinal(11.73, z, Math.PI / 2));
  [14.85, 15.7].forEach(z => divider(13.3, z, 14.825, z));
  [15.27, 16.15].forEach(z => wc(14.45, z, -Math.PI / 2));
  [12.75, 13.45, 14.15].forEach(z => sink(14.57, z, -Math.PI / 2));
}
/* ---- ตู้ยิงทดสอบกระสุน ระยะ 25 หลา (22.86 ม.) ตามรูปตัด C-C : อุโมงค์ปิด พื้น +1.05, เพดาน คสล. สูงสุทธิ 3.00 ม.
        แผ่นเหล็กกันโด่งแขวนใต้เพดาน ท้ายตู้เป็นแผ่นเหล็กรับกระสุนเอียง 45° + บ่อทราย (ไม่มีตู้ดำ/แท่นดำ) ---- */
const RANGE = { x0: 5.75, yd0: 5.75 + 22.86, z0: 16.8, z1: 18.9, zc: 17.85 };
{
  // ผนังด้านใต้และด้านตะวันออกของตู้ยิง (ผนังด้านเหนืออยู่แนว z=16.7 อยู่แล้ว)
  wall(5.6, 19, BW, 19, 0.2, mWall, []);
  wall(BW, 16.7, BW, 19, 0.2, mWall, []);
  // เพดาน คสล. + แผ่นเหล็กบุใต้เพดาน (ซ่อนพร้อมหลังคา เพื่อให้มองเห็นภายในเมื่อตัดหลังคา)
  B(5.6, 4.07, 16.7, 30.9, 4.27, 19.1, M(0xb9b6ae), roofG);
  B(5.6, 4.0, 16.8, 30.7, 4.07, 18.9, mSteelGray, roofG);
  // แผ่นเหล็กกันโด่ง ห้อยเอียง 45° ที่ระยะ ~7 ม.
  const slab = (xa, ya, xb, yb, th, mat, parent) => {
    const L = Math.hypot(xb - xa, yb - ya), m = new THREE.Mesh(new THREE.BoxGeometry(L, th, RANGE.z1 - RANGE.z0 - 0.04), mat);
    m.position.set((xa + xb) / 2, (ya + yb) / 2, RANGE.zc); m.rotation.z = Math.atan2(yb - ya, xb - xa);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  [7.6, 14.6, 21.6].forEach(x => slab(x, 4.0, x + 0.85, 3.15, 0.03, mPlate, roofG));
  // โคมไฟ LED แถบใต้เพดาน
  for (let x = 7; x < 30; x += 3.6) B(x - 0.6, 3.95, RANGE.zc - 0.2, x + 0.6, 4.0, RANGE.zc + 0.2, mLamp, roofG, false);
  // แผ่นเหล็กรับกระสุน หนา 15 มม. เอียง 45° (ยอดชนเพดาน → ปลายชนพื้น) และบ่อทราย
  slab(27.6, 4.0, 30.6, 1.1, 0.06, mPlate, furn);
  B(29.2, FY, RANGE.z0 + 0.05, 30.65, FY + 0.22, RANGE.z1 - 0.05, mSand, furn);
  // เส้นบอกระยะ 0,5,10,15,20,25 หลา บนพื้น และป้ายบอกระยะบนผนังด้านเหนือ
  [0, 5, 10, 15, 20, 25].forEach(yd => {
    const xx = RANGE.yd0 - yd * 0.9144;
    B(xx - 0.03, FY, RANGE.z0, xx + 0.03, FY + 0.008, RANGE.z1, M(0xffffff), furn, false);
    const tx = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#12457a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 66px "Leelawadee UI","Tahoma",sans-serif'; g.fillText(String(yd), w / 2, 48);
      g.font = 'bold 36px "Leelawadee UI","Tahoma",sans-serif'; g.fillText('หลา', w / 2, 100);
    }); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: tx }));
    sp.position.set(xx, FY + 1.7, RANGE.z0 + 0.005); furn.add(sp);
  });
  // ประตูบานเลื่อนเหล็ก ป11 : เข้าตู้ยิงจากห้องทดสอบกระสุน (คลิกที่บานประตูเพื่อเปิด/ปิด)
  const frame = M(0x59616a, { metalness: 0.5, roughness: 0.5 });
  const dw = 1.8, dh = 2.25, X = 5.45;
  B(X - 0.23, FY + dh, SLIDE_Z - dw / 2 - 1.95, X - 0.12, FY + dh + 0.08, SLIDE_Z + dw / 2 + 0.08, frame, furn);               // รางแขวนด้านบน (เลื่อนไปทางเหนือ)
  B(X - 0.17, FY, SLIDE_Z - dw / 2 - 0.08, X + 0.17, FY + dh, SLIDE_Z - dw / 2, frame, furn);                                   // วงกบข้าง
  B(X - 0.17, FY, SLIDE_Z + dw / 2, X + 0.17, FY + dh, SLIDE_Z + dw / 2 + 0.08, frame, furn);
  const leaf = new THREE.Group(); leaf.position.set(X - 0.19, FY, SLIDE_Z); furn.add(leaf);
  B(-0.025, 0, -dw / 2 - 0.02, 0.025, dh - 0.02, dw / 2 + 0.02, mDoorSteel, leaf);
  B(-0.04, 0.9, dw / 2 - 0.3, 0.04, 1.0, dw / 2 - 0.1, mAluD, leaf);                                                          // มือจับ
  B(-0.03, 1.35, -dw / 2 + 0.25, 0.03, 1.95, -dw / 2 + 0.75, M(0xa7d0e6, { transparent: true, opacity: 0.7 }), leaf, false);   // ช่องมองกระจก
  B(-0.03, 0, -dw / 2 - 0.02, 0.03, 0.06, dw / 2 + 0.02, mAluD, leaf);
  leaf.userData.door = true; leaf.traverse(o => o.userData.door = true);
  window.SLIDE_DOOR = { leaf, closedZ: SLIDE_Z, openDz: -(dw + 0.1), open: 0, target: 0 };
}

/* ===================================================================
   ป้ายชื่อห้อง (แสดงเมื่อเปิด "ชื่อห้อง")
   =================================================================== */
function labelPlane(text, cx, cz, w, h) {
  const lines = text.split('\n'), FS = 100, cv = document.createElement('canvas'), g = cv.getContext('2d');
  g.font = 'bold ' + FS + 'px "Leelawadee UI","Tahoma",sans-serif';
  const tw = Math.max(...lines.map(l => g.measureText(l).width)) + 40;
  cv.width = Math.ceil(tw); cv.height = Math.ceil(FS * 1.3 * lines.length + 20);
  g.font = 'bold ' + FS + 'px "Leelawadee UI","Tahoma",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { const y = cv.height / 2 + (i - (lines.length - 1) / 2) * FS * 1.25; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.96)'; g.strokeText(l, cv.width / 2, y); g.fillStyle = '#0f2f52'; g.fillText(l, cv.width / 2, y); });
  const k = Math.min(0.0058, w / cv.width * 1.0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(cv.width * k, cv.height * k), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, FY + 0.03, cz); m.renderOrder = 10; labelsG.add(m);
}
[
  ['สำนักงาน', 7.0, 5.9, 3.2, 0.6], ['ห้องผู้บังคับบัญชา', 4.2, 3.3, 2.4, 0.4], ['ห้องประชุม', 12.8, 6.35, 3.2, 0.55],
  ['ห้องเก็บกระสุน\nขนาด .38 นิ้ว', 17.2, 5.8, 2.6, 1.0], ['ห้องเก็บกระสุน\nขนาด 9 มม.', 21.1, 5.8, 2.6, 1.0], ['ห้องเก็บกล่อง\nบรรจุกระสุน', 25.0, 5.8, 2.6, 1.0],
  ['ห้องเก็บดินปืน\n(ชั่วคราว)', 28.8, 2.7, 2.7, 0.9], ['ห้องเตรียมดิน', 28.8, 5.0, 2.6, 0.5],
  ['โถง', 11.4, 9.5, 2.0, 0.6], ['โถง (ทางเดินกลาง)', 22.8, 9.5, 5.0, 0.7], ['ลานพักหน้าอาคาร', 3.9, 9.3, 4.2, 0.6],
  ['สุขาหญิง', 10.0, 14.3, 1.7, 0.4], ['สุขาชาย', 13.2, 13.6, 1.5, 0.4], ['ห้องงานระบบ', 6.7, 15.4, 2.2, 0.4],
  ['ห้องทดสอบกระสุน', 3.0, 17.7, 3.2, 0.5], ['ห้องเก็บเครื่องมือ', 17.0, 14.3, 2.4, 0.9], ['ห้องเก็บหัวกระสุน/\nปลอกกระสุน', 20.9, 14.3, 2.6, 1.0],
  ['ห้องผลิตกระสุน / ตรวจสอบคุณภาพ', 26.8, 14.2, 5.0, 0.9], ['ตู้ยิงทดสอบกระสุน ระยะ 25 หลา', 19.0, 18.45, 8.0, 0.5],
].forEach(l => labelPlane(l[0], l[1], l[2], l[3], l[4]));

/* ===================================================================
   แสง
   =================================================================== */
scene.add(new THREE.HemisphereLight(0xdfeeff, 0x8a8576, 0.62));
const sun = new THREE.DirectionalLight(0xfff4e0, 0.78);
const fill = new THREE.DirectionalLight(0xdbe6ff, 0.38); fill.position.set(40, 30, -35); fill.target.position.set(15, 0, 9); scene.add(fill, fill.target);
sun.position.set(-30, 55, 40); sun.target.position.set(15, 0, 9); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004;
Object.assign(sun.shadow.camera, { left: -48, right: 52, top: 40, bottom: -36, near: 5, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
[[6.8, 3.5], [12.8, 3.5], [17, 3.5], [21, 3.5], [25, 3.5], [28.8, 1.8], [28.8, 5.2], [11.4, 9.5], [22.8, 9.5], [9.7, 14.5], [13.2, 14.5], [17, 14.3], [21, 14.3], [26.8, 14.3], [2.7, 16.6], [6.7, 15.4], [4, 9.5], [4.5, 3.5], [8.6, 5.2]]
  .forEach(p => { const l = new THREE.PointLight(0xfff6e6, 0.33, 9, 1.4); l.position.set(p[0], FL + 3.0, p[1]); lightsG.add(l); });
lightsG.visible = Q.get('lights') === '1';
[8.5, 14, 19.5, 25].forEach(x => { const l = new THREE.PointLight(0xfff6e6, 0.3, 9, 1.3); l.position.set(x, 3.6, 17.85); lightsG.add(l); });   // ไฟในตู้ยิง

/* ===================================================================
   กล้อง / การแสดงผล / การโต้ตอบ
   =================================================================== */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const viewEl = document.getElementById('view') || document.body;
const vw = () => viewEl.clientWidth || innerWidth, vh = () => viewEl.clientHeight || innerHeight;
renderer.setSize(vw(), vh());
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewEl.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(38, vw() / vh(), 0.1, 600);
const controls = new THREE.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 1.2; controls.maxDistance = 140;

// สะท้อนท้องฟ้าบนผิว ACP แดง / กระจก / อลูมิเนียม / แผ่นเหล็ก
try {
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(window.__envSrc);
  [[mRed, 0.7], [mGlass, 0.8], [mAlu, 0.5], [mPlate, 0.5], [mAluD, 0.3], [mDoorSteel, 0.3]].forEach(([m, k]) => { m.envMap = rt.texture; m.envMapIntensity = k; m.needsUpdate = true; });
} catch (err) { console.warn('env map skipped', err); }

const VIEWS = {
  sw:     { p: [-24, 12, 32],  t: [13, 2.5, 10], f: 34 },
  front:  { p: [-9.5, 1.9, 24.5], t: [1.5, 3.4, 11.5], f: 62 },
  ne:     { p: [45, 19, -19],  t: [14, 2.5, 10],  f: 34 },
  se:     { p: [40, 11, 36],   t: [16, 2, 12],    f: 34 },
  nw:     { p: [-24, 14, -26], t: [14, 2.5, 9.5], f: 34 },
  top:    { p: [15.4, 52, 27], t: [15.4, 0, 9.5], f: 32, roof: 0, cut: 1, lab: 1 },
  cut:    { p: [-12, 42, 36],  t: [15.4, 0.5, 9.5], f: 34, roof: 0, cut: 1, lab: 0 },
  cut_w:  { p: [-3, 21, 25],   t: [8.5, 1, 4.5],   f: 40, roof: 0, cut: 1, lab: 0 },
  cut_ne: { p: [47, 38, -26],  t: [15.4, 0.5, 9.5], f: 34, roof: 0, cut: 1, lab: 0 },
  in_office:  { p: [3.25, 3.35, 6.7],  t: [8.2, 1.6, 1.8],  f: 68, lights: 1 },
  in_meeting: { p: [11.0, 3.4, 6.7],   t: [12.9, 1.5, 2.6], f: 68, lights: 1 },
  in_store:   { p: [22.6, 3.4, 6.7],   t: [19.4, 1.2, 2.2], f: 66, lights: 1 },
  in_prod:    { p: [24.3, 3.6, 12.5],  t: [27.6, 1.5, 15.6], f: 68, lights: 1 },
  in_wc:      { p: [11.3, 3.8, 12.25], t: [9.1, 0.8, 15.0], f: 72, lights: 1 },
  in_sw:      { p: [5.1, 3.6, 14.5],   t: [1.5, 1.4, 17.0], f: 68, lights: 1 },
  in_door:    { p: [1.6, 2.7, 14.9],   t: [5.4, 2.0, 17.6], f: 70, lights: 1, door: 1 },
  in_range:   { p: [5.9, 2.45, 17.85], t: [24, 1.9, 17.85], f: 75, lights: 1, door: 1 },
  range_cut:  { p: [14, 27, 33],       t: [15, 1.0, 14],    f: 42, roof: 0, cut: 1, lab: 1, door: 1 },
};
window.VIEWS = VIEWS;

/* ---- ต้นไม้ฉากหลัง (เหมือนบริบทจริงในภาพถ่าย) ---- */
{
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trunkM = M(0x5a4631), greens = [0x2f5d2a, 0x3a6b2e, 0x4b7a35, 0x2b5428].map(c => M(c, { roughness: 1, flatShading: true }));
  const tree = (x, z) => {
    const s = 0.8 + rnd() * 0.9, g = new THREE.Group(); g.position.set(x, 0, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 3.2 * s, 7), trunkM); tr.position.y = 1.6 * s; tr.castShadow = true; g.add(tr);
    for (let i = 0; i < 3; i++) {
      const r = (2.2 + rnd() * 1.4) * s, b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), greens[Math.floor(rnd() * 4)]);
      b.position.set((rnd() - 0.5) * 2.2 * s, (3.6 + i * 1.5 + rnd()) * s, (rnd() - 0.5) * 2.2 * s); b.castShadow = true; g.add(b);
    }
    scene.add(g);
  };
  const far = (x, z) => Object.values(VIEWS).every(v => Math.hypot(v.p[0] - x, v.p[2] - z) > 11);
  for (let i = 0; i < 70; i++) {
    const side = i % 3, x = side === 0 ? -42 + rnd() * 26 : side === 1 ? -14 + rnd() * 80 : 46 + rnd() * 26,
          z = side === 0 ? -34 + rnd() * 60 : side === 1 ? -48 + rnd() * 22 : -34 + rnd() * 70;
    if (far(x, z)) tree(x, z);
  }
}

/* ---- สถานะแสดงผล + แอนิเมชันกล้อง ---- */
let cutOn = false, cutTarget = 1, tween = null, curView = null, hi = null;
const $ = id => document.getElementById(id);
function setCut(on, instant) { cutOn = on; cutTarget = on ? 0.46 : 1; if (instant) env.scale.y = cutTarget; }
function setDoor(on, instant) { if (!window.SLIDE_DOOR) return; SLIDE_DOOR.target = on ? 1 : 0; if (instant) { SLIDE_DOOR.open = SLIDE_DOOR.target; SLIDE_DOOR.leaf.position.z = SLIDE_DOOR.closedZ + SLIDE_DOOR.openDz * SLIDE_DOOR.open; } }
function syncUI() {
  const set = (id, v) => { const e = $(id); if (e) e.checked = !!v; };
  set('tRoof', roofG.visible); set('tCut', cutOn); set('tLab', labelsG.visible); set('tLight', lightsG.visible);
  set('tDoor', window.SLIDE_DOOR && SLIDE_DOOR.target); set('tRot', controls.autoRotate);
  document.querySelectorAll('#ui button[data-v]').forEach(b => b.classList.toggle('active', b.dataset.v === curView));
}
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function flyTo(v, instant) {
  const to = { p: new THREE.Vector3(...v.p), t: new THREE.Vector3(...v.t), f: v.f };
  if (instant) { camera.position.copy(to.p); controls.target.copy(to.t); camera.fov = v.f; camera.updateProjectionMatrix(); controls.update(); tween = null; return; }
  const dist = camera.position.distanceTo(to.p);
  tween = { t0: performance.now(), dur: Math.min(2200, 700 + dist * 28), p0: camera.position.clone(), t0v: controls.target.clone(), f0: camera.fov, to };
}
function apply(name, instant) {
  const v = VIEWS[name] || VIEWS.sw; curView = VIEWS[name] ? name : 'sw';
  camera.up.set(0, 1, 0);
  roofG.visible = v.roof === undefined ? true : !!v.roof;
  setCut(!!v.cut, instant);
  labelsG.visible = !!v.lab;
  lightsG.visible = !!v.lights || Q.get('lights') === '1';
  setDoor(!!v.door || Q.get('door') === '1', instant);
  closeCard();
  flyTo(v, instant); syncUI();
}
apply(Q.get('view') || 'sw', true);
if (Q.get('roof') !== null) roofG.visible = Q.get('roof') === '1';
if (Q.get('cut') !== null) setCut(Q.get('cut') === '1', true);
if (Q.get('labels') !== null) labelsG.visible = Q.get('labels') === '1';
if (Q.get('ui') === '0') { ['ui', 'uiToggle', 'tools', 'roomCard'].forEach(id => { const e = $(id); e && (e.style.display = 'none'); }); }
syncUI();

/* ---- แผงควบคุม ---- */
document.querySelectorAll('#ui button[data-v]').forEach(b => b.onclick = () => apply(b.dataset.v));
const bind = (id, fn) => { const e = $(id); if (e) e.onchange = ev => { fn(ev.target.checked); syncUI(); }; };
bind('tRoof', on => roofG.visible = on); bind('tCut', on => setCut(on)); bind('tLab', on => labelsG.visible = on);
bind('tLight', on => lightsG.visible = on); bind('tDoor', on => setDoor(on)); bind('tRot', on => controls.autoRotate = on);
controls.autoRotateSpeed = 0.9;
const click = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
click('bReset', () => apply(curView || 'sw'));
click('bShot', () => { renderer.render(scene, camera); const a = document.createElement('a'); a.download = 'โรงผลิตกระสุน_' + (curView || 'view') + '.png'; a.href = renderer.domElement.toDataURL('image/png'); a.click(); });
click('bFull', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); });
click('rcClose', () => closeCard());
const order = ['sw', 'front', 'ne', 'se', 'top', 'cut', 'in_office', 'in_meeting', 'in_prod', 'in_range'];
addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (order[i]) apply(order[i]); }
  else if (k === 'd') { setDoor(!(SLIDE_DOOR.target)); syncUI(); }
  else if (k === 'l') { labelsG.visible = !labelsG.visible; syncUI(); }
  else if (k === 'r') { roofG.visible = !roofG.visible; syncUI(); }
  else if (k === 'c') { setCut(!cutOn); syncUI(); }
  else if (k === 'escape') closeCard();
});

/* ---- คลิกเลือกห้อง / ประตูบานเลื่อน ---- */
const INFO = [
  [/สำนักงาน/, 'ห้องผู้บังคับบัญชา + สำนักงานผู้ปฏิบัติงาน', [['T1', 1, 'โต๊ะทำงาน 1500×800'], ['T2', 4, 'โต๊ะทำงาน 1200×600'], ['C1', 1, 'เก้าอี้พนักพิงสูง'], ['C2', 4, 'เก้าอี้เท้าแขน'], ['C3', 6, 'เก้าอี้รับแขกขาตาย'], ['CB1', 6, 'ชุดตู้บานเลื่อน'], ['CB2', 3, 'ตู้เก็บเอกสาร'], ['P1/P2', 6, 'พาร์ทิชันครึ่งกระจก']]],
  [/ประชุม/, 'ห้องประชุม', [['T3', 1, 'โต๊ะประชุม 4000×1200'], ['C1', 1, 'เก้าอี้หัวโต๊ะ'], ['C2', 14, 'เก้าอี้ประชุมรอบโต๊ะ']]],
  [/\.38/, 'ห้องเก็บกระสุน .38 นิ้ว', [['F2', 4, 'ชั้นเจาะรูเหล็ก 1200×600×2100 (ชิดผนังตะวันตก)']]],
  [/9 มม/, 'ห้องเก็บกระสุน 9 มม.', [['F2', 4, 'ชั้นเจาะรูเหล็ก 1200×600×2100 (ชิดผนังตะวันตก)']]],
  [/กล่อง/, 'ห้องเก็บกล่องบรรจุกระสุน', [['—', 0, 'ไม่มีครุภัณฑ์ประจำอาคาร']]],
  [/ดินปืน/, 'ห้องเก็บดินปืน (ชั่วคราว)', [['F2', 4, 'ชั้นเจาะรูเหล็ก']]],
  [/เตรียมดิน/, 'ห้องเตรียมดิน', [['—', 0, 'ไม่มีครุภัณฑ์ประจำอาคาร']]],
  [/ทางเดินกลาง|^โถง/, 'โถง / ทางสัญจรหลัก', [['ป6', 1, 'ประตูกระจกบานสวิง (ทางเข้า)']]],
  [/ลานพัก/, 'ลานพักหน้าอาคาร (ระเบียง)', [['ทางลาด', 1, 'กว้าง 2.85 ม. ยาว 7.0 ม. พร้อมราวกันตก']]],
  [/สุขาหญิง/, 'ห้องน้ำหญิง', [['ส้วม', 4, 'ห้องสุขา'], ['อ่างล้างหน้า', 3, '']]],
  [/สุขาชาย/, 'ห้องน้ำชาย', [['โถปัสสาวะ', 4, ''], ['ส้วม', 2, ''], ['อ่างล้างหน้า', 3, '']]],
  [/งานระบบ/, 'ห้องงานระบบ', [['—', 0, 'ตู้ควบคุมไฟฟ้า/ระบบ']]],
  [/ห้องทดสอบ/, 'ห้องทดสอบกระสุน (หอ ACP สีแดง สูง +6.50)', [['T1', 1, 'โต๊ะทำงาน'], ['C2', 2, 'เก้าอี้เท้าแขน'], ['C3', 2, 'เก้าอี้รับแขก'], ['CB2', 2, 'ตู้เอกสาร'], ['WS2', 1, 'โต๊ะช่าง'], ['ป11', 1, 'ประตูบานเลื่อน → ตู้ยิง 25 หลา']]],
  [/เครื่องมือ/, 'ห้องเก็บเครื่องมือ', [['F2', 4, 'ชั้นเจาะรูเหล็ก']]],
  [/หัวกระสุน/, 'ห้องเก็บหัวกระสุน/ปลอกกระสุน', [['F2', 4, 'ชั้นเจาะรูเหล็ก']]],
  [/ผลิตกระสุน/, 'ห้องผลิตกระสุน / ตรวจสอบคุณภาพ', [['WS1', 2, 'โต๊ะช่าง + ชั้นวางเครื่องมือ'], ['WS2', 2, 'โต๊ะช่าง'], ['CB2', 4, 'ตู้เอกสาร']]],
  [/ตู้ยิง|^$/, 'ตู้ยิงทดสอบกระสุน ระยะ 25 หลา (22.86 ม.)', [['ป11', 1, 'ประตูบานเลื่อนเหล็ก (คลิกที่บานประตูเพื่อเปิด/ปิด)'], ['เพดาน', 1, 'คสล. 20 ซม. + แผ่นเหล็กกันโด่ง 3 แผ่น'], ['แผ่นรับกระสุน', 1, 'เหล็กหนา 15 มม. เอียง 45° + บ่อทราย']]],
];
function closeCard() { const c = $('roomCard'); if (c) c.classList.remove('show'); if (hi) { scene.remove(hi); hi = null; } }
function findRoom(x, z) {
  let best = null, ba = 1e9;
  (window.ROOMS || []).forEach(r => { if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) { const a = (r[2] - r[0]) * (r[3] - r[1]); if (a < ba) { ba = a; best = r; } } });
  return best;
}
function showRoom(r) {
  let label = (r[6] || '').replace(/\n/g, ' ').trim(); if (!label && r[5] !== 'conc') label = 'ลานพักหน้าอาคาร';
  const hit = INFO.find(i => i[0].test(label)) || [null, label || 'พื้นที่ภายในอาคาร', []];
  const w = r[2] - r[0], d = r[3] - r[1];
  $('rcTitle').textContent = hit[1];
  $('rcMeta').textContent = 'ประมาณ ' + w.toFixed(1) + ' × ' + d.toFixed(1) + ' ม. • ' + (w * d).toFixed(1) + ' ตร.ม. • พื้น +' + (r[5] === 'wood' && label === 'ลานพักหน้าอาคาร' ? '1.00' : '1.05') + ' ม.';
  $('rcList').innerHTML = hit[2].map(e => '<li><b>' + e[0] + '</b>' + (e[1] ? ' × ' + e[1] : '') + '<span>' + e[2] + '</span></li>').join('') || '<li><span>—</span></li>';
  $('roomCard').classList.add('show');
  if (hi) scene.remove(hi);
  hi = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0x2f80ed, transparent: true, opacity: 0.38, depthWrite: false }));
  hi.rotation.x = -Math.PI / 2; hi.position.set((r[0] + r[2]) / 2, FY + 0.04, (r[1] + r[3]) / 2); hi.renderOrder = 9; scene.add(hi);
  const cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, span = Math.max(w, d);
  $('rcZoom').onclick = () => {
    roofG.visible = false; setCut(true); syncUI();
    flyTo({ p: [cx, 4 + span * 0.8, cz + 4 + span * 0.75], t: [cx, 0.9, cz], f: 40 });
  };
}
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let downXY = null;
const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
renderer.domElement.addEventListener('pointerdown', e => { downXY = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downXY || Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 5) return; downXY = null;
  pickAt(e.clientX, e.clientY);
});
function pickAt(cx, cy) {
  const rc = renderer.domElement.getBoundingClientRect();
  mouse.set(((cx - rc.left) / rc.width) * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(mouse, camera);
  const meshes = []; [stat, env, furn, roofG].forEach(g => g.traverse(o => { if (o.isMesh && !o.material.transparent && visible(o)) meshes.push(o); }));
  const h = ray.intersectObjects(meshes, false)[0];
  if (!h) { window.__lastPick = 'none'; return closeCard(); }
  if (h.object.userData.door) { window.__lastPick = 'door'; setDoor(!SLIDE_DOOR.target); syncUI(); return; }
  const r = findRoom(h.point.x, h.point.z);
  window.__lastPick = r ? 'room:' + (r[6] || 'range').replace(/\n/g, ' ') : 'outside';
  if (r) showRoom(r); else closeCard();
}
if (Q.get('pick')) setTimeout(() => { const [a, b] = Q.get('pick').split(',').map(Number); pickAt(vw() * a, vh() * b); document.title += ' [PICK ' + window.__lastPick + ' card=' + ($('roomCard') && $('roomCard').classList.contains('show')) + ']'; }, 400);
renderer.domElement.addEventListener('pointermove', e => {
  if (e.buttons) return; const rc = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(mouse, camera);
  const h = ray.intersectObject(SLIDE_DOOR.leaf, true)[0];
  renderer.domElement.style.cursor = h ? 'pointer' : 'grab';
});

function onResize() { renderer.setSize(vw(), vh()); camera.aspect = vw() / vh(); camera.updateProjectionMatrix(); }
addEventListener('resize', onResize);
if (window.ResizeObserver) new ResizeObserver(onResize).observe(viewEl);   // ปรับเมื่อพับ/ขยายแผงควบคุม
let frames = 0, last = performance.now();
(function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.dur), e = ease(k);
    camera.position.lerpVectors(tween.p0, tween.to.p, e); controls.target.lerpVectors(tween.t0v, tween.to.t, e);
    camera.fov = tween.f0 + (tween.to.f - tween.f0) * e; camera.updateProjectionMatrix();
    if (k >= 1) tween = null;
  }
  if (Math.abs(env.scale.y - cutTarget) > 0.002) env.scale.y += (cutTarget - env.scale.y) * Math.min(1, dt * 7); else env.scale.y = cutTarget;
  if (window.SLIDE_DOOR) { const D = SLIDE_DOOR; D.open += (D.target - D.open) * Math.min(1, dt * 4.5); if (Math.abs(D.open - D.target) < 0.002) D.open = D.target; D.leaf.position.z = D.closedZ + D.openDz * D.open; }
  controls.update(); renderer.render(scene, camera); if (++frames === 3) document.title += ' [READY]';
})();
