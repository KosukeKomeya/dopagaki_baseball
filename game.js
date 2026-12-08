const { contactDistance } = require('./public/swing-geometry');

const pitches = {
  fast: { duration: 770, dx: 0, dy: 0, command: .8 },
  slider: { duration: 960, dx: .40, dy: .08, command: 1.05 },
  knuckle: { duration: 1170, dx: -.38, dy: .34, command: 1.4 },
  fork: { duration: 925, dx: 0, dy: .42, command: 1.25 },
  change: { duration: 1300, dx: .11, dy: .25, command: .95 },
  slow: { duration: 2050, dx: .04, dy: .14, arc: 108, command: 1.1 }
};

function createMatch(ready = false) {
  return {
    phase: ready ? 'ready' : 'waiting', inning: 1, batter: 1, scores: [0, 0],
    balls: 0, strikes: 0, outs: 0, bases: [false, false, false],
    readyAt: Date.now(), turn: 0, pitch: null, result: null
  };
}

const limit = (value, min, max) => Math.max(min, Math.min(max, value));

function battedBall(pitch, swing, quality) {
  const hand = swing.side === -1 ? -1 : 1;
  const power = swing.mode === 'power';
  // Positive screen Y puts the bat below the ball. Earlier contact pulls to the batter's side.
  const launch = limit((power ? 26 : 18) + (swing.y - pitch.y) * 140, -25, 68);
  const spray = limit(pitch.x * 31 + (pitch.x - swing.x) * 34 + hand * swing.error * .27, -64, 64);
  const speed = Math.round(62 + Math.max(0, quality) * (power ? 112 : 89));
  return { launch: Math.round(launch), spray: Math.round(spray), speed };
}

function flightForContact(trajectory, bases, foul) {
  const { launch, spray, speed } = trajectory;
  const radians = Math.PI / 180;
  const lift = Math.max(0, Math.sin(launch * radians));
  const grounder = launch < 8;
  const homeRun = bases === 4;
  const distance = homeRun ? 1.23 / Math.cos(spray * radians)
    : limit((speed / 174) ** 2 * (.48 + .5 * Math.sin(2 * Math.max(0, launch) * radians)), .14, foul ? .44 : .93);
  const apex = grounder ? 0 : Math.round(speed * lift * 1.65);
  const duration = homeRun ? 1.75 : limit(.48 + lift * .64 + distance * .2, .54, 1.12);
  const direction = foul ? (Math.sign(spray) || 1) * Math.max(51, Math.abs(spray)) : spray;
  return { launch, speed, direction, distance, apex, duration, grounder };
}

function resolvePitch(m, swing) {
  const p = m.pitch;
  const runners = [];
  const zone = Math.abs(p.x) <= .56 && Math.abs(p.y) <= .58;
  let label, runs = 0, hit = 0, perfect = false, outsAdded = 0, plate = false, offTarget = false;
  let trajectory;
  if (swing) {
    const power = swing.mode === 'power';
    const timing = Math.abs(swing.error);
    const distance = contactDistance(p, swing);
    const quality = 1 - Math.hypot(timing / (power ? 150 : 215), distance);
    trajectory = battedBall(p, swing, quality);
    offTarget = distance > .74;
    perfect = quality >= .75;
    if (quality > .27 && Math.abs(trajectory.spray) <= 45) {
      const canClearFence = power && quality >= .65 && trajectory.launch >= 15 && trajectory.launch <= 42;
      const advance = canClearFence ? 4 : quality >= .67 && trajectory.launch >= 8 ? 2 : 1;
      hit = advance;
      label = { 1: 'ヒット', 2: 'ツーベース', 4: 'ホームラン！' }[advance];
      const next = [false, false, false];
      for (let i = -1; i < 3; i++) {
        if (i >= 0 && !m.bases[i]) continue;
        runners.push({ from: i + 1, to: Math.min(4, i + 1 + advance) });
        if (i + advance >= 3) runs++;
        else next[i + advance] = true;
      }
      m.bases = next;
      plate = true;
    } else if (quality > .08 && timing < 75 && Math.abs(trajectory.spray) <= 45) {
      label = trajectory.launch >= 8 ? 'フライアウト' : 'ゴロアウト';
      outsAdded = 1;
      plate = true;
      if (label === 'ゴロアウト' && m.outs < 2 && m.bases[0] && Math.abs(trajectory.spray) <= 30) {
        label = 'ゲッツー！';
        outsAdded = 2;
        m.bases[0] = false;
      }
    } else if (quality > -.02) {
      label = 'ファウル';
      m.strikes = Math.min(2, m.strikes + 1);
    } else {
      label = '空振り';
    }
  } else {
    label = zone ? '見逃しストライク' : 'ボール';
  }
  if (label === '空振り' || label === '見逃しストライク') {
    if (++m.strikes === 3) {
      label = '三振';
      outsAdded = 1;
      plate = true;
    }
  }
  if (label === 'ボール' && ++m.balls === 4) {
    label = 'フォアボール';
    const [first, second, third] = m.bases;
    runners.push({ from: 0, to: 1 });
    if (first) runners.push({ from: 1, to: 2 });
    if (first && second) runners.push({ from: 2, to: 3 });
    if (first && second && third) runners.push({ from: 3, to: 4 });
    if (first && second && third) runs++;
    m.bases = [true, first || second, (first && second) || third];
    plate = true;
  }
  if (plate) m.balls = m.strikes = 0;
  m.scores[m.batter] += runs;
  m.outs += outsAdded;
  const lastInning = m.inning === 3;
  const homeLeads = m.scores[0] > m.scores[1];
  const bottom = m.batter === 0;
  if (lastInning && (bottom ? homeLeads || m.outs === 3 : homeLeads && m.outs === 3)) {
    m.phase = 'over';
  } else {
    m.phase = 'result';
    if (m.outs === 3) {
      if (m.batter === 0) m.inning++;
      m.batter = 1 - m.batter;
      m.outs = 0;
      m.bases = [false, false, false];
    }
  }
  m.result = { id: p.id, label, perfect, runs, hit, runners, x: p.x, y: p.y, swung: Boolean(swing) };
  m.result.contact = hit > 0 || ['ファウル', 'フライアウト', 'ゴロアウト', 'ゲッツー！'].includes(label);
  m.result.outsAdded = outsAdded;
  if (outsAdded === 2) m.result.forceOuts = [2, 1];
  if (m.result.contact) m.result.flight = flightForContact(trajectory, hit, label === 'ファウル');
  m.result.pitchType = p.type;
  m.result.arrival = p.arrival;
  if (swing) {
    m.result.swing = { x: swing.x, y: swing.y, side: swing.side === -1 ? -1 : 1 };
    m.result.timing = swing.error < -50 ? '早い' : swing.error > 50 ? '遅い' : 'ジャスト';
    m.result.offTarget = offTarget;
  }
  m.pitch = null;
}

module.exports = { pitches, createMatch, resolvePitch };
