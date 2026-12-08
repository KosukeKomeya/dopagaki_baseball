const root=document.getElementById('db2'),$=id=>root.querySelector('#'+id),c=$('game'),g=c.getContext('2d');
const W=960,H=550,X=480,Y=335,clock=()=>performance.now()/1000,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const types=[['FASTBALL',148,.73,0,0,'#fb765e'],['SLIDER',132,.84,90,18,'#c084fc'],['FORK',136,.81,0,100,'#38bdf8'],['CHANGEUP',113,1.04,-25,34,'#4ade80'],['KNUCKLE',105,1.13,20,30,'#f9a8d4'],['SUPER SLOW',73,2.05,0,0,'#ffe291']];

function tone(f,end,d=.12,v=.1,w='triangle',delay=0){if(mute)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime+delay;o.type=w;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,end),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d+.01)}catch(e){}}
function sound(k){if(k==='hit'){tone(650,90,.14,.12,'square');tone(130,40,.24,.18)}else if(k==='perfect'){tone(1100,220,.18,.12,'sawtooth');tone(150,40,.24,.2);[523,659,784].forEach((f,i)=>tone(f,f,.2,.08,'triangle',i*.07))}else if(k==='hr'){[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.26,.10,'triangle',i*.09))}else if(k==='k')tone(220,50,.25,.12,'sawtooth');else tone(400,170,.1,.07)}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}function line(x,y,a,b,col,w=1){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke()}function circ(x,y,r,col,stroke,w=1){g.beginPath();g.arc(x,y,r,0,7);if(col){g.fillStyle=col;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}function poly(p,col){g.beginPath();p.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath();g.fillStyle=col;g.fill()}function ellipse(x,y,a,b,col,stroke,w=1){g.beginPath();g.ellipse(x,y,a,b,0,0,7);if(col){g.fillStyle=col;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}function text(s,x,y,z=18,col='#fff',align='left'){g.font='900 '+z+'px system-ui';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)}
function field(){let sky=g.createLinearGradient(0,0,0,230);sky.addColorStop(0,'#081629');sky.addColorStop(1,'#31536e');rect(0,0,W,H,sky);circ(770,86,34,'#f9ebbf');rect(0,130,W,85,'#263950');for(let i=0;i<48;i++){rect(i*20,140,17,61,i%3?'#304860':'#39556e');for(let j=0;j<5;j++){rect(i*20+4,145+j*10,3,3,['#b6c0c5','#e8bd62','#6a95b2'][(i+j)%3]);rect(i*20+12,150+j*10,3,3,'#70879a')}}rect(0,202,W,9,'#e4c05b');rect(0,211,W,7,'#26344a');rect(0,218,W,332,'#356348');for(let i=0;i<12;i++)poly([[i*80,218],[(i+1)*80,218],[480+(i-5)*180,550],[480+(i-6)*180,550]],i%2?'#487754':'#2b553f');poly([[480,238],[850,550],[110,550]],'#b18758');poly([[480,268],[682,461],[480,526],[278,461]],'#44734e');line(480,521,0,277,'#e7e4d0',2);line(480,521,960,277,'#e7e4d0',2);ellipse(480,260,63,16,'#c69b65');rect(467,255,26,4,'#eae5d6');poly([[459,466],[501,466],[501,480],[480,493],[459,480]],'#fff9e8');for(const s of [-1,1]){let a=X+s*64,b=X+s*207;line(a,435,b,435,'#fff9e8aa',2);line(a,435,a,533,'#fff9e8aa',2);line(b,435,b,533,'#fff9e8aa',2);line(a,533,b,533,'#fff9e8aa',2)}}
function player(x,y,s,col,throwing=false){g.save();g.translate(x,y);g.scale(s,s);ellipse(0,35,22,6,'#09131f55');rect(-13,5,10,29,'#d5e1ec');rect(3,5,10,29,'#d5e1ec');rect(-17,31,14,7,'#152136');rect(3,31,14,7,'#152136');rect(-17,-25,34,35,col);rect(-17,-25,34,4,'#ffffff30');rect(-24,-22,8,26,col);circ(-20,5,5,'#e9b992');if(throwing){line(12,-19,37,-39,col,10);circ(37,-39,5,'#e9b992')}else{rect(17,-23,9,27,col);circ(21,5,5,'#e9b992')}rect(-12,-43,24,20,'#edc19a');rect(-14,-48,28,11,col);rect(0,-40,18,4,'#132039');rect(-7,-34,3,4,'#121d2c');rect(5,-34,3,4,'#121d2c');g.restore()}
function batter(t){const age=t-swingAt,sw=age>=0&&age<.54;let phase=sw?cl(age/.54,0,1):0,turn=sw?swingTurn(phase):0;let bx=X+side*172,by=503,col=half?'#ef586c':'#398fe8';g.save();g.translate(bx,by);g.scale(side,1);let bob=sw?-Math.sin(phase*Math.PI)*6:Math.sin(t*3)*1.6;ellipse(0,5,49,11,'#0006');function limb(ax,ay,kx,ky,ex,ey,w,color){g.lineCap='round';line(ax,ay,kx,ky,'#182239',w+5);line(kx,ky,ex,ey,'#182239',w+5);line(ax,ay,kx,ky,color,w);line(kx,ky,ex,ey,color,w)}let hip=-70+bob;limb(-17,hip,-37-turn*12,-34,-40-turn*8,-3,22,'#dce7ed');limb(16,hip,29-turn*7,-32,31-turn*15,-3,22,'#c3d2e0');ellipse(-42-turn*8,-3,20,8,'#111a2c');ellipse(31-turn*15,-3,19,8,'#111a2c');poly([[-29,-138+bob],[27,-136+bob],[29-turn*12,-75+bob],[-22,-68+bob]],'#172b40');poly([[-25,-133+bob],[22,-131+bob],[24-turn*12,-80+bob],[-19,-74+bob]],col);line(-23,-81+bob,22-turn*12,-82+bob,'#101e31',7);text(homeBatter?'01':'02',0,-110+bob,19,'#fff','center');rect(-9,-155+bob,19,18,'#d7a57f');ellipse(-4,-164+bob,24,28,'#e6b68d','#152036',4);poly([[-27,-169+bob],[-26,-187+bob],[-10,-195+bob],[14,-190+bob],[24,-174+bob],[19,-165+bob],[-34,-165+bob]],'#152a45');rect(-39,-170+bob,26,6,'#14233b');rect(-18,-162+bob,5,4,'#172036');line(-23,-149+bob,-11,-145+bob,'#a46b4c',2);let hx=sw?38-108*turn:37,hy=sw?-121+12*Math.sin(phase*Math.PI):-139+bob;limb(19,-127+bob,39,-110+bob,hx,hy,15,col);limb(-20,-127+bob,-33+turn*12,-102+bob,hx-4,hy+5,15,col);let a=sw?(-1.05-3.55*turn):(-1.07+Math.sin(t*2.6)*.045),len=112,ex=hx+Math.cos(a)*len,ey=hy+Math.sin(a)*len;if(sw&&phase<.52){g.globalAlpha=.23;for(let i=1;i<=5;i++){let aa=a+i*.15;line(hx,hy,hx+Math.cos(aa)*len,hy+Math.sin(aa)*len,'#fff0b0',15-i)}g.globalAlpha=1}g.lineCap='round';line(hx,hy,ex,ey,'#36271f',15);line(hx,hy,ex,ey,'#cd9b5e',10);line(hx+Math.cos(a)*48,hy+Math.sin(a)*48,ex,ey,'#eccb91',15);circ(hx,hy,8,'#f5f6f7','#8c9aaa',2);circ(hx-5,hy+7,7,'#f5f6f7','#8c9aaa',2);g.restore()}
function zone(){g.strokeStyle='#ffffffbb';g.lineWidth=2;g.strokeRect(X-90,Y-82,180,164);for(let i=1;i<3;i++){line(X-90+i*60,Y-82,X-90+i*60,Y+82,'#ffffff40');line(X-90,Y-82+i*164/3,X+90,Y-82+i*164/3,'#ffffff40')}}function hud(){rect(16,15,278,90,'#07101eea');rect(16,15,278,3,'#facc15');text('PC1',28,35,16,'#facc15');text('PC2',28,66,16,'#cbd5e1');text(score[0],108,35,26,'#fff','right');text(score[1],108,66,26,'#fff','right');line(119,23,119,97,'#40536b');text(inn+'回'+(homeBatter?'裏':'表'),132,34,14);[['B',B,3,'#4ade80'],['S',S,2,'#facc15'],['O',O,2,'#fb7185']].forEach(([s,n,k,col],i)=>{text(s,134,55+i*16,12,'#a0b5ce');for(let j=0;j<k;j++)circ(157+j*15,55+i*16,5,j<n?col:'#30415a','#62748e')});[[250,39,1],[270,59,0],[230,59,2]].forEach(([x,y,i])=>poly([[x,y-9],[x+9,y],[x,y+9],[x-9,y]],bases[i]?'#facc15':'#33475f'));rect(727,15,217,56,'#081324ed');text(half?'YOUR PITCH':'YOUR AT BAT',835,33,18,half?'#70edff':'#facc15','center');text(statusText,835,55,11,'#b3c4da','center')}

const socket = io();
const { aimScale, swingArea } = swingGeometry;
const keys = ['fast', 'slider', 'fork', 'change', 'knuckle', 'slow'];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const pitchSamples = Object.fromEntries(keys.map(key => [key, 'pitch-' + key]));
const sampleFiles = ['bat-metal', 'glove-light', 'glove-hard', 'umpire-strike', 'umpire-ball', ...Object.values(pitchSamples)];
const sampleDownloads = new Map(sampleFiles.map(name => [
  name,
  fetch('/sfx/' + name + '.m4a').then(response => response.ok ? response.arrayBuffer() : null)
    .catch(() => null)
]));
const samples = new Map();
let sampleDecodingStarted = false;
let resultAudioTimer, releaseAudioTimer, lastReleaseId;
const pitchNotes = [
  '直球 · 最速で制球しやすい',
  'スライダー · 横に逃げる',
  'フォーク · 手元で落ちる',
  'チェンジ · 直球より遅く、タイミングを外す',
  'ナックル · 不規則に揺れ、制球が難しい',
  '超スローボール · ゆっくり浮いてから落ちる'
];
let seat = -1, match, offset = 0, syncTimer, charge, seen;
let state = 'menu', half = 0, homeBatter = false, inn = 1;
let B = 0, S = 0, O = 0, score = [0, 0], bases = [];
let mode = 0, side = 1, type = 0, aim = { x: X, y: Y };
let swingAt = -100, pitch, launchAt, hit, impact, fx = [];
let msg = '', sub = '', mc = '#fff', mute = false, audio;
let lastFrame = clock(), statusText = 'LAN', sentSwing = false;
let runPlay;
let umpireCall;
const umpireSprites = {
  strike: loadUmpirePortrait('/umpire-strike.jpg'),
  ball: loadUmpirePortrait('/umpire-ball.jpg')
};
const sprites = new Image();
sprites.src = '/batter-rear.png';
const pitcherSprites = new Image();
pitcherSprites.src = '/pitcher.png';
const pitcherRelease = { x: 510, y: 205 };
let pitcherDelivery;
const faceBall = new Image();
faceBall.src = '/face-ball.png';
const faceBallDetail = new Image();
faceBallDetail.src = '/face-ball-detail.png';
const spinFrames = 24;
const spinsByPitch = [.9, 2.35, -1.75, .45, .28, .55];
let stroke = { x: 0, y: 0, side: 1 };
let lastSwingId;
let pitchProfiles = {};
const now = () => Date.now() + offset;
const select = (selector, callback) => root.querySelectorAll(selector).forEach(callback);

function unlockSamples() {
  if (mute) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  if (sampleDecodingStarted) return;
  sampleDecodingStarted = true;
  for (const [name, download] of sampleDownloads) {
    download.then(bytes => {
      if (bytes) return audio.decodeAudioData(bytes).then(buffer => samples.set(name, buffer));
    }).catch(() => {});
  }
}
root.addEventListener('pointerdown', unlockSamples, { capture: true });
document.addEventListener('keydown', unlockSamples, { capture: true });

function resultSample(result) {
  if (result.contact) return 'bat-metal';
  return result.pitchType === 'fast' ? 'glove-hard' : 'glove-light';
}
function umpireCallFor(label) {
  if (['ボール', 'フォアボール'].includes(label)) return 'ball';
  if (['見逃しストライク', '空振り', '三振'].includes(label)) return 'strike';
  return null;
}
function playSample(name) {
  if (mute) return;
  const buffer = samples.get(name);
  if (!buffer || audio?.state !== 'running') {
    sound(name === 'bat-metal' ? 'hit' : 'call');
    return;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}
function playResultAudio(result) {
  clearTimeout(resultAudioTimer);
  const name = resultSample(result);
  if (result.contact) {
    playSample(name);
    if (result.hit === 4) resultAudioTimer = setTimeout(() => sound('hr'), 170);
    return;
  }
  const call = umpireCallFor(result.label);
  const announce = () => {
    playSample(name);
    if (!call) return;
    umpireCall = { call, at: clock() };
    playSample('umpire-' + call);
  };
  const delay = cl((result.arrival ?? now()) - now(), 0, 120);
  if (delay === 0) announce();
  else resultAudioTimer = setTimeout(announce, delay);
}

function scheduleReleaseAudio(pitch) {
  if (pitch.id === lastReleaseId) return;
  lastReleaseId = pitch.id;
  clearTimeout(releaseAudioTimer);
  const name = pitchSamples[pitch.type];
  if (!name) return;
  releaseAudioTimer = setTimeout(() => {
    if (match?.pitch?.id === pitch.id || match?.result?.id === pitch.id) playSample(name);
  }, Math.max(0, pitch.start - now()));
}

function updateControls() {
  const playing = match && !['waiting', 'over'].includes(match.phase);
  $('batting').classList.toggle('hidden', !playing || !!half);
  $('pitching').classList.toggle('hidden', !playing || !half);
  $('reset').hidden = match?.phase !== 'over';
  $('throw').disabled = !canPitch();
  $('side').disabled = state !== 'ready';
  $('normal').classList.toggle('active', mode === 0);
  $('power').classList.toggle('active', mode === 1);
  select('[data-type]', btn => btn.classList.toggle('active', Number(btn.dataset.type) === type));
  $('pitch-note').textContent = pitchProfiles[keys[type]] ? pitchNotes[type]
    : 'この球種を投げるには、PC1でサーバーを再起動して両方の画面を更新してください。';
}
function canPitch() {
  return socket.connected && state === 'ready' && half && Boolean(pitchProfiles[keys[type]]);
}
function syncClock() {
  const sent = Date.now();
  socket.timeout(1000).emit('clock', (error, serverTime) => {
    if (!error) offset = serverTime - (Date.now() + sent) / 2;
  });
}
socket.on('seat', value => {
  seat = value;
  if (seat < 0) $('menu').textContent = '満席です。空席ができたら再読み込みしてください。';
  else {
    syncClock();
    syncTimer = setInterval(syncClock, 5000);
  }
});
socket.on('pitchProfiles', profiles => {
  pitchProfiles = profiles;
  updateControls();
});
socket.on('disconnect', () => {
  clearInterval(syncTimer);
  clearTimeout(resultAudioTimer);
  clearTimeout(releaseAudioTimer);
  lastReleaseId = undefined;
  seat = -1;
  match = pitch = charge = null;
  pitcherDelivery = null;
  umpireCall = null;
  runPlay = null;
  state = 'menu';
  score = [0, 0]; bases = []; B = S = O = 0; inn = 1;
  hit = impact = null; fx = []; swingAt = -100; statusText = 'OFFLINE';
  msg = '';
  $('menu').textContent = '接続が切れました。再接続中…';
  updateControls();
});
socket.on('stance', ({ batter, side: hand }) => {
  if (match?.hands) match.hands[batter] = hand;
});
socket.on('state', next => {
  if (seat < 0) return;
  const changedEnds = match && next.phase === 'result' && match.batter !== next.batter;
  match = next;
  side = next.hands?.[seat] ?? 1;
  $('side').textContent = side === 1 ? '右打ち / RHB' : '左打ち / LHB';
  state = next.phase;
  half = Number(seat !== next.batter);
  homeBatter = next.batter === 0;
  inn = next.inning;
  [B, S, O] = [next.balls, next.strikes, next.outs];
  score = next.scores;
  bases = next.bases;
  statusText = 'PC' + (seat + 1);
  $('menu').textContent = state === 'waiting' ? statusText + ' · 相手のPCで同じURLを開くと開始します（1/2）'
    : state === 'over' ? '試合終了　PC1 ' + score[0] + ' — ' + score[1] + ' PC2　' + (score[0] === score[1] ? '引き分け' : 'PC' + (score[0] > score[1] ? 1 : 2) + 'の勝ち')
    : (changedEnds ? '3アウト・攻守交代　' : '') + inn + '回' + (homeBatter ? '裏　' : '表　') + statusText + (half ? ' · 投手' : ' · 打者');
  sentSwing = false;
  msg = '';
  if (next.pitch) {
    const p = next.pitch;
    const index = keys.indexOf(p.type);
    pitch = { ...pitchPath(index, X + p.x * aimScale.x, Y + p.y * aimScale.y, p, p.id),
      d: p.duration / 1000, v: types[index][1] };
    launchAt = clock() + (p.start - now()) / 1000;
    umpireCall = null;
    pitcherDelivery = {
      release: launchAt, windup: (p.windup ?? 200) / 1000, homeTeam: !homeBatter
    };
    scheduleReleaseAudio(p);
  } else {
    pitch = null;
    if (state === 'waiting' || state === 'ready') pitcherDelivery = null;
    if (state === 'waiting') umpireCall = null;
  }
  const r = next.result;
  if (r && r.id !== seen) {
    const t = clock();
    seen = r.id;
    if (r.swing) {
      stroke = r.swing;
      if (lastSwingId !== r.id) swingAt = clock();
      lastSwingId = r.id;
    }
    const hr = r.hit === 4;
    const pause = r.contact && !reduceMotion.matches ? (hr ? .115 : .075) : 0;
    if (r.runners.length) runPlay = { start: t + pause, routes: r.runners };
    msg = r.perfect ? 'PERFECT!!' : r.label;
    const ballStats = r.flight && r.flight.speed + ' km/h ・ ' + r.flight.launch + '°';
    sub = [r.perfect ? r.label : '', ballStats || (r.timing && 'タイミング ' + r.timing),
      r.offTarget ? '芯を外れた' : '', r.runs ? '+' + r.runs + ' RUN' : ''].filter(Boolean).join('　');
    mc = r.perfect ? '#ffe45d' : '#edf4ff';
    if (r.contact) {
      impact = { at: t, pause, x: X + r.x * aimScale.x, y: Y + r.y * aimScale.y };
      hit = { at: t + pause, x: impact.x, y: impact.y, n: r.hit, ...r.flight };
      const count = reduceMotion.matches ? 0 : hr ? 44 : r.perfect ? 20 : 10;
      fx = Array.from({ length: count }, () => {
        const angle = rand(0, Math.PI * 2), speed = rand(100, 310);
        return { x: impact.x, y: impact.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: rand(.18, .44), size: 4, col: hr || r.perfect ? '#ffcb72' : '#fff4d1' };
      });
    }
    playResultAudio(r);
  } else if (state !== 'result') {
    if (state === 'waiting') {
      clearTimeout(resultAudioTimer);
      clearTimeout(releaseAudioTimer);
    }
    hit = impact = null;
    fx = [];
    runPlay = null;
  }
  updateControls();
});

function move(event) {
  const bounds = c.getBoundingClientRect();
  aim.x = cl((event.clientX - bounds.left) * W / bounds.width, X - aimScale.x, X + aimScale.x);
  aim.y = cl((event.clientY - bounds.top) * H / bounds.height, Y - aimScale.y, Y + aimScale.y);
}
const coordinates = () => ({ x: (aim.x - X) / aimScale.x, y: (aim.y - Y) / aimScale.y });
function battingCursor() {
  const { width, height, angle } = swingArea(coordinates().y, side, mode ? 'power' : 'contact');
  const color = mode ? '#ffaf63' : '#70edff';
  g.save();
  g.translate(aim.x, aim.y);
  g.rotate(angle);
  ellipse(0, 0, width, height, null, color, 2.8);
  line(-width - 5, 0, -width + 7, 0, color, 2);
  line(width - 7, 0, width + 5, 0, color, 2);
  circ(0, 0, 2.5, color);
  g.restore();
}
function pitchPath(type, x, y, profile, seed) {
  return { type, x, y, bx: profile.dx * 150, by: profile.dy * 150, arc: profile.arc ?? 0, seed };
}
function pitchingGuide() {
  const profile = pitchProfiles[keys[type]];
  if (!profile) return;
  const path = pitchPath(type, aim.x, aim.y, profile, match.turn + 1);
  const end = ball(path, 1);
  const color = types[type][5];
  g.save();
  g.beginPath();
  g.strokeStyle = color;
  g.lineWidth = 2.5;
  g.setLineDash([4, 6]);
  for (let i = 0; i <= 32; i++) {
    const point = ball(path, i / 32);
    if (i === 0) g.moveTo(point.x, point.y);
    else g.lineTo(point.x, point.y);
  }
  g.stroke();
  g.restore();
  circ(end.x, end.y, end.r, '#101929b3', color, 2.5);
  circ(end.x, end.y, 2, '#fff8e8');
}
function swing() {
  if (!socket.connected || half || state !== 'flight' || sentSwing || now() < match.pitch.start) return;
  sentSwing = true;
  swingAt = clock();
  lastSwingId = match.pitch.id;
  stroke = { ...coordinates(), side };
  socket.emit('swing', { ...stroke, id: match.pitch.id, mode: mode ? 'power' : 'contact' });
}
function startCharge() {
  if (!canPitch() || charge != null) return;
  charge = clock();
  socket.emit('charge', match.turn);
  tone(120, 450, .3, .05);
}
function release() {
  if (charge == null) return;
  charge = null;
  if (canPitch()) {
    socket.emit('pitch', { ...coordinates(), type: keys[type], turn: match.turn });
  }
}
c.onpointermove = move;
c.onpointerdown = event => { move(event); c.focus(); swing(); };
$('normal').onclick = () => { mode = 0; updateControls(); c.focus(); };
$('power').onclick = () => { mode = 1; updateControls(); c.focus(); };
$('side').onclick = () => {
  side *= -1;
  socket.emit('stance', side);
  $('side').textContent = side === 1 ? '右打ち / RHB' : '左打ち / LHB';
  c.focus();
};
$('sound').onclick = () => {
  mute = !mute;
  $('sound').textContent = mute ? 'SFX OFF' : 'SFX ON';
  if (!mute) sound('call');
};
$('reset').onclick = () => socket.emit('rematch');
$('throw').onpointerdown = event => {
  event.preventDefault();
  $('throw').setPointerCapture(event.pointerId);
  startCharge();
};
$('throw').onpointerup = release;
$('throw').onpointercancel = () => { charge = null; };
select('[data-type]', btn => btn.onclick = () => {
  type = Number(btn.dataset.type);
  updateControls();
  c.focus();
});
document.addEventListener('keydown', event => {
  const delta = { ArrowLeft: [-8,0], ArrowRight: [8,0], ArrowUp: [0,-8], ArrowDown: [0,8] }[event.key];
  if (delta && ['ready','flight'].includes(state)) {
    event.preventDefault();
    aim.x = cl(aim.x + delta[0], X - 160, X + 160);
    aim.y = cl(aim.y + delta[1], Y - 141, Y + 141);
  }
  if (event.target.tagName === 'BUTTON' && event.target !== $('throw') && event.code === 'Space') return;
  if (event.code === 'Space' && (state === 'ready' || state === 'flight')) {
    event.preventDefault();
    if (!event.repeat) {
      if (half) startCharge();
      else swing();
    }
  }
  if (/^[1-6]$/.test(event.key)) {
    const index = Number(event.key) - 1;
    if (half) type = index;
    else if (index < 2) mode = index;
    updateControls();
  }
});
document.addEventListener('keyup', event => { if (event.code === 'Space') release(); });
window.addEventListener('blur', () => { charge = null; });

function swingTurn(phase) {
  if (phase < .11) return -.17 * Math.sin(phase / .11 * Math.PI);
  if (phase < .38) {
    const forward = (phase - .11) / .27;
    return 1 - (1 - forward) ** 3;
  }
  return 1 - .25 * ((phase - .38) / .62);
}

function batterPose(age, load) {
  if (age >= 0 && age < .58) {
    if (age < .08) return 4;
    if (age < .16) return 5;
    if (age < .40) return 6;
    return age < .50 ? 7 : 8;
  }
  if (load < .14) return 0;
  if (load < .48) return 1;
  return load < .82 ? 2 : 3;
}

function pitcherPose(age, windup) {
  if (age >= 0) {
    if (age < .095) return 5;
    if (age < .29) return 6;
    return age < .49 ? 7 : 0;
  }
  const load = 1 + age / windup;
  if (load < .12) return 0;
  if (load < .34) return 1;
  if (load < .60) return 2;
  return load < .82 ? 3 : 4;
}

function drawPitcher(t) {
  const age = pitcherDelivery ? t - pitcherDelivery.release : -1;
  const frame = pitcherDelivery ? pitcherPose(age, pitcherDelivery.windup) : 0;
  const isHome = frame ? pitcherDelivery.homeTeam : !homeBatter;
  if (!pitcherSprites.complete || !pitcherSprites.naturalWidth) {
    player(480, 242, .74, isHome ? '#ef586c' : '#398fe8', frame === 5);
    return;
  }
  ellipse(480, 269, 19, 4, '#151d205c');
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(pitcherSprites, frame * 80, isHome ? 96 : 0, 80, 96, 440, 185, 80, 96);
  g.restore();
}

const diamond = [[480, 480], [664, 385], [480, 245], [296, 385], [480, 480]];
function buildStadium() {
  // Reference view: home plate looking toward the scoreboard. Keep the fence
  // at the game's projected outfield depth (y=232), below the two light towers.
  const layer = document.createElement('canvas');
  layer.width = 240;
  layer.height = 138;
  const ctx = layer.getContext('2d');
  const fill = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const shape = (points, color) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const sky = ['#5a9fd4', '#65a8dc', '#75b3e0', '#88bfe7', '#9ecdec', '#b8dbef'];
  sky.forEach((color, i) => fill(0, i * 8, 240, 8, color));
  shape([[54,32],[64,27],[78,26],[84,23],[95,24],[101,28],[112,29],[119,33],[138,35],[149,41],[54,41]], '#a9d5ee');
  shape([[87,28],[95,24],[103,19],[116,18],[121,14],[137,15],[141,18],[155,19],[169,25],[182,26],[192,33],[184,36],[151,35],[145,32],[131,31],[125,28]], '#c4e5f5');
  shape([[129,21],[138,19],[151,20],[157,23],[168,24],[176,27],[167,29],[149,27],[141,25],[128,25]], '#d6edf8');
  shape([[12,38],[20,34],[32,35],[39,32],[49,35],[64,39],[66,42],[12,42]], '#bde1f3');

  // Light banks and their lattice supports use the photo's left and right positions.
  for (const center of [45, 200]) {
    const upper = center === 45 ? 20 : 21;
    fill(center - 5, upper + 9, 2, 23, '#748796');
    fill(center + 4, upper + 9, 2, 23, '#667989');
    for (let y = upper + 9; y < 48; y += 6) {
      fill(center - 5, y, 11, 1, '#566b79');
      for (let i = 0; i < 6; i++) {
        fill(center - 4 + i, y + i, 1, 1, '#627987');
        fill(center + 4 - i, y + i, 1, 1, '#627987');
      }
    }
    fill(center - 13, upper, 26, 10, '#465866');
    fill(center - 12, upper + 1, 24, 8, '#627785');
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 11; col++) {
        fill(center - 11 + col * 2, upper + 1 + row * 2, 1, 1, (col + row) % 4 ? '#e7eee5' : '#a6bdc6');
      }
    }
  }
  const panels = [[1,41,16,'#d8e5e7'],[21,37,16,'#b75c60'],[39,34,11,'#ece3cd'],[53,39,15,'#bfdbc9'],
    [71,42,13,'#decf86'],[86,43,11,'#dbe3e0'],[145,43,14,'#dcdacc'],[162,42,16,'#d1e1e1'],
    [180,38,14,'#4c6386'],[197,34,10,'#efe2d3'],[209,37,15,'#dfcb83'],[227,41,13,'#667f9a']];
  for (const [x, y, width, color] of panels) {
    fill(x, y, 1, 47 - y, '#677987');
    fill(x + width - 1, y, 1, 47 - y, '#677987');
    fill(x, y, width, Math.min(8, 46 - y), color);
    fill(x + 3, y + 2, width - 6, 1, '#40566a');
  }
  fill(0, 46, 240, 10, '#273f46');
  for (let row = 0; row < 5; row++) {
    fill(0, 46 + row * 2, 240, 1, '#46605f');
    for (let x = 0; x < 240; x += 4) fill(x, 47 + row * 2, 3, 1, (x + row) % 5 ? '#355052' : '#688078');
  }
  for (const x of [4, 18, 33, 50, 66, 81, 94, 149, 164, 181, 197, 214, 232]) {
    shape([[x,46],[x + 1,46],[x + 3,56],[x + 1,56]], '#617773');
  }
  // The center-field scoreboard is wide, with a raised clock in the middle.
  fill(99, 40, 43, 16, '#26333e');
  fill(98, 39, 45, 2, '#41515c');
  fill(101, 41, 39, 7, '#18252f');
  fill(101, 48, 39, 1, '#4c5b63');
  fill(116, 35, 9, 15, '#283747');
  fill(117, 33, 7, 2, '#354553');
  for (const [x, y] of [[120,35], [122,37], [120,39], [118,37], [120,37], [121,36], [119,38]]) {
    fill(x, y, 1, 1, '#e1e6d5');
  }
  fill(104, 51, 33, 4, '#193138');
  for (let x = 107; x < 135; x += 5) fill(x, 52, 2, 1, '#a3b09a');
  fill(0, 56, 240, 2, '#2a5551');
  fill(0, 56, 240, 1, '#a7ac7c');
  fill(0, 58, 240, 80, '#4d7549');
  fill(0, 60, 240, 2, '#5c8452');
  fill(0, 65, 240, 3, '#577e4d');
  shape([[0,96],[37,82],[72,73],[107,62],[133,62],[168,73],[203,82],[240,96],[240,138],[0,138]], '#39312f');
  shape([[0,107],[41,89],[76,77],[108,65],[132,65],[164,77],[199,89],[240,107],[240,138],[0,138]], '#413632');
  for (let i = 0; i < 340; i++) {
    const x = (i * 71 + 11) % 240;
    const y = 72 + (i * 37 % 66);
    if (y < 73 + Math.abs(x - 120) * .27) continue;
    fill(x, y, i % 4 ? 1 : 3, 1, i % 3 ? '#483a34' : '#3b312e');
  }
  return layer;
}
const stadiumBackdrop = buildStadium();
function stadium() {
  g.imageSmoothingEnabled = false;
  g.drawImage(stadiumBackdrop, 0, 0, W, H);
  ellipse(480, 269, 30, 9, '#524540');
  line(467, 267, 493, 267, '#e9e4cf', 4);
  line(480, 480, 0, 232, '#e0d2ae', 2);
  line(480, 480, W, 232, '#e0d2ae', 2);
  for (const side of [-1, 1]) {
    const near = 480 + side * 33;
    const far = 480 + side * 189;
    line(near, 427, far, 427, '#ece4cf', 3);
    line(far, 427, far + side * 15, 469, '#ece4cf', 3);
    line(far + side * 15, 469, near, 469, '#ece4cf', 3);
    line(near, 469, near, 427, '#ece4cf', 3);
  }
  for (const [x, y] of diamond.slice(0, 4)) poly([[x,y-6],[x+12,y],[x,y+6],[x-12,y]], '#fff9e8');
}

function ball(pitch, progress) {
  const time = cl(progress, 0, 1);
  const approach = time ** (pitch.type === 5 ? 1.85 : pitch.type === 3 ? 1.65 : 1.25);
  const breakLate = 9 * time ** 3 * (1 - time);
  const lob = 4 * time * (1 - time) * pitch.arc;
  const flutter = pitch.type === 4 ? Math.sin(time * 22 + pitch.seed) * 24 * Math.sin(time * Math.PI) : 0;
  return {
    x: pitcherRelease.x + (pitch.x - pitcherRelease.x) * approach + pitch.bx * breakLate + flutter,
    y: pitcherRelease.y + (pitch.y - pitcherRelease.y) * approach - pitch.by * breakLate - lob,
    r: 2.5 + 9.5 * approach ** 1.3
  };
}

function timingRing(progress, radius) {
  // The ring meets the ball's edge at the server's scheduled arrival.
  const remaining = cl((1 - progress) / .62, 0, 1);
  return { radius: radius + 47 * remaining ** 1.2, ready: Math.abs(progress - 1) <= .055 };
}

function ballSpinFrame(type, progress) {
  // Zero yaw is the front portrait. Anchor rotation to arrival, not release.
  const rotations = (cl(progress, 0, 1) - 1) * spinsByPitch[type];
  const frame = Math.round(rotations * spinFrames);
  return (frame % spinFrames + spinFrames) % spinFrames;
}

function drawFaceBall(x, y, radius, frame) {
  const detailed = faceBallDetail.complete && faceBallDetail.naturalWidth > 0;
  const asset = detailed ? faceBallDetail : faceBall;
  if (!asset.complete || !asset.naturalWidth) {
    circ(x, y, radius, '#fff8e8', '#101826', Math.min(2, radius * .45));
    return;
  }
  const cell = asset.naturalHeight;
  g.save();
  g.imageSmoothingEnabled = detailed;
  if (detailed) g.imageSmoothingQuality = 'high';
  g.drawImage(asset, frame * cell, 0, cell, cell, x - radius, y - radius, radius * 2, radius * 2);
  g.restore();
}

function battedPosition(shot, progress) {
  const p = cl(progress, 0, 1);
  const spread = shot.direction * Math.PI / 180;
  const distance = shot.distance * (shot.grounder ? 1 - (1 - p) ** 1.45 : p);
  const depth = distance * Math.cos(spread);
  const x = shot.x + (X - shot.x) * p + distance * Math.sin(spread) * 365;
  const ground = 480 - depth * 248;
  const startHeight = 480 - shot.y;
  const height = shot.grounder
    ? startHeight * Math.max(0, 1 - p * 9) + Math.abs(Math.sin(p * 19)) * (1 - p) ** 2 * 14
    : startHeight * (1 - p) + 4 * p * (1 - p) * shot.apex;
  const radius = 11 / (1 + Math.max(0, depth) * 3.5);
  return { x, y: ground - height, ground, depth, radius };
}

function battedProgress(shot, t) {
  const time = (t - shot.at) / shot.duration;
  if (shot.n !== 4 || time <= 0) return time;
  if (time >= 1) return 1 + (time - 1) * 1.5;
  return .5 * time + .5 * time ** 2;
}

function clearedFence(shot, progress) {
  return shot.distance * Math.cos(shot.direction * Math.PI / 180) * progress >= 1;
}

function followBattedBall(progress) {
  if (reduceMotion.matches || !hit || progress <= 0 || progress >= 1.16) return;
  const point = battedPosition(hit, progress);
  const ease = cl(progress * 4, 0, 1) * cl((1.16 - progress) * 5, 0, 1);
  const zoom = 1 + .42 * ease;
  g.translate(cl(X - point.x * zoom, W - W * zoom, 0), cl(H * .55 - point.y * zoom, H - H * zoom, 0));
  g.scale(zoom, zoom);
}

function drawPitch(t) {
  if (state !== 'flight' || !pitch || t < launchAt) return;
  const progress = (t - launchAt) / pitch.d;
  const point = ball(pitch, progress);
  const depth = cl(progress, 0, 1);
  ellipse(point.x, 270 + depth ** 1.4 * 208, 3 + depth * 11, 2 + depth * 4, '#101a1b80');
  for (let i = 4; i > 0; i--) {
    const trail = ball(pitch, progress - i * .027);
    circ(trail.x, trail.y, trail.r * .6, '#ffeac329');
  }
  const frame = ballSpinFrame(pitch.type, progress);
  drawFaceBall(point.x, point.y, point.r, frame);
  if (!half && progress >= .24 && progress < 1.12) {
    const ring = timingRing(progress, point.r);
    circ(point.x, point.y, ring.radius, null, '#171c35', 5);
    circ(point.x, point.y, ring.radius, null, ring.ready ? '#ffd165' : '#b9edff', ring.ready ? 3.5 : 2.5);
  }
}

function drawContact(t, dt) {
  if (!impact) return;
  const stopped = t - impact.at < impact.pause;
  if (stopped) {
    circ(impact.x, impact.y, 19, null, '#ffe18d', 4);
    drawFaceBall(impact.x, impact.y, 15, 0);
    return;
  }
  if (hit) {
    const progress = battedProgress(hit, t);
    if (progress >= 0 && progress <= 1) {
      const point = battedPosition(hit, progress);
      if (point.depth <= 1) ellipse(point.x, point.ground, point.radius * 1.2, point.radius * .4, '#151d2066');
      for (let i = 6; i > 0; i--) {
        const trailTime = battedProgress(hit, t - i * .026);
        if (trailTime < 0) continue;
        const trail = battedPosition(hit, trailTime);
        circ(trail.x, trail.y, trail.radius * .65, hit.n === 4 ? '#ffce6b66' : '#fff6c73b');
      }
      drawFaceBall(point.x, point.y, point.radius, Math.floor(progress * 56) % spinFrames);
    }
  }
  for (const particle of fx) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 220 * dt;
    particle.life -= dt;
    g.globalAlpha = cl(particle.life * 3, 0, 1);
    rect(particle.x, particle.y, particle.size, particle.size, particle.col);
  }
  g.globalAlpha = 1;
  fx = fx.filter(particle => particle.life > 0);
}

function drawResult(t) {
  const confirmed = hit?.n === 4 && t >= impact.at + .045;
  const crossed = confirmed && clearedFence(hit, battedProgress(hit, t));
  const homeRun = crossed && t < hit.at + 2.95;
  if (homeRun) {
    const elapsed = t - hit.at;
    if (!reduceMotion.matches) {
      for (let i = 0; i < 56; i++) {
        const step = (elapsed * (46 + i % 16) + i * 37) % 164;
        rect((i * 131) % W, 32 + step, 3, 3, ['#ffe7a7', '#faa450', '#b8e6a7'][i % 3]);
      }
    }
    poly([[226,78],[734,78],[710,165],[250,165]], '#241b1aee');
    line(231, 80, 729, 80, '#ffe18d', 4);
    line(250, 164, 710, 164, '#e59944', 3);
    text('HOME RUN!', X, 115, 54, '#ffe18d', 'center');
    text('＋' + match.result.runs + ' 得点　・　' + hit.speed + ' km/h　・　' + hit.launch + '°', X, 150, 18, '#fff4d1', 'center');
  } else if (confirmed && !crossed) {
    poly([[331,68],[629,68],[616,116],[344,116]], '#211c23ed');
    line(336, 68, 624, 68, '#ffcf69', 3);
    text('ホームラン確定', X, 94, 27, '#ffe29b', 'center');
  } else if (msg && state !== 'over' && hit?.n !== 4 && (!impact || t >= impact.at + impact.pause)) {
    rect(290, 59, 380, 74, '#060b18dd');
    rect(290, 59, 380, 3, mc);
    text(msg, X, 87, 38, mc, 'center');
    text(match.result.forceOuts ? '二塁 → 一塁　2アウト' : sub, X, 116, 16, '#e9f1ff', 'center');
  }
}

function loadUmpirePortrait(src) {
  const image = new Image();
  const layer = document.createElement('canvas');
  layer.width = 152;
  layer.height = 226;
  image.onload = () => {
    const context = layer.getContext('2d', { willReadFrequently: true });
    const { width, height } = layer;
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 145, 76, 607, 900, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);
    const queue = new Uint32Array(width * height);
    let end = 0;
    function visit(x, y) {
      const i = y * width + x, p = i * 4;
      if (!pixels.data[p + 3] || Math.max(pixels.data[p], pixels.data[p + 1], pixels.data[p + 2]) > 19) return;
      pixels.data[p + 3] = 0;
      queue[end++] = i;
    }
    // Knock out the connected black backdrop while keeping dark areas inside the umpire.
    for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1); }
    for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y); }
    for (let head = 0; head < end; head++) {
      const x = queue[head] % width, y = Math.floor(queue[head] / width);
      if (x > 0) visit(x - 1, y);
      if (x < width - 1) visit(x + 1, y);
      if (y > 0) visit(x, y - 1);
      if (y < height - 1) visit(x, y + 1);
    }
    context.putImageData(pixels, 0, 0);
    layer.dataset.ready = 'true';
  };
  image.src = src;
  return layer;
}

function drawUmpire(t) {
  if (!umpireCall) return;
  const elapsed = t - umpireCall.at;
  if (elapsed < 0 || elapsed >= .9) return;
  const strike = umpireCall.call === 'strike';
  const art = umpireSprites[umpireCall.call];
  const x = strike ? W - 167 : 15;
  const color = strike ? '#ffcf69' : '#89e4a9';
  g.save();
  g.globalAlpha = reduceMotion.matches ? 1 : cl((.9 - elapsed) / .16, 0, 1);
  g.imageSmoothingEnabled = false;
  if (art.dataset.ready) g.drawImage(art, x, H - 244);
  rect(x + 10, H - 46, 132, 32, '#121923eb');
  rect(x + 10, H - 46, 132, 2, color);
  text(strike ? 'STRIKE' : 'BALL', x + 76, H - 29, 22, color, 'center');
  g.restore();
}

function drawForceOuts(t) {
  const basesOut = match?.result?.forceOuts;
  if (!impact || !basesOut || (state !== 'result' && state !== 'over')) return;
  const age = t - impact.at - impact.pause;
  const [firstBase, secondBase] = basesOut.map(base => diamond[base]);
  if (age >= .52 && age < .8) {
    const travel = (age - .52) / .28;
    circ(firstBase[0] + (secondBase[0] - firstBase[0]) * travel,
      firstBase[1] + (secondBase[1] - firstBase[1]) * travel - 10 * Math.sin(travel * Math.PI),
      5, '#fff4d7');
  }
  for (let i = 0; i < basesOut.length; i++) {
    if (age < .52 + i * .28 || age >= 1.8) continue;
    const [x, y] = diamond[basesOut[i]];
    circ(x, y, 16, null, '#ff946f', 3);
    text('OUT', x, y - 25, 15, '#ffe3b8', 'center');
  }
}

function drawRunners(t) {
  const color = homeBatter ? '#ef586c' : '#398fe8';
  if (!runPlay) {
    bases.forEach((occupied, index) => {
      if (occupied) player(diamond[index + 1][0], diamond[index + 1][1] - 11, .31, color);
    });
    return;
  }
  const elapsed = Math.max(0, t - runPlay.start);
  const longest = Math.max(...runPlay.routes.map(r => r.to - r.from));
  for (const route of runPlay.routes) {
    const position = Math.min(route.to, route.from + elapsed * longest / 1.55);
    if (position === 4) continue;
    const base = Math.floor(position), fraction = position - base;
    const [x, y] = diamond[base];
    const [nextX, nextY] = diamond[base + 1];
    const rx = x + (nextX - x) * fraction;
    const ry = y + (nextY - y) * fraction;
    const stride = position < route.to ? Math.sin(elapsed * 29) : 0;
    ellipse(rx, ry + 3, 8, 3, '#1c342970');
    line(rx, ry - 7, rx - 4 + stride * 6, ry + 2, '#e4e9eb', 4);
    line(rx, ry - 7, rx + 4 - stride * 6, ry + 2, '#cedce2', 4);
    line(rx, ry - 15, rx, ry - 6, color, 9);
    circ(rx, ry - 19, 4, '#e6b68d');
    line(rx - 4, ry - 22, rx + 5, ry - 22, color, 3);
  }
  bases.forEach((occupied, index) => {
    const base = index + 1;
    if (occupied && !runPlay.routes.some(r => r.to === base)) {
      player(diamond[base][0], diamond[base][1] - 11, .31, color);
    }
  });
}

function frame() {
  const t = clock(), dt = cl(t - lastFrame, 0, .05);
  lastFrame = t;
  const stopped = impact && t - impact.at < impact.pause;
  const tracking = hit ? battedProgress(hit, t) : -1;
  const poseTime = impact ? (stopped ? swingAt + .035 : swingAt + .035 + t - impact.at - impact.pause) : t;
  $('needle').style.left = (charge == null ? 0 : cl((t - charge) / 1.05, 0, 1) * 100) + '%';
  g.save();
  followBattedBall(tracking);
  stadium();
  drawRunners(t);
  drawPitcher(t);
  if (sprites.complete && sprites.naturalWidth) {
    const age = poseTime - swingAt;
    const swinging = age >= 0 && age < .58;
    const direction = swinging ? stroke.side : half ? (match?.hands?.[match.batter] ?? 1) : side;
    const course = swinging ? stroke : half ? { x: 0, y: 0 } : coordinates();
    const band = course.y < -.24 ? 0 : course.y > .24 ? 2 : 1;
    const load = pitch ? cl((t - launchAt) / pitch.d, 0, 1) : 0;
    const pose = batterPose(age, load);
    const row = band + (homeBatter ? 3 : 0);
    g.save();
    g.imageSmoothingEnabled = false;
    const reach = swinging ? course.x * 38 : 0;
    g.translate(X + reach, Y);
    g.scale(direction, 1);
    g.drawImage(sprites, pose * 120, row * 88, 120, 88, -94*3, -40*3, 360, 264);
    g.restore();
  } else batter(poseTime);
  if (tracking <= 0 || tracking >= 1.16) zone();
  if (half && state === 'ready') pitchingGuide();
  if (!half && ['ready', 'flight'].includes(state)) battingCursor();
  drawPitch(t);
  drawContact(t, dt);
  drawForceOuts(t);
  g.restore();
  hud();
  drawResult(t);
  drawUmpire(t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
