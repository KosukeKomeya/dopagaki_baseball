const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { test } = require('node:test');
const { writeFileSync } = require('node:fs');
const { chromium } = require('playwright');

async function swingUsingOffset(page, dx = 0, dy = 0) {
  await page.evaluate(async ({ dx, dy }) => {
    const { arrival, x, y } = match.pitch;
    aim.x = X + (x + dx) * aimScale.x;
    aim.y = Y + (y + dy) * aimScale.y;
    await new Promise(resolve => {
      function swingAtArrival() {
        if (now() < arrival - 8) requestAnimationFrame(swingAtArrival);
        else { swing(); resolve(); }
      }
      swingAtArrival();
    });
  }, { dx, dy });
}

test('two browser sessions render the field and play a pitch', { timeout: 40000 }, async t => {
  const url = process.env.LAN_TEST_URL || 'http://127.0.0.1:19329';
  if (!process.env.LAN_TEST_URL) {
    const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '19329' } });
    t.after(() => server.kill());
    await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => {
      throw new Error('LAN server failed to start');
    })]);
  }
  const response = await fetch(url + '/api/pitch-profiles');
  assert.ok(response.ok);
  const info = await response.json();
  assert.equal(info.players, 0, 'Use an empty server for the two-player test');
  assert.equal(info.windup, 720);
  assert.deepEqual(info.pitches.slow, { duration: 2050, arc: 108, dx: .04, dy: .14 });
  const browser = await chromium.launch(process.env.LAN_BROWSER_CHANNEL ? { channel: process.env.LAN_BROWSER_CHANNEL } : {});
  t.after(() => browser.close());
  const home = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  const away = await (await browser.newContext()).newPage();
  const errors = [];
  for (const page of [home, away]) page.on('pageerror', error => errors.push(error.message));
  await home.goto(url);
  await home.getByText('相手のPCで同じURLを開くと開始します', { exact: false }).waitFor();
  await away.goto(url);
  await away.getByText('PC2 · 打者', { exact: false }).waitFor();
  await home.getByText('2 PLAYER LAN / DAY GAME', { exact: true }).waitFor();
  assert.deepEqual(await home.evaluate(() => {
    const backdrop = stadiumBackdrop.getContext('2d');
    return [[120, 44], [45, 20], [200, 21]].map(([x, y]) => backdrop.getImageData(x, y, 1, 1).data[0]);
  }), [40, 70, 70]);
  if (process.env.LAN_BACKGROUND_PNG) {
    const png = await home.evaluate(() => {
      stadium();
      return c.toDataURL('image/png').split(',')[1];
    });
    writeFileSync(process.env.LAN_BACKGROUND_PNG, Buffer.from(png, 'base64'));
  }
  if (process.env.LAN_READY_SCREENSHOT) await home.screenshot({ path: process.env.LAN_READY_SCREENSHOT });
  for (const page of [home, away]) {
    await page.waitForFunction(() => sprites.src.endsWith('/batter-rear.png') &&
      sprites.naturalWidth === 1080 && sprites.naturalHeight === 528);
    await page.waitForFunction(() => umpireSprites.ball.dataset.ready && umpireSprites.strike.dataset.ready);
    assert.deepEqual(await page.evaluate(() => Object.values(umpireSprites).map(picture =>
      picture.getContext('2d').getImageData(0, 0, 1, 1).data[3])), [0, 0]);
    await page.waitForFunction(() => pitcherSprites.naturalWidth === 640 && pitcherSprites.naturalHeight === 192);
    assert.deepEqual(await page.evaluate(() => [-.72, -.58, -.40, -.19, -.04, 0, .18, .35, .5]
      .map(age => pitcherPose(age, .72))), [0, 1, 2, 3, 4, 5, 6, 7, 0]);
    await page.waitForFunction(() => faceBall.naturalWidth === 1152 && faceBall.naturalHeight === 48);
    await page.waitForFunction(() => faceBallDetail.naturalWidth === 3456 && faceBallDetail.naturalHeight === 144);
    assert.deepEqual(await page.evaluate(() => [
      new Set([.25, .4, .55, .7, .85].map(p => ballSpinFrame(1, p))).size > 3,
      ...[0, 1, 2, 3, 4, 5].map(type => ballSpinFrame(type, 1)),
      ballSpinFrame(1, 1.08)
    ]), [true, 0, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(await page.evaluate(() => {
      const draw = g.drawImage;
      const detailFrames = [];
      g.drawImage = function (image, ...args) {
        if (image === faceBallDetail) detailFrames.push(args[0] / image.naturalHeight);
        return draw.call(this, image, ...args);
      };
      try {
        drawFaceBall(480, 211, 2.5, ballSpinFrame(1, 0));
        drawFaceBall(480, 335, 12, ballSpinFrame(1, 1));
      }
      finally { g.drawImage = draw; }
      return detailFrames;
    }), [16, 0]);
    assert.deepEqual(await page.evaluate(() => [
      ...[0, .25, .65, .9].map(load => batterPose(-1, load)),
      ...[.035, .12, .28, .45, .53].map(age => batterPose(age, 1))
    ]), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    await page.evaluate(() => {
      const dash = g.setLineDash.bind(g);
      g.setLineDash = pattern => {
        if (pattern.length) globalThis.pitchGuideFrames = (globalThis.pitchGuideFrames ?? 0) + 1;
        dash(pattern);
      };
    });
  }
  await home.waitForFunction(() => globalThis.pitchGuideFrames > 0);
  assert.equal(await away.evaluate(() => globalThis.pitchGuideFrames), undefined);
  await home.locator('[data-type="1"]').click();
  await home.waitForFunction(() => pitchProfiles.slider?.dx === .40 && type === 1);
  await home.locator('[data-type="2"]').click();
  await home.getByText('フォーク · 手元で落ちる', { exact: true }).waitFor();
  await home.waitForFunction(() => {
    const fork = pitchPath(type, aim.x, aim.y, pitchProfiles.fork, match.turn + 1);
    const straight = pitchPath(0, aim.x, aim.y, pitchProfiles.fast, match.turn + 1);
    const drop = ball(straight, .85).y - ball(fork, .85).y;
    return type === 2 && drop > 40 && drop < 65 &&
      ball(fork, 1).y === aim.y && ball(fork, 1).r === 12;
  });
  const field = await away.locator('#game').boundingBox();
  await away.mouse.move(field.x + field.width / 2, field.y + field.height * .46);
  await away.evaluate(() => {
    const rotate = g.rotate.bind(g);
    g.rotate = angle => { globalThis.lastCursorAngle = angle; rotate(angle); };
  });
  await away.waitForFunction(() => globalThis.lastCursorAngle < 0);
  await away.getByRole('button', { name: /右打ち/ }).click();
  await home.waitForFunction(() => match.hands[1] === -1);
  for (const page of [home, away]) {
    await page.waitForFunction(() => samples.size === 11 && audio.state === 'running');
    await page.evaluate(() => {
      const play = playSample;
      globalThis.playedSamples = [];
      globalThis.releaseTimes = [];
      playSample = name => {
        globalThis.playedSamples.push(name);
        if (name.startsWith('pitch-')) globalThis.releaseTimes.push(now() - match.pitch.start);
        play(name);
      };
    });
  }
  assert.deepEqual(await home.evaluate(() => Object.values(pitchSamples)),
    ['pitch-fast', 'pitch-slider', 'pitch-fork', 'pitch-change', 'pitch-knuckle', 'pitch-slow']);
  assert.equal(await home.evaluate(() => resultSample({ contact: false, pitchType: 'fast' })), 'glove-hard');
  await away.waitForFunction(() => globalThis.lastCursorAngle > 0);
  await away.mouse.move(field.x + field.width / 2, field.y + field.height * .76);
  await away.waitForFunction(() => globalThis.lastCursorAngle < 0);
  await home.getByRole('button', { name: '6 超スロー' }).click();
  await home.getByText('超スローボール · ゆっくり浮いてから落ちる', { exact: true }).waitFor();
  assert.deepEqual(await home.evaluate(() => {
    const path = pitchPath(5, aim.x, aim.y, pitchProfiles.slow, match.turn + 1);
    const release = ball(path, 0);
    const peak = ball(path, .42);
    const arrival = ball(path, 1);
    return [peak.y < release.y - 65, peak.y < arrival.y - 65, arrival.x === aim.x, arrival.y === aim.y];
  }), [true, true, true, true]);
  assert.equal(await home.evaluate(() => {
    const arc = g.arc;
    let landingMarker = false;
    g.arc = function (x, y, radius, ...rest) {
      if (x === aim.x && y === aim.y && radius === 12) landingMarker = true;
      return arc.call(this, x, y, radius, ...rest);
    };
    try { pitchingGuide(); }
    finally { g.arc = arc; }
    return landingMarker;
  }), true);
  const throwButton = await home.getByRole('button', { name: '長押しで投球' }).boundingBox();
  await home.mouse.move(throwButton.x + throwButton.width / 2, throwButton.y + throwButton.height / 2);
  await home.mouse.down();
  await home.waitForFunction(() => charge != null && clock() - charge >= .70);
  await home.mouse.up();
  await away.waitForFunction(() => match.phase === 'flight');
  assert.deepEqual(await away.evaluate(() => {
    const { type, duration, arc, windup } = match.pitch;
    const release = ball(pitch, 0);
    return [type, duration, arc, windup, release.x, release.y, ball(pitch, .42).y < release.y - 65];
  }), ['slow', 2050, 108, 720, 510, 205, true]);
  if (process.env.LAN_PITCHER_SCREENSHOT) {
    const image = await home.evaluate(() => {
      stadium();
      drawPitcher(launchAt);
      drawPitch(launchAt);
      return c.toDataURL('image/png').split(',')[1];
    });
    writeFileSync(process.env.LAN_PITCHER_SCREENSHOT, Buffer.from(image, 'base64'));
  }
  assert.deepEqual(await away.evaluate(() => {
    const early = timingRing(.4, 12);
    const late = timingRing(.8, 12);
    const arrival = timingRing(1, 12);
    return [early.radius > late.radius, late.radius > arrival.radius, arrival.radius, arrival.ready];
  }), [true, true, 12, true]);
  await away.waitForFunction(() => now() >= match.pitch?.start + 260);
  await away.keyboard.press('Space');
  for (const page of [home, away]) {
    await page.waitForFunction(() => match.result?.swing?.side === -1 && match.result.timing === '早い');
    await page.waitForFunction(() => umpireCall?.call === 'strike' &&
      globalThis.playedSamples.includes('umpire-strike'));
  }
  await home.waitForFunction(() => match.phase === 'ready');
  await home.locator('[data-type="0"]').click();
  await away.getByRole('button', { name: /強振/ }).click();
  await away.evaluate(() => {
    const label = text;
    const follow = followBattedBall;
    followBattedBall = progress => {
      if (progress > .2 && progress < .8) globalThis.cameraFollowed = true;
      follow(progress);
    };
    text = (...args) => {
      if (args[0] === 'HOME RUN!') globalThis.homeRunBanner = true;
      if (args[0] === 'ホームラン確定') globalThis.homeRunConfirmed = true;
      label(...args);
    };
  });
  await home.keyboard.down('Space');
  await home.waitForFunction(() => charge != null && clock() - charge >= .72);
  await home.keyboard.up('Space');
  await away.waitForFunction(() => match.phase === 'flight');
  // Use the same client swing path with an exact aim so the check exercises the render and LAN result.
  await swingUsingOffset(away);
  for (const page of [home, away]) {
    await page.waitForFunction(() => match.result?.hit === 4 && impact?.pause === .115);
    assert.deepEqual(await page.evaluate(() => globalThis.playedSamples),
      ['pitch-slow', 'glove-light', 'umpire-strike', 'pitch-fast', 'bat-metal']);
    assert.equal(await page.evaluate(() => globalThis.releaseTimes.every(delay => delay >= -3 && delay < 200)), true);
  }
  await away.waitForFunction(() => globalThis.homeRunConfirmed);
  assert.deepEqual(await away.evaluate(() => {
    const sizes = [0, .5, 1].map(progress => battedPosition(hit, progress).radius);
    return [
      battedProgress(hit, hit.at + hit.duration * .5) < .4,
      sizes[0] > sizes[1] && sizes[1] > sizes[2] && sizes[2] < 3,
      clearedFence(hit, .7), clearedFence(hit, 1)
    ];
  }), [true, true, false, true]);
  await away.waitForFunction(() => globalThis.homeRunBanner);
  assert.equal(await away.evaluate(() => globalThis.cameraFollowed), true);
  assert.deepEqual(await home.evaluate(() => match.result.flight), await away.evaluate(() => match.result.flight));
  assert.deepEqual(errors, []);
  if (process.env.LAN_SCREENSHOT) await home.screenshot({ path: process.env.LAN_SCREENSHOT });
  await home.waitForFunction(() => match.phase === 'ready');
  await away.getByRole('button', { name: /ミート/ }).click();
  await home.keyboard.down('Space');
  await home.waitForFunction(() => charge != null && clock() - charge >= .72);
  await home.keyboard.up('Space');
  await away.waitForFunction(() => match.phase === 'flight');
  await swingUsingOffset(away, .17);
  await home.waitForFunction(() => match.result?.hit === 1 && match.bases[0]);
  await home.waitForFunction(() => match.phase === 'ready');
  await home.keyboard.down('Space');
  await home.waitForFunction(() => charge != null && clock() - charge >= .72);
  await home.keyboard.up('Space');
  await away.waitForFunction(() => match.phase === 'flight');
  await swingUsingOffset(away, 0, -.25);
  for (const page of [home, away]) {
    await page.waitForFunction(() => match.result?.forceOuts?.join(',') === '2,1' && match.outs === 2);
  }
  await home.waitForFunction(() => match.phase === 'ready');
  await home.evaluate(() => { aim.x = X + .9 * aimScale.x; aim.y = Y; });
  await home.keyboard.down('Space');
  await home.waitForFunction(() => charge != null && clock() - charge >= .72);
  await home.keyboard.up('Space');
  for (const page of [home, away]) {
    await page.waitForFunction(() => match.result?.label === 'ボール' &&
      umpireCall?.call === 'ball' && globalThis.playedSamples.includes('umpire-ball'));
  }
  if (process.env.LAN_UMPIRE_SCREENSHOT) {
    const shot = await home.evaluate(() => {
      drawUmpire(umpireCall.at + .12);
      return c.toDataURL('image/png').split(',')[1];
    });
    writeFileSync(process.env.LAN_UMPIRE_SCREENSHOT, Buffer.from(shot, 'base64'));
  }
  assert.deepEqual(errors, []);
  await away.close();
  await home.getByText('相手のPCで同じURLを開くと開始します', { exact: false }).waitFor();
});
