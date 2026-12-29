import { createRng } from './sculpt.js';

/**
 * Orchestrates the 3-tier non-synchronized animation hierarchy:
 *  1) Continuous movement (flame, spirals, terminal, LIFE/USD, embers, fan, breathing, dust)
 *  2) Occasional micro-events (finger twitch, paper draft lift, CRT signal loss, lamp flicker,
 *     clock acceleration burst, flame surge, thermal receipt line feed)
 *  3) Rare gallery moments rewarding prolonged observation:
 *     - Every monitor simultaneously displays "GO TO SLEEP"
 *     - A haunting human face coheres briefly inside the woodblock fire
 *     - Time freezes everywhere except inside the burning mind
 *     - The LIFE / USD chart crashes to $0.00 before silently recovering
 *     - The entire room drains to copperplate monochrome before colour returns
 *     - The figure's hand reaches slowly toward the keyboard before falling back down
 */
export function createAnimationDirector({ sharedUniforms, monitors, forcedEvent = null }) {
  const rng = createRng(34791);

  // Helper envelope: smooth bell curve 0 -> 1 -> 0 over [0..duration]
  function smoothEnvelope(elapsed, duration, attack = 0.22, release = 0.28) {
    if (elapsed <= 0 || elapsed >= duration) return 0;
    const p = elapsed / duration;
    if (p < attack) {
      const k = p / attack;
      return k * k * (3 - 2 * k);
    }
    if (p > 1 - release) {
      const k = (1 - p) / release;
      return k * k * (3 - 2 * k);
    }
    return 1;
  }

  // Independent occasional event schedulers (staggered prime-ish intervals so they never lock-step)
  const microEvents = {
    fingerTwitch: { cooldown: 6.5, elapsed: -1, duration: 1.45, minGap: 9, maxGap: 21 },
    noteLift: { cooldown: 14.0, elapsed: -1, duration: 3.6, minGap: 18, maxGap: 36 },
    crtDrop: { cooldown: 11.2, elapsed: -1, duration: 1.2, minGap: 13, maxGap: 27 },
    lampFlicker: { cooldown: 17.4, elapsed: -1, duration: 1.65, minGap: 15, maxGap: 34 },
    clockAccel: { cooldown: 22.8, elapsed: -1, duration: 2.8, minGap: 24, maxGap: 48 },
    flameSurge: { cooldown: 9.8, elapsed: -1, duration: 2.9, minGap: 14, maxGap: 29 },
    receiptFeed: { cooldown: 5.2, elapsed: -1, duration: 1.1, minGap: 7, maxGap: 16 },
    signalGlitch: { cooldown: 26.0, elapsed: -1, duration: 0.42, minGap: 22, maxGap: 52 },
  };

  // Rare gallery event queue (rotated organically without repeating back-to-back)
  const rareOrder = ['ghostFace', 'goToSleep', 'timeFreeze', 'marketCrash', 'colorDrain', 'handReach'];
  let rareCursor = 0;
  let activeRare = null;
  let rareCooldown = 44.0; // First rare moment arrives after ~44s of watching

  if (forcedEvent && rareOrder.includes(forcedEvent)) {
    activeRare = { name: forcedEvent, elapsed: 2.2, duration: 9999 };
    rareCooldown = 9999;
  }

  function stepMicro(ev, dt) {
    if (ev.elapsed >= 0) {
      ev.elapsed += dt;
      if (ev.elapsed >= ev.duration) {
        ev.elapsed = -1;
        ev.cooldown = ev.minGap + rng() * (ev.maxGap - ev.minGap);
      }
      return ev.elapsed >= 0 ? ev.elapsed / ev.duration : 0;
    }
    ev.cooldown -= dt;
    if (ev.cooldown <= 0) {
      ev.elapsed = 0;
      return 0.001;
    }
    return 0;
  }

  function startNextRare() {
    const name = rareOrder[rareCursor % rareOrder.length];
    rareCursor++;
    const durations = {
      ghostFace: 6.2,
      goToSleep: 5.0,
      timeFreeze: 6.5,
      marketCrash: 8.2,
      colorDrain: 7.4,
      handReach: 6.8,
    };
    activeRare = { name, elapsed: 0, duration: durations[name] };
  }

  let worldTime = 0;
  let flameTime = 0;

  function update(dt, { reducedMotion = false } = {}) {
    if (reducedMotion) {
      sharedUniforms.uTime.value = 12.0;
      sharedUniforms.uWorldTime.value = 12.0;
      sharedUniforms.uFlameTime.value = 12.0;
      return {
        worldTime: 12.0,
        flameTime: 12.0,
        timeScale: 0,
        twitchAmt: 0,
        reachAmt: 0,
        lampFlicker: 0,
        clockAccel: 0,
        noteLift: 0,
        receiptStep: 0,
        goToSleep: false,
        crashAmount: 0,
      };
    }

    // Advance rare event director
    let rareVal = 0;
    let rareName = null;
    if (activeRare) {
      if (!forcedEvent) {
        activeRare.elapsed += dt;
      }
      rareName = activeRare.name;
      rareVal = forcedEvent ? 1.0 : smoothEnvelope(activeRare.elapsed, activeRare.duration, 0.2, 0.25);
      if (!forcedEvent && activeRare.elapsed >= activeRare.duration) {
        activeRare = null;
        rareCooldown = 52.0 + rng() * 38.0;
      }
    } else {
      rareCooldown -= dt;
      if (rareCooldown <= 0) {
        startNextRare();
      }
    }

    // Rare event: Time Freeze everywhere except inside the fire!
    const freezeStrength = rareName === 'timeFreeze' ? rareVal : 0;
    const timeScale = Math.max(0.0, 1.0 - freezeStrength);

    flameTime += dt;
    worldTime += dt * timeScale;

    sharedUniforms.uTime.value += dt;
    sharedUniforms.uWorldTime.value = worldTime;
    sharedUniforms.uFlameTime.value = flameTime;
    sharedUniforms.uTimeFreeze.value = freezeStrength;

    // Rare event shader uniforms
    sharedUniforms.uFlameFace.value = rareName === 'ghostFace' ? rareVal : 0;
    sharedUniforms.uColorDrain.value = rareName === 'colorDrain' ? rareVal : 0;

    const goToSleep = rareName === 'goToSleep' && rareVal > 0.15;
    const crashAmount = rareName === 'marketCrash' ? rareVal : 0;
    const reachAmt = rareName === 'handReach' ? rareVal : 0;

    // Occasional micro-events (pause cleanly when world time is frozen, except flame surge!)
    const microDt = dt * timeScale;
    const twitchP = stepMicro(microEvents.fingerTwitch, microDt);
    const noteP = stepMicro(microEvents.noteLift, microDt);
    const crtP = stepMicro(microEvents.crtDrop, microDt);
    const lampP = stepMicro(microEvents.lampFlicker, microDt);
    const clockP = stepMicro(microEvents.clockAccel, microDt);
    const surgeP = stepMicro(microEvents.flameSurge, dt); // Fire surges independently!
    const receiptP = stepMicro(microEvents.receiptFeed, microDt);
    const glitchP = stepMicro(microEvents.signalGlitch, microDt);

    if (crtP > 0 && crtP < 0.08) {
      monitors.triggerSignalLoss(Math.floor(rng() * 4), 0.92);
    }

    const twitchAmt = twitchP > 0 ? Math.sin(twitchP * Math.PI) : 0;
    const noteLift = noteP > 0 ? Math.sin(noteP * Math.PI) : 0;
    // Moody fluorescent/incandescent ballast double-dip flicker (gentle, never aggressive strobe)
    const lampFlicker = lampP > 0 ? Math.pow(Math.sin(lampP * Math.PI * 3.0), 2) * 0.72 * Math.sin(lampP * Math.PI) : 0;
    const clockAccel = clockP > 0 ? Math.sin(clockP * Math.PI) : 0;
    const receiptStep = receiptP > 0 ? Math.sin(receiptP * Math.PI) : 0;

    sharedUniforms.uFlameSurge.value = surgeP > 0 ? Math.sin(surgeP * Math.PI) * 0.92 : 0;
    sharedUniforms.uGlobalGlitch.value = Math.max(
      glitchP > 0 ? Math.sin(glitchP * Math.PI) * 0.55 : 0,
      goToSleep && activeRare && activeRare.elapsed < 0.45 ? 0.65 : 0,
    );

    return {
      worldTime,
      flameTime,
      timeScale,
      twitchAmt,
      reachAmt,
      lampFlicker,
      clockAccel,
      noteLift,
      receiptStep,
      goToSleep,
      crashAmount,
    };
  }

  return { update };
}
