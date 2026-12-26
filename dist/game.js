import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const game=document.querySelector('#game'), start=document.querySelector('#start'), end=document.querySelector('#end');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x080b0a); scene.fog=new THREE.FogExp2(0x080b0a,.035);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.05,80); camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth<900?1.25:1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.72;renderer.setClearColor(0x090b0a,1);game.appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight(0x7a8a80,0x17140f,.32);scene.add(hemi);
scene.environment=null;
const materials={wall:new THREE.MeshStandardMaterial({color:0x303531,roughness:.88,metalness:.03}),wood:new THREE.MeshStandardMaterial({color:0x3d2b1d,roughness:.72,metalness:.04}),metal:new THREE.MeshStandardMaterial({color:0x454b48,roughness:.58,metalness:.48}),cloth:new THREE.MeshStandardMaterial({color:0x171c1a,roughness:.96}),skin:new THREE.MeshStandardMaterial({color:0x888a7c,roughness:.68})};
function box(x,y,z,sx,sy,sz,mat=materials.wall){let m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
// House shell
box(0,2.5,-12,24,.2,.3); box(0,2.5,12,24,.2,.3); box(-12,2.5,0,.3,5,24); box(12,2.5,0,.3,5,24);
for(let i=-9;i<=9;i+=3){box(i,1.25,-12,2.7,2.5,.25);box(i,1.25,12,2.7,2.5,.25)}
for(let i=-9;i<=9;i+=3){box(-12,1.25,i,.25,2.5,2.7);box(12,1.25,i,.25,2.5,2.7)}
// floor / ceiling texture-like boards
const floorMat=new THREE.MeshStandardMaterial({color:0x252019,roughness:.9});box(0,-.12,0,24,.2,24,floorMat);
for(let i=-11;i<12;i+=1.5)box(i,.01,0,.025,.012,23,new THREE.MeshStandardMaterial({color:0x171711,roughness:1}));
// Faint dust suspended in the beam of the flashlight
const dustCount=matchMedia('(max-width:900px)').matches?160:260;
const dustPositions=new Float32Array(dustCount*3);
for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()*20)-10;dustPositions[i*3+1]=.5+Math.random()*3.4;dustPositions[i*3+2]=(Math.random()*20)-10}
const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xb9c2b5,size:.018,transparent:true,opacity:.38,depthWrite:false,sizeAttenuation:true}));scene.add(dust);
// rooms/dividers and doors
function wallZ(z,x1,x2,door=false){if(door){box((x1+x2)/2,1.25,z,(x2-x1)-2.4,2.5,.18);box(x1+(x2-x1)/2,2.28,z,(x2-x1),.45,.18)}else box((x1+x2)/2,1.25,z,x2-x1,2.5,.18)}
box(-5,1.25,0,0.18,2.5,10);box(5,1.25,-3,0.18,2.5,7);box(5,1.25,8,0.18,2.5,7);
box(-4,1.25,-5,6.1,.2,.18);box(8,1.25,-5,7.8,.2,.18);box(-8,1.25,5,7.8,.2,.18);box(1,1.25,5,11.8,.2,.18);
// door gaps represented by open frames
box(-5,1.25,-7,.18,2.5,2.8);box(-5,1.25,3,.18,2.5,3.8);
// furniture
const hideables=[];
function table(x,z){let t=new THREE.Group();let top=box(x,1,z,3, .16,2,materials.wood);t.add(top);for(let dx of [-1.25,1.25])for(let dz of [-.75,.75]){let leg=box(x+dx,.5,z+dz,.12,1,.12,materials.wood);t.add(leg)}hideables.push({pos:new THREE.Vector3(x,.78,z),type:'table',mesh:top});}
table(-8,-8);table(8,8);table(-8,2);table(8,-9);
function bed(x,z,rot=0){let g=new THREE.Group();let frame=box(x,.35,z,4,.35,2.2,materials.wood);let mattress=box(x,.65,z,3.8,.35,2.1,materials.cloth);g.rotation.y=rot;hideables.push({pos:new THREE.Vector3(x,.75,z),type:'bed',mesh:mattress});}
bed(8,-1);bed(-8,9);
function wardrobe(x,z){let c=box(x,1.4,z,2.2,2.8,1.6,materials.wood);box(x,.05,z,2.3,.1,1.7,materials.wood);hideables.push({pos:new THREE.Vector3(x,1,z),type:'closet',mesh:c});}
wardrobe(-9,-3);wardrobe(9,4);
// props and atmosphere
for(let i=0;i<30;i++){let x=((i*7.31)%22)-11,z=((i*5.77)%22)-11;if(Math.abs(x)>11||Math.abs(z)>11)continue;box(x,.012,z,.35,.02,.025,new THREE.MeshStandardMaterial({color:i%3?0x151712:0x4b4438,roughness:1}))}
// breakers
const breakers=[];const breakerPositions=[[-10,-10],[10,-7],[10,10]];
function makeBreaker(i,p){let g=new THREE.Group();let unit=box(p[0],1.1,p[1],.65,1.5,.25,materials.metal);let switchMesh=box(p[0],1.15,p[1]-.14,.25,.32,.08,new THREE.MeshStandardMaterial({color:0x8f9c93,emissive:0x1b261f,emissiveIntensity:.4}));scene.remove(unit);scene.remove(switchMesh);g.add(unit);g.add(switchMesh);scene.add(g);breakers.push({pos:new THREE.Vector3(p[0],1.1,p[1]),on:false,mesh:switchMesh,group:g});}
breakerPositions.forEach(makeBreaker);
// Exit
const exit=box(11,1.2,11,2.1,2.4,.15,new THREE.MeshStandardMaterial({color:0x202820,emissive:0x182117,emissiveIntensity:.3}));const exitPos=new THREE.Vector3(11,1.2,11);
// Monster
const monster=new THREE.Group();const torso=box(0,0,0,.9,2.2,.7,materials.skin);torso.position.y=1.2;torso.visible=false;monster.add(torso);scene.add(monster);
const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),materials.skin);head.position.y=2.65;head.scale.set(.9,1.15,.85);monster.add(head);
const eyeMat=new THREE.MeshBasicMaterial({color:0xdde5d8});for(let x of [-.15,.15]){let eye=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),eyeMat);eye.position.set(x,2.72,.43);monster.add(eye)}
for(let x of [-.65,.65]){let arm=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,2.4,8),materials.skin);arm.position.set(x,1.25,.05);arm.rotation.z=x>0?-0.12:0.12;monster.add(arm)}
monster.position.set(8,0,-10);
monster.visible=false;

let keys={},started=false,dead=false,won=false,hiding=false,hiddenSpot=null,flash=true,battery=100,noise=0,breakersOn=0,monsterState='search',last=performance.now(),yaw=0,pitch=0,monsterSpawnAt=0,monsterSpawned=false;
const pos=new THREE.Vector3(0,1.7,9);camera.position.copy(pos); 
const flashLight=new THREE.SpotLight(0xe6efe2,5.2,21,.46,.58,1.35);flashLight.castShadow=true;flashLight.shadow.mapSize.set(innerWidth<900?512:1024,innerWidth<900?512:1024);flashLight.shadow.bias=-0.00018;flashLight.shadow.normalBias=.018;flashLight.position.copy(pos);scene.add(flashLight);scene.add(flashLight.target);
function addLight(x,z,power=1){let l=new THREE.PointLight(0xb7c6b1,power*1.2,9,2);l.position.set(x,2.2,z);l.castShadow=false;scene.add(l);return l}
const lobbyLight=addLight(0,8,.8), lights=[addLight(-8,-8,.35),addLight(8,-6,.35),addLight(-8,8,.35)];

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='KeyF')flash=!flash;if(e.code==='Escape'&&document.pointerLockElement)document.exitPointerLock()});addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(started&&!hiding&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock()});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!hiding){yaw-=e.movementX*.0022;pitch-=e.movementY*.0020;pitch=Math.max(-1.25,Math.min(1.25,pitch));}});
function interact(){if(hiding){hiding=false;hiddenSpot=null;return}let dir=new THREE.Vector3();camera.getWorldDirection(dir);const center=camera.position.clone().add(dir.multiplyScalar(1.1));
let spot=hideables.find(h=>h.pos.distanceTo(center)<1.65);if(spot&&spot.pos.distanceTo(camera.position)<2.1){hiding=true;hiddenSpot=spot;camera.position.copy(spot.pos);camera.position.y=1.05;if(spot.type==='closet')camera.position.y=1.25;return}
let br=breakers.find(b=>b.pos.distanceTo(center)<1.8);if(br&&!br.on){br.on=true;breakersOn++;br.mesh.material.color.setHex(0x2fb85a);br.mesh.material.emissive.setHex(0x55aa66);br.mesh.position.y+=.18;noise=Math.max(noise,55);updateObjective();if(breakersOn===3)addLight(0,10,1.8)}
if(breakersOn===3&&camera.position.distanceTo(exitPos)<2.2)finish(true)}
function updateObjective(){document.querySelector('#objtext').textContent=breakersOn===3?'Reach the front door':'Restore the breakers · '+breakersOn+'/3'}
function finish(win){won=win;dead=!win;started=false;end.classList.remove('hidden');document.querySelector('#endEyebrow').textContent=win?'NIGHT SURVIVED':'YOU WERE FOUND';document.querySelector('#endTitle').textContent=win?'YOU ESCAPED':'HUSH';document.querySelector('#endText').textContent=win?'The front door unlocks behind you. You leave the house—but something heard you call out.':'The house keeps what it catches.'}
document.querySelector('#startBtn').onclick=()=>{start.classList.add('hidden');started=true;monsterSpawnAt=performance.now()+5000;renderer.domElement.requestPointerLock?.()};document.querySelector('#restartBtn').onclick=()=>location.reload();
// touch
let joy={x:0,y:0},joyActive=false;const joystick=document.querySelector('#joystick'),stick=document.querySelector('#stick');function joyMove(e){let r=joystick.getBoundingRect(),t=e.touches?.[0]||e;let x=t.clientX-(r.left+r.width/2),y=t.clientY-(r.top+r.height/2);let len=Math.hypot(x,y),m=Math.min(len,38);joy.x=x/(len||1)*m/38;joy.y=y/(len||1)*m/38;stick.style.transform=`translate(${joy.x*32}px,${joy.y*32}px)`}joystick.addEventListener('touchstart',e=>{joyActive=true;joyMove(e)});joystick.addEventListener('touchmove',joyMove);joystick.addEventListener('touchend',()=>{joyActive=false;joy.x=joy.y=0;stick.style.transform=''});
document.querySelector('#actionBtn').addEventListener('touchstart',e=>{e.preventDefault();interact()});document.querySelector('#flashBtn').addEventListener('touchstart',e=>{e.preventDefault();flash=!flash});let touchRun=false;document.querySelector('#runBtn').addEventListener('touchstart',()=>touchRun=true);document.querySelector('#runBtn').addEventListener('touchend',()=>touchRun=false);
let touchYaw=0,touchPitch=0;let tx0=null,ty0=null;renderer.domElement.addEventListener('touchstart',e=>{if(e.touches.length===1){tx0=e.touches[0].clientX;ty0=e.touches[0].clientY}});renderer.domElement.addEventListener('touchmove',e=>{if(tx0!=null&&e.touches.length===1){yaw-=((e.touches[0].clientX-tx0)*.004);pitch-=((e.touches[0].clientY-ty0)*.004);pitch=Math.max(-1.25,Math.min(1.25,pitch));tx0=e.touches[0].clientX;ty0=e.touches[0].clientY}});renderer.domElement.addEventListener('touchend',()=>tx0=null);

function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.05);last=now;if(started&&!dead&&!won){camera.rotation.set(pitch,yaw,0);
 let forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));let right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let move=new THREE.Vector3();if(!hiding){if(keys.KeyW||keys.ArrowUp)move.add(forward);if(keys.KeyS||keys.ArrowDown)move.sub(forward);if(keys.KeyA||keys.ArrowLeft)move.sub(right);if(keys.KeyD||keys.ArrowRight)move.add(right);move.x+=joy.x;move.z+=-joy.y;}
 if(move.length()>0){move.normalize();let running=(keys.ShiftLeft||keys.ShiftRight||touchRun)&&!hiding;let speed=running?4.2:2.35;if(hiding)speed=0;let proposed=camera.position.clone().addScaledVector(move,speed*dt);proposed.x=Math.max(-11,Math.min(11,proposed.x));proposed.z=Math.max(-11,Math.min(11,proposed.z));camera.position.x=proposed.x;camera.position.z=proposed.z;noise+=((running?38:12)*dt);camera.position.y=1.7+(running?Math.sin(now*.012)*.035:0)}else noise-=28*dt;noise=Math.max(0,Math.min(100,noise));document.querySelector('#noiseFill').style.width=noise+'%';
 if(flash&&battery>0){battery-=1.25*dt}else if(battery<100&&!flash)battery+=.45*dt;battery=Math.max(0,Math.min(100,battery));document.querySelector('#batteryFill').style.width=battery+'%';
 flashLight.visible=flash&&battery>0;flashLight.position.copy(camera.position);flashLight.target.position.copy(camera.position).add(new THREE.Vector3(0,0,-1).applyEuler(camera.rotation));flashLight.intensity=flash&&battery>0?3.8*(.75+.25*Math.random()/5):0;
 // monster AI: stay dormant for five seconds after entering
 let toPlayer=camera.position.clone().sub(monster.position);toPlayer.y=0;let dist=toPlayer.length();
 if(!monsterSpawned&&now>=monsterSpawnAt){monsterSpawned=true;monster.visible=true;monster.position.set(8,0,-10);}
 if(monsterSpawned){
  let alert=hiding?0:noise>22?1:0;if(breakersOn===3)alert=1;
  let monsterSpeed=(dist<7?2.2:1.15)+(breakersOn*0.12);if(!hiding&&dist<15&&(!breakersOn||dist<9))monsterSpeed+=.35;
  if(!hiding){if((noise>28||dist<7)&&monsterState!=='caught')monsterState='hunt';else if(dist>18)monsterState='search'}
  if(monsterState==='hunt') {toPlayer.normalize();monster.position.addScaledVector(toPlayer,monsterSpeed*dt);monster.lookAt(camera.position.x,1,camera.position.z)}
  else {let angle=now*.00008;monster.position.x=Math.sin(angle*1.7)*8;monster.position.z=Math.cos(angle*1.2)*7}
  if(dist<1.55&&!hiding)finish(false);
 }
 if(breakersOn===3&&camera.position.distanceTo(exitPos)<2.2)finish(true);
 let danger=dist<6?'CREATURE NEAR':dist<12?'HIDDEN SIGNAL':'THE HOUSE IS QUIET';document.querySelector('#dangerText').textContent=danger;document.querySelector('#pulse').style.background=dist<6?'#d04b45':'#728078';document.querySelector('#pulse').style.boxShadow=dist<6?'0 0 14px #d04b45':'0 0 12px #728078';
 // hide sight and prompt
 let center=camera.position.clone();let prompt=document.querySelector('#prompt');prompt.classList.remove('show');if(hiding){prompt.textContent='E — LEAVE HIDING';prompt.classList.add('show')}else{let nearest=hideables.find(h=>h.pos.distanceTo(camera.position)<2.1);let br=breakers.find(b=>b.pos.distanceTo(camera.position)<2.1);if(nearest){prompt.textContent='E — HIDE';prompt.classList.add('show')}else if(br&&!br.on){prompt.textContent='E — RESET BREAKER';prompt.classList.add('show')}else if(breakersOn===3&&camera.position.distanceTo(exitPos)<2.2){prompt.textContent='E — UNLOCK EXIT';prompt.classList.add('show')}}
 // subtle red when found
 document.querySelector('#vignette').style.background=dist<5?`radial-gradient(circle at center,transparent 25%,rgba(90,8,8,.35) 75%,rgba(30,0,0,.95) 100%)`:'radial-gradient(circle at center,transparent 35%,rgba(0,0,0,.45) 72%,rgba(0,0,0,.9) 100%)';
 }
 renderer.render(scene,camera)}requestAnimationFrame(animate);
