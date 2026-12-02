const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { test } = require('node:test');
const path = require('node:path');
const { createMatch, resolvePitch } = require('./game');

test('three innings, home-run scoring and a bases-loaded walk', () => {
  const match = createMatch(true);
  const play = (x = 0, swing = null) => {
    match.pitch = { id: 1, x, y: 0 };
    resolvePitch(match, swing);
  };
  for (let i = 0; i < 16; i++) play(1);
  assert.deepEqual(match.bases, [true,true,true]);
  assert.equal(match.scores[1], 1);
  play(0, { x: 0, y: 0, error: 0, mode: 'power' });
  assert.equal(match.scores[1], 5);
  for (let half = 0; half < 6; half++) {
    assert.equal(match.inning, Math.floor(half / 2) + 1);
    assert.equal(match.batter, 1 - half % 2);
    for (let i = 0; i < 9; i++) play();
  }
  assert.equal(match.phase, 'over');
});

test('two clients synchronize and a disconnect clears the game', { timeout: 10000 }, async t => {
  const root = path.resolve(path.dirname(require.resolve('socket.io')), '..');
  const connect = require(path.join(root, 'client-dist', 'socket.io.js'));
  const port = 19327;
  const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(port) } });
  t.after(() => child.kill());
  await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => {
    throw new Error('Server failed to start');
  })]);
  const url = 'http://127.0.0.1:' + port;
  assert.match(await (await fetch(url)).text(), /DOPAGAKI BASEBALL — LAN対戦/);
  const open = async seat => {
    const socket = connect(url, { forceNew: true, transports: ['websocket'] });
    t.after(() => socket.disconnect());
    assert.equal((await once(socket, 'seat'))[0], seat);
    return socket;
  };
  const a = await open(0);
  const readyA = new Promise(resolve => {
    const listener = state => {
      if (state.phase !== 'ready') return;
      a.off('state', listener);
      resolve(state);
    };
    a.on('state', listener);
  });
  const b = await open(1);
  const ready = await readyA;
  await open(-1);
  const flightA = once(a, 'state');
  const flightB = once(b, 'state');
  a.emit('pitch', { type: 'fast', x: 0, y: 0, turn: ready.turn });
  const [flight] = await flightA;
  assert.deepEqual((await flightB)[0], flight);
  const resultA = once(a, 'state');
  const resultB = once(b, 'state');
  await new Promise(resolve => setTimeout(resolve, flight.pitch.arrival - Date.now()));
  b.emit('swing', { id: flight.pitch.id, mode: 'power', x: flight.pitch.x, y: flight.pitch.y });
  const [result] = await resultA;
  assert.deepEqual((await resultB)[0], result);
  assert.deepEqual(result.scores, [0, 1]);
  assert.deepEqual(result.result.runners, [{ from: 0, to: 4 }]);
  const waiting = once(a, 'state');
  b.disconnect();
  assert.equal((await waiting)[0].phase, 'waiting');
});

test('final inning skips an unnecessary bottom half and ends on a walk-off', () => {
  const top = { ...createMatch(true), inning: 3, scores: [2, 1], outs: 2, strikes: 2 };
  top.pitch = { id: 1, x: 0, y: 0 };
  resolvePitch(top, null);
  assert.equal(top.phase, 'over');
  assert.equal(top.batter, 1);

  const bottom = { ...createMatch(true), inning: 3, batter: 0, scores: [0, 2], bases: [true, true, false] };
  bottom.pitch = { id: 2, x: 0, y: 0 };
  resolvePitch(bottom, { x: 0, y: 0, error: 0, mode: 'power' });
  assert.deepEqual(bottom.scores, [3, 2]);
  assert.equal(bottom.phase, 'over');
  assert.deepEqual(bottom.result.runners, [{ from: 0, to: 4 }, { from: 1, to: 4 }, { from: 2, to: 4 }]);
});
