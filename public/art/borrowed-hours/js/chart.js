import * as THREE from 'three';
import { PALETTE_HEX } from './palette.js';
import { createRng } from './sculpt.js';

/**
 * The Background — The Economy of Time ("LIFE / USD").
 * A vast, delicate architectural trading chart suspended across the charcoal-black void
 * behind the workspace, fading seamlessly beyond the viewport edges into Carbon Black (#101012).
 *
 * Features:
 * - Slowly advancing candlesticks (hollow phosphor green / filled hot magenta)
 * - Fast amber & slow electric-blue moving averages
 * - Subtle bottom trading volume bars
 * - Dotted phosphor-green coordinate grid & valuation ticks
 * - Carefully placed editorial annotations (ALL TIME HIGH, DIMINISHING RETURNS,
 *   TIME DEBT, LIQUIDATED, BORROWED HOURS, NO REVERSAL, MARKET CLOSES AT DEATH)
 * - Rare event: full market crash to $0.00 before silently recovering
 */
export function createLifeChart(sharedUniforms, scene) {
  const rng = createRng(470347);

  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;

  // Custom shader plane so all 4 outer edges feather invisibly into #101012 carbon black
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: texture },
      uColorDrain: sharedUniforms.uColorDrain,
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D uMap;
      uniform float uColorDrain;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // Edge fade so chart extends naturally into darkness without hard rectangle borders
        float fx = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float fy = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float alpha = tex.a * fx * fy;
        if (alpha < 0.005) discard;
        vec3 col = tex.rgb;
        if (uColorDrain > 0.001) {
          float g = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(col, vec3(0.91, 0.894, 0.863) * smoothstep(0.04, 0.78, g), uColorDrain);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  // Wide architectural backdrop plane carefully framed so LIFE / USD & annotations read cleanly
  // inside both 1440x900 widescreen and 1200x1200 square compositions while extending into darkness!
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.9), mat);
  mesh.position.set(-0.34, 1.96, -4.95);
  mesh.rotation.y = 0.34;
  mesh.renderOrder = -10;
  scene.add(mesh);

  // Build deterministic, emotionally expressive candlestick history (66 candles)
  const CANDLE_COUNT = 66;
  const candles = [];

  // Target price curve (0..100 scale): youthful ATH around candle 15 -> slow tragic bleed with false rallies -> low debt zone
  function idealCurve(index) {
    const f = index / (CANDLE_COUNT - 1);
    if (f < 0.24) return 54 + Math.sin((f / 0.24) * Math.PI * 0.5) * 32; // Climb to ALL TIME HIGH (~86)
    if (f < 0.44) return 86 - ((f - 0.24) / 0.20) * 26 + Math.sin(f * 38) * 5.5; // Diminishing returns
    if (f < 0.68) return 60 - ((f - 0.44) / 0.24) * 27 + Math.sin(f * 45) * 4.8; // Time debt slide
    return Math.max(11, 33 - ((f - 0.68) / 0.32) * 19 + Math.sin(f * 52) * 3.8); // Borrowed hours hover
  }

  let prevClose = 54;
  for (let i = 0; i < CANDLE_COUNT; i++) {
    const target = idealCurve(i);
    const open = prevClose;
    const drift = (target - open) * 0.68 + (rng() - 0.52) * 7.5;
    const close = THREE.MathUtils.clamp(open + drift, 8, 92);
    const high = Math.min(96, Math.max(open, close) + 1.5 + rng() * 5.2);
    const low = Math.max(4, Math.min(open, close) - 1.5 - rng() * 5.6);
    const vol = 0.22 + rng() * 0.55 + Math.abs(close - open) * 0.04;
    candles.push({ open, close, high, low, vol });
    prevClose = close;
  }

  let stepAccum = 0;
  let drawAccum = 1.0;
  let tickIndex = 0;

  function advanceCandle() {
    candles.shift();
    const last = candles[candles.length - 1];
    const open = last.close;
    // Gentle long-term downward drift with tiny hopeful mean-reversion rallies around 12–28
    const anchor = 16 + Math.sin(tickIndex * 0.19) * 7;
    const close = THREE.MathUtils.clamp(open + (anchor - open) * 0.28 + (rng() - 0.54) * 5.4, 7, 36);
    const high = Math.min(44, Math.max(open, close) + 1.2 + rng() * 4.0);
    const low = Math.max(4, Math.min(open, close) - 1.2 - rng() * 4.5);
    const vol = 0.22 + rng() * 0.6 + Math.abs(close - open) * 0.05;
    candles.push({ open, close, high, low, vol });
    tickIndex++;
  }

  function drawAnnotation(x, y, label, { align = 'left', color = PALETTE_HEX.boneWhite, offsetX = 14, offsetY = -28, warning = false } = {}) {
    ctx.save();
    // Anchor node
    ctx.fillStyle = color;
    ctx.fillRect(x - 2.5, y - 2.5, 5, 5);

    const tx = x + offsetX;
    const ty = y + offsetY;

    // Architectural elbow leader line
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + offsetX * 0.45, ty);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.globalAlpha = 0.85;
    ctx.font = '600 13.5px "IBM Plex Mono", monospace';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    const prefix = warning ? '▲ ' : '';
    const padX = align === 'left' ? 6 : -6;
    ctx.fillStyle = color;
    ctx.fillText(prefix + label, tx + padX, ty);
    ctx.restore();
  }

  function renderChart(worldTime, crashAmount) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 220;
    const padR = 220;
    const padT = 108;
    const padB = 115;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;

    const priceToY = (p) => padT + chartH * (1.0 - THREE.MathUtils.clamp(p, 0, 100) / 100);
    const idxToX = (i) => padL + (i / (CANDLE_COUNT - 1)) * chartW;

    // 1. Dotted phosphor-green coordinate grid lines (delicate & restrained)
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 138, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2, 8]);

    for (let g = 0; g <= 5; g++) {
      const val = g * 20;
      const y = priceToY(val);
      ctx.beginPath();
      ctx.moveTo(padL - 40, y);
      ctx.lineTo(w - padR + 40, y);
      ctx.stroke();

      // Tiny valuation ticks on both sides
      ctx.fillStyle = 'rgba(0, 229, 138, 0.45)';
      ctx.font = '400 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toFixed(2), padL - 48, y);
      ctx.textAlign = 'left';
      ctx.fillText(val.toFixed(2), w - padR + 48, y);
    }

    const colTicks = ['21:00', '22:30', '00:00', '01:30', '03:00', '03:47', '04:??', '∞'];
    for (let c = 0; c < colTicks.length; c++) {
      const x = padL + (c / (colTicks.length - 1)) * chartW;
      ctx.beginPath();
      ctx.moveTo(x, padT - 12);
      ctx.lineTo(x, padT + chartH + 20);
      ctx.stroke();

      ctx.fillStyle = c === 5 ? 'rgba(245, 160, 0, 0.65)' : 'rgba(0, 229, 138, 0.38)';
      ctx.font = '400 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(colTicks[c], x, padT + chartH + 36);
    }
    ctx.restore();

    // Compute live effective price series (including rare crash-to-zero deformation!)
    const effCandles = candles.map((c, idx) => {
      // Smoothly pull right-hand candles sharply down to zero during rare market crash
      const crashZone = THREE.MathUtils.smoothstep(idx / (CANDLE_COUNT - 1), 0.52, 0.96);
      const drop = crashAmount * crashZone;
      const liveWiggle = idx === CANDLE_COUNT - 1 ? Math.sin(worldTime * 3.1) * 1.4 : 0;
      const scale = 1.0 - drop;
      return {
        open: Math.max(0.2, c.open * scale),
        close: Math.max(0.1, (c.close + liveWiggle) * scale),
        high: Math.max(0.5, c.high * scale),
        low: Math.max(0.05, c.low * scale),
        vol: c.vol * (1.0 + drop * 1.4),
      };
    });

    // 2. Trading volume bars along bottom baseline
    const barW = (chartW / CANDLE_COUNT) * 0.58;
    for (let i = 0; i < CANDLE_COUNT; i++) {
      const c = effCandles[i];
      const x = idxToX(i);
      const vh = Math.min(82, c.vol * 78);
      const isUp = c.close >= c.open;
      ctx.fillStyle = isUp ? 'rgba(0, 229, 138, 0.16)' : 'rgba(240, 0, 145, 0.20)';
      ctx.fillRect(x - barW * 0.5, padT + chartH - vh, barW, vh);
    }

    // 3. Slow Electric-Blue Moving Average (14-period) & Fast Amber Moving Average (6-period)
    const drawMA = (period, strokeStyle, lineWidth, dash = []) => {
      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < CANDLE_COUNT; i++) {
        let sum = 0;
        let count = 0;
        for (let k = Math.max(0, i - period + 1); k <= i; k++) {
          sum += effCandles[k].close;
          count++;
        }
        const x = idxToX(i);
        const y = priceToY(sum / count);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawMA(14, 'rgba(0, 102, 232, 0.62)', 1.8, [6, 5]);
    drawMA(6, 'rgba(245, 160, 0, 0.68)', 1.6);

    // 4. Crisp Candlesticks (Hollow Phosphor Green for fleeting gains, Solid Hot Magenta for time burn)
    const candleW = Math.max(5, (chartW / CANDLE_COUNT) * 0.54);
    for (let i = 0; i < CANDLE_COUNT; i++) {
      const c = effCandles[i];
      const x = idxToX(i);
      const yO = priceToY(c.open);
      const yC = priceToY(c.close);
      const yH = priceToY(c.high);
      const yL = priceToY(c.low);
      const isUp = c.close >= c.open;

      ctx.strokeStyle = isUp ? 'rgba(0, 229, 138, 0.72)' : 'rgba(240, 0, 145, 0.80)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();

      const bodyTop = Math.min(yO, yC);
      const bodyH = Math.max(3, Math.abs(yC - yO));
      if (isUp) {
        ctx.fillStyle = PALETTE_HEX.carbonBlack;
        ctx.fillRect(x - candleW * 0.5, bodyTop, candleW, bodyH);
        ctx.strokeRect(x - candleW * 0.5, bodyTop, candleW, bodyH);
      } else {
        ctx.fillStyle = 'rgba(240, 0, 145, 0.72)';
        ctx.fillRect(x - candleW * 0.5, bodyTop, candleW, bodyH);
      }
    }

    // Current active price horizontal hairline across entire chart
    const latest = effCandles[CANDLE_COUNT - 1];
    const latestY = priceToY(latest.close);
    ctx.save();
    ctx.strokeStyle = crashAmount > 0.35 ? PALETTE_HEX.hotMagenta : 'rgba(245, 160, 0, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, latestY);
    ctx.lineTo(w - padR + 36, latestY);
    ctx.stroke();
    ctx.restore();

    // Active price tag box on right margin
    ctx.fillStyle = crashAmount > 0.35 ? PALETTE_HEX.hotMagenta : PALETTE_HEX.amber;
    ctx.fillRect(w - padR + 38, latestY - 11, 78, 22);
    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(latest.close.toFixed(2), w - padR + 77, latestY);

    // 5. Header Ticker: LIFE / USD (clear, architectural, positioned cleanly inside visible upper-left)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE_HEX.phosphorGreen;
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText('LIFE / USD', padL + 115, 72);

    const pctDrop = -((86 - latest.close) / 86) * 100;
    ctx.fillStyle = crashAmount > 0.35 ? PALETTE_HEX.hotMagenta : PALETTE_HEX.amber;
    ctx.font = '600 19px "IBM Plex Mono", monospace';
    ctx.fillText(`${latest.close.toFixed(2)}  (${pctDrop.toFixed(1)}%)`, padL + 355, 70);

    ctx.fillStyle = 'rgba(232, 228, 220, 0.50)';
    ctx.font = '400 13px "IBM Plex Mono", monospace';
    ctx.fillText('SPOT CHRONOLOGY  ·  LEVERAGE: 100x  ·  03:47 AM', padL + 610, 69);

    // Subtle warning indicator pill comfortably inside upper-right safe area
    if (crashAmount > 0.25 || Math.sin(worldTime * 1.4) > 0.55) {
      const warnText = crashAmount > 0.25 ? '▲ LIQUIDATION CASCADE // 0.00' : '▲ MARGIN CALL: SLEEP COLLATERAL LOW';
      ctx.strokeStyle = PALETTE_HEX.hotMagenta;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(w - padR - 535, 44, 336, 28);
      ctx.fillStyle = PALETTE_HEX.hotMagenta;
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(warnText, w - padR - 213, 63);
    }

    // 6. Curated Editorial Annotations scattered thoughtfully across visible zones
    // Find actual high peak around left third for ALL TIME HIGH
    let athIdx = 14;
    let athVal = 0;
    for (let i = 6; i < 24; i++) {
      if (effCandles[i].high > athVal) {
        athVal = effCandles[i].high;
        athIdx = i;
      }
    }

    drawAnnotation(idxToX(athIdx), priceToY(athVal), 'ALL TIME HIGH', {
      color: PALETTE_HEX.phosphorGreen,
      offsetX: 28,
      offsetY: -26,
    });

    drawAnnotation(idxToX(25), priceToY(effCandles[25].high), 'DIMINISHING RETURNS', {
      color: PALETTE_HEX.boneWhite,
      offsetX: 26,
      offsetY: -34,
    });

    drawAnnotation(idxToX(40), priceToY(effCandles[40].low), 'TIME DEBT', {
      color: PALETTE_HEX.amber,
      offsetX: 24,
      offsetY: 36,
    });

    drawAnnotation(idxToX(48), priceToY(effCandles[48].high), 'BORROWED HOURS', {
      color: PALETTE_HEX.hotMagenta,
      offsetX: -24,
      offsetY: -42,
      align: 'right',
      warning: true,
    });

    drawAnnotation(idxToX(54), priceToY(effCandles[54].low), 'LIQUIDATED', {
      color: PALETTE_HEX.hotMagenta,
      offsetX: -24,
      offsetY: 38,
      align: 'right',
      warning: true,
    });

    drawAnnotation(idxToX(58), priceToY(effCandles[58].high), 'NO REVERSAL', {
      color: PALETTE_HEX.amber,
      offsetX: -22,
      offsetY: -40,
      align: 'right',
    });

    // Bottom-right haunting anchor inscription (comfortably inside widescreen safe area)
    ctx.fillStyle = 'rgba(232, 228, 220, 0.58)';
    ctx.font = '600 13.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('MARKET CLOSES AT DEATH', w - padR - 220, padT + chartH + 58);

    texture.needsUpdate = true;
  }

  // Paint initial chart immediately
  renderChart(0, 0);

  function update(dt, worldTime, { timeScale = 1, crashAmount = 0, forceRedraw = false } = {}) {
    stepAccum += dt * timeScale;
    if (stepAccum >= 4.2) {
      stepAccum = 0;
      advanceCandle();
    }

    drawAccum += dt;
    if (forceRedraw || drawAccum >= 1 / 12) {
      drawAccum = 0;
      renderChart(worldTime, crashAmount);
    }
  }

  return { mesh, update };
}
