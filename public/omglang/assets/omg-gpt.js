// Watches a small transformer learn. The model and its training are
// tools/omggpt, in OMG, compiled to WebAssembly; it prints a line of JSON
// for every step, and this file draws those lines. In a page:
//
//   <div class="gpt">...</div>    (see demos/index.html)

(function () {
  'use strict';

  const ASSETS = new URL('.', document.currentScript.src);
  const root = document.querySelector('.gpt');
  if (!root) return;

  const ui = {};
  for (const el of root.querySelectorAll('[data-gpt]')) ui[el.dataset.gpt] = el;

  const STEPS = 240;
  let worker = null;
  let model = null;
  let losses = [];
  let samples = [];
  let shownSample = -1; // which sample is on the screen; follows the newest until somebody picks one
  let follow = true;

  // A piece of text the way a person can read it: spaces and new lines show.
  const visible = (token) => token.replace(/<sp>/g, '␣').replace(/\\n/g, '⏎').replace(/_/g, '␣');

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  // ───────────── One tooltip for all of it ─────────────

  const tip = document.createElement('div');
  tip.className = 'gpt-tip';
  tip.hidden = true;
  root.append(tip);
  function showTip(e, strong, rest) {
    tip.replaceChildren();
    const b = document.createElement('b');
    b.textContent = strong;
    tip.append(b, ' ' + rest);
    tip.hidden = false;
    const r = root.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - r.left + 14, 4), r.width - tip.offsetWidth - 4);
    tip.style.transform = 'translate(' + x + 'px,' + (e.clientY - r.top - tip.offsetHeight - 12) + 'px)';
  }
  const hideTip = () => (tip.hidden = true);

  // ───────────── The loss, step by step ─────────────

  const SVG = 'http://www.w3.org/2000/svg';
  const node = (name, attributes, parent) => {
    const el = document.createElementNS(SVG, name);
    for (const k in attributes) el.setAttribute(k, attributes[k]);
    if (parent) parent.append(el);
    return el;
  };
  const plot = { w: 520, h: 220, l: 34, r: 52, t: 12, b: 26, top: 5 };
  const px = (step) => plot.l + ((step - 1) / (STEPS - 1)) * (plot.w - plot.l - plot.r);
  const py = (loss) => plot.t + (1 - loss / plot.top) * (plot.h - plot.t - plot.b);

  const svg = node('svg', { viewBox: '0 0 ' + plot.w + ' ' + plot.h, role: 'img', 'aria-label': 'Loss after each training step. The table below holds the numbers.' });
  for (let v = 0; v <= plot.top; v++) {
    node('line', { x1: plot.l, x2: plot.w - plot.r, y1: py(v), y2: py(v), class: v ? 'grid' : 'axis' }, svg);
    node('text', { x: plot.l - 8, y: py(v) + 4, 'text-anchor': 'end' }, svg).textContent = v;
  }
  for (const s of [1, 60, 120, 180, 240]) node('text', { x: px(s), y: plot.h - 6, 'text-anchor': 'middle' }, svg).textContent = s;
  const line = node('polyline', { class: 'line' }, svg);
  const cross = node('line', { class: 'cross', y1: plot.t, y2: plot.h - plot.b, visibility: 'hidden' }, svg);
  const dot = node('circle', { class: 'dot', r: 4.5, visibility: 'hidden' }, svg);
  const last = node('text', { class: 'last', visibility: 'hidden' }, svg);
  ui.loss.append(svg);

  function drawLoss() {
    line.setAttribute('points', losses.map((l, i) => px(i + 1).toFixed(1) + ',' + py(l).toFixed(1)).join(' '));
    const n = losses.length;
    for (const el of [dot, last]) el.setAttribute('visibility', n ? 'visible' : 'hidden');
    if (!n) return;
    dot.setAttribute('cx', px(n));
    dot.setAttribute('cy', py(losses[n - 1]));
    last.setAttribute('x', px(n) + 10);
    last.setAttribute('y', py(losses[n - 1]) + 4);
    last.textContent = losses[n - 1].toFixed(2);
  }
  svg.addEventListener('pointermove', (e) => {
    if (!losses.length) return;
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * plot.w;
    const step = Math.min(losses.length, Math.max(1, Math.round(1 + ((x - plot.l) / (plot.w - plot.l - plot.r)) * (STEPS - 1))));
    cross.setAttribute('x1', px(step));
    cross.setAttribute('x2', px(step));
    cross.setAttribute('visibility', 'visible');
    showTip(e, losses[step - 1].toFixed(3), 'loss after step ' + step);
  });
  svg.addEventListener('pointerleave', () => {
    cross.setAttribute('visibility', 'hidden');
    hideTip();
  });

  // ───────────── Where each head looks ─────────────

  const cells = []; // one canvas per head
  function buildHeads(layers, heads) {
    ui.heads.replaceChildren();
    cells.length = 0;
    for (let l = 0; l < layers; l++) {
      for (let h = 0; h < heads; h++) {
        const box = document.createElement('figure');
        const canvas = document.createElement('canvas');
        const caption = document.createElement('figcaption');
        caption.textContent = 'Layer ' + (l + 1) + ', head ' + (h + 1);
        box.append(canvas, caption);
        ui.heads.append(box);
        cells.push({ canvas, l, h });
        canvas.addEventListener('pointermove', (e) => {
          const s = samples[shownSample];
          if (!s) return;
          const r = canvas.getBoundingClientRect();
          const col = Math.floor(((e.clientX - r.left) / r.width) * s.width);
          const row = Math.floor(((e.clientY - r.top) / r.height) * s.width);
          const p = s.layers[l][h][row] && s.layers[l][h][row][col];
          if (p === undefined || col > row) return hideTip();
          showTip(e, Math.round(p * 100) + '%', 'of “' + visible(s.tokens[row]) + '” looks at “' + visible(s.tokens[col]) + '”');
        });
        canvas.addEventListener('pointerleave', hideTip);
      }
    }
  }
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function drawHeads(s) {
    // One hue: nothing is the surface, all of it is the full accent.
    const from = rgb(css('--bg-code'));
    const to = rgb(css('--accent'));
    const size = 11;
    for (const { canvas, l, h } of cells) {
      canvas.width = canvas.height = s.width * size;
      const c = canvas.getContext('2d');
      for (let y = 0; y < s.width; y++) {
        for (let x = 0; x <= y; x++) {
          c.fillStyle = 'rgb(' + mix(from, to, Math.sqrt(s.layers[l][h][y][x])) + ')';
          c.fillRect(x * size + 0.5, y * size + 0.5, size - 1, size - 1);
        }
      }
    }
  }

  // ───────────── What it writes ─────────────

  function showSample(i) {
    const s = samples[i];
    if (!s) return;
    shownSample = i;
    const prompt = document.createElement('mark');
    prompt.textContent = s.prompt;
    ui.text.replaceChildren(prompt, s.text);
    ui.when.textContent = s.step ? 'after ' + s.step + ' steps' : 'before the first step';
    ui.slider.value = i;
    ui.slider.setAttribute('aria-valuetext', ui.when.textContent);
    drawHeads(s);
    ui.next.replaceChildren();
    for (const [token, p] of s.next.slice(0, 6)) {
      const row = document.createElement('li');
      const name = document.createElement('code');
      name.textContent = visible(token);
      const bar = document.createElement('span');
      bar.className = 'gpt-bar';
      const fill = document.createElement('i');
      fill.style.width = p * 100 + '%';
      bar.append(fill);
      const value = document.createElement('span');
      value.className = 'gpt-value';
      value.textContent = (p * 100).toFixed(p < 0.1 ? 1 : 0) + '%';
      row.append(name, bar, value);
      ui.next.append(row);
    }
  }
  ui.slider.addEventListener('input', () => {
    follow = Number(ui.slider.value) === samples.length - 1;
    showSample(Number(ui.slider.value));
  });
  new MutationObserver(() => showSample(shownSample)).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  // ───────────── Training ─────────────

  function setButton(on) {
    ui.start.textContent = on ? 'Stop' : samples.length ? 'Train it again' : 'Start training';
    ui.start.classList.toggle('btn-primary', !on);
    ui.data.disabled = on;
  }
  function stop(message) {
    if (worker) worker.terminate();
    worker = null;
    setButton(false);
    if (message) ui.says.textContent = message;
  }

  function hear(line) {
    if (line[0] !== '{') return;
    const m = JSON.parse(line);
    if (m.kind === 'model') {
      model = m;
      ui.says.textContent = 'Asking it for a text before it has learned anything…';
    } else if (m.kind === 'step') {
      losses.push(m.loss);
      drawLoss();
      ui.says.textContent = 'Step ' + m.step + ' of ' + model.steps + ' · ' + Math.round(m.speed) + ' pieces of text a second, on your machine';
      const row = ui.table.insertRow();
      row.insertCell().textContent = m.step;
      row.insertCell().textContent = m.loss.toFixed(3);
    } else if (m.kind === 'sample') {
      if (!cells.length) buildHeads(m.layers.length, m.layers[0].length);
      samples.push(m);
      root.classList.add('has-data');
      ui.slider.max = samples.length - 1;
      ui.slider.disabled = samples.length < 2;
      if (follow) showSample(samples.length - 1);
    } else if (m.kind === 'done') {
      stop('Done: ' + model.steps + ' steps. Move the slider to see what it wrote on the way.');
    }
  }

  ui.start.addEventListener('click', () => {
    if (worker) return stop('Stopped after ' + losses.length + ' steps.');
    losses = [];
    samples = [];
    follow = true;
    ui.table.replaceChildren();
    drawLoss();
    worker = new Worker(new URL('omg-app-worker.js', ASSETS));
    const me = worker;
    worker.onmessage = (e) => {
      if (worker !== me) return;
      const m = e.data;
      if (m.type === 'print' && !m.err) hear(m.text);
      else if (m.type === 'error') stop(m.text);
    };
    worker.onerror = (e) => stop('It could not start: ' + (e.message || 'the worker failed') + '.');
    ui.says.textContent = 'Fetching the program…';
    setButton(true);
    // A program is the main one when its file is; web.omg imports omggpt.omg.
    // Its files are not called gpt: ad blockers stop every gpt.js, as Google's advertisements have one.
    worker.postMessage({ type: 'start', app: 'transformer', program: 'web.omg', args: [ui.data.value, String(STEPS)] });
  });
  ui.start.disabled = false;
})();
