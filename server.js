const express = require('express');
const { createServer } = require('node:http');
const { networkInterfaces } = require('node:os');
const { Server } = require('socket.io');
const path = require('node:path');
const { createMatch, resolvePitch, pitches } = require('./game');

const app = express();
const server = createServer(app);
const io = new Server(server, { maxHttpBufferSize: 4096 });
app.use(express.static(path.join(__dirname, 'public')));
const seats = [null, null];
const pitchWindup = 720;
const publicPitchProfiles = Object.fromEntries(Object.entries(pitches).map(
  ([name, { duration, dx, dy, arc = 0 }]) => [name, { duration, dx, dy, arc }]
));
function playerCount() {
  return seats.filter(Boolean).length;
}
app.get('/api/pitch-profiles', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({ players: playerCount(), windup: pitchWindup, pitches: publicPitchProfiles });
});
const hands = [1, 1];
let match = createMatch();
let timer;
let serial = 0;
const broadcast = () => io.emit('state', { ...match, hands, players: playerCount() });
const reset = () => {
  clearTimeout(timer);
  match = createMatch(seats.every(Boolean));
  match.turn = ++serial;
  broadcast();
};
const valid = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1;

io.on('connection', socket => {
  const seat = seats.indexOf(null);
  if (seat < 0) {
    socket.emit('seat', -1);
    return;
  }
  seats[seat] = socket.id;
  hands[seat] = 1;
  socket.emit('seat', seat);
  socket.emit('pitchProfiles', publicPitchProfiles);
  reset();
  socket.on('stance', side => {
    if (seat !== match.batter || match.phase !== 'ready' || ![1, -1].includes(side)) return;
    hands[seat] = side;
    io.emit('stance', { batter: seat, side });
  });
  let charge;
  socket.on('clock', ack => { if (typeof ack === 'function') ack(Date.now()); });
  socket.on('charge', turn => {
    if (match.phase === 'ready' && seat !== match.batter && turn === match.turn) {
      charge = { turn, start: Date.now() };
    }
  });

  socket.on('pitch', input => {
    if (match.phase !== 'ready' || seat === match.batter || input?.turn !== match.turn ||
        !Object.hasOwn(pitches, input.type) || !valid(input.x) || !valid(input.y)) return;
    const now = Date.now();
    const strength = charge?.turn === match.turn ? Math.min(1, (now - charge.start) / 1050) : 0;
    const profile = pitches[input.type];
    const miss = Math.abs(strength - .7) * .52 * profile.command;
    charge = null;
    const limit = n => Math.max(-1, Math.min(1, n));
    const pitch = {
      id: ++serial, type: input.type, start: now + pitchWindup, windup: pitchWindup,
      x: limit(input.x + (Math.random() * 2 - 1) * miss),
      y: limit(input.y + (Math.random() * 2 - 1) * miss),
      ...publicPitchProfiles[input.type]
    };
    pitch.arrival = pitch.start + pitch.duration;
    match.pitch = pitch;
    match.phase = 'flight';
    broadcast();
    timer = setTimeout(() => finish(null), pitch.arrival + 220 - now);
  });

  function finish(swing) {
    clearTimeout(timer);
    resolvePitch(match, swing);
    broadcast();
    if (match.phase === 'result') {
      timer = setTimeout(() => {
        match.phase = 'ready';
        match.readyAt = Date.now();
        match.turn = ++serial;
        broadcast();
      }, match.result.hit === 4 ? 3200
        : match.result.runners.length || match.result.forceOuts ? 1900
        : match.result.contact ? 1450 : 950);
    }
  }

  socket.on('swing', input => {
    const pitch = match.pitch;
    const now = Date.now();
    if (match.phase !== 'flight' || seat !== match.batter || input?.id !== pitch.id ||
        now < pitch.start || now > pitch.arrival + 220 ||
        !valid(input.x) || !valid(input.y) || !['contact', 'power'].includes(input.mode)) return;
    finish({ ...input, side: hands[seat], error: now - pitch.arrival });
  });
  socket.on('rematch', () => {
    if (match.phase === 'over' && seats.every(Boolean)) reset();
  });
  socket.on('disconnect', () => {
    seats[seat] = null;
    reset();
  });
});

server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  const { port } = server.address();
  console.log('LAN対戦の接続先');
  for (const entry of Object.values(networkInterfaces()).flat()) {
    if (entry.family === 'IPv4' && !entry.internal) console.log(`http://${entry.address}:${port}`);
  }
});
