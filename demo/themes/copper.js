/* Copper & Scroller hooks: starfield, copper bars, dithered pixel logotype and sine scroller, all canvas. */
(() => {
  'use strict';
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const ORANGE = rgb('#ff6a00'), YELLOW = rgb('#ffd23f'), BLUE = rgb('#3a86ff');
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const PALE = rgb('#bfe3ff');
  const barRamp = t => t < .4 ? mix(ORANGE, YELLOW, t / .4) : t < .6 ? mix(YELLOW, PALE, (t - .4) / .2) : mix(PALE, BLUE, (t - .6) / .4);
  const ramp = t => t < .5 ? mix(ORANGE, YELLOW, t * 2) : mix(YELLOW, BLUE, (t - .5) * 2);
  const css = c => `rgb(${c[0]} ${c[1]} ${c[2]})`;
  const canvas = cls => Object.assign(document.createElement('canvas'), { className: cls });

  let state;
  let frame = 0;
  let last = 0;
  let previous = 0;
  let scrollClock = 0;
  let paused = false;

  function pixelLogo(text) {
    const probe = document.createElement('canvas').getContext('2d');
    // Silkscreen sits on an 8px grid; 24px gives three device pixels per glyph pixel for a finer dither.
    const font = '700 24px Silkscreen, monospace';
    probe.font = font;
    const slant = 8;
    const width = Math.ceil(probe.measureText(text).width) + slant + 8;
    const height = 36;
    const out = canvas('logo');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.font = font;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    ctx.fillText(text, 3, 3);
    const img = ctx.getImageData(0, 0, width, height);
    const ink = new Uint8Array(width * height);
    // Pixel-art italic: shear whole rows right as they rise, in 3px steps.
    for (let y = 0; y < height; y++) {
      const shift = Math.floor((27 - y) / 3);
      for (let x = 0; x < width; x++) {
        const sx = x - shift;
        if (sx >= 0 && sx < width) ink[y * width + x] = img.data[(y * width + sx) * 4 + 3] > 110 ? 1 : 0;
      }
    }
    const top = 3, bottom = 27;
    const stops = [ORANGE, YELLOW, BLUE];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const p = i * 4;
        let colour = null;
        if (ink[i]) {
          // Flat rows of orange, yellow and blue, with 4x4 Bayer dither only across the two seams.
          const t = Math.max(0, Math.min(1, (y - top) / (bottom - top)));
          const threshold = BAYER[y % 4][x % 4] / 16;
          if (t < .28) colour = stops[0];
          else if (t < .42) colour = (t - .28) / .14 > threshold ? stops[1] : stops[0];
          else if (t < .58) colour = stops[1];
          else if (t < .72) colour = (t - .58) / .14 > threshold ? stops[2] : stops[1];
          else colour = stops[2];
        } else if ((y > 0 && ink[i - width]) || (y > 1 && ink[i - 2 * width]) || (y > 2 && ink[i - 3 * width])) {
          colour = [16, 30, 92];
        } else if ((x > 0 && ink[i - 1]) || (x < width - 1 && ink[i + 1]) || (y < height - 1 && ink[i + width])) {
          colour = [6, 8, 24];
        }
        if (colour) img.data.set([...colour, 255], p);
        else img.data[p + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return out;
  }

  function sizeCanvas(c, scale) {
    const w = Math.max(1, Math.round(c.clientWidth / scale));
    const h = Math.max(1, Math.round(c.clientHeight / scale));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c.getContext('2d');
  }

  function drawStars(t) {
    const c = state.stars;
    const ctx = sizeCanvas(c, 2);
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of state.starList) {
      const x = ((s.x * c.width - t * s.speed) % c.width + c.width) % c.width;
      const y = s.y * c.height;
      ctx.fillStyle = s.colour;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (s.sparkle) {
        ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 1);
        ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 5);
      }
    }
  }

  function drawBars(t) {
    const c = state.bars;
    if (!c.isConnected || !c.clientWidth) return;
    const ctx = sizeCanvas(c, 3);
    ctx.clearRect(0, 0, c.width, c.height);
    const rows = 15, steps = 40;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(8 + r * ((c.height - 20) / rows) + Math.sin(t / 900 + r * .55) * 2.5);
      for (let s = 0; s < steps; s++) {
        const base = barRamp(s / (steps - 1));
        const x0 = Math.floor(s * c.width / steps), x1 = Math.floor((s + 1) * c.width / steps);
        // Each bar is lit like a copper list: dim edge, bright core, dim edge.
        [[0, .45], [1, 1], [2, .7]].forEach(([dy, k]) => {
          ctx.fillStyle = css(base.map(v => Math.round(v * k)));
          ctx.fillRect(x0, y + dy, x1 - x0, 1);
        });
      }
    }
  }

  function drawScroller(t) {
    const c = state.scroll;
    if (!c.clientWidth) return;
    const ctx = sizeCanvas(c, 2);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = '700 16px Silkscreen, monospace';
    ctx.textBaseline = 'middle';
    const text = state.credits;
    const mid = Math.round(c.height * .62);
    const still = state.reduced.matches;
    if (still) {
      let size = 16;
      while (size > 8 && ctx.measureText(text).width > c.width - 16) { size -= 1; ctx.font = `700 ${size}px Silkscreen, monospace`; }
      const w = ctx.measureText(text).width;
      let x = Math.max(8, (c.width - w) / 2);
      for (const [i, ch] of [...text].entries()) {
        ctx.fillStyle = css(ramp(i / Math.max(1, text.length - 1)));
        ctx.fillText(ch, Math.round(x), mid);
        x += ctx.measureText(ch).width;
      }
      return;
    }
    const gap = '      ';
    const loop = text + gap;
    const loopWidth = ctx.measureText(loop).width;
    const offset = (t * .045) % loopWidth;
    for (let x = 0; x < c.width; x += 2) {
      ctx.fillStyle = css(mix(BLUE, [120, 200, 255], .3));
      ctx.fillRect(x, Math.round(mid - 22 + Math.sin(x / 26 + t / 700) * 5), 2, 1);
    }
    let x = -offset;
    let i = 0;
    while (x < c.width) {
      const ch = loop[i % loop.length];
      const w = ctx.measureText(ch).width;
      if (x + w > 0 && ch !== ' ') {
        ctx.fillStyle = css(ramp((i % loop.length) / Math.max(1, text.length - 1)));
        ctx.fillText(ch, Math.round(x), Math.round(mid + Math.sin(x / 30 + t / 500) * 6));
      }
      x += w;
      i++;
    }
  }

  function draw(t) {
    drawStars(t);
    if (state.opening) drawBars(t);
    drawScroller(scrollClock);
  }

  function tick(now) {
    frame = 0;
    // The scroller keeps its own clock so hover or focus pauses it without freezing the stars.
    if (!paused && previous) scrollClock += Math.min(100, now - previous);
    previous = now;
    last = now;
    draw(last);
    schedule();
  }
  function schedule() {
    if (!state || frame || document.hidden || state.reduced.matches) return;
    frame = requestAnimationFrame(tick);
  }
  function still() {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    previous = 0;
    draw(last);
    schedule();
  }

  window.CracktrofyThemes.copper = {
    mount({ data, reducedMotion }) {
      let seed = 11;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const tints = ['#f5f5f5', '#9fb0d0', '#3a86ff', '#ffd23f'];
      state = {
        reduced: reducedMotion,
        stars: canvas('stars'), bars: canvas('bars'), scroll: canvas('scroll'),
        logo: null, logoText: data.logotype || data.title, credits: '', opening: false,
        starList: Array.from({ length: 170 }, (_, i) => ({
          x: rand(), y: rand(), speed: .002 + rand() * .006, colour: tints[i % 4], sparkle: i % 23 === 0
        }))
      };
      document.getElementById('fx').append(state.stars);
      document.getElementById('scroller').append(state.scroll);
      const scroller = document.getElementById('scroller');
      scroller.addEventListener('pointerenter', () => { paused = true; });
      scroller.addEventListener('pointerleave', () => { paused = false; });
      const footer = document.querySelector('footer');
      footer.addEventListener('focusin', () => { paused = true; });
      footer.addEventListener('focusout', () => { paused = false; });
      reducedMotion.addEventListener?.('change', still);
      document.addEventListener('visibilitychange', still);
      addEventListener('resize', still);
      const rebuild = () => {
        if (!state.logo) return;
        const next = pixelLogo(state.logoText);
        state.logo.replaceWith(next);
        state.logo = next;
      };
      document.fonts?.load('700 16px Silkscreen', state.logoText).then(rebuild, rebuild);
    },
    show({ opening, credits, logo, art }) {
      state.opening = opening;
      state.credits = credits;
      if (opening) {
        if (!state.logo) state.logo = pixelLogo(state.logoText);
        if (!logo.contains(state.logo)) logo.replaceChildren(state.logo);
        if (!art.contains(state.bars)) art.replaceChildren(state.bars);
      }
      requestAnimationFrame(still);
    }
  };
})();
