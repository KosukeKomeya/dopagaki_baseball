const root=document.getElementById('db2'),$=id=>root.querySelector('#'+id),c=$('game'),g=c.getContext('2d');
const W=960,H=550,X=480,Y=335,clock=()=>performance.now()/1000,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const types=[['FASTBALL',148,.73,0,0,'#fb765e'],['SLIDER',132,.84,90,18,'#c084fc'],['FORK',136,.81,0,100,'#38bdf8'],['CHANGEUP',113,1.04,-25,34,'#4ade80'],['KNUCKLE',105,1.13,20,30,'#f9a8d4']];

function tone(f,end,d=.12,v=.1,w='triangle',delay=0){if(mute)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime+delay;o.type=w;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,end),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d+.01)}catch(e){}}
function sound(k){if(k==='hit'){tone(650,90,.14,.12,'square');tone(130,40,.24,.18)}else if(k==='perfect'){tone(1100,220,.18,.12,'sawtooth');tone(150,40,.24,.2);[523,659,784].forEach((f,i)=>tone(f,f,.2,.08,'triangle',i*.07))}else if(k==='hr'){[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.26,.10,'triangle',i*.09))}else if(k==='k')tone(220,50,.25,.12,'sawtooth');else tone(400,170,.1,.07)}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}function line(x,y,a,b,col,w=1){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke()}function circ(x,y,r,col,stroke,w=1){g.beginPath();g.arc(x,y,r,0,7);if(col){g.fillStyle=col;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}function poly(p,col){g.beginPath();p.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath();g.fillStyle=col;g.fill()}function ellipse(x,y,a,b,col,stroke,w=1){g.beginPath();g.ellipse(x,y,a,b,0,0,7);if(col){g.fillStyle=col;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}function text(s,x,y,z=18,col='#fff',align='left'){g.font='900 '+z+'px system-ui';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)}
function field(){let sky=g.createLinearGradient(0,0,0,230);sky.addColorStop(0,'#081629');sky.addColorStop(1,'#31536e');rect(0,0,W,H,sky);circ(770,86,34,'#f9ebbf');rect(0,130,W,85,'#263950');for(let i=0;i<48;i++){rect(i*20,140,17,61,i%3?'#304860':'#39556e');for(let j=0;j<5;j++){rect(i*20+4,145+j*10,3,3,['#b6c0c5','#e8bd62','#6a95b2'][(i+j)%3]);rect(i*20+12,150+j*10,3,3,'#70879a')}}rect(0,202,W,9,'#e4c05b');rect(0,211,W,7,'#26344a');rect(0,218,W,332,'#356348');for(let i=0;i<12;i++)poly([[i*80,218],[(i+1)*80,218],[480+(i-5)*180,550],[480+(i-6)*180,550]],i%2?'#487754':'#2b553f');poly([[480,238],[850,550],[110,550]],'#b18758');poly([[480,268],[682,461],[480,526],[278,461]],'#44734e');line(480,521,0,277,'#e7e4d0',2);line(480,521,960,277,'#e7e4d0',2);ellipse(480,260,63,16,'#c69b65');rect(467,255,26,4,'#eae5d6');poly([[459,466],[501,466],[501,480],[480,493],[459,480]],'#fff9e8');for(const s of [-1,1]){let a=X+s*64,b=X+s*207;line(a,435,b,435,'#fff9e8aa',2);line(a,435,a,533,'#fff9e8aa',2);line(b,435,b,533,'#fff9e8aa',2);line(a,533,b,533,'#fff9e8aa',2)}}
function player(x,y,s,col,throwing=false){g.save();g.translate(x,y);g.scale(s,s);ellipse(0,35,22,6,'#09131f55');rect(-13,5,10,29,'#d5e1ec');rect(3,5,10,29,'#d5e1ec');rect(-17,31,14,7,'#152136');rect(3,31,14,7,'#152136');rect(-17,-25,34,35,col);rect(-17,-25,34,4,'#ffffff30');rect(-24,-22,8,26,col);circ(-20,5,5,'#e9b992');if(throwing){line(12,-19,37,-39,col,10);circ(37,-39,5,'#e9b992')}else{rect(17,-23,9,27,col);circ(21,5,5,'#e9b992')}rect(-12,-43,24,20,'#edc19a');rect(-14,-48,28,11,col);rect(0,-40,18,4,'#132039');rect(-7,-34,3,4,'#121d2c');rect(5,-34,3,4,'#121d2c');g.restore()}
function batter(t){const age=t-swingAt,sw=age>=0&&age<.54;let phase=sw?cl(age/.54,0,1):0,turn=sw?swingTurn(phase):0;let bx=X+side*172,by=503,col=half?'#ef586c':'#398fe8';g.save();g.translate(bx,by);g.scale(side,1);let bob=sw?-Math.sin(phase*Math.PI)*6:Math.sin(t*3)*1.6;ellipse(0,5,49,11,'#0006');function limb(ax,ay,kx,ky,ex,ey,w,color){g.lineCap='round';line(ax,ay,kx,ky,'#182239',w+5);line(kx,ky,ex,ey,'#182239',w+5);line(ax,ay,kx,ky,color,w);line(kx,ky,ex,ey,color,w)}let hip=-70+bob;limb(-17,hip,-37-turn*12,-34,-40-turn*8,-3,22,'#dce7ed');limb(16,hip,29-turn*7,-32,31-turn*15,-3,22,'#c3d2e0');ellipse(-42-turn*8,-3,20,8,'#111a2c');ellipse(31-turn*15,-3,19,8,'#111a2c');poly([[-29,-138+bob],[27,-136+bob],[29-turn*12,-75+bob],[-22,-68+bob]],'#172b40');poly([[-25,-133+bob],[22,-131+bob],[24-turn*12,-80+bob],[-19,-74+bob]],col);line(-23,-81+bob,22-turn*12,-82+bob,'#101e31',7);text(homeBatter?'01':'02',0,-110+bob,19,'#fff','center');rect(-9,-155+bob,19,18,'#d7a57f');ellipse(-4,-164+bob,24,28,'#e6b68d','#152036',4);poly([[-27,-169+bob],[-26,-187+bob],[-10,-195+bob],[14,-190+bob],[24,-174+bob],[19,-165+bob],[-34,-165+bob]],'#152a45');rect(-39,-170+bob,26,6,'#14233b');rect(-18,-162+bob,5,4,'#172036');line(-23,-149+bob,-11,-145+bob,'#a46b4c',2);let hx=sw?38-108*turn:37,hy=sw?-121+12*Math.sin(phase*Math.PI):-139+bob;limb(19,-127+bob,39,-110+bob,hx,hy,15,col);limb(-20,-127+bob,-33+turn*12,-102+bob,hx-4,hy+5,15,col);let a=sw?(-1.05-3.55*turn):(-1.07+Math.sin(t*2.6)*.045),len=112,ex=hx+Math.cos(a)*len,ey=hy+Math.sin(a)*len;if(sw&&phase<.52){g.globalAlpha=.23;for(let i=1;i<=5;i++){let aa=a+i*.15;line(hx,hy,hx+Math.cos(aa)*len,hy+Math.sin(aa)*len,'#fff0b0',15-i)}g.globalAlpha=1}g.lineCap='round';line(hx,hy,ex,ey,'#36271f',15);line(hx,hy,ex,ey,'#cd9b5e',10);line(hx+Math.cos(a)*48,hy+Math.sin(a)*48,ex,ey,'#eccb91',15);circ(hx,hy,8,'#f5f6f7','#8c9aaa',2);circ(hx-5,hy+7,7,'#f5f6f7','#8c9aaa',2);g.restore()}
function zone(){g.strokeStyle='#ffffffbb';g.lineWidth=2;g.strokeRect(X-90,Y-82,180,164);for(let i=1;i<3;i++){line(X-90+i*60,Y-82,X-90+i*60,Y+82,'#ffffff40');line(X-90,Y-82+i*164/3,X+90,Y-82+i*164/3,'#ffffff40')}}function cursor(){let a=mode?29:46,b=mode?20:31,col=mode?'#ffaf63':'#70edff';ellipse(aim.x,aim.y,a,b,null,col,2.8);line(aim.x-a-5,aim.y,aim.x-a+7,aim.y,col,2);line(aim.x+a-7,aim.y,aim.x+a+5,aim.y,col,2);circ(aim.x,aim.y,2.5,col)}
function hud(){rect(16,15,278,90,'#07101eea');rect(16,15,278,3,'#facc15');text('PC1',28,35,16,'#facc15');text('PC2',28,66,16,'#cbd5e1');text(score[0],108,35,26,'#fff','right');text(score[1],108,66,26,'#fff','right');line(119,23,119,97,'#40536b');text(inn+'回'+(homeBatter?'裏':'表'),132,34,14);[['B',B,3,'#4ade80'],['S',S,2,'#facc15'],['O',O,2,'#fb7185']].forEach(([s,n,k,col],i)=>{text(s,134,55+i*16,12,'#a0b5ce');for(let j=0;j<k;j++)circ(157+j*15,55+i*16,5,j<n?col:'#30415a','#62748e')});[[250,39,1],[270,59,0],[230,59,2]].forEach(([x,y,i])=>poly([[x,y-9],[x+9,y],[x,y+9],[x-9,y]],bases[i]?'#facc15':'#33475f'));rect(727,15,217,56,'#081324ed');text(half?'YOUR PITCH':'YOUR AT BAT',835,33,18,half?'#70edff':'#facc15','center');text(statusText,835,55,11,'#b3c4da','center')}

function inside(x,y){return Math.abs(x-X)<=90&&Math.abs(y-Y)<=82}function ball(p,u){u=cl(u,0,1.12);let q=Math.min(u,1),k=q*q*(1-q)*3;return{x:X+(p.x-X)*q**1.35+p.bx*k+(p.type===4?Math.sin(q*14+p.seed)*33*Math.sin(q*Math.PI):0),y:211+(p.y-211)*q**1.2-p.by*k,r:3+9*q**1.7}}

const socket = io();
const keys = ['fast', 'slider', 'fork', 'change', 'knuckle'];
let seat = -1, match, offset = 0, syncTimer, charge, seen;
let state = 'menu', half = 0, homeBatter = false, inn = 1;
let B = 0, S = 0, O = 0, score = [0, 0], bases = [];
let mode = 0, side = 1, type = 0, aim = { x: X, y: Y };
let swingAt = -100, pitch, launchAt, hit, fx = [], shake = 0;
let msg = '', sub = '', mc = '#fff', mute = false, audio;
let lastFrame = clock(), statusText = 'LAN', sentSwing = false;
let runPlay;
const now = () => Date.now() + offset;
const select = (selector, callback) => root.querySelectorAll(selector).forEach(callback);

function updateControls() {
  const playing = match && !['waiting', 'over'].includes(match.phase);
  $('batting').classList.toggle('hidden', !playing || !!half);
  $('pitching').classList.toggle('hidden', !playing || !half);
  $('reset').hidden = match?.phase !== 'over';
  $('throw').disabled = state !== 'ready' || !half;
  $('normal').classList.toggle('active', mode === 0);
  $('power').classList.toggle('active', mode === 1);
  select('[data-type]', btn => btn.classList.toggle('active', Number(btn.dataset.type) === type));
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
socket.on('disconnect', () => {
  clearInterval(syncTimer);
  seat = -1;
  match = pitch = charge = null;
  runPlay = null;
  state = 'menu';
  msg = '';
  $('menu').textContent = '接続が切れました。再接続中…';
  updateControls();
});
socket.on('state', next => {
  if (seat < 0) return;
  match = next;
  state = next.phase;
  half = Number(seat !== next.batter);
  homeBatter = next.batter === 0;
  inn = next.inning;
  [B, S, O] = [next.balls, next.strikes, next.outs];
  score = next.scores;
  bases = next.bases;
  statusText = 'PC' + (seat + 1);
  $('menu').textContent = state === 'waiting' ? statusText + ' · 対戦相手を待っています'
    : state === 'over' ? (score[0] === score[1] ? '引き分け' : 'PC' + (score[0] > score[1] ? 1 : 2) + 'の勝ち')
    : statusText + (half ? ' · 投手' : ' · 打者');
  sentSwing = false;
  msg = '';
  if (next.pitch) {
    const p = next.pitch;
    const index = keys.indexOf(p.type);
    pitch = { type: index, x: X + p.x * 160, y: Y + p.y * 141,
      bx: p.dx * 150, by: -p.dy * 150, seed: p.id, d: p.duration / 1000, v: types[index][1] };
    launchAt = clock() + (p.start - now()) / 1000;
  } else pitch = null;
  const r = next.result;
  if (r && r.id !== seen) {
    seen = r.id;
    if (r.swung && (half || clock() - swingAt > .54)) swingAt = clock();
    if (r.runners.length) runPlay = { start: clock(), routes: r.runners };
    const hr = r.label === 'ホームラン！';
    msg = r.perfect ? 'PERFECT!!' : r.label;
    sub = (r.perfect ? r.label : '') + (r.runs ? '　+' + r.runs + ' RUN' : '');
    mc = r.perfect ? '#ffe45d' : '#edf4ff';
    if (r.hit) {
      hit = { at: clock(), x: X + r.x * 160, y: Y + r.y * 141, n: r.hit, dx: r.x / 2 };
      shake = r.perfect ? 12 : 4;
    }
    sound(hr ? 'hr' : r.perfect ? 'perfect' : r.swung ? 'hit' : 'call');
  } else if (state !== 'result') {
    hit = null;
    shake = 0;
    runPlay = null;
  }
  updateControls();
});

function move(event) {
  const bounds = c.getBoundingClientRect();
  aim.x = cl((event.clientX - bounds.left) * W / bounds.width, X - 160, X + 160);
  aim.y = cl((event.clientY - bounds.top) * H / bounds.height, Y - 141, Y + 141);
}
const coordinates = () => ({ x: (aim.x - X) / 160, y: (aim.y - Y) / 141 });
function swing() {
  if (!socket.connected || half || state !== 'flight' || sentSwing || now() < match.pitch.start) return;
  sentSwing = true;
  swingAt = clock();
  socket.emit('swing', { ...coordinates(), id: match.pitch.id, mode: mode ? 'power' : 'contact' });
}
function startCharge() {
  if (!half || state !== 'ready' || charge != null) return;
  charge = clock();
  socket.emit('charge', match.turn);
  tone(120, 450, .3, .05);
}
function release() {
  if (charge == null) return;
  charge = null;
  if (socket.connected && half && state === 'ready') {
    socket.emit('pitch', { ...coordinates(), type: keys[type], turn: match.turn });
  }
}
c.onpointermove = move;
c.onpointerdown = event => { move(event); c.focus(); swing(); };
$('normal').onclick = () => { mode = 0; updateControls(); c.focus(); };
$('power').onclick = () => { mode = 1; updateControls(); c.focus(); };
$('side').onclick = () => {
  side *= -1;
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
  if (event.target.tagName === 'BUTTON' && event.code === 'Space') return;
  if (event.code === 'Space' && (state === 'ready' || state === 'flight')) {
    event.preventDefault();
    if (!event.repeat) {
      if (half) startCharge();
      else swing();
    }
  }
  if (/^Digit[1-5]$/.test(event.code)) {
    const index = Number(event.code.slice(-1)) - 1;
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

const diamond = [[480, 480], [664, 385], [480, 245], [296, 385], [480, 480]];
function stadium() {
  rect(0, 0, W, H, '#a9c6d7');
  rect(0, 124, W, 65, '#425769');
  for (let row = 0; row < 4; row++) {
    rect(0, 128 + row * 14, W, 6, row % 2 ? '#536878' : '#627787');
    for (let aisle = 78; aisle < W; aisle += 160) rect(aisle, 124, 13, 65, '#85939b');
  }
  rect(0, 189, W, 36, '#1c4141');
  rect(0, 189, W, 3, '#c6d0bb');
  rect(0, 225, W, H - 225, '#436a42');
  for (let y = 229; y < H; y += 42) rect(0, y, W, 21, '#4c7549');
  poly([[480,227],[722,386],[480,528],[238,386]], '#ae805f');
  poly([[480,264],[624,385],[480,457],[336,385]], '#52764a');
  ellipse(480, 269, 39, 14, '#bc916a');
  line(467, 267, 493, 267, '#e9e4cf', 3);
  line(480, 480, 0, 232, '#f4eedc', 2);
  line(480, 480, W, 232, '#f4eedc', 2);
  for (const [x, y] of diamond.slice(0, 4)) {
    poly([[x,y-6],[x+12,y],[x,y+6],[x-12,y]], '#fff9e8');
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
  $('needle').style.left = (charge == null ? 0 : cl((t - charge) / 1.05, 0, 1) * 100) + '%';
  g.save();
  g.translate(rand(-shake, shake), rand(-shake, shake));
  shake *= Math.exp(-dt * 12);
  stadium();
  drawRunners(t);
  player(480, 242, .74, homeBatter ? '#398fe8' : '#ef586c', state === 'flight' && t - launchAt < .16);
  batter(t);
  zone();
  if ((half && state === 'ready') || (!half && ['ready', 'flight'].includes(state))) cursor();

if(state==='flight'&&pitch){let u=(t-launchAt)/pitch.d,p=ball(pitch,u);for(let i=6;i>0;i--){let q=ball(pitch,u-i*.025);circ(q.x,q.y,q.r*.7,'#ffdfa326')}circ(p.x,p.y,p.r+5,types[pitch.type][5]+'35');circ(p.x,p.y,p.r,'#fff8e8','#101826',2);g.beginPath();g.arc(p.x,p.y,p.r*.68,.2,2.6);g.strokeStyle='#b64646';g.lineWidth=1.3;g.stroke();if(!half)circ(p.x,p.y,12+Math.max(0,1-u)*30,null,Math.abs(1-u)<.12?'#facc15':'#e9f3ff88',2);else text(types[pitch.type][0]+' '+pitch.v+' km/h',480,120,18,types[pitch.type][5],'center')}

if(hit){let u=cl((t-hit.at)/1.25,0,1),height=hit.n===4?330:155;for(let i=8;i>=0;i--){let v=cl(u-i*.019,0,1),x=hit.x+hit.dx*320*v,y=hit.y-height*Math.sin(v*Math.PI*.85);circ(x,y,Math.max(2,12*(1-v)),i?'#ffdc4526':'#fff6c7')}}for(let p of fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;p.life-=dt;g.globalAlpha=cl(p.life/.8,0,1);rect(p.x,p.y,p.size,p.size,p.col)}g.globalAlpha=1;fx=fx.filter(p=>p.life>0);g.restore();hud();if(state==='ready')text(half?'SELECT PITCH & AIM':'GET READY',480,141,17,'#fff','center');if(msg&&state!=='over'){rect(0,390,W,87,'#060b18dd');rect(0,390,W,3,mc);g.shadowColor=mc;g.shadowBlur=msg.includes('PERFECT')?16:3;text(msg,480,424,msg.includes('PERFECT')?53:38,mc,'center');g.shadowBlur=0;text(sub,480,459,16,'#e9f1ff','center')}
requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
