export function scoreClock(song) {
  const sections = [[0,0,1]];
  for (const [index, speed] of Object.entries(song.speeds || {})) {
    const t = song.starts[+index], [a,b,slope] = sections.at(-1);
    sections.push([t,b+(t-a)*slope,song.bpm/speed]);
  }
  const part = (value,k=0) => {
    let i=sections.length-1;
    while (i && sections[i][k]>value) --i;
    return sections[i];
  };
  return {
    at(t) {const [a,b,m]=part(t);return b+(t-a)*m;},
    tick(u) {const [a,b,m]=part(u,1);return a+(u-b)/m;},
    factor(t) {return part(t)[2];}
  };
}
// Positions are sixteenths. In 6/8 we count two dotted quarters, as on the score.
export const beatTicks = meter => meter === '3/2' ? 8 : meter === '6/8' ? 6 : meter.endsWith('/8') ? 2 : 4;
const dynamics = { p: 0.114, mp: 0.136, mf: 0.153, f: 0.169 };
const sampleKey = pitch => Math.max(39, Math.min(84, 3 * Math.round(pitch / 3)));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export class Piano {
  constructor(onFrame, onState, onMessage) {
    this.onFrame = onFrame;
    this.onState = onState;
    this.onMessage = onMessage;
    this.samples = new Map();
    this.loads = new Map();
  }

  get running() { return !!this.run; }

  // Fetch each key once, sharing in-flight work across seeks and speed changes.
  load(key) {
    if (!this.loads.has(key)) {
      const task = this.readSample(key).catch(() => {
        // Use the oscillator for missing keys. A later session can retry.
        setTimeout(() => this.loads.delete(key), 60000);
      });
      this.loads.set(key, task);
    }
    return this.loads.get(key);
  }

  async readSample(key) {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 6500);
    try {
      const res = await fetch('./samples/' + key + '.ogg', { signal: ctrl.signal });
      if (!res.ok) throw Error('Sample unavailable');
      const bytes = await res.arrayBuffer();
      const buf = await new Promise((resolve, reject) =>
        this.ctx.decodeAudioData(bytes, resolve, reject));
      const size = Math.min(buf.length, Math.round(buf.sampleRate * 0.25));
      let power = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < size; i++) power += data[i] ** 2;
      }
      const factor = 0.09 / Math.sqrt(power / (size * buf.numberOfChannels));
      if (Number.isFinite(factor)) this.samples.set(key, { buf, factor });
    } finally {
      clearTimeout(timeout);
    }
  }

  note(bus, pitch, time, length, amp) {
    const ctx = this.ctx;
    const key = sampleKey(pitch);
    const sample = this.samples.get(key);
    const src = sample ? ctx.createBufferSource() : ctx.createOscillator();
    const gain = ctx.createGain();
    const stop = time + length;
    src.connect(gain);
    gain.connect(bus);
    if (sample) {
      src.buffer = sample.buf;
      src.playbackRate.value = 2 ** ((pitch - key) / 12);
      const volume = amp * 4.4 * sample.factor;
      gain.gain.setValueAtTime(volume, time);
      gain.gain.setValueAtTime(volume, stop);
    } else {
      src.type = 'triangle';
      src.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(amp, time + 0.007);
      gain.gain.exponentialRampToValueAtTime(amp * 0.60, time + Math.min(0.10, length / 2));
      gain.gain.exponentialRampToValueAtTime(amp * 0.5 * Math.exp(-length * 0.85), stop);
    }
    const end = stop + (sample ? 0.48 : 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    src.start(time);
    src.stop(end + 0.02);
  }

  async start(song, tick = 0, { speed = 1, hand = 2, loop = null, count = false } = {}) {
    this.stop();
    const run = this.run = {};
    this.onState(true);
    const total = song.starts[song.starts.length - 1];
    if (loop && !(0 <= loop[0] && loop[0] < loop[1] && loop[1] <= total)) loop = null;
    const [lo, hi] = loop || [0, total];
    const from = tick >= lo && tick < hi ? tick : lo;
    const bar = song.starts.findIndex(t => t > from) - 1;
    const prep = count ? song.starts[bar + 1] - song.starts[bar] : 0;
    const beat = beatTicks(song.sigs[bar]);
    const grid = scoreClock(song);
    const rate = 15 / (song.bpm * speed);
    const notes = hand === 3 ? [] : song.events.filter(([t, d, h]) =>
      (hand === 2 || h === hand) && t < hi && t + d > (loop ? lo : from));

    this.onFrame(from, false);
    if (navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(lock => {
        if (this.run === run) run.lock = lock;
        else return lock.release();
      }).catch(() => {});
    }

    let clock = () => performance.now() / 1000;
    if (notes.length) {
      this.onMessage('正在准备琴声…');
      try {
        if (!this.ctx || this.ctx.state === 'closed') {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        const ctx = this.ctx;
        clock = () => ctx.currentTime;
        if (ctx.state !== 'running') {
          await Promise.race([ctx.resume(), delay(1800)]);
          if (this.run !== run) return;
          if (ctx.state !== 'running') throw Error('Audio context suspended');
        }
        const keys = new Set();
        for (const [t, d, , pitches] of notes) {
          if ((grid.at(t) - grid.at(from)) * rate > 2.5) break;
          if (t + d > from) pitches.forEach(p => keys.add(sampleKey(p)));
        }
        const ready = Promise.all([...keys].map(key => this.load(key)));
        if (!prep) await Promise.race([ready, delay(320)]);
        if (this.run !== run) return;
        run.bus = ctx.createGain();
        run.bus.gain.value = 0.93;
        run.bus.connect(ctx.destination);
      } catch {
        if (this.run !== run) return;
        this.stop();
        this.onMessage('声音暂不可用，可选择静音跟谱');
        this.errorTimer = setTimeout(() => this.onMessage(''), 3300);
        return;
      }
    }

    // Schedule past loop boundaries ahead of time. The same clock drives the
    // cursor, so a busy animation frame never changes the musical tempo.
    const anchor = clock() + prep * rate * grid.factor(from) + 0.035;
    const span = grid.at(hi) - grid.at(lo);
    let origin = from, at = anchor, next = 0, preload = 0;
    const pump = () => {
      const now = clock();
      while (at <= now + 0.20) {
        while (preload < notes.length) {
          const [t, d, , pitches] = notes[preload];
          if (at + (grid.at(t) - grid.at(origin)) * rate > now + 3) break;
          if (t + d > origin) pitches.forEach(p => this.load(sampleKey(p)));
          preload++;
        }
        while (next < notes.length) {
          const [t, d, h, pitches, dyn] = notes[next];
          const when = Math.max(now + 0.002, at + Math.max(0, grid.at(t) - grid.at(origin)) * rate);
          if (when > now + 0.2) return;
          next++;
          const length = at + (grid.at(Math.min(t + d, hi)) - grid.at(origin)) * rate - when - 0.018;
          if (length < 0.025) continue;
          const amp = (dynamics[dyn] || dynamics.mp) * (h ? 0.71 : 1);
          pitches.forEach((p, i) => this.note(run.bus, p, when, length,
            i === pitches.length - 1 ? amp : amp * 0.74));
        }
        if (!loop) return;
        at += (grid.at(hi) - grid.at(origin)) * rate;
        origin = lo;
        next = preload = 0;
      }
    };

    let label;
    const draw = () => {
      if (this.run !== run) return;
      const elapsed = (clock() - anchor) / rate;
      const n = Math.min(prep / beat, Math.ceil(-elapsed / grid.factor(from) / beat));
      const message = n > 0 ? '预备  ' + n : '';
      if (label !== message) this.onMessage(label = message);
      const wall = grid.at(from) + Math.max(0, elapsed);
      const pos = grid.tick(wall);
      if (!loop && pos >= total) {
        this.onFrame(total);
        if (this.run === run) this.stop(true);
        return;
      }
      this.onFrame(loop && wall >= grid.at(hi) ? grid.tick(grid.at(lo) + (wall - grid.at(hi)) % span) : pos, elapsed >= 0);
      if (this.run === run) run.frame = requestAnimationFrame(draw);
    };
    if (notes.length) {
      pump();
      run.timer = setInterval(pump, 45);
    }
    draw();
  }

  stop(letRing = false) {
    const run = this.run;
    this.run = null;
    clearTimeout(this.errorTimer);
    this.onMessage('');
    if (!run) return;
    clearInterval(run.timer);
    cancelAnimationFrame(run.frame);
    if (run.lock) run.lock.release().catch(() => {});
    if (run.bus) {
      if (!letRing) run.bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.009);
      setTimeout(() => run.bus.disconnect(), letRing ? 600 : 65);
    }
    this.onState(false);
  }
}
