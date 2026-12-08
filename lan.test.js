const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { test } = require('node:test');
const path = require('node:path');
const { createMatch, resolvePitch, pitches } = require('./game');
const { swingArea, contactDistance } = require('./public/swing-geometry');

test('a playable grounder forces the runner at second and the batter at first before two outs', () => {
  for (const [outs, bases, added] of [[0, [true,false,true], 2], [1, [true,false,false], 2],
    [2, [true,false,false], 1], [0, [false,true,false], 1]]) {
    const match = { ...createMatch(true), outs, bases, balls: 2, strikes: 1 };
    match.pitch = { id: 1, x: 0, y: 0 };
    resolvePitch(match, { x: 0, y: -.25, error: 0, mode: 'contact' });
    assert.equal(match.result.outsAdded, added);
    assert.equal(match.result.contact, true);
    assert.deepEqual(match.result.forceOuts, added === 2 ? [2, 1] : undefined);
    assert.deepEqual(match.scores, [0, 0]);
    assert.deepEqual([match.balls, match.strikes], [0, 0]);
    if (added + outs === 3) {
      assert.equal(match.batter, 0);
      assert.equal(match.outs, 0);
    }
    if (added === 2 && outs === 0) assert.deepEqual(match.bases, [false, false, true]);
  }
  assert.ok(pitches.slow.duration > pitches.change.duration);
});

test('a well-timed strong swing can clear the fence without PERFECT, but still needs lift', () => {
  function play(mode, y, error = 48) {
    const match = createMatch(true);
    match.pitch = { id: 1, x: 0, y: 0 };
    resolvePitch(match, { x: 0, y, mode, error });
    return match.result;
  }
  const homeRun = play('power', 0);
  assert.equal(homeRun.perfect, false);
  assert.equal(homeRun.hit, 4);
  assert.equal(homeRun.flight.duration, 1.75);
  assert.notEqual(play('contact', 0).hit, 4);
  assert.notEqual(play('power', -.08, 0).hit, 4);
  assert.notEqual(play('power', 0, 58).hit, 4);
});

test('striking below an inside pitch lifts it toward the pull side, mirrored by stance', () => {
  function play(side, height, timing = 0) {
    const match = createMatch(true);
    match.pitch = { id: 1, x: -.36 * side, y: 0 };
    resolvePitch(match, { x: match.pitch.x, y: height, side, error: timing, mode: 'contact' });
    return match.result.flight;
  }
  const right = play(1, .12);
  const left = play(-1, .12);
  const ground = play(1, -.12);
  assert.ok(right.launch > 30 && right.apex > 0);
  assert.ok(right.direction < 0);
  assert.equal(left.direction, -right.direction);
  assert.equal(left.launch, right.launch);
  assert.equal(ground.grounder, true);
  assert.equal(ground.apex, 0);
  assert.ok(play(1, .12, -45).direction < right.direction);
  assert.ok(play(1, .12, 75).direction > right.direction);
});

test('the long axis follows pitch height and mirrors with the batter', () => {
  for (const mode of ['contact', 'power']) {
    assert.ok(swingArea(-.5, 1, mode).angle < 0);
    assert.ok(swingArea(.5, 1, mode).angle > 0);
    assert.ok(swingArea(-.5, -1, mode).angle > 0);
    assert.equal(swingArea(0, 1, mode).angle, 0);
  }
  const aim = { x: 0, y: -.5, side: 1, mode: 'contact' };
  const highRight = { x: .25, y: -.68 };
  const lowRight = { x: .25, y: -.32 };
  assert.ok(contactDistance(highRight, aim) < contactDistance(lowRight, aim));
  assert.ok(contactDistance(highRight, { ...aim, side: -1 }) > contactDistance(lowRight, { ...aim, side: -1 }));
  for (const side of [1, -1]) {
    const match = createMatch(true);
    match.pitch = { ...highRight, id: 1 };
    resolvePitch(match, { ...aim, side, error: 0 });
    assert.equal(match.result.label, side === 1 ? 'ヒット' : 'ファウル');
  }
});

test('glancing contact can make an out and reports why the swing missed the sweet spot', () => {
  const match = createMatch(true);
  match.pitch = { id: 1, x: 0, y: 0 };
  resolvePitch(match, { x: 0, y: .25, mode: 'contact', error: 20 });
  assert.equal(match.result.label, 'フライアウト');
  assert.equal(match.result.timing, 'ジャスト');
  assert.equal(match.result.offTarget, true);
  assert.equal(match.outs, 1);
});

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
  const stanceA = once(a, 'stance');
  const stanceB = once(b, 'stance');
  b.emit('stance', -1);
  assert.deepEqual((await stanceA)[0], { batter: 1, side: -1 });
  assert.deepEqual((await stanceB)[0], { batter: 1, side: -1 });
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
  assert.deepEqual(result.result.swing, { x: flight.pitch.x, y: flight.pitch.y, side: -1 });
  assert.deepEqual(result.scores, [0, 1]);
  assert.deepEqual(result.result.runners, [{ from: 0, to: 4 }]);
  assert.equal(result.result.flight.launch, 26);
  assert.ok(result.result.flight.distance * Math.cos(result.result.flight.direction * Math.PI / 180) > 1);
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
