// Runs one OMG program for the page, in a thread of its own.
//
// The program is ordinary OMG. `omg --emit-c` turned it into C, Emscripten
// turned the C into WebAssembly, and a small header connects the builtins
// window_* and audio_* to the messages below. The pages that use this are
// omg-app.js (programs with a window) and omg-gpt.js (one that prints).

'use strict';

const EVENTS = { key: 1, keyup: 2, move: 3, down: 4, up: 5, wheel: 6, close: 7 };
const queue = [];

// ───────────── Standing still ─────────────
//
// A program sleeps between two pictures, and sleeping is a timer. While the
// page is hidden or scrolled away the timers wait, and so does the clock, so
// that the game goes on where it was.

const clock = { paused: false, since: 0, lost: 0, waiting: [] };
const realNow = performance.now.bind(performance);
const realDate = Date.now.bind(Date);
const realTimeout = self.setTimeout.bind(self);
const lost = () => clock.lost + (clock.paused ? realNow() - clock.since : 0);

performance.now = () => realNow() - lost();
Date.now = () => Math.round(realDate() - lost());

// A program that is late only lets the page in and wants to go on at once.
// Timers make it wait 4 ms for that, and messages do not.
const at = new MessageChannel();
const soon = [];
at.port1.onmessage = () => soon.shift()();

self.setTimeout = (fn, ms, ...rest) => {
  const go = () => {
    if (clock.paused) clock.waiting.push(() => fn(...rest));
    else fn(...rest);
  };
  if (ms > 0) return realTimeout(go, ms);
  soon.push(go);
  at.port2.postMessage(0);
  return 0;
};

function pause(on) {
  if (on === clock.paused) return;
  if (on) {
    clock.since = realNow();
    clock.paused = true;
    return;
  }
  clock.lost += realNow() - clock.since;
  clock.paused = false;
  for (const go of clock.waiting.splice(0)) go();
}

// ───────────── The program ─────────────

// The two files of a program belong together. Change this with every new build,
// so that no browser pairs a new one with one that it kept.
const BUILD = '2026-12-26e';
const fileOf = (name) => new URL('apps/' + name + '?v=' + BUILD, self.location.href);

async function load(app) {
  const response = await fetch(fileOf(app + '.wasm.gz'));
  if (!response.ok) throw new Error('The program could not be fetched (HTTP ' + response.status + ').');
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Some servers unpack a .gz file on the way.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer;
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old for the demo.');
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function start(m) {
  self.postMessage({ type: 'loading' });
  const wasmBinary = await load(m.app);
  try {
    importScripts(fileOf(m.app + '.js'));
  } catch (err) {
    // It is there, or the one above would not have been either.
    throw new Error('The browser did not load ' + m.app + '.js. An ad blocker may hold it back. (' + err.message + ')');
  }
  self.postMessage({ type: 'starting' });
  await self.OmgApp({
    wasmBinary,
    thisProgram: m.program || m.app,
    arguments: m.args || [],
    print: (text) => self.postMessage({ type: 'print', text }),
    printErr: (text) => self.postMessage({ type: 'print', text, err: true }),
    onExit: (code) => self.postMessage({ type: 'exit', code }),
    omg: {
      open: (title, w, h) => self.postMessage({ type: 'open', title, w, h }),
      title: (title) => self.postMessage({ type: 'title', title }),
      cursor: (shape) => self.postMessage({ type: 'cursor', shape }),
      draw: (bytes, w, h) => self.postMessage({ type: 'draw', bytes, w, h }, [bytes.buffer]),
      next: () => queue.shift(),
      soundOpen: (rate, channels) => self.postMessage({ type: 'soundOpen', rate, channels }),
      sound: (pcm) => self.postMessage({ type: 'sound', pcm }, [pcm.buffer]),
    },
  });
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'event') {
    // The mouse says where it is far more often than a program looks.
    const last = queue[queue.length - 1];
    if (m.kind === 'move' && last && last[0] === EVENTS.move) queue.pop();
    if (queue.length < 256) queue.push([EVENTS[m.kind], m.a, m.b, m.c, m.held, m.name]);
  } else if (m.type === 'pause') {
    pause(m.on);
  } else if (m.type === 'start') {
    start(m).catch((err) => {
      // Emscripten ends a program that calls exit() with an exception.
      if (err && err.name === 'ExitStatus') return;
      self.postMessage({ type: 'error', text: String((err && err.message) || err) });
    });
  }
};
