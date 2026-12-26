// Shows an OMG program that has a window: its picture, keys, mouse, touch
// and sound. The program runs in omg-app-worker.js. In a page:
//
//   <figure class="demo" data-app="doom" data-args="--demo,--no-ui" data-pad="doom">
//     <div class="demo-stage"><img ...><button class="demo-start">...</button></div>
//     <figcaption class="demo-bar">...</figcaption>
//   </figure>
//
// Nothing is fetched before somebody presses the button.

(function () {
  'use strict';

  const ASSETS = new URL('.', document.currentScript.src);

  // What the keys are called in OMG (docs/10-video.md).
  const NAMES = {
    ' ': 'space', Enter: 'enter', Escape: 'escape', Tab: 'tab', Backspace: 'backspace', Insert: 'insert', Delete: 'delete',
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    Home: 'home', End: 'end', PageUp: 'pageup', PageDown: 'pagedown',
  };

  // Buttons for people without a keyboard: [label, key, what it is called].
  const PADS = {
    doom: [['Fire', 'space'], ['Use', 'e'], ['Weapon 2', '2'], ['Weapon 3', '3'], ['Map', 'm']],
    gb: [['A', 'z'], ['B', 'x'], ['Start', 'enter'], ['Select', 'backspace']],
    gba: [['A', 'z'], ['B', 'x'], ['L', 'q'], ['R', 'e'], ['Start', 'enter'], ['Select', 'backspace']],
  };

  const held = (e) => (e.shiftKey ? 1 : 0) + (e.ctrlKey ? 2 : 0) + (e.altKey ? 4 : 0);

  let running = null; // one program at a time

  // ───────────── Sound ─────────────

  function createSound() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    const context = new Context();
    const gain = context.createGain();
    gain.connect(context.destination);
    let rate = 44100;
    let channels = 2;
    let until = 0;
    return {
      open(r, c) {
        rate = r;
        channels = c;
      },
      write(pcm) {
        const frames = Math.floor(pcm.length / channels);
        if (!frames || context.state !== 'running') return;
        const now = context.currentTime;
        if (until < now + 0.01) until = now + 0.06;
        if (until > now + 0.5) return; // far behind: leave a piece out
        const buffer = context.createBuffer(channels, frames, rate);
        for (let c = 0; c < channels; c++) {
          const data = buffer.getChannelData(c);
          for (let i = 0; i < frames; i++) data[i] = pcm[i * channels + c] / 32768;
        }
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        source.start(until);
        until += frames / rate;
      },
      mute(on) {
        gain.gain.value = on ? 0 : 1;
      },
      pause(on) {
        if (on) context.suspend();
        else context.resume();
      },
      close() {
        context.close();
      },
    };
  }

  // ───────────── One program ─────────────

  function initDemo(box) {
    const stage = box.querySelector('.demo-stage');
    const startButton = box.querySelector('.demo-start');
    const says = box.querySelector('.demo-says');
    const tools = box.querySelector('.demo-tools');
    const app = box.dataset.app;
    const args = box.dataset.args ? box.dataset.args.split(',') : [];
    const idle = says.textContent;
    let run = null;
    let muted = false;

    const tool = (label, action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'demo-tool';
      button.textContent = label;
      button.hidden = true;
      button.addEventListener('click', action);
      tools.append(button);
      return button;
    };
    const soundButton = tool('Sound off', () => {
      muted = !muted;
      soundButton.textContent = muted ? 'Sound on' : 'Sound off';
      if (run && run.sound) run.sound.mute(muted);
      if (run) run.canvas.focus({ preventScroll: true });
    });
    const fullButton = tool('Full screen', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen().then(() => run && run.canvas.focus(), () => {});
    });
    const stopButton = tool('Stop', () => stop());

    function stop(message) {
      if (!run) return;
      run.worker.terminate();
      if (run.sound) run.sound.close();
      clearInterval(run.meter);
      run.watcher.disconnect();
      document.removeEventListener('visibilitychange', run.look);
      if (document.fullscreenElement === stage) document.exitFullscreen();
      run.canvas.remove();
      if (run.pad) run.pad.remove();
      run = null;
      if (running === stop) running = null;
      box.classList.remove('is-on', 'is-loading');
      for (const b of [soundButton, fullButton, stopButton]) b.hidden = true;
      startButton.hidden = false;
      startButton.disabled = false;
      says.textContent = message || idle;
      says.classList.toggle('is-error', Boolean(message));
    }

    function start() {
      if (run) return;
      if (running) running();
      running = stop;

      const canvas = document.createElement('canvas');
      canvas.className = 'demo-canvas';
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'application');
      canvas.setAttribute('aria-label', box.dataset.title + '. ' + (box.dataset.keys || ''));
      const paint = canvas.getContext('2d');
      const worker = new Worker(new URL('omg-app-worker.js', ASSETS));
      const me = (run = { canvas, worker, sound: createSound(), w: 0, h: 0, frames: 0, meter: 0, down: new Set(), paused: false });
      if (me.sound) me.sound.mute(muted);
      const send = (event) => worker.postMessage(Object.assign({ type: 'event', held: 0 }, event));

      box.classList.add('is-loading');
      startButton.disabled = true;
      says.classList.remove('is-error');
      says.textContent = 'Fetching the program…';

      worker.onerror = (e) => run === me && stop('It could not start: ' + (e.message || 'the worker failed') + '.');
      worker.onmessage = (e) => {
        if (run !== me) return;
        const m = e.data;
        if (m.type === 'draw') {
          if (canvas.width !== m.w || canvas.height !== m.h) {
            canvas.width = m.w;
            canvas.height = m.h;
          }
          paint.putImageData(new ImageData(new Uint8ClampedArray(m.bytes.buffer), m.w, m.h), 0, 0);
          if (!me.frames++) shown();
        } else if (m.type === 'sound') {
          if (me.sound) me.sound.write(m.pcm);
        } else if (m.type === 'soundOpen') {
          if (me.sound) me.sound.open(m.rate, m.channels);
        } else if (m.type === 'open') {
          me.w = m.w;
          me.h = m.h;
        } else if (m.type === 'starting') {
          says.textContent = 'Starting…';
        } else if (m.type === 'print') {
          if (m.err) console.warn(m.text);
        } else if (m.type === 'exit') {
          stop();
        } else if (m.type === 'error') {
          stop(m.text);
        }
      };

      // The first picture is there: hand over.
      function shown() {
        box.classList.remove('is-loading');
        box.classList.add('is-on');
        startButton.hidden = true;
        stage.append(canvas);
        if (matchMedia('(any-pointer: coarse)').matches) addPad();
        for (const b of [soundButton, fullButton, stopButton]) b.hidden = false;
        if (!stage.requestFullscreen) fullButton.hidden = true;
        canvas.focus({ preventScroll: true });
        let before = me.frames;
        let when = performance.now();
        const meter = () => {
          const now = performance.now();
          const fps = Math.round(((me.frames - before) * 1000) / (now - when));
          before = me.frames;
          when = now;
          if (me.paused) says.textContent = 'Paused while out of sight';
          else if (document.activeElement !== canvas) says.textContent = fps + ' pictures a second · click the picture to play';
          else says.textContent = fps + ' pictures a second, on your machine';
        };
        me.meter = setInterval(meter, 1000);
        says.textContent = 'Running';
      }

      // ── Keys ──
      const release = () => {
        for (const name of me.down) send({ kind: 'keyup', name });
        me.down.clear();
      };
      const nameOf = (e) => NAMES[e.key] || (/^F\d+$/.test(e.key) ? e.key.toLowerCase() : [...e.key].length === 1 ? e.key.toLowerCase() : '');
      canvas.addEventListener('keydown', (e) => {
        const name = nameOf(e);
        // Tab leaves the game, and the browser keeps its own shortcuts.
        // In full screen Escape only leaves that, and the program goes on.
        if (name === 'escape' && document.fullscreenElement) {
          document.exitFullscreen();
          return;
        }
        if (!name || name === 'tab' || e.metaKey || e.ctrlKey || /^f\d/.test(name)) return;
        e.preventDefault();
        me.down.add(name);
        send({ kind: 'key', name, held: held(e) });
      });
      canvas.addEventListener('keyup', (e) => {
        const name = nameOf(e);
        if (!me.down.delete(name)) return;
        e.preventDefault();
        send({ kind: 'keyup', name, held: held(e) });
      });
      canvas.addEventListener('blur', release);

      // ── Mouse ── (a finger uses the buttons below the picture)
      const place = (e) => {
        const r = canvas.getBoundingClientRect();
        return { a: Math.round(((e.clientX - r.left) / r.width) * me.w), b: Math.round(((e.clientY - r.top) / r.height) * me.h) };
      };
      canvas.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && send({ kind: 'move', ...place(e), held: held(e) }));
      canvas.addEventListener('pointerdown', (e) => {
        canvas.focus({ preventScroll: true });
        if (e.pointerType !== 'mouse') return;
        canvas.setPointerCapture(e.pointerId);
        send({ kind: 'down', ...place(e), c: e.button + 1, held: held(e) });
      });
      canvas.addEventListener('pointerup', (e) => e.pointerType === 'mouse' && send({ kind: 'up', ...place(e), c: e.button + 1, held: held(e) }));
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // ── Fingers ──
      function addPad() {
        const pad = document.createElement('div');
        pad.className = 'demo-pad';
        const button = (label, name, className) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = className || '';
          b.textContent = label;
          b.setAttribute('aria-label', className ? name : label);
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            b.setPointerCapture(e.pointerId);
            b.classList.add('is-down');
            send({ kind: 'key', name });
          });
          const up = () => {
            if (!b.classList.contains('is-down')) return;
            b.classList.remove('is-down');
            send({ kind: 'keyup', name });
          };
          b.addEventListener('pointerup', up);
          b.addEventListener('pointercancel', up);
          b.addEventListener('contextmenu', (e) => e.preventDefault());
          return b;
        };
        const cross = document.createElement('div');
        cross.className = 'demo-cross';
        cross.append(button('▲', 'up', 'c-up'), button('◀', 'left', 'c-left'), button('▶', 'right', 'c-right'), button('▼', 'down', 'c-down'));
        const others = document.createElement('div');
        others.className = 'demo-buttons';
        for (const [label, name] of PADS[box.dataset.pad] || []) others.append(button(label, name));
        pad.append(cross, others);
        stage.after(pad);
        me.pad = pad;
      }

      // ── Out of sight, out of breath ──
      let visible = true;
      me.look = () => {
        const on = document.hidden || !visible;
        if (on === me.paused) return;
        me.paused = on;
        if (on) release();
        worker.postMessage({ type: 'pause', on });
        if (me.sound) me.sound.pause(on);
      };
      document.addEventListener('visibilitychange', me.look);
      me.watcher = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        me.look();
      });
      me.watcher.observe(stage);

      worker.postMessage({ type: 'start', app, args, program: box.dataset.program });
    }

    startButton.addEventListener('click', start);
    startButton.disabled = false;
  }

  function init() {
    for (const box of document.querySelectorAll('.demo[data-app]')) initDemo(box);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
