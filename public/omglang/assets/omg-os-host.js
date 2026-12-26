// OMG-OS Web Host — runs src/browser/omg-os.omg (compiled to omg-os.js via
// `bin/omg --emit-js`) directly on a 640x400 HTML5 <canvas> with real 44.1 kHz
// stereo Web Audio synthesis.

(function () {
  'use strict';

  const FB_W = 640;
  const FB_H = 400;
  const BUNDLE_URL = new URL('omg-os.js', document.currentScript ? document.currentScript.src : window.location.href);

  // Runtime header rewrites: bridge OMG's standard window_* and audio_*
  // builtins directly to Canvas + Web Audio without modifying omg_rt.js.
  const PATCHES = [
    [
      'let _omg_write = (s) => { console.log(s); };',
      'let _omg_write = (s) => { __host.write(String(s)); };',
    ],
    [
      'let _omg_print_raw = (s) => { process.stdout.write(s); };',
      'let _omg_print_raw = (s) => { __host.write(String(s)); };',
    ],
    [
      "let _omg_exit = (code) => { if (typeof process !== 'undefined') process.exit(Number(code)); };",
      "let _omg_exit = (code) => { throw new OmgError('Exit', '' + code); };",
    ],
    [
      "let args = (typeof process !== 'undefined') ? process.argv.slice(1) : [];",
      'let args = __host.args;',
    ],
    [
      "function omg_window_open(_title, _w, _h) {\n    omg_panic('ValueError', 'window_open is not supported in the JS runtime');\n}",
      'function omg_window_open(title, w, h) { return __host.windowOpen(title, w, h); }',
    ],
    [
      "function omg_window_draw(_win, _pixels, _w) {\n    omg_panic('ValueError', 'window_draw is not supported in the JS runtime');\n}",
      'function omg_window_draw(win, pixels, w) { return __host.windowDraw(win, pixels, w); }',
    ],
    [
      "function omg_window_poll(_win) {\n    omg_panic('ValueError', 'window_poll is not supported in the JS runtime');\n}",
      'function omg_window_poll(win) { return __host.windowPoll(win); }',
    ],
    [
      "function omg_window_close(_win) {\n    omg_panic('ValueError', 'window_close is not supported in the JS runtime');\n}",
      'function omg_window_close(win) { return __host.windowClose(win); }',
    ],
    [
      "function omg_window_title(_win, _title) {\n    omg_panic('ValueError', 'window_title is not supported in the JS runtime');\n}",
      'function omg_window_title(win, title) { return __host.windowTitle(win, title); }',
    ],
    [
      "function omg_window_cursor(_win, _shape) {\n    omg_panic('ValueError', 'window_cursor is not supported in the JS runtime');\n}",
      'function omg_window_cursor(win, shape) { return __host.windowCursor(win, shape); }',
    ],
    [
      "function omg_clipboard_get(_win) {\n    omg_panic('ValueError', 'clipboard_get is not supported in the JS runtime');\n}",
      'function omg_clipboard_get(win) { return __host.clipboardGet(win); }',
    ],
    [
      "function omg_clipboard_set(_win, _text) {\n    omg_panic('ValueError', 'clipboard_set is not supported in the JS runtime');\n}",
      'function omg_clipboard_set(win, text) { return __host.clipboardSet(win, text); }',
    ],
    [
      "function omg_audio_open(_rate, _channels) {\n    omg_panic('ValueError', 'audio_open is not supported in the JS runtime');\n}",
      'function omg_audio_open(rate, channels) { return __host.audioOpen(rate, channels); }',
    ],
    [
      "function omg_audio_write(_audio, _samples, _from) {\n    omg_panic('ValueError', 'audio_write is not supported in the JS runtime');\n}",
      'function omg_audio_write(aud, samples, from) { return __host.audioWrite(aud, samples, from); }',
    ],
    [
      "function omg_audio_played(_audio) {\n    omg_panic('ValueError', 'audio_played is not supported in the JS runtime');\n}",
      'function omg_audio_played(aud) { return __host.audioPlayed(aud); }',
    ],
    [
      "function omg_audio_pause(_audio, _on) {\n    omg_panic('ValueError', 'audio_pause is not supported in the JS runtime');\n}",
      'function omg_audio_pause(aud, on) { return __host.audioPause(aud, on); }',
    ],
    [
      "function omg_audio_close(_audio) {\n    omg_panic('ValueError', 'audio_close is not supported in the JS runtime');\n}",
      'function omg_audio_close(aud) { return __host.audioClose(aud); }',
    ],
  ];

  function patchAndCompile(sourceText) {
    let out = sourceText.replace(/\r\n/g, '\n');
    for (const [from, to] of PATCHES) {
      if (!out.includes(from)) {
        throw new Error('OMG-OS bundle runtime mismatch (missing: ' + from.slice(0, 48) + '…)');
      }
      out = out.replace(from, () => to);
    }
    out += [
      '',
      'const _bind = (name) => {',
      '  const fn = omg_func_table.get(name);',
      '  if (!fn) throw new Error("OMG-OS export missing: " + name);',
      '  return (...a) => omg_call(fn, ...a);',
      '};',
      'return {',
      '  init: _bind("os_init"),',
      '  tick: _bind("os_tick"),',
      '  openApp: _bind("os_open_app"),',
      '  reset: _bind("os_reset"),',
      '  setAudio: _bind("os_set_audio"),',
      '  getAudio: _bind("os_get_audio"),',
      '  OmgBytes,',
      '  OmgError,',
      '  formatTraceback: omg_format_traceback,',
      '};',
    ].join('\n');
    // eslint-disable-next-line no-new-func
    return new Function('__host', 'process', 'require', out);
  }

  function mapKeyName(e) {
    const k = e.key;
    if (!k) return null;
    if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'CapsLock') return null;
    switch (k) {
      case ' ': return 'space';
      case 'Enter': return 'enter';
      case 'Escape': return 'escape';
      case 'Tab': return 'tab';
      case 'Backspace': return 'backspace';
      case 'Delete': return 'delete';
      case 'ArrowLeft': return 'left';
      case 'ArrowRight': return 'right';
      case 'ArrowUp': return 'up';
      case 'ArrowDown': return 'down';
      case 'Home': return 'home';
      case 'End': return 'end';
      case 'PageUp': return 'pageup';
      case 'PageDown': return 'pagedown';
      default:
        if (/^F([1-9]|1[0-2])$/.test(k)) return k.toLowerCase();
        if (k.length === 1) return k;
        return null;
    }
  }

  function initHost() {
    const canvas = document.getElementById('osCanvas');
    if (!canvas) return;

    const stage = document.getElementById('osStage');
    const overlay = document.getElementById('osOverlay');
    const overlayMsg = document.getElementById('osOverlayMsg');
    const overlaySub = document.getElementById('osOverlaySub');
    const statusDot = document.getElementById('osStatusDot');
    const statusText = document.getElementById('osStatusText');
    const fpsEl = document.getElementById('osFps');
    const msEl = document.getElementById('osFrameMs');
    const soundBtn = document.getElementById('osSoundBtn');
    const soundLabel = document.getElementById('osSoundLabel');
    const rebootBtn = document.getElementById('osRebootBtn');
    const fullscreenBtn = document.getElementById('osFullscreenBtn');

    const ctx = canvas.getContext('2d', { alpha: false });
    const imgData = ctx.createImageData(FB_W, FB_H);
    const rgba = imgData.data;
    // Pre-fill opaque alpha channel once for fast RGB24 -> RGBA32 blits.
    for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;

    let os = null;
    let rafId = 0;
    let lastFrameAt = 0;
    let smoothMs = 4.0;
    let hudAccum = 0;
    let clipboardText = '';
    const eventQueue = [];

    // Web Audio streaming state (44.1 kHz stereo scheduled buffers)
    let audioCtx = null;
    let masterGain = null;
    let audioRate = 44100;
    let audioChannels = 2;
    let audioNextTime = 0;
    let audioPlayedFrames = 0;
    let audioMuted = false;

    function ensureAudioUnlocked() {
      if (audioMuted) return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtx) {
        try {
          audioCtx = new AudioCtor({ sampleRate: audioRate });
          masterGain = audioCtx.createGain();
          masterGain.gain.value = 0.42;
          masterGain.connect(audioCtx.destination);
          audioNextTime = audioCtx.currentTime;
        } catch (_) {
          audioCtx = null;
          return;
        }
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    }

    function updateSoundButton() {
      if (!soundBtn) return;
      const active = !audioMuted && (!os || Boolean(os.getAudio()));
      soundBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      soundBtn.classList.toggle('is-muted', !active);
      if (soundLabel) soundLabel.textContent = active ? 'Sound' : 'Muted';
    }

    function setError(title, detail) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (statusDot) {
        statusDot.classList.remove('is-live');
        statusDot.classList.add('is-err');
      }
      if (statusText) statusText.textContent = 'Runtime error';
      if (overlay) {
        overlay.hidden = false;
        overlay.classList.add('is-error');
      }
      if (overlayMsg) overlayMsg.textContent = title;
      if (overlaySub) overlaySub.textContent = detail;
    }

    const host = {
      args: ['omg-os.omg'],
      write(s) {
        // Optional kernel log lines; keep console clean in production.
        if (window.OMG_OS_DEBUG) console.log('[OMG-OS]', s);
      },
      windowOpen(_title, _w, _h) {
        return 1n;
      },
      windowDraw(_win, pixels, width) {
        const w = Number(width) || FB_W;
        if (pixels && pixels.a instanceof Uint8Array && pixels.n === FB_W * FB_H * 3) {
          const src = pixels.a;
          const total = FB_W * FB_H * 3;
          for (let i = 0, j = 0; i < total; i += 3, j += 4) {
            rgba[j] = src[i];
            rgba[j + 1] = src[i + 1];
            rgba[j + 2] = src[i + 2];
          }
          ctx.putImageData(imgData, 0, 0);
        } else if (Array.isArray(pixels)) {
          const n = Math.min(pixels.length, FB_W * FB_H);
          for (let p = 0, j = 0; p < n; p++, j += 4) {
            const c = Number(pixels[p]);
            rgba[j] = (c >> 16) & 255;
            rgba[j + 1] = (c >> 8) & 255;
            rgba[j + 2] = c & 255;
          }
          if (w === FB_W) ctx.putImageData(imgData, 0, 0);
        }
        return null;
      },
      windowPoll(_win) {
        return eventQueue.length > 0 ? eventQueue.shift() : false;
      },
      windowClose(_win) {
        return null;
      },
      windowTitle(_win, _title) {
        return null;
      },
      windowCursor(_win, shape) {
        if (shape === 'hand') canvas.style.cursor = 'pointer';
        else if (shape === 'text') canvas.style.cursor = 'text';
        else canvas.style.cursor = 'default';
        return null;
      },
      clipboardGet(_win) {
        return clipboardText;
      },
      clipboardSet(_win, text) {
        clipboardText = String(text || '');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(clipboardText).catch(() => {});
        }
        return null;
      },
      audioOpen(rate, channels) {
        audioRate = Number(rate) || 44100;
        audioChannels = Number(channels) || 2;
        return 1n;
      },
      audioWrite(_aud, samples, from) {
        const start = Number(from) || 0;
        if (samples && samples.a instanceof Uint8Array) {
          const byteLen = Math.max(0, samples.n - start);
          const bytesPerFrame = audioChannels * 2;
          const frames = Math.floor(byteLen / bytesPerFrame);
          if (frames <= 0) return 0n;
          audioPlayedFrames += frames;
          if (!audioMuted && audioCtx && audioCtx.state === 'running' && masterGain) {
            const now = audioCtx.currentTime;
            if (audioNextTime < now + 0.01) audioNextTime = now + 0.015;
            if (audioNextTime - now < 0.16) {
              const buf = audioCtx.createBuffer(audioChannels, frames, audioRate);
              const chL = buf.getChannelData(0);
              const chR = audioChannels > 1 ? buf.getChannelData(1) : null;
              const u8 = samples.a;
              let off = start;
              for (let i = 0; i < frames; i++) {
                let sL = u8[off] | (u8[off + 1] << 8);
                if (sL >= 32768) sL -= 65536;
                chL[i] = sL / 32768;
                off += 2;
                if (chR) {
                  let sR = u8[off] | (u8[off + 1] << 8);
                  if (sR >= 32768) sR -= 65536;
                  chR[i] = sR / 32768;
                  off += 2;
                }
              }
              const node = audioCtx.createBufferSource();
              node.buffer = buf;
              node.connect(masterGain);
              node.start(audioNextTime);
              audioNextTime += frames / audioRate;
            }
          }
          return BigInt(byteLen);
        }
        return 0n;
      },
      audioPlayed(_aud) {
        return BigInt(audioPlayedFrames);
      },
      audioPause(_aud, on) {
        if (audioCtx) {
          if (on) audioCtx.suspend().catch(() => {});
          else if (!audioMuted) audioCtx.resume().catch(() => {});
        }
        return null;
      },
      audioClose(_aud) {
        return null;
      },
    };

    // Scale client pointer coordinates to 640x400 canvas pixels.
    function toCanvasXY(e) {
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(FB_W - 1, Math.floor(((e.clientX - rect.left) * FB_W) / rect.width)));
      const y = Math.max(0, Math.min(FB_H - 1, Math.floor(((e.clientY - rect.top) * FB_H) / rect.height)));
      return [BigInt(x), BigInt(y)];
    }

    function pushEvent(ev) {
      if (eventQueue.length < 64) eventQueue.push(ev);
    }

    canvas.addEventListener('pointerdown', (e) => {
      ensureAudioUnlocked();
      canvas.focus({ preventScroll: true });
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const [x, y] = toCanvasXY(e);
      const btn = e.button === 2 ? 3n : e.button === 1 ? 2n : 1n;
      pushEvent(['down', x, y, btn]);
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', (e) => {
      const [x, y] = toCanvasXY(e);
      // Coalesce consecutive move events so high-Hz mice never flood the queue.
      if (eventQueue.length > 0 && eventQueue[eventQueue.length - 1][0] === 'move') {
        eventQueue[eventQueue.length - 1][1] = x;
        eventQueue[eventQueue.length - 1][2] = y;
      } else {
        pushEvent(['move', x, y]);
      }
    });

    function onPointerUp(e) {
      const [x, y] = toCanvasXY(e);
      const btn = e.button === 2 ? 3n : e.button === 1 ? 2n : 1n;
      pushEvent(['up', x, y, btn]);
    }
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('wheel', (e) => {
      const [x, y] = toCanvasXY(e);
      const dir = e.deltaY < 0 ? 1n : -1n;
      pushEvent(['wheel', x, y, dir]);
      e.preventDefault();
    }, { passive: false });

    const PREVENT_KEYS = new Set([
      ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Tab', 'Backspace', 'PageUp', 'PageDown', 'Home', 'End',
    ]);

    canvas.addEventListener('keydown', (e) => {
      ensureAudioUnlocked();
      if (PREVENT_KEYS.has(e.key) || (e.ctrlKey && e.key.toLowerCase() === 's')) {
        e.preventDefault();
      }
      const name = mapKeyName(e);
      if (!name) return;
      const held = BigInt((e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.altKey ? 4 : 0));
      pushEvent(['key', name, held]);
    });

    canvas.addEventListener('keyup', (e) => {
      const name = mapKeyName(e);
      if (!name) return;
      const held = BigInt((e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.altKey ? 4 : 0));
      pushEvent(['keyup', name, held]);
    });

    // Toolbar controls
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        audioMuted = !audioMuted;
        if (os) os.setAudio(!audioMuted);
        if (!audioMuted) ensureAudioUnlocked();
        else if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
        updateSoundButton();
      });
    }

    if (rebootBtn) {
      rebootBtn.addEventListener('click', () => {
        if (!os) return;
        ensureAudioUnlocked();
        eventQueue.length = 0;
        os.reset();
        canvas.focus({ preventScroll: true });
      });
    }

    if (fullscreenBtn && stage) {
      fullscreenBtn.addEventListener('click', () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        }
      });
    }

    document.querySelectorAll('[data-os-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!os) return;
        ensureAudioUnlocked();
        const slug = btn.getAttribute('data-os-app');
        if (slug) os.openApp(slug);
        canvas.focus({ preventScroll: true });
      });
    });

    function loop(now) {
      if (!os) return;
      if (document.hidden) {
        lastFrameAt = now;
        rafId = requestAnimationFrame(loop);
        return;
      }
      const dt = lastFrameAt ? Math.max(1, Math.min(100, Math.round(now - lastFrameAt))) : 16;
      lastFrameAt = now;

      const t0 = performance.now();
      let fps = 60n;
      try {
        fps = os.tick(BigInt(dt));
      } catch (err) {
        const msg = err && err.omgMessage ? err.kind + ': ' + err.omgMessage : (err && err.message ? err.message : String(err));
        setError('OMG-OS halted with a runtime error', msg);
        return;
      }
      const frameMs = performance.now() - t0;
      smoothMs = smoothMs * 0.88 + frameMs * 0.12;
      hudAccum += dt;
      if (hudAccum >= 250) {
        hudAccum = 0;
        if (fpsEl) fpsEl.textContent = String(Number(fps)) + ' FPS';
        if (msEl) msEl.textContent = smoothMs.toFixed(1) + ' ms';
        updateSoundButton();
      }
      rafId = requestAnimationFrame(loop);
    }

    // Boot sequence: fetch omg-os.js, compile & invoke os_init()
    async function boot() {
      try {
        if (overlayMsg) overlayMsg.textContent = 'Loading OMG-OS Web bundle…';
        if (overlaySub) overlaySub.textContent = 'Compiled from src/browser/omg-os.omg via bin/omg --emit-js';
        const res = await fetch(BUNDLE_URL);
        if (!res.ok) throw new Error('HTTP ' + res.status + ' while loading omg-os.js');
        const text = await res.text();
        const mb = (text.length / (1024 * 1024)).toFixed(2);
        const sizeEl = document.getElementById('osBundleSize');
        if (sizeEl) sizeEl.textContent = mb + ' MB OMG-JS';

        if (overlayMsg) overlayMsg.textContent = 'Booting OMG-OS kernel…';
        const factory = patchAndCompile(text);
        os = factory(host, undefined, undefined);
        os.init();

        if (overlay) overlay.hidden = true;
        if (statusDot) statusDot.classList.add('is-live');
        if (statusText) statusText.textContent = 'OMG-OS 2.0 Web · Pure OMG-JS';
        updateSoundButton();

        lastFrameAt = performance.now();
        rafId = requestAnimationFrame(loop);
      } catch (err) {
        setError('Could not boot OMG-OS Web', err && err.message ? err.message : String(err));
      }
    }

    boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHost);
  } else {
    initHost();
  }
})();
