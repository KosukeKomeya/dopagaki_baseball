const pitches = {
  fast: { duration: 770, dx: 0, dy: 0 },
  slider: { duration: 960, dx: .55, dy: .05 },
  knuckle: { duration: 1170, dx: -.4, dy: .48 },
  fork: { duration: 925, dx: 0, dy: .57 },
  change: { duration: 1300, dx: .1, dy: .18 }
};

function createMatch(ready = false) {
  return {
    phase: ready ? 'ready' : 'waiting', inning: 1, batter: 1, scores: [0, 0],
    balls: 0, strikes: 0, outs: 0, bases: [false, false, false],
    readyAt: Date.now(), turn: 0, pitch: null, result: null
  };
}

function resolvePitch(m, swing) {
  const p = m.pitch;
  const runners = [];
  const zone = Math.abs(p.x) <= .56 && Math.abs(p.y) <= .58;
  let label, runs = 0, hit = 0, perfect = false, out = false, plate = false;
  if (swing) {
    const power = swing.mode === 'power';
    const timing = Math.abs(swing.error);
    const distance = Math.hypot(p.x - swing.x, p.y - swing.y);
    const quality = 1 - Math.hypot(timing / (power ? 150 : 215), distance / (power ? .29 : .43));
    perfect = quality >= .75;
    if (quality > .27) {
      const advance = power && perfect ? 4 : quality >= .67 ? 2 : 1;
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
      plate = out = true;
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
  if (out) m.outs++;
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
  m.pitch = null;
}

module.exports = { pitches, createMatch, resolvePitch };
