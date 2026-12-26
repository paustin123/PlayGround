import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const $ = (s) => document.querySelector(s);
const game = $('#game'), start = $('#start'), end = $('#end');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x171b1b);
scene.fog = new THREE.Fog(0x171b1b, 42, 105);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, .08, 180);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.35 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
game.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9d8e0, 0x51483b, 1.35));
const moonFill = new THREE.DirectionalLight(0xc1d4e5, 1.15);
moonFill.position.set(-25, 38, 20);
moonFill.castShadow = true;
moonFill.shadow.mapSize.set(2048, 2048);
moonFill.shadow.camera.left = -48; moonFill.shadow.camera.right = 48;
moonFill.shadow.camera.top = 48; moonFill.shadow.camera.bottom = -48;
moonFill.shadow.bias = -.00025;
scene.add(moonFill);

const mat = {
  wall: new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: .88 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xb4a47f, roughness: .52, metalness: .12 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x60452e, roughness: .48 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x38291d, roughness: .42 }),
  marble: new THREE.MeshStandardMaterial({ color: 0x777974, roughness: .27, metalness: .08 }),
  cloth: new THREE.MeshStandardMaterial({ color: 0x59645f, roughness: .95 }),
  brass: new THREE.MeshStandardMaterial({ color: 0x9d7843, roughness: .26, metalness: .78 }),
  skin: new THREE.MeshStandardMaterial({ color: 0x8c9288, roughness: .68 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x71899a, emissive: 0x526d7e, emissiveIntensity: .7, roughness: .2 })
};
const colliders = [];
function box(x, y, z, sx, sy, sz, material = mat.wall, solid = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = sy > .12;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (solid) colliders.push({ minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2 });
  return mesh;
}
function addLamp(x, y, z, color = 0xffd69a, power = 2.2, distance = 15) {
  const lamp = new THREE.PointLight(color, power, distance, 1.7);
  lamp.position.set(x, y, z);
  scene.add(lamp);
  return lamp;
}
function wallZ(z, x1, x2, gaps = []) {
  gaps.sort((a, b) => a[0] - b[0]);
  let cursor = x1;
  for (const [a, b] of gaps) {
    if (a > cursor) box((cursor + a) / 2, 3.5, z, a - cursor, 7, .42, mat.wall);
    box((a + b) / 2, 6.35, z, b - a, 2.3, .42, mat.wall);
    cursor = b;
  }
  if (cursor < x2) box((cursor + x2) / 2, 3.5, z, x2 - cursor, 7, .42, mat.wall);
}
function wallX(x, z1, z2, gaps = []) {
  gaps.sort((a, b) => a[0] - b[0]);
  let cursor = z1;
  for (const [a, b] of gaps) {
    if (a > cursor) box(x, 3.5, (cursor + a) / 2, .42, 7, a - cursor, mat.wall);
    box(x, 6.35, (a + b) / 2, .42, 2.3, b - a, mat.wall);
    cursor = b;
  }
  if (cursor < z2) box(x, 3.5, (cursor + z2) / 2, .42, 7, z2 - cursor, mat.wall);
}

// Blackwood Manor: a two-wing, three-storey-feeling mansion footprint with a broad central hall.
const BOUNDS = { minX: -36, maxX: 36, minZ: -28, maxZ: 28 };
box(0, -.2, 0, 72, .4, 56, mat.marble, false);
box(0, 7.1, 0, 72, .5, 56, mat.wall, false);
wallZ(-28, -36, 36); wallZ(28, -36, 36, [[-3, 3]]); wallX(-36, -28, 28); wallX(36, -28, 28);
// Grand hall / gallery partitions keep real doorways open for navigation.
wallX(-10, -28, 28, [[-7, 1], [17, 25]]);
wallX(10, -28, 28, [[-24, -16], [-7, 1], [17, 25]]);
wallZ(-10, -36, 36, [[-25, -17], [-5, 5], [17, 25]]);
wallZ(10, -36, 36, [[-25, -17], [-5, 5], [17, 25]]);
wallX(-24, -28, 28, [[-20, -12], [8, 16]]);
wallX(24, -28, 28, [[-20, -12], [8, 16]]);
wallZ(-20, -36, -24, [[-33, -27]]); wallZ(20, 24, 36, [[27, 33]]);
// Floor borders, ceiling coves, and gallery beams.
for (const z of [-27.25, 27.25]) box(0, 6.55, z, 71, .28, .32, mat.trim, false);
for (const x of [-35.25, 35.25]) box(x, 6.55, 0, .32, .28, 55, mat.trim, false);
for (let x = -32; x <= 32; x += 8) {
  box(x, 6.72, 0, .22, .2, 55, mat.trim, false);
}
// Bright enough to navigate; warm pools of light contrast against cool moonlight at the windows.
const roomLights = [];
for (const [x, z] of [[0, 0], [-18, 0], [18, 0], [-30, -23], [-30, 0], [-30, 23], [30, -23], [30, 0], [30, 23], [0, -23], [0, 23]]) {
  const fixture = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.055, .08, .85, 10), mat.brass);
  stem.position.y = 5.85; fixture.add(stem);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(.48, 16, 10), new THREE.MeshStandardMaterial({ color: 0xffe6b4, emissive: 0xffb95d, emissiveIntensity: 1.25, roughness: .28 }));
  shade.scale.y = .48; shade.position.y = 5.25; fixture.add(shade);
  fixture.position.set(x, 0, z); scene.add(fixture);
  roomLights.push(addLamp(x, 4.85, z, 0xffd299, x === 0 && z === 0 ? 4.2 : 2.6, 20));
}
// Tall, cold window panes with brass mullions, placed as decoration above blocked exterior wall segments.
for (const side of [-1, 1]) for (let z = -22; z <= 22; z += 8) {
  const pane = box(side * 35.72, 3.6, z, .06, 3.4, 4.2, mat.glass, false);
  box(side * 35.65, 3.6, z, .12, 3.65, .12, mat.trim, false);
  box(side * 35.65, 3.6, z, .12, .12, 4.3, mat.trim, false);
  addLamp(side * 34.8, 3.8, z, 0x9fc6e5, .42, 8);
}

// Richly furnished rooms; every solid prop contributes to the same player/creature collision world.
const hideables = [];
function table(x, z, sx = 3.2, sz = 2.2) {
  box(x, 1.55, z, sx, .22, sz, mat.darkWood);
  for (const dx of [-sx * .42, sx * .42]) for (const dz of [-sz * .38, sz * .38])
    box(x + dx, .76, z + dz, .16, 1.5, .16, mat.wood);
  hideables.push({ pos: new THREE.Vector3(x, .78, z), type: 'table' });
}
function bed(x, z, angle = 0) {
  const frame = box(x, .38, z, 4.8, .55, 3, mat.darkWood);
  frame.rotation.y = angle;
  const mattress = box(x, .78, z, 4.55, .28, 2.8, mat.cloth);
  mattress.rotation.y = angle;
  const duvet = box(x, .96, z - .48, 3.1, .12, 2.72, new THREE.MeshStandardMaterial({ color: 0x7b827b, roughness: .97 }));
  duvet.rotation.y = angle;
  hideables.push({ pos: new THREE.Vector3(x, .8, z), type: 'bed' });
}
function wardrobe(x, z) {
  box(x, 1.7, z, 2.4, 3.4, 1.6, mat.darkWood);
  box(x, 1.72, z - .84, 1.04, 3.15, .12, mat.wood);
  box(x + .65, 1.72, z - .84, 1.04, 3.15, .12, mat.wood);
  box(x, 1.72, z - .94, .08, .3, .08, mat.brass);
  hideables.push({ pos: new THREE.Vector3(x, 1.15, z - 1.65), type: 'closet' });
}
function bookcase(x, z, angle = 0) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, .65), mat.darkWood);
  base.position.y = 1.55; group.add(base);
  for (let y = .55; y < 3; y += .72) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.08, .1, .72), mat.wood); shelf.position.set(0, y, 0); group.add(shelf);
  }
  group.position.set(x, 0, z); group.rotation.y = angle; scene.add(group);
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  colliders.push({ minX: x - (3.2 * c + .65 * s) / 2, maxX: x + (3.2 * c + .65 * s) / 2, minZ: z - (3.2 * s + .65 * c) / 2, maxZ: z + (3.2 * s + .65 * c) / 2 });
  for (let i = 0; i < 13; i++) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(.15 + Math.random() * .14, .42 + Math.random() * .28, .4), new THREE.MeshStandardMaterial({ color: [0x6a3b2e, 0x38485a, 0x807044, 0x4c5546][i % 4], roughness: .8 }));
    book.position.set(-1.35 + i * .22, .82 + Math.floor(i / 5) * .72, .03); group.add(book);
  }
}
for (const [x, z] of [[-29, -21], [-29, 1], [-29, 22], [29, -21], [29, 1], [29, 22], [-17, -22], [17, 22]]) table(x, z);
for (const [x, z, a] of [[-29, -4, 0], [29, -4, Math.PI], [-29, 14, 0], [29, 14, Math.PI], [-17, 23, 0], [17, -23, Math.PI]]) bed(x, z, a);
for (const [x, z] of [[-33, -14], [-33, 12], [33, -14], [33, 12]]) wardrobe(x, z);
bookcase(-17, -12, Math.PI / 2); bookcase(17, 12, Math.PI / 2);
// Console tables, paintings, columns, rugs and a grand staircase-like centerpiece.
for (const [x, z] of [[-18, -8], [-18, 8], [18, -8], [18, 8]]) {
  box(x, .72, z, 4.4, .18, 1.15, mat.wood);
  box(x, .35, z, 3.8, .55, .8, mat.darkWood);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(.18, .28, .48, 12), mat.brass);
  vase.position.set(x, 1.05, z); scene.add(vase);
}
for (const x of [-7, 7]) for (const z of [-7, 7]) {
  const column = new THREE.Mesh(new THREE.CylinderGeometry(.42, .55, 6.35, 16), mat.trim);
  column.position.set(x, 3.15, z); column.castShadow = true; column.receiveShadow = true; scene.add(column);
  colliders.push({ minX: x - .58, maxX: x + .58, minZ: z - .58, maxZ: z + .58 });
}
for (const [x, z, sx, sz] of [[0, 0, 11, 6], [-29, -21, 7, 5], [29, 21, 7, 5], [-29, 21, 7, 5], [29, -21, 7, 5]]) {
  const rug = new THREE.Mesh(new THREE.BoxGeometry(sx, .035, sz), new THREE.MeshStandardMaterial({ color: 0x563e32, roughness: .97 }));
  rug.position.set(x, .025, z); scene.add(rug);
}
// Wall sconces and framed paintings make the giant hall legible from a distance.
for (const side of [-1, 1]) for (const z of [-17, -2, 13]) {
  const x = side * 35.55;
  box(x, 3.35, z, .13, 1.55, 2.2, mat.darkWood, false);
  box(x - side * .08, 3.35, z, .05, 1.28, 1.92, new THREE.MeshStandardMaterial({ color: 0x70624f, roughness: .9 }), false);
  const sconce = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe6c1, emissive: 0xffb85b, emissiveIntensity: 1.6 }));
  sconce.position.set(x - side * .3, 3.3, z + 1.65); scene.add(sconce);
  addLamp(x - side * .45, 3.4, z + 1.65, 0xffc77d, 1.15, 11);
}

const breakers = [];
const breakerPositions = [[-32, -6], [32, 7], [0, -25]];
function makeBreaker(index, [x, z]) {
  const panel = box(x, 1.7, z, .9, 1.9, .22, mat.brass);
  const plate = box(x, 1.72, z - .14, .58, 1.45, .08, mat.darkWood);
  const lever = box(x, 1.68, z - .22, .18, .48, .12, new THREE.MeshStandardMaterial({ color: 0xb9c0b9, metalness: .45, roughness: .35 }));
  breakers.push({ pos: new THREE.Vector3(x, 1.7, z - .8), on: false, lever, panel, index });
}
breakerPositions.forEach((p, i) => makeBreaker(i, p));

// Front entrance is open in the collision shell; the locked door slides aside when all breakers are restored.
const exitPos = new THREE.Vector3(0, 1.2, 25.5);
const exitDoor = box(0, 2.2, 27.72, 5.7, 4.2, .28, mat.darkWood, false);
const exitFrameMat = mat.trim;
box(-3.15, 2.7, 27.6, .35, 5.4, .55, exitFrameMat, false);
box(3.15, 2.7, 27.6, .35, 5.4, .55, exitFrameMat, false);
box(0, 5.35, 27.6, 6.6, .35, .55, exitFrameMat, false);
const exitGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.7, .08), new THREE.MeshBasicMaterial({ color: 0x382b1c }));
exitGlow.position.set(0, 2.2, 27.52); scene.add(exitGlow);

// Monster mesh stays completely dormant and unseen for the first five seconds.
const monster = new THREE.Group();
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.43, 1.2, 6, 10), mat.skin); torso.position.y = 1.25; monster.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(.43, 20, 16), mat.skin); head.position.y = 2.25; head.scale.set(.9, 1.18, .85); monster.add(head);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd69a });
for (const x of [-.15, .15]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), eyeMat); eye.position.set(x, 2.3, .38); monster.add(eye); }
for (const x of [-.56, .56]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.13, 1.05, 4, 8), mat.skin); arm.position.set(x, 1.25, .02); arm.rotation.z = x > 0 ? -.12 : .12; monster.add(arm); }
monster.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
monster.position.set(29, 0, -22); monster.visible = false; scene.add(monster);

let keys = {}, started = false, dead = false, won = false, hiding = false, hiddenSpot = null;
let flash = true, battery = 100, noise = 0, breakersOn = 0, monsterState = 'patrol';
let last = performance.now(), yaw = Math.PI, pitch = 0, monsterSpawnAt = 0, monsterSpawned = false;
const player = new THREE.Vector3(0, 1.7, 22);
camera.position.copy(player);
const flashLight = new THREE.SpotLight(0xfff0d7, 48, 32, .5, .48, 1.2);
flashLight.castShadow = true; flashLight.shadow.mapSize.set(innerWidth < 900 ? 512 : 1024, innerWidth < 900 ? 512 : 1024);
flashLight.shadow.bias = -.00018; flashLight.position.copy(player); scene.add(flashLight); scene.add(flashLight.target);
const dustCount = matchMedia('(max-width:900px)').matches ? 140 : 240;
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) { dustPositions[i * 3] = Math.random() * 64 - 32; dustPositions[i * 3 + 1] = Math.random() * 5 + .5; dustPositions[i * 3 + 2] = Math.random() * 48 - 24; }
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe4bb, size: .035, transparent: true, opacity: .43, depthWrite: false })));

const PLAYER_RADIUS = .42;
function blocked(x, z, radius = PLAYER_RADIUS) {
  if (x < BOUNDS.minX + radius || x > BOUNDS.maxX - radius || z < BOUNDS.minZ + radius || z > BOUNDS.maxZ - radius) return true;
  for (const c of colliders) {
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) return true;
  }
  return false;
}
function moveWithCollision(position, dx, dz, radius = PLAYER_RADIUS) {
  const nx = position.x + dx;
  if (!blocked(nx, position.z, radius)) position.x = nx;
  const nz = position.z + dz;
  if (!blocked(position.x, nz, radius)) position.z = nz;
}
// Coarse, precomputed walkable grid gives the creature a real route through open doorways instead of phasing through walls.
const GRID = { cell: 2, minX: -36, minZ: -28, cols: 36, rows: 28 };
const gridWalkable = new Uint8Array(GRID.cols * GRID.rows);
function gridWorld(i) { return { x: GRID.minX + (i % GRID.cols + .5) * GRID.cell, z: GRID.minZ + (Math.floor(i / GRID.cols) + .5) * GRID.cell }; }
function worldGrid(x, z) {
  const col = Math.max(0, Math.min(GRID.cols - 1, Math.floor((x - GRID.minX) / GRID.cell)));
  const row = Math.max(0, Math.min(GRID.rows - 1, Math.floor((z - GRID.minZ) / GRID.cell)));
  return row * GRID.cols + col;
}
for (let i = 0; i < gridWalkable.length; i++) { const p = gridWorld(i); gridWalkable[i] = blocked(p.x, p.z, .5) ? 0 : 1; }
function findPath(from, to) {
  const source = worldGrid(from.x, from.z), target = worldGrid(to.x, to.z);
  const queue = new Int32Array(gridWalkable.length), parent = new Int32Array(gridWalkable.length), seen = new Uint8Array(gridWalkable.length);
  parent.fill(-1);
  let head = 0, tail = 0;
  if (!gridWalkable[source]) return [];
  queue[tail++] = source; seen[source] = 1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < tail && !seen[target]) {
    const at = queue[head++], col = at % GRID.cols, row = Math.floor(at / GRID.cols);
    for (const [dx, dz] of dirs) {
      const x = col + dx, z = row + dz;
      if (x < 0 || x >= GRID.cols || z < 0 || z >= GRID.rows) continue;
      const next = z * GRID.cols + x;
      if (seen[next] || !gridWalkable[next]) continue;
      seen[next] = 1; parent[next] = at; queue[tail++] = next;
    }
  }
  if (!seen[target]) return [];
  const path = [];
  for (let at = target; at !== source && at !== -1; at = parent[at]) path.push(gridWorld(at));
  path.reverse();
  return path;
}
let monsterPath = [], pathIndex = 0, pathTimer = 0;
const patrolPoints = [[-29, -23], [-30, 0], [-29, 22], [0, -3], [29, 22], [30, 0], [29, -23]];
let patrolIndex = 0;
function updateObjective() {
  $('#objtext').textContent = breakersOn === 3 ? 'The front entrance is unlocked — reach it' : `Restore the breakers · ${breakersOn}/3`;
}
function finish(win) {
  if (dead || won) return;
  won = win; dead = !win; started = false;
  if (document.pointerLockElement) document.exitPointerLock();
  end.classList.remove('hidden');
  $('#endEyebrow').textContent = win ? 'NIGHT SURVIVED' : 'YOU WERE FOUND';
  $('#endTitle').textContent = win ? 'YOU ESCAPED' : 'HUSH';
  $('#endText').textContent = win ? 'The doors open into the night. Behind you, the manor settles back into silence.' : 'The house keeps what it catches.';
}
function interact() {
  if (!started) return;
  if (hiding) { hiding = false; hiddenSpot = null; camera.position.y = 1.7; return; }
  const spot = hideables.find(h => Math.hypot(h.pos.x - camera.position.x, h.pos.z - camera.position.z) < 2.4);
  if (spot) {
    hiding = true; hiddenSpot = spot;
    camera.position.set(spot.pos.x, spot.type === 'closet' ? 1.3 : 1.05, spot.pos.z);
    noise = Math.max(0, noise - 18);
    return;
  }
  const breaker = breakers.find(b => !b.on && b.pos.distanceTo(camera.position) < 2.15);
  if (breaker) {
    breaker.on = true; breakersOn++;
    breaker.lever.material.color.setHex(0x63d979);
    breaker.lever.material.emissive = new THREE.Color(0x236b31);
    breaker.lever.material.emissiveIntensity = .8;
    breaker.lever.rotation.z = -.55;
    noise = Math.max(noise, 48);
    if (breakersOn === 3) {
      exitDoor.visible = false; exitGlow.material.color.setHex(0x7ad78a);
      addLamp(0, 2.5, 26.3, 0x7aff9c, 3.4, 12);
    }
    updateObjective();
    return;
  }
  if (breakersOn === 3 && camera.position.distanceTo(exitPos) < 3.3) finish(true);
}
$('#startBtn').addEventListener('click', () => {
  start.classList.add('hidden'); started = true; monsterSpawnAt = performance.now() + 5000;
  if (matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock?.();
});
$('#restartBtn').addEventListener('click', () => location.reload());

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'KeyE' && !e.repeat) interact();
  if (e.code === 'KeyF' && !e.repeat) flash = !flash;
  if (e.code === 'Escape' && document.pointerLockElement) document.exitPointerLock();
});
addEventListener('keyup', e => { keys[e.code] = false; });
// Input reset handlers are attached after touch variables are initialized below.
renderer.domElement.addEventListener('click', () => {
  if (started && !hiding && matchMedia('(pointer:fine)').matches && !document.pointerLockElement) renderer.domElement.requestPointerLock?.();
});
addEventListener('mousemove', e => {
  if (document.pointerLockElement === renderer.domElement && !hiding) {
    yaw -= e.movementX * .0022; pitch = THREE.MathUtils.clamp(pitch - e.movementY * .002, -1.22, 1.22);
  }
});

const joystick = $('#joystick'), stick = $('#stick'), joy = { x: 0, y: 0 };
function joyMove(e) {
  const r = joystick.getBoundingClientRect(), t = e.touches?.[0] || e;
  const x = t.clientX - (r.left + r.width / 2), y = t.clientY - (r.top + r.height / 2);
  const len = Math.hypot(x, y), scale = Math.min(len, 38) / (len || 1);
  joy.x = x * scale / 38; joy.y = y * scale / 38;
  stick.style.transform = `translate(${joy.x * 32}px,${joy.y * 32}px)`;
}
let joyPointer = null;
joystick.addEventListener('pointerdown', e => {
  e.preventDefault(); joyPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); joyMove(e);
});
joystick.addEventListener('pointermove', e => {
  if (e.pointerId === joyPointer) { e.preventDefault(); joyMove(e); }
});
function releaseJoystick(e) {
  if (e.pointerId !== joyPointer) return;
  joyPointer = null; joy.x = joy.y = 0; stick.style.transform = '';
}
joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);
// Keep legacy touch events as a fallback for embedded previews with partial Pointer Events support.
joystick.addEventListener('touchstart', e => { e.preventDefault(); joyMove(e); }, { passive: false });
joystick.addEventListener('touchmove', e => { e.preventDefault(); joyMove(e); }, { passive: false });
joystick.addEventListener('touchend', () => { joy.x = joy.y = 0; stick.style.transform = ''; });
$('#actionBtn').addEventListener('pointerdown', e => { e.preventDefault(); interact(); });
$('#flashBtn').addEventListener('pointerdown', e => { e.preventDefault(); flash = !flash; });
let touchRun = false;
const runBtn = $('#runBtn');
runBtn.addEventListener('pointerdown', e => { e.preventDefault(); touchRun = true; runBtn.setPointerCapture(e.pointerId); });
runBtn.addEventListener('pointerup', () => { touchRun = false; });
runBtn.addEventListener('pointercancel', () => { touchRun = false; });
let tx = null, ty = null;
addEventListener('blur', () => { keys = {}; touchRun = false; joy.x = joy.y = 0; stick.style.transform = ''; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { keys = {}; touchRun = false; joy.x = joy.y = 0; stick.style.transform = ''; }
});
renderer.domElement.addEventListener('touchstart', e => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
renderer.domElement.addEventListener('touchmove', e => {
  if (tx !== null && e.touches.length === 1) {
    yaw -= (e.touches[0].clientX - tx) * .004; pitch = THREE.MathUtils.clamp(pitch - (e.touches[0].clientY - ty) * .004, -1.22, 1.22);
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }
}, { passive: true });
renderer.domElement.addEventListener('touchend', () => { tx = ty = null; });

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (started && !dead && !won) {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const move = new THREE.Vector3();
      if (!hiding) {
      if (keys.KeyW || keys.ArrowUp) move.add(forward);
      if (keys.KeyS || keys.ArrowDown) move.sub(forward);
      if (keys.KeyA || keys.ArrowLeft) move.sub(right);
      if (keys.KeyD || keys.ArrowRight) move.add(right);
      // joy.y is positive when the stick is pushed down, so it maps to backward movement.
      move.addScaledVector(right, joy.x).addScaledVector(forward, -joy.y);
    }
    let running = (keys.ShiftLeft || keys.ShiftRight || touchRun) && !hiding;
    if (move.lengthSq() > .001) {
      move.normalize();
      const speed = running ? 5.2 : 3.25;
      moveWithCollision(player, move.x * speed * dt, move.z * speed * dt);
      noise = Math.min(100, noise + (running ? 30 : 8) * dt);
    } else noise = Math.max(0, noise - 23 * dt);
    camera.position.x = player.x; camera.position.z = player.z;
    camera.position.y = hiding ? player.y : 1.7 + (running && move.lengthSq() > .001 ? Math.sin(now * .015) * .035 : 0);
    $('#noiseFill').style.width = `${noise}%`;

    if (flash && battery > 0) battery = Math.max(0, battery - 1.05 * dt);
    else if (!flash && battery < 100) battery = Math.min(100, battery + .55 * dt);
    $('#batteryFill').style.width = `${battery}%`;
    flashLight.visible = flash && battery > 0;
    flashLight.position.copy(camera.position);
    const direction = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    flashLight.target.position.copy(camera.position).add(direction);
    flashLight.intensity = flash && battery > 0 ? 92 : 0;

    if (!monsterSpawned && now >= monsterSpawnAt) {
      monsterSpawned = true; monster.visible = true; monster.position.set(29, 0, -24);
      monsterPath = []; pathTimer = 0;
    }
    if (monsterSpawned) {
      const dx = player.x - monster.position.x, dz = player.z - monster.position.z;
      const dist = Math.hypot(dx, dz);
      const hearsPlayer = !hiding && (noise > 27 || breakersOn > 0 && noise > 8);
      if (hearsPlayer) monsterState = 'hunt';
      else if (monsterState === 'hunt' && (hiding || noise < 5)) monsterState = 'search';
      pathTimer -= dt;
      if (pathTimer <= 0 || monsterState === 'hunt' && pathTimer < .12) {
        let target;
        if (monsterState === 'hunt' && !hiding) target = player;
        else {
          const patrol = patrolPoints[patrolIndex];
          target = new THREE.Vector3(patrol[0], 0, patrol[1]);
          if (Math.hypot(target.x - monster.position.x, target.z - monster.position.z) < 1.7) {
            patrolIndex = (patrolIndex + 1) % patrolPoints.length;
            const next = patrolPoints[patrolIndex]; target = new THREE.Vector3(next[0], 0, next[1]);
          }
        }
        monsterPath = findPath(monster.position, target); pathIndex = 0; pathTimer = monsterState === 'hunt' ? .48 : 1.4;
      }
      if (pathIndex < monsterPath.length) {
        const waypoint = monsterPath[pathIndex];
        const vx = waypoint.x - monster.position.x, vz = waypoint.z - monster.position.z;
        const step = Math.hypot(vx, vz);
        if (step < .32) pathIndex++;
        else {
          const speed = monsterState === 'hunt' ? 3.3 + breakersOn * .12 : 1.25;
          moveWithCollision(monster.position, vx / step * speed * dt, vz / step * speed * dt, .5);
          monster.lookAt(waypoint.x, 1.3, waypoint.z);
        }
      }
      if (!hiding && dist < 1.35) finish(false);
    }
    if (breakersOn === 3 && Math.hypot(player.x - exitPos.x, player.z - exitPos.z) < 2.8) finish(true);
    const danger = !monsterSpawned ? 'THE HOUSE IS QUIET' : Math.hypot(player.x - monster.position.x, player.z - monster.position.z) < 7 ? 'CREATURE NEAR' : Math.hypot(player.x - monster.position.x, player.z - monster.position.z) < 15 ? 'SOMETHING IS MOVING' : 'THE HOUSE IS QUIET';
    $('#dangerText').textContent = danger;
    $('#pulse').style.background = danger === 'CREATURE NEAR' ? '#e75a4f' : '#c29c68';
    $('#pulse').style.boxShadow = danger === 'CREATURE NEAR' ? '0 0 15px #e75a4f' : '0 0 10px #c29c68';
    const prompt = $('#prompt'); prompt.classList.remove('show');
    if (hiding) { prompt.textContent = 'E — LEAVE HIDING'; prompt.classList.add('show'); }
    else {
      const spot = hideables.find(h => Math.hypot(h.pos.x - player.x, h.pos.z - player.z) < 2.4);
      const breaker = breakers.find(b => !b.on && b.pos.distanceTo(camera.position) < 2.15);
      if (spot) { prompt.textContent = 'E — HIDE'; prompt.classList.add('show'); }
      else if (breaker) { prompt.textContent = 'E — RESTORE BREAKER'; prompt.classList.add('show'); }
      else if (breakersOn === 3 && Math.hypot(player.x - exitPos.x, player.z - exitPos.z) < 3.3) { prompt.textContent = 'E — OPEN THE FRONT DOOR'; prompt.classList.add('show'); }
    }
    $('#vignette').style.background = danger === 'CREATURE NEAR'
      ? 'radial-gradient(circle at center,transparent 28%,rgba(90,8,8,.35) 74%,rgba(30,0,0,.82) 100%)'
      : 'radial-gradient(circle at center,transparent 38%,rgba(0,0,0,.22) 78%,rgba(0,0,0,.55) 100%)';
  }
  renderer.render(scene, camera);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.35 : 1.75));
});
requestAnimationFrame(animate);
