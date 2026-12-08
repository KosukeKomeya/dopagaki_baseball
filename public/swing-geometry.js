(function (target) {
  const aimScale = { x: 160, y: 141 };
  const contact = { width: 46, height: 31, reach: .43 * aimScale.x };
  const power = { width: 29, height: 20, reach: .29 * aimScale.x };

  function swingArea(y, side, mode) {
    const height = Math.max(-1, Math.min(1, y / .65));
    const direction = side === -1 ? -1 : 1;
    return { ...(mode === 'power' ? power : contact), angle: height * direction * Math.PI / 5.5 };
  }

  function contactDistance(pitch, swing) {
    const { angle, width, height, reach } = swingArea(swing.y, swing.side, swing.mode);
    const dx = (pitch.x - swing.x) * aimScale.x;
    const dy = (pitch.y - swing.y) * aimScale.y;
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const across = -dx * Math.sin(angle) + dy * Math.cos(angle);
    return Math.hypot(along, across * width / height) / reach;
  }

  const geometry = { aimScale, swingArea, contactDistance };
  if (typeof module === 'object' && module.exports) module.exports = geometry;
  else target.swingGeometry = geometry;
})(globalThis);
