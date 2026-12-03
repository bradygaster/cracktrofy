/* Tape Inlay hooks: posterized banded logotype and striped horizon, both flat SVG. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs = {}) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const colours = { cream: '#efe6d2', yellow: '#f2c230', red: '#e2412b', cyan: '#39b6d8', ground: '#0e0d12' };
  // Bands as fractions of the logotype's measured ink box: cream crown, then the three tape stripes.
  const bands = [['cream', 0, .5], ['yellow', .5, .62], ['red', .62, .75], ['cyan', .75, 1]];

  function logotype(text) {
    const svg = el('svg', { 'aria-hidden': 'true', focusable: 'false' });
    const clip = el('clipPath', { id: 'tape-logo-clip' });
    const shape = el('text', { x: 0, y: 0, 'font-family': 'Archivo Black, sans-serif', 'font-size': 200, 'letter-spacing': -4 });
    shape.textContent = text;
    clip.append(shape);
    const defs = el('defs');
    defs.append(clip);
    const fills = el('g', { 'clip-path': 'url(#tape-logo-clip)' });
    svg.append(defs, fills);
    const measure = () => {
      const probe = shape.cloneNode(true);
      svg.append(probe);
      const box = probe.getBBox();
      probe.remove();
      if (!box.width) return;
      fills.replaceChildren(...bands.map(([name, from, to]) => el('rect', {
        x: box.x - 2, width: box.width + 4,
        y: (box.y + box.height * from).toFixed(2), height: (box.height * (to - from) + .6).toFixed(2), fill: colours[name]
      })));
      svg.setAttribute('viewBox', `${(box.x - 4).toFixed(1)} ${(box.y - 4).toFixed(1)} ${(box.width + 8).toFixed(1)} ${(box.height + 8).toFixed(1)}`);
    };
    return { svg, measure };
  }

  function horizon() {
    const width = 1600, sky = 300, depth = 150, cx = 800, r = 205;
    const svg = el('svg', { viewBox: `0 0 ${width} ${sky + depth}`, 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMax meet' });
    const defs = el('defs');
    const sunClip = el('clipPath', { id: 'tape-sun-clip' });
    sunClip.append(el('rect', { x: -2000, y: 0, width: width + 4000, height: sky }));
    defs.append(sunClip);
    svg.append(defs);
    // Posterized sky warmth: flat red rows thinning upward, never a gradient.
    for (let i = 0; i < 9; i++) {
      svg.append(el('rect', { x: -2000, width: width + 4000, y: sky - 14 - i * 13, height: 9 - i * .9, fill: colours.red, opacity: (.34 - i * .035).toFixed(3) }));
    }
    const sun = el('g', { 'clip-path': 'url(#tape-sun-clip)' });
    const discClip = el('clipPath', { id: 'tape-disc' });
    discClip.append(el('circle', { cx, cy: sky, r }));
    defs.append(discClip);
    const disc = el('g', { 'clip-path': 'url(#tape-disc)' });
    const top = sky - r;
    const stripes = [[0, .38, colours.yellow], [.38, .58, '#f08a2a'], [.58, 1, colours.red]];
    for (const [from, to, fill] of stripes) disc.append(el('rect', { x: cx - r, width: r * 2, y: top + r * from, height: r * (to - from), fill }));
    // Cut gaps that widen toward the horizon.
    for (let i = 0; i < 5; i++) {
      const y = top + r * (.66 + i * .07);
      disc.append(el('rect', { x: cx - r, width: r * 2, y, height: 3 + i * 2.2, fill: colours.ground }));
    }
    sun.append(disc);
    svg.append(sun);
    svg.append(el('rect', { x: -2000, width: width + 4000, y: sky, height: 2, fill: colours.cream, opacity: .55 }));
    // Reflection: deterministic broken dashes, narrowing with depth.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const palette = [colours.yellow, '#f08a2a', colours.red, colours.cyan];
    for (let row = 0; row < 24; row++) {
      const y = sky + 6 + row * 6;
      const spread = r * (1.25 + row * .045);
      const tone = palette[Math.min(3, Math.floor(row / 6.5))];
      for (let k = 0; k < 5; k++) {
        const w = spread * (.12 + rand() * .32);
        const x = cx - spread + rand() * (spread * 2 - w);
        svg.append(el('rect', { x: x.toFixed(1), y, width: w.toFixed(1), height: 3, fill: tone, opacity: (.95 - row * .028).toFixed(3) }));
      }
    }
    return svg;
  }

  let logo;
  let art;
  window.CracktrofyThemes.tape = {
    mount({ data }) {
      logo = logotype(data.logotype || data.title);
      art = horizon();
      const remeasure = () => logo.measure();
      if (document.fonts) {
        document.fonts.load('200px "Archivo Black"', data.logotype || data.title).then(remeasure, remeasure);
        document.fonts.ready.then(remeasure);
      }
    },
    show({ opening, bandStart, logo: logoSlot, art: artSlot }) {
      if (opening && !logoSlot.contains(logo.svg)) {
        logoSlot.replaceChildren(logo.svg);
        logo.measure();
      }
      if ((opening || bandStart) && !artSlot.contains(art)) artSlot.replaceChildren(art);
    }
  };
})();
