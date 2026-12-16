// 3D-weergave van de landschapslijn Oud Meer: echt AHN-terrein, echte punten.
// Niets in dit beeld is verzonnen: lagen verschijnen pas als ze in
// _landschapslijn/lagen.csv staan.
import { laadTerrein, route, HORIZONT, BODEM_KLASSE, fmt } from './landschapslijn-terrein.js';

const stage = document.getElementById('l3d-stage');
const kaartje = document.getElementById('l3d-kaartje');
const overzichtUrl = document.getElementById('l3d-script').dataset.overzicht;
const fout = () => { document.getElementById('l3d-fout').style.display = 'grid'; };

let THREE, OrbitControls;
try {
  THREE = await import('three');
  ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
} catch (e) { fout(); throw e; }

const data = JSON.parse(document.getElementById('ll-data').textContent);
const punten = data.punten.filter(p => p.RD_x != null);
const T = await laadTerrein(stage.dataset.terrein);

// --- coördinaten: 1 eenheid = 10 m, noord = -z ---
const S = 10;
const cx = (T.xmin + T.xmax) / 2, cy = (T.ymin + T.ymax) / 2;
const basis = Math.floor(T.lo) - 0.5;
let ex = 6;
const wx = x => (x - cx) / S;
const wz = y => (cy - y) / S;
const wy = h => (h - basis) * ex / S;
const halfB = (T.xmax - T.xmin) / S / 2, halfD = (T.ymax - T.ymin) / S / 2;

// --- renderer ---
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { fout(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 6; controls.maxDistance = 400;
scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a40, 1.6));
const zon = new THREE.DirectionalLight(0xffffff, 1.6); zon.position.set(-60, 80, -40); scene.add(zon);

// --- terrein (geschaald in y met de overdrijving) ---
const land = new THREE.Group(); scene.add(land);
const LAAG = new THREE.Color('#9cbf7f'), HOOG = new THREE.Color('#e9d6a0'), BODEM = new THREE.Color('#6d6650');
{
  const pos = new Float32Array(T.nx * T.ny * 3), col = new Float32Array(T.nx * T.ny * 3);
  for (let r = 0; r < T.ny; r++) for (let k = 0; k < T.nx; k++) {
    const i = r * T.nx + k, [x, y] = T.rd(r, k);
    pos.set([wx(x), (T.h[i] - basis) / S, wz(y)], i * 3);
    const c = T.water[i] ? BODEM : LAAG.clone().lerp(HOOG, Math.min(1, Math.max(0, (T.h[i] - T.lo) / (T.hi - T.lo))));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const idx = [];
  for (let r = 0; r < T.ny - 1; r++) for (let k = 0; k < T.nx - 1; k++) {
    const a = r * T.nx + k, b = a + 1, c = a + T.nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  land.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));

  // zijkanten: neutrale grond, zonder verzonnen lagen
  const onder = (T.lo - 3 - basis) / S, zij = [];
  const rand = (r, k) => { const [x, y] = T.rd(r, k); return [wx(x), (T.h[r * T.nx + k] - basis) / S, wz(y)]; };
  const strook = cellen => { for (let i = 0; i < cellen.length - 1; i++) {
    const a = rand(...cellen[i]), b = rand(...cellen[i + 1]);
    zij.push(...a, ...b, b[0], onder, b[2], ...a, b[0], onder, b[2], a[0], onder, a[2]); } };
  strook([...Array(T.nx).keys()].map(k => [0, k]));
  strook([...Array(T.nx).keys()].map(k => [T.ny - 1, k]).reverse());
  strook([...Array(T.ny).keys()].map(r => [r, 0]).reverse());
  strook([...Array(T.ny).keys()].map(r => [r, T.nx - 1]));
  const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.Float32BufferAttribute(zij, 3)); zg.computeVertexNormals();
  land.add(new THREE.Mesh(zg, new THREE.MeshLambertMaterial({ color: '#c2a878', side: THREE.DoubleSide })));

  // open water per plas, op het geschatte peil
  T.plassen.forEach((p, n) => {
    const w = [], y = (p.peil - basis) / S;
    for (let r = 0; r < T.ny; r++) for (let k = 0; k < T.nx; k++) {
      if (T.water[r * T.nx + k] !== n + 1) continue;
      const [x, yy] = T.rd(r, k), h = T.cel / S / 2 + 0.05, X = wx(x), Z = wz(yy);
      w.push(X - h, y, Z - h, X - h, y, Z + h, X + h, y, Z + h, X - h, y, Z - h, X + h, y, Z + h, X + h, y, Z - h);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3));
    land.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: '#2f78a8', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })));
  });

  // de route als lijn over het terrein
  const { monsters } = route(punten, T, 5);
  const lp = monsters.map(s => new THREE.Vector3(wx(s.x), ((s.water ? s.water.peil : s.h) - basis) / S + 0.03, wz(s.y)));
  const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineDashedMaterial({ color: '#191c16', dashSize: 0.8, gapSize: 0.5 }));
  lijn.computeLineDistances();
  land.add(lijn);
}

// --- markeringen op het terrein ---
const merken = new THREE.Group(); scene.add(merken);
const plaats = [];
for (const p of punten) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 20),
    new THREE.MeshLambertMaterial({ color: p.soort === 'wandje' ? '#c47a0e' : '#4a9130' }));
  merken.add(m); plaats.push({ obj: m, p, lift: 0.06 });
  if (p.water_m_NAP != null) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 28), new THREE.MeshBasicMaterial({ color: '#1a6a96' }));
    w.rotation.x = Math.PI / 2; merken.add(w); plaats.push({ obj: w, p, lift: 0.1 });
  }
}
function zetHoogte() {
  land.scale.y = ex;
  for (const q of plaats) q.obj.position.set(wx(q.p.RD_x), wy(T.hoogte(q.p.RD_x, q.p.RD_y)) + q.lift, wz(q.p.RD_y));
}

// --- dieren die we zelf bij een punt zagen (eigen veldwaarnemingen) ---
// Het plaatje volgt uit de tekst in de kolom dieren; de tekst zelf blijft
// leidend en staat in het kaartje. Geen punt zonder waarneming krijgt een dier.
const fauna = new THREE.Group(); scene.add(fauna);
const dierBasis = document.getElementById('l3d-script').dataset.dieren || '/assets/img/dieren/';
const texLoader = new THREE.TextureLoader();
function dierSprite(bestand, schaal, altijdZichtbaar) {
  const tex = texLoader.load(dierBasis + bestand); tex.anisotropy = 4;
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: !altijdZichtbaar }));
  s.scale.set(schaal, schaal, schaal); fauna.add(s);
  return s;
}
// Dieren die over de grond lopen (ree, haas): langzaam wandelend rond hun punt.
const dieren = [];
// Overvliegende buizerds: die laten we echt rondjes zweven boven hun punt.
const vogels = [];
function grondDier(bestand, p, schaal, rx, ry, snelheid) {
  return { obj: dierSprite(bestand, schaal, false), bx: p.RD_x, by: p.RD_y,
    rx, ry, snelheid, fase: Math.random() * Math.PI * 2, lift: schaal * 0.44, schaal };
}
for (const p of punten) {
  if (!p.dieren) continue;
  const t = String(p.dieren);
  if (/buizerd|roofvogel|vogel/i.test(t)) {
    const n = Math.min(5, Math.max(1, parseInt(t, 10) || 3)); // "3 overvliegende buizerds" -> 3
    const cx = wx(p.RD_x), cz = wz(p.RD_y), baseH = T.hoogte(p.RD_x, p.RD_y);
    for (let j = 0; j < n; j++) {
      vogels.push({ obj: dierSprite('buizerd-vlucht.svg', 1.5, false), cx, cz, baseH,
        straal: 5 + j * 2.5 + Math.random() * 2, lift: 20 + Math.random() * 8,
        snelheid: (0.12 + Math.random() * 0.06) * (j % 2 ? -1 : 1), fase: Math.random() * Math.PI * 2 });
    }
  } else if (/\bree\b/i.test(t)) {
    dieren.push(grondDier('ree-grond.svg', p, 2.6, 16, 12, 0.16));
  } else if (/haas|konijn/i.test(t)) {
    dieren.push(grondDier('haas-grond.svg', p, 1.8, 11, 8, 0.3));
  }
}

// --- begroeiing: ter illustratie (grove den, heide/gras, riet) ---
// Niet ingemeten: soort en plek per plant zijn niet gemeten. Dit maakt het
// beeld herkenbaar als het beboste Oud Meer met een open ven, meer niet.
const INF = 1e9, nxv = T.nx, nyv = T.ny, wDist = new Float32Array(nxv * nyv);
for (let i = 0; i < nxv * nyv; i++) wDist[i] = T.water[i] ? 0 : INF;
const relax = (i, j, d) => { if (wDist[j] + d < wDist[i]) wDist[i] = wDist[j] + d; };
for (let r = 0; r < nyv; r++) for (let k = 0; k < nxv; k++) { const i = r * nxv + k;
  if (r > 0) { relax(i, i - nxv, 1); if (k > 0) relax(i, i - nxv - 1, 1.4142); if (k < nxv - 1) relax(i, i - nxv + 1, 1.4142); } if (k > 0) relax(i, i - 1, 1); }
for (let r = nyv - 1; r >= 0; r--) for (let k = nxv - 1; k >= 0; k--) { const i = r * nxv + k;
  if (r < nyv - 1) { relax(i, i + nxv, 1); if (k > 0) relax(i, i + nxv - 1, 1.4142); if (k < nxv - 1) relax(i, i + nxv + 1, 1.4142); } if (k < nxv - 1) relax(i, i + 1, 1); }
let zaad = 20261125 >>> 0;
const rng = () => (zaad = (zaad * 1664525 + 1013904223) >>> 0) / 4294967296;
const celM = T.cel;
const naarPunt = (x, y) => { let m = Infinity; for (const p of punten) { const d = Math.hypot(p.RD_x - x, p.RD_y - y); if (d < m) m = d; } return m; };
// Zones uit de luchtfoto en de veldkennis (coordinaten in RD). Dit stuurt alleen
// hoe het beeld begroeid is, niet de bodemdata. Roze = meer bos, blauw =
// dekzandrug (open), geel = meer heide.
const inVak = (x, y, x1, x2, y1, y2) => x >= x1 && x <= x2 && y >= y1 && y <= y2;
const bosVak = (x, y) => x < 159330 || y > 391990 || y < 391672;
const zandVak = (x, y) => inVak(x, y, 159300, 159545, 391772, 391880);
const heideVak = (x, y) => inVak(x, y, 159560, 160095, 391882, 391978) || inVak(x, y, 160115, 160360, 391675, 391820);
// Zachte ruis (kenmerken van ~70 m) voor open plekken in het bos. Het echte
// bos staat niet overal: rond het ven en in de zandvlakte is het open.
function ruis(x, y) {
  const s = 1 / 70, xi = Math.floor(x * s), yi = Math.floor(y * s), xf = x * s - xi, yf = y * s - yi;
  const hh = (a, b) => { let n = (a * 374761393 + b * 668265263) >>> 0; n = ((n ^ (n >>> 13)) * 1274126177) >>> 0; return (n % 1000) / 1000; };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hh(xi, yi), b = hh(xi + 1, yi), c = hh(xi, yi + 1), d = hh(xi + 1, yi + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
const pijn = [], struik = [], riet = [];
for (let r = 0; r < nyv; r += 2) for (let k = 0; k < nxv; k += 2) {
  const i = r * nxv + k; if (T.water[i]) continue;
  const [bx, by] = T.rd(r, k);
  const x = bx + (rng() - 0.5) * celM * 1.6, y = by + (rng() - 0.5) * celM * 1.6;
  const dw = wDist[i] * celM, dp = naarPunt(x, y), h = T.hoogte(x, y);
  // Bosdichtheid: open rond het ven (lage dw) en in de open plekken (lage ruis),
  // daarna bijgestuurd door de zones uit de luchtfoto.
  let bos = Math.min(1, dw / 130) * (0.15 + 0.85 * ruis(x, y));
  if (bosVak(x, y)) bos = Math.max(bos, 0.55 + 0.3 * ruis(x, y)); // roze: meer bos
  if (heideVak(x, y)) bos = Math.min(bos, 0.18);                  // geel: open heide
  if (zandVak(x, y)) bos = Math.min(bos, 0.05);                   // blauw: open dekzandrug
  if (dw < celM * 1.6 && dp > 6) { if (rng() < 0.5) riet.push({ x, y, h, s: 0.7 + rng() * 0.6 }); }
  else if (bos < 0.22) {
    const kans = zandVak(x, y) ? 0.05 : heideVak(x, y) ? 0.3 : 0.16; // dekzand bijna kaal, heide dicht, anders gras
    if (dp > 7 && rng() < kans) struik.push({ x, y, h, s: 0.7 + rng() * 0.7 });
  }
  else if (dp > 16 && rng() < bos * 0.6) pijn.push({ x, y, h, s: 0.75 + rng() * 0.6, rot: rng() * 6.283 });
  else if (dp > 10 && rng() < 0.06) struik.push({ x, y, h, s: 0.6 + rng() * 0.5 });
}
const veg = new THREE.Group(); scene.add(veg);
const sjabloon = new THREE.Object3D();
const kroonGeo = new THREE.ConeGeometry(0.34, 1.25, 7), stamGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.4, 5);
const struikGeo = new THREE.ConeGeometry(0.22, 0.42, 6), rietGeo = new THREE.ConeGeometry(0.05, 0.75, 4);
const kroon = new THREE.InstancedMesh(kroonGeo, new THREE.MeshLambertMaterial({ color: '#3f5d34' }), Math.max(1, pijn.length));
const stam = new THREE.InstancedMesh(stamGeo, new THREE.MeshLambertMaterial({ color: '#5a4632' }), Math.max(1, pijn.length));
const struikMesh = new THREE.InstancedMesh(struikGeo, new THREE.MeshLambertMaterial({ color: '#8a8a54' }), Math.max(1, struik.length));
const rietMesh = new THREE.InstancedMesh(rietGeo, new THREE.MeshLambertMaterial({ color: '#b7a56a' }), Math.max(1, riet.length));
kroon.count = pijn.length; stam.count = pijn.length; struikMesh.count = struik.length; rietMesh.count = riet.length;
veg.add(stam, kroon, struikMesh, rietMesh);
function zetVeg() {
  pijn.forEach((t, n) => { const gy = wy(t.h);
    sjabloon.rotation.set(0, t.rot, 0); sjabloon.scale.set(t.s, t.s, t.s);
    sjabloon.position.set(wx(t.x), gy + 0.4 * t.s / 2, wz(t.y)); sjabloon.updateMatrix(); stam.setMatrixAt(n, sjabloon.matrix);
    sjabloon.position.set(wx(t.x), gy + (0.4 + 1.25 / 2) * t.s, wz(t.y)); sjabloon.updateMatrix(); kroon.setMatrixAt(n, sjabloon.matrix);
  });
  sjabloon.rotation.set(0, 0, 0);
  struik.forEach((t, n) => { sjabloon.scale.set(t.s, t.s, t.s); sjabloon.position.set(wx(t.x), wy(t.h) + 0.42 * t.s / 2, wz(t.y)); sjabloon.updateMatrix(); struikMesh.setMatrixAt(n, sjabloon.matrix); });
  riet.forEach((t, n) => { sjabloon.scale.set(t.s, t.s, t.s); sjabloon.position.set(wx(t.x), wy(t.h) + 0.75 * t.s / 2, wz(t.y)); sjabloon.updateMatrix(); rietMesh.setMatrixAt(n, sjabloon.matrix); });
  for (const m of [stam, kroon, struikMesh, rietMesh]) m.instanceMatrix.needsUpdate = true;
}
zetVeg();

// --- omgevingsdieren: niet door ons bij een punt gezien ---
// B: soorten die GBIF in de omgeving kent (2016 tot 2026), op een plek die bij
// hun leefgebied past. C: naamloze sfeerdieren (vogeltjes, vlinders). De
// legenda zegt duidelijk dat dit geen eigen puntwaarnemingen zijn.
const omgeving = [];
let venPeil = null; const venCellen = [];
{
  let bestN = -1, best = -1;
  T.plassen.forEach((pl, n) => { if ((pl.cellen || 0) > best) { best = pl.cellen || 0; bestN = n; } });
  if (bestN >= 0) {
    venPeil = T.plassen[bestN].peil;
    for (let r = 0; r < T.ny; r++) for (let k = 0; k < T.nx; k++)
      if (T.water[r * T.nx + k] === bestN + 1) { const [x, y] = T.rd(r, k); venCellen.push([x, y]); }
  }
}
const kiesWater = () => venCellen[Math.floor(rng() * venCellen.length)];
if (venCellen.length) {
  for (let j = 0; j < 3; j++) { const [x, y] = kiesWater(); // kuifeend op het ven
    omgeving.push({ obj: dierSprite('eend-zwem.svg', 1.6, false), type: 'water', x, y, fase: rng() * 6.28, snelheid: 0.04 + rng() * 0.03, straal: 2 + rng() * 2, lift: 0.5, schaal: 1.6 }); }
  for (let j = 0; j < 2; j++) { const [x, y] = kiesWater(); // libel boven het water
    omgeving.push({ obj: dierSprite('libel.svg', 0.9, false), type: 'libel', x, y, fase: rng() * 6.28, snelheid: 1.1 + rng() * 0.4, straal: 2, schaal: 0.9 }); }
}
// levendbarende hagedis op de droge heide (bij punt 5)
omgeving.push({ obj: dierSprite('hagedis.svg', 1.1, false), type: 'grond', x: 160020, y: 391945, fase: rng() * 6.28, snelheid: 0.35, straal: 1.4, lift: 0.3, schaal: 1.1 });
// sfeer: vogeltjes in het bos
for (let j = 0; j < 4; j++) { const x = 159150 + rng() * 150, y = 391760 + rng() * 200;
  omgeving.push({ obj: dierSprite('vogeltje.svg', 0.8, false), type: 'vlieg', x, y, fase: rng() * 6.28, snelheid: 0.5 + rng() * 0.3, straal: 2 + rng() * 2, lift: 6 + rng() * 5, schaal: 0.8 }); }
// sfeer: vlinders boven de open plekken en de heide
for (let j = 0; j < 4; j++) { const x = 159550 + rng() * 550, y = 391700 + rng() * 260;
  omgeving.push({ obj: dierSprite('vlinder.svg', 0.7, false), type: 'vlieg', x, y, fase: rng() * 6.28, snelheid: 0.3 + rng() * 0.2, straal: 3 + rng() * 3, lift: 1.5 + rng() * 2, schaal: 0.7 }); }

// --- boorkern (1 eenheid = 13 cm), opgetild boven het geselecteerde punt ---
const kern = new THREE.Group(); scene.add(kern);
const CM = 1 / 13;
let kernT = 0, huidig = 0;
function bouwKern(p) {
  kern.clear(); kernT = 0;
  const diepLaag = Math.max(0, ...p.lagen.map(l => l.tot_cm || 0));
  // Met gemeten lagen: tot de diepste laag. Zonder: een kolom van 120 cm,
  // gekleurd naar bodemtype (geen verzonnen laagdieptes).
  const diepte = p.lagen.length ? Math.max(diepLaag, p.water_cm_onder_maaiveld || 0) : 120;
  if (p.lagen.length) {
    for (const l of p.lagen) {
      const h = ((l.tot_cm ?? l.van_cm) - l.van_cm) * CM;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, h, 24),
        new THREE.MeshLambertMaterial({ color: horizont(l)[1] }));
      m.position.y = (diepte - l.tot_cm) * CM + h / 2; kern.add(m);
    }
  } else {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, diepte * CM, 24),
      new THREE.MeshLambertMaterial({ color: bodem(p)[1] }));
    m.position.y = diepte * CM / 2; kern.add(m);
  }
  if (p.water_cm_onder_maaiveld != null) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.1, 8, 28), new THREE.MeshBasicMaterial({ color: '#1a6a96' }));
    r.rotation.x = Math.PI / 2; r.position.y = (diepte - p.water_cm_onder_maaiveld) * CM; kern.add(r);
  }
  kern.userData.top = diepte * CM;
}

// --- pinnen en kaartje ---
// Alles in het kaartje wordt met DOM-elementen en textContent gebouwd:
// tekst uit de CSV komt nooit als HTML in de pagina.
function maak(tag, attrs = {}, ...kinderen) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const kind of kinderen) if (kind != null && kind !== false) e.append(kind);
  return e;
}
const leeg = () => maak('span', { class: 'll-leeg', text: 'nog aan te vullen' });
const veld = v => (v == null || v === '' ? leeg() : String(v));
const slug = v => String(v).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
const horizont = l => HORIZONT[l.horizont] || HORIZONT[l.klasse] || HORIZONT.onbekend;
const bodem = p => BODEM_KLASSE[p.bodemklasse] || BODEM_KLASSE.onbekend;

const pinnen = punten.map((p, i) => {
  const b = document.createElement('button');
  b.className = 'l3d__pin' + (p.soort === 'wandje' ? ' is-wandje' : '');
  b.textContent = p.punt; b.setAttribute('aria-label', `Punt ${p.punt}`);
  b.onclick = () => { stopWandel(); kies(i, true); };
  stage.appendChild(b); return b;
});
// Schuif de camera mee naar een punt: houd kijkrichting en afstand, verplaats
// alleen het middelpunt zodat de boorkern van het punt in beeld komt.
function richtOp(p) {
  const top = kern.userData.top || 5;
  const doel = new THREE.Vector3(wx(p.RD_x), wy(T.hoogte(p.RD_x, p.RD_y)) + top * 0.5 + 1, wz(p.RD_y));
  camera.position.add(doel.clone().sub(controls.target));
  controls.target.copy(doel);
  controls.update();
}

function kies(i, volg = false) {
  huidig = i; const p = punten[i];
  pinnen.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

  let lagen;
  if (p.lagen.length) {
    const lijst = maak('ul', { class: 'l3d__lagen' }, ...p.lagen.map(l => {
      const kleur = maak('i');
      kleur.style.background = horizont(l)[1];
      const tekst = [`${l.van_cm} tot ${l.tot_cm} cm · ${horizont(l)[0]}`, l.grondsoort, l.kleur].filter(Boolean).join(', ');
      return maak('li', {}, kleur, tekst);
    }));
    lagen = maak('div', {}, lijst,
      maak('p', { class: 'l3d__bron', text: 'Grenzen bij benadering, afgelezen van de boorfoto\'s (25 november 2026).' }));
  } else {
    const kleur = maak('i');
    Object.assign(kleur.style, { display: 'inline-block', width: '14px', height: '14px', borderRadius: '2px', verticalAlign: 'middle', marginRight: '6px', background: bodem(p)[1] });
    lagen = maak('div', {},
      maak('p', {}, kleur, `Kolom gekleurd naar bodemtype: ${bodem(p)[0]}.`),
      maak('p', { class: 'll-leeg', text: 'Voor deze boring zijn nog geen lagen uitgewerkt.' }));
  }
  const waterTekst = p.water_cm_onder_maaiveld != null
    ? `${p.water_cm_onder_maaiveld} cm onder maaiveld (${fmt(p.water_m_NAP)} m NAP)`
    : (p.notitie && String(p.notitie).includes('nat') ? String(p.notitie) : null);
  const naast = p.naast_lijn_m > 5 ? `, ${p.naast_lijn_m} m ${p.naast_kant}` : '';

  const vorig = maak('button', { class: 'l3d__knop', type: 'button', text: '← Vorig' });
  const volgend = maak('button', { class: 'l3d__knop', type: 'button', text: 'Volgend →' });
  vorig.onclick = () => { stopWandel(); kies((huidig + punten.length - 1) % punten.length, true); };
  volgend.onclick = () => { stopWandel(); kies((huidig + 1) % punten.length, true); };
  const link = maak('a', { text: 'Alles over dit punt in het overzicht' });
  link.href = `${overzichtUrl}#punt-${encodeURIComponent(slug(p.punt))}`;

  const gegevens = maak('dl', { class: 'll-punt__gegevens' });
  const rij = (label, waarde) => { if (waarde != null && waarde !== '') gegevens.append(maak('dt', { text: label }), maak('dd', {}, String(waarde))); };
  rij('Bodemtype', p.bodemtype);
  rij('Bodemkaart', p.bodemkaart);
  rij('Landschap', p.landschap);
  rij('Natuurtype', p.natuurtype);
  rij('Water', waterTekst);
  if (p.boordiepte_cm) rij('Geboorde diepte', `tot ${p.boordiepte_cm} cm`);
  rij('Begroeiing', p.begroeiing);
  rij('Dieren', p.dieren);

  kaartje.replaceChildren(
    maak('h2', { text: p.soort === 'wandje' ? 'Podzolwandje' : `Boring ${p.punt}` }),
    maak('p', { class: 'l3d__meta', text: `${p.afstand_m} m langs de lijn${naast} · ${fmt(p.hoogte_AHN_m_NAP)} m NAP` }),
    maak('h3', { text: 'Bodemlagen' }),
    lagen,
    gegevens,
    maak('div', { class: 'l3d__nav' }, vorig, volgend),
    maak('p', { class: 'l3d__bron' }, link),
  );
  bouwKern(p);
  if (volg && !wandelt) richtOp(p);
}

// --- camera ---
function pas(az, el) {
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const doel = new THREE.Vector3(0, wy(T.lo), 0);
  const hoeken = [];
  for (const x of [-halfB, halfB]) for (const y of [wy(T.lo - 3), wy(T.hi)]) for (const z of [-halfD, halfD]) hoeken.push(new THREE.Vector3(x, y, z));
  let lo = 5, hi = 800;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2; camera.position.copy(dir).multiplyScalar(mid).add(doel); camera.lookAt(doel); camera.updateMatrixWorld();
    const past = hoeken.every(c => { const v = c.clone().project(camera); return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.9; });
    if (past) hi = mid; else lo = mid;
  }
  camera.position.copy(dir).multiplyScalar(hi).add(doel); controls.target.copy(doel); controls.update();
}
const overzicht = () => { const smal = stage.clientWidth / stage.clientHeight < 1.1; pas(smal ? -0.35 : -0.55, smal ? 0.75 : 0.6); };

const pad = route(punten, T, 5).monsters;
let wandelt = false, wandelF = 0, wandelDuur = 28; // wandelF: voortgang 0..1; wandelDuur: seconden voor de hele lijn
const wandelKnop = document.getElementById('l3d-wandel');
function stopWandel() { wandelt = false; wandelKnop.setAttribute('aria-pressed', 'false'); wandelKnop.textContent = 'Wandel de lijn'; controls.enabled = true; }
wandelKnop.onclick = () => {
  if (wandelt) return stopWandel();
  wandelt = true; wandelF = 0; controls.enabled = false; zetEx(6); // normale hoogte tijdens het lopen
  wandelKnop.setAttribute('aria-pressed', 'true'); wandelKnop.textContent = 'Stop de wandeling'; kies(0);
};
document.getElementById('l3d-overzicht').onclick = () => { stopWandel(); zetEx(6); overzicht(); };

// --- volledig scherm ---
const volKnop = document.getElementById('l3d-vol');
const beeld = stage.closest('.l3d__beeld');
const volActief = () => document.fullscreenElement || document.webkitFullscreenElement;
if (!(beeld.requestFullscreen || beeld.webkitRequestFullscreen)) {
  volKnop.hidden = true;
} else {
  volKnop.onclick = () => {
    if (volActief()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (beeld.requestFullscreen || beeld.webkitRequestFullscreen).call(beeld);
  };
  const volWissel = () => {
    const aan = !!volActief();
    volKnop.setAttribute('aria-pressed', aan);
    volKnop.textContent = aan ? 'Verlaat volledig scherm' : 'Volledig scherm';
    formaat(); overzicht();
  };
  document.addEventListener('fullscreenchange', volWissel);
  document.addEventListener('webkitfullscreenchange', volWissel);
}

// --- regen ---
const regenKnop = document.getElementById('l3d-regen');
const DRUPPELS = 900, rp = new Float32Array(DRUPPELS * 6);
const druppels = Array.from({ length: DRUPPELS }, () => [(Math.random() * 2 - 1) * halfB, Math.random() * 25, (Math.random() * 2 - 1) * halfD]);
const regenGeo = new THREE.BufferGeometry(); regenGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const regen = new THREE.LineSegments(regenGeo, new THREE.LineBasicMaterial({ color: '#4a90c2' }));
regen.visible = false; regen.frustumCulled = false; scene.add(regen);
regenKnop.onclick = () => { regen.visible = !regen.visible; regenKnop.setAttribute('aria-pressed', regen.visible); };

// De hoogte staat vast op 6x overdreven.
function zetEx(waarde) { ex = waarde; zetHoogte(); zetVeg(); }

// --- wandelsnelheid ---
const tempoSchuif = document.getElementById('l3d-tempo'), tempoUit = document.getElementById('l3d-tempo-uit');
const zetTempo = () => { wandelDuur = 56 / +tempoSchuif.value; tempoUit.textContent = `~${Math.round(wandelDuur)} s`; };
tempoSchuif.oninput = zetTempo; zetTempo();

// --- formaat ---
function formaat() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
let vorigeB = 0;
new ResizeObserver(() => { formaat(); if (Math.abs(stage.clientWidth - vorigeB) > 40) { vorigeB = stage.clientWidth; overzicht(); } }).observe(stage);

zetHoogte(); formaat(); overzicht(); vorigeB = stage.clientWidth;
let hash = '';
try { hash = decodeURIComponent(location.hash).toLowerCase(); } catch { /* ongeldig adres: begin bij het eerste punt */ }
const start = punten.findIndex(p => '#punt-' + slug(p.punt) === hash);
kies(Math.max(0, start));

// --- animatie ---
const v = new THREE.Vector3();
let laatst = performance.now();
renderer.setAnimationLoop(nu => {
  const dt = Math.min((nu - laatst) / 1000, 0.05); laatst = nu;
  if (wandelt) {
    wandelF = Math.min(1, wandelF + dt / wandelDuur); // tempo volgt de wandelsnelheid-schuif
    const f = wandelF;
    const i = Math.min(pad.length - 1, Math.floor(f * (pad.length - 1)));
    const s = pad[i], d = pad[Math.min(pad.length - 1, i + 6)];
    let dichtst = 0; punten.forEach((p, j) => { if (Math.hypot(p.RD_x - s.x, p.RD_y - s.y) < Math.hypot(punten[dichtst].RD_x - s.x, punten[dichtst].RD_y - s.y)) dichtst = j; });
    if (dichtst !== huidig) kies(dichtst);
    const hs = s.water ? s.water.peil : s.h;
    // Verder terug en hoger naarmate de boorkern bij het punt hoger is, zodat
    // de hele tube in beeld blijft tijdens het lopen (diepe boringen zijn lang).
    const topH = kern.userData.top || 5;
    camera.position.set(wx(s.x) - 9, wy(hs) + 12 + topH * 0.55, wz(s.y) + 24 + topH);
    controls.target.set(wx(d.x), wy(T.hoogte(d.x, d.y)) + 4 + topH * 0.3, wz(d.y)); camera.lookAt(controls.target);
    if (f >= 1) stopWandel();
  } else controls.update();

  if (regen.visible) {
    druppels.forEach((q, i) => {
      q[1] -= dt * 14;
      const grond = wy(T.hoogte(q[0] * S + cx, cy - q[2] * S));
      if (q[1] < grond) q[1] = grond + 18 + Math.random() * 6;
      rp.set([q[0], q[1], q[2], q[0], q[1] + 0.6, q[2]], i * 6);
    });
    regenGeo.attributes.position.needsUpdate = true;
  }

  const p = punten[huidig];
  kernT = Math.min(1, kernT + dt * 1.6);
  kern.position.set(wx(p.RD_x), wy(T.hoogte(p.RD_x, p.RD_y)) + (1 - Math.pow(1 - kernT, 3)) * 1.4, wz(p.RD_y));
  kern.scale.y = Math.max(0.01, kernT);

  for (const d of dieren) {
    const a = d.fase + nu / 1000 * d.snelheid;
    const x = d.bx + Math.cos(a) * d.rx, y = d.by + Math.sin(a * 1.3) * d.ry; // langzaam rondwandelen
    const vx = -Math.sin(a) * d.rx;                                            // loopt het naar links of rechts?
    d.obj.scale.x = (vx < 0 ? -1 : 1) * d.schaal;                              // silhouet draait mee met de looprichting
    d.obj.position.set(wx(x), wy(T.hoogte(x, y)) + d.lift + Math.sin(nu / 1000 * 2.4 + d.fase) * 0.05, wz(y));
  }
  for (const v of vogels) {
    const a = v.fase + nu / 1000 * v.snelheid;
    v.obj.position.set(v.cx + Math.cos(a) * v.straal, wy(v.baseH) + v.lift + Math.sin(nu / 1000 * 0.6 + v.fase) * 0.9, v.cz + Math.sin(a) * v.straal * 0.7);
  }
  for (const o of omgeving) {
    const t = nu / 1000, a = o.fase + t * o.snelheid;
    const x = o.x + Math.cos(a) * o.straal;
    if (o.type === 'water') {
      const y = o.y + Math.sin(a) * o.straal;
      o.obj.scale.x = (Math.sin(a) < 0 ? -1 : 1) * o.schaal;
      o.obj.position.set(wx(x), wy(venPeil) + o.lift + Math.sin(t * 1.4 + o.fase) * 0.04, wz(y));
    } else if (o.type === 'libel') {
      const y = o.y + Math.sin(a * 1.7) * o.straal;
      o.obj.position.set(wx(x), wy(venPeil) + 1.2 + Math.sin(t * 3 + o.fase) * 0.3, wz(y));
    } else if (o.type === 'grond') {
      const y = o.y + Math.sin(a * 2) * o.straal;
      o.obj.scale.x = (Math.sin(a) < 0 ? -1 : 1) * o.schaal;
      o.obj.position.set(wx(x), wy(T.hoogte(x, y)) + o.lift, wz(y));
    } else { // vlieg: vogeltje of vlinder
      const y = o.y + Math.sin(a * 1.3) * o.straal;
      o.obj.position.set(wx(x), wy(T.hoogte(o.x, o.y)) + o.lift + Math.sin(t * 2 + o.fase) * 0.5, wz(y));
    }
  }

  punten.forEach((q, i) => {
    const top = i === huidig ? (kern.userData.top || 5) + 2.2 : 1.6;
    v.set(wx(q.RD_x), wy(T.hoogte(q.RD_x, q.RD_y)) + top, wz(q.RD_y)).project(camera);
    const b = pinnen[i];
    b.hidden = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
    b.style.left = (v.x + 1) / 2 * stage.clientWidth + 'px';
    b.style.top = (1 - v.y) / 2 * stage.clientHeight + 'px';
    b.style.zIndex = i === huidig ? 2 : 1;
  });
  renderer.render(scene, camera);
});
