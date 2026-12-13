/**
 * 零外部音频文件的程序化环境音（默认静音，点击开启）：
 * - 夜晚：温暖篝火为主角（火苗底鸣 + 噼啪木柴声），虫鸣随机阶段性响起，微风很轻
 * - 白昼：林间鸟鸣更清晰多样（双鸣 / 三音颤鸣 / 远林呼应）+ 轻柔树林微风 + 极淡火声
 */
export function createAmbienceAudio() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let windGain = null;
  let fireLowGain = null;
  let fireMidGain = null;
  let enabled = false;
  let nightLevel = 0;
  let crackleTimer = 0;
  let cricketTimer = 0;
  let birdTimer = 0;

  function createNoiseBuffer(audioCtx, seconds = 3) {
    const length = audioCtx.sampleRate * seconds;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.045 * white) / 1.045;
      data[i] = lastOut * 2.5;
    }
    return buffer;
  }

  function init() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();

    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    noiseBuf = createNoiseBuffer(ctx, 3);

    // 1. 林间微风（白天偏明显，夜晚压轻让位给篝火）
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 1.25;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.14;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 150;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windGain = ctx.createGain();
    windGain.gain.value = 0.12;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    windLfo.start();

    // 2. 篝火双层火声：低频温暖火床 + 中频火舌呼呼声（夜晚为主角）
    const fireLowSrc = ctx.createBufferSource();
    fireLowSrc.buffer = noiseBuf;
    fireLowSrc.loop = true;
    const fireLowFilter = ctx.createBiquadFilter();
    fireLowFilter.type = 'lowpass';
    fireLowFilter.frequency.value = 165;
    fireLowGain = ctx.createGain();
    fireLowGain.gain.value = 0.1;
    fireLowSrc.connect(fireLowFilter);
    fireLowFilter.connect(fireLowGain);
    fireLowGain.connect(master);
    fireLowSrc.start();

    const fireMidSrc = ctx.createBufferSource();
    fireMidSrc.buffer = noiseBuf;
    fireMidSrc.loop = true;
    const fireMidFilter = ctx.createBiquadFilter();
    fireMidFilter.type = 'bandpass';
    fireMidFilter.frequency.value = 290;
    fireMidFilter.Q.value = 0.9;
    const fireLfo = ctx.createOscillator();
    fireLfo.frequency.value = 2.6;
    const fireLfoGain = ctx.createGain();
    fireLfoGain.gain.value = 65;
    fireLfo.connect(fireLfoGain);
    fireLfoGain.connect(fireMidFilter.frequency);
    fireMidGain = ctx.createGain();
    fireMidGain.gain.value = 0.04;
    fireMidSrc.connect(fireMidFilter);
    fireMidFilter.connect(fireMidGain);
    fireMidGain.connect(master);
    fireMidSrc.start();
    fireLfo.start();
  }

  // 木柴噼啪声（夜晚清晰响亮，带有清脆炸裂与连爆层次）
  function playSinglePop(delay = 0, heavy = false) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const start = ctx.currentTime + delay;
    const dur = heavy ? 0.026 + Math.random() * 0.018 : 0.012 + Math.random() * 0.014;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * (heavy ? 0.28 : 0.18)));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = heavy ? 950 + Math.random() * 900 : 1900 + Math.random() * 3200;
    bp.Q.value = heavy ? 1.3 : 1.7;
    const g = ctx.createGain();
    const fireWeight = 0.24 + nightLevel * 1.45;
    g.gain.value = (heavy ? 0.15 + Math.random() * 0.12 : 0.14 + Math.random() * 0.14) * fireWeight;
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(start);
  }

  function triggerCrackle() {
    const heavy = Math.random() < 0.3;
    playSinglePop(0, heavy);
    if (nightLevel > 0.35 && Math.random() < 0.55) {
      playSinglePop(0.038 + Math.random() * 0.07, Math.random() < 0.25);
      if (Math.random() < 0.35) {
        playSinglePop(0.095 + Math.random() * 0.08, false);
      }
    }
  }

  // 夜晚阶段性虫鸣：随机响起一小段（3~6 声轻鸣），然后静默一段时间
  function triggerCricketPhrase() {
    if (!ctx || !enabled || ctx.state !== 'running' || nightLevel < 0.45) return;
    const now = ctx.currentTime;
    const pulses = 3 + Math.floor(Math.random() * 4);
    const pitch = 3950 + Math.random() * 550;
    const amp = (0.008 + Math.random() * 0.006) * nightLevel;

    for (let i = 0; i < pulses; i++) {
      const t0 = now + i * 0.145;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, t0);
      osc.frequency.setValueAtTime(pitch * 1.03, t0 + 0.045);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);

      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.105);
    }
  }

  // 白天森林鸟鸣：3 种自然鸣叫节奏，音量更清晰生动
  function playNote(start, f0, f1, dur, peak) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(f1, start + dur * 0.72);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + dur * 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function triggerBird() {
    if (!ctx || !enabled || ctx.state !== 'running' || nightLevel > 0.5) return;
    const now = ctx.currentTime;
    const dayAmp = (1 - nightLevel) * (0.052 + Math.random() * 0.022);
    const kind = Math.floor(Math.random() * 3);

    if (kind === 0) {
      // 清脆双鸣：啾-啾！
      const base = 2600 + Math.random() * 700;
      playNote(now, base, base * 1.32, 0.13, dayAmp);
      playNote(now + 0.17, base * 1.05, base * 1.4, 0.15, dayAmp * 0.92);
    } else if (kind === 1) {
      // 三音林间短颤鸣
      const base = 2900 + Math.random() * 650;
      playNote(now, base, base * 1.18, 0.09, dayAmp * 0.85);
      playNote(now + 0.11, base * 1.12, base * 1.28, 0.09, dayAmp);
      playNote(now + 0.23, base * 1.22, base * 0.86, 0.21, dayAmp * 0.95);
    } else {
      // 柔和的远林双音长哨
      const base = 2100 + Math.random() * 450;
      playNote(now, base * 1.18, base * 1.06, 0.18, dayAmp * 0.8);
      playNote(now + 0.24, base * 0.96, base * 0.82, 0.26, dayAmp * 0.75);
    }
  }

  function scheduleLoops() {
    clearTimeout(crackleTimer);
    clearTimeout(cricketTimer);
    clearTimeout(birdTimer);
    if (!enabled) return;

    const nextCrackle = () => {
      if (!enabled) return;
      triggerCrackle();
      const baseWait = nightLevel > 0.5 ? 120 : 320;
      const randWait = nightLevel > 0.5 ? 360 : 720;
      crackleTimer = setTimeout(nextCrackle, baseWait + Math.random() * randWait);
    };

    const nextCricket = () => {
      if (!enabled) return;
      triggerCricketPhrase();
      // 阶段性虫鸣：响完一阵后间隔 5~13 秒再随机响起
      cricketTimer = setTimeout(nextCricket, 5000 + Math.random() * 8000);
    };

    const nextBird = () => {
      if (!enabled) return;
      triggerBird();
      // 白天森林鸟叫间隔 2.4~6.0 秒
      birdTimer = setTimeout(nextBird, 2400 + Math.random() * 3600);
    };

    crackleTimer = setTimeout(nextCrackle, 180);
    cricketTimer = setTimeout(nextCricket, 2200 + Math.random() * 3000);
    birdTimer = setTimeout(nextBird, 800);
  }

  function syncMix() {
    if (!ctx || !windGain || !fireLowGain || !fireMidGain) return;
    const now = ctx.currentTime;
    // 夜晚大幅压低连续的火舌呼呼底噪，让清脆的木柴噼啪声成为主角
    windGain.gain.setTargetAtTime(0.11 - nightLevel * 0.075, now, 0.25);
    fireLowGain.gain.setTargetAtTime(0.03 + nightLevel * 0.085, now, 0.25);
    fireMidGain.gain.setTargetAtTime(0.008 + nightLevel * 0.025, now, 0.25);
  }

  function setNight(night) {
    nightLevel = night;
    if (enabled) syncMix();
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) {
      init();
      if (!ctx) {
        enabled = false;
        return false;
      }
      if (ctx.state === 'suspended') ctx.resume();
      syncMix();
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.18);
      scheduleLoops();
    } else if (ctx && master) {
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      clearTimeout(crackleTimer);
      clearTimeout(cricketTimer);
      clearTimeout(birdTimer);
    }
    return enabled;
  }

  // 镜头聚焦（in）/ 失焦返回全景（out）的柔和过渡音效：轻柔空气滑音 + 极淡温润对焦提示音
  function playFocus(direction = 'in') {
    if (!ctx || !enabled || ctx.state !== 'running' || !noiseBuf) return;
    const now = ctx.currentTime;
    const isIn = direction === 'in';

    // 1. 镜头推近 / 拉远的柔和空气滑音（带通滤波噪声扫频）
    const swooshDur = isIn ? 0.42 : 0.36;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.35;
    if (isIn) {
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(680, now + 0.16);
      bp.frequency.exponentialRampToValueAtTime(420, now + swooshDur);
    } else {
      bp.frequency.setValueAtTime(600, now);
      bp.frequency.exponentialRampToValueAtTime(230, now + swooshDur);
    }

    const swooshGain = ctx.createGain();
    swooshGain.gain.setValueAtTime(0.0001, now);
    swooshGain.gain.linearRampToValueAtTime(isIn ? 0.085 : 0.075, now + 0.065);
    swooshGain.gain.exponentialRampToValueAtTime(0.0001, now + swooshDur);

    src.connect(bp);
    bp.connect(swooshGain);
    swooshGain.connect(master);
    // 随机起点避免重复听感
    src.start(now, Math.random() * 1.5);
    src.stop(now + swooshDur + 0.03);

    // 2. 极轻的温润对焦确认 / 释放尾音（木质柔音感，不刺耳）
    const toneStart = now + (isIn ? 0.05 : 0.02);
    const toneDur = isIn ? 0.16 : 0.15;
    const osc = ctx.createOscillator();
    const toneGain = ctx.createGain();
    osc.type = 'sine';
    if (isIn) {
      osc.frequency.setValueAtTime(480, toneStart);
      osc.frequency.exponentialRampToValueAtTime(640, toneStart + 0.07);
    } else {
      osc.frequency.setValueAtTime(430, toneStart);
      osc.frequency.exponentialRampToValueAtTime(310, toneStart + 0.09);
    }

    toneGain.gain.setValueAtTime(0.0001, toneStart);
    toneGain.gain.linearRampToValueAtTime(isIn ? 0.026 : 0.02, toneStart + 0.018);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, toneStart + toneDur);

    osc.connect(toneGain);
    toneGain.connect(master);
    osc.start(toneStart);
    osc.stop(toneStart + toneDur + 0.02);
  }

  function setSuspended(hidden) {
    if (!ctx || !enabled) return;
    if (hidden) ctx.suspend();
    else ctx.resume();
  }

  return {
    toggle: () => setEnabled(!enabled),
    isEnabled: () => enabled,
    setNight,
    setSuspended,
    playFocus,
  };
}
