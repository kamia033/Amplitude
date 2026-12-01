<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { getAnalyser, playing } from '../lib/player';

  export let mode: 'retro' | 'eq';

  const W = 1280;
  const H = 720;
  const N = 64;

  let canvas: HTMLCanvasElement;

  onMount(() => {
    const g = canvas.getContext('2d')!;
    let freq = new Uint8Array(512);
    let wave = new Uint8Array(1024).fill(128);
    const bars = new Float32Array(N);
    const peaks = new Float32Array(N);
    let rings: { r: number; a: number }[] = [];
    let raf = 0;
    let last = 0;
    let prevMode: string | null = null;
    let level = 0;
    let avgBass = 0;
    let bass = 0;
    let pulse = 0;
    let lastBeat = 0;
    let hueShift = 0;

    // Syntetiske data når lyden ikke kan analyseres (ingen CORS).
    function simulate(ts: number) {
      const target = get(playing) ? 1 : 0;
      level += (target - level) * 0.06;
      const kick = Math.pow(Math.max(0, Math.sin(ts * 0.0125)), 6);
      for (let i = 0; i < freq.length; i++) {
        const env = 1 / (1 + i * 0.045);
        const v = 0.45 + 0.55 * Math.sin(ts * 0.002 * (1 + (i % 7) * 0.4) + i * 1.7);
        const k = i < 8 ? kick * 0.9 : 0;
        freq[i] = Math.min(255, (210 * env * v + 255 * k) * level);
      }
      for (let i = 0; i < wave.length; i++) {
        wave[i] = 128 + level * (42 * Math.sin(i * 0.04 + ts * 0.006) + 26 * Math.sin(i * 0.13 - ts * 0.004));
      }
    }

    function read(ts: number) {
      const an = getAnalyser();
      if (an) {
        if (freq.length !== an.frequencyBinCount) {
          freq = new Uint8Array(an.frequencyBinCount);
          wave = new Uint8Array(an.fftSize);
        }
        an.getByteFrequencyData(freq);
        an.getByteTimeDomainData(wave);
      } else simulate(ts);
      let b = 0;
      for (let i = 1; i < 7; i++) b += freq[i];
      bass = b / 6 / 255;
    }

    function detectBeat(ts: number): boolean {
      avgBass += (bass - avgBass) * 0.04;
      if (bass > avgBass * 1.22 + 0.06 && ts - lastBeat > 260) {
        lastBeat = ts;
        pulse = 1;
        hueShift += 35;
        return true;
      }
      return false;
    }

    function drawEq(ts: number, dt: number) {
      g.clearRect(0, 0, W, H);
      const use = Math.floor(freq.length * 0.7);
      const base = H * 0.62;
      const maxH = H * 0.52;
      const span = W * 0.84;
      const step = span / N;
      const lw = step * 0.64;
      const x0 = (W - span) / 2 + step / 2;
      const hue0 = 185 + Math.sin(ts / 7000) * 45;

      const glow = g.createRadialGradient(W / 2, base, 0, W / 2, base, W * 0.55);
      glow.addColorStop(0, `hsla(${hue0 + 60},90%,55%,${0.16 + bass * 0.34})`);
      glow.addColorStop(1, 'hsla(0,0%,0%,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);

      const att = 1 - Math.exp(-dt / 30);
      const dec = 1 - Math.exp(-dt / 150);
      g.lineCap = 'round';
      g.lineWidth = lw;
      for (let i = 0; i < N; i++) {
        const a = Math.floor(Math.pow(i / N, 2) * use) + 1;
        const b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / N, 2) * use) + 1);
        let m = 0;
        for (let k = a; k < b; k++) if (freq[k] > m) m = freq[k];
        // Høyere bånd er svakere i musikk; løft dem litt.
        const v = Math.min(1, Math.pow(m / 255, 1.25) * (1 + (i / N) * 0.45));
        bars[i] += (v - bars[i]) * (v > bars[i] ? att : dec);
        peaks[i] = Math.max(bars[i], peaks[i] - dt * 0.00035);

        const x = x0 + i * step;
        const h = Math.max(lw, bars[i] * maxH);
        const hue = (hue0 + (i / N) * 110) % 360;
        const grad = g.createLinearGradient(0, base, 0, base - h);
        grad.addColorStop(0, `hsl(${hue},85%,48%)`);
        grad.addColorStop(1, `hsl(${hue + 25},95%,72%)`);
        g.strokeStyle = grad;
        g.globalAlpha = 1;
        g.beginPath();
        g.moveTo(x, base - lw / 2);
        g.lineTo(x, base - h + lw / 2);
        g.stroke();

        g.globalAlpha = 0.2;
        g.strokeStyle = `hsl(${hue},85%,55%)`;
        g.beginPath();
        g.moveTo(x, base + lw / 2 + 8);
        g.lineTo(x, base + lw / 2 + 8 + h * 0.4);
        g.stroke();

        g.globalAlpha = 0.95;
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x, base - peaks[i] * maxH - lw * 0.9, lw * 0.28, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    // Milkdrop-aktig tilbakekobling: forrige bilde zoomes og roteres svakt.
    function drawRetro(ts: number, dt: number) {
      const beat = detectBeat(ts);
      pulse *= Math.exp(-dt / 220);
      const cx = W / 2;
      const cy = H / 2;

      g.globalCompositeOperation = 'source-over';
      g.save();
      g.globalAlpha = 0.94;
      g.translate(cx, cy);
      g.rotate(0.0025 * Math.sin(ts / 2500) + 0.0015);
      const z = 1.012 + pulse * 0.022;
      g.scale(z, z);
      g.translate(-cx, -cy);
      g.drawImage(canvas, 0, 0);
      g.restore();
      g.fillStyle = 'rgba(0,0,8,0.05)';
      g.fillRect(0, 0, W, H);

      g.globalCompositeOperation = 'lighter';
      const hue = (ts / 45 + hueShift) % 360;
      const R = 110 + bass * 90 + pulse * 30;

      const core = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.1);
      core.addColorStop(0, `hsla(${hue},100%,60%,${0.12 + pulse * 0.25})`);
      core.addColorStop(1, `hsla(${hue},100%,50%,0)`);
      g.fillStyle = core;
      g.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);

      if (beat) rings.push({ r: R, a: 0.9 });
      rings = rings.filter((r) => r.a > 0.02);
      g.lineWidth = 5;
      for (const r of rings) {
        r.r += dt * 0.45;
        r.a -= dt * 0.0013;
        g.strokeStyle = `hsla(${(hue + 180) % 360},100%,65%,${Math.max(0, r.a)})`;
        g.beginPath();
        g.arc(cx, cy, r.r, 0, Math.PI * 2);
        g.stroke();
      }

      const SP = 120;
      const rot = ts / 5000;
      g.lineCap = 'round';
      g.lineWidth = 5;
      for (let i = 0; i < SP; i++) {
        const j = i < SP / 2 ? i : SP - 1 - i;
        const v = freq[2 + j * 2] / 255;
        const len = 6 + v * v * 230;
        const a = rot + (i / SP) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        g.strokeStyle = `hsla(${(hue + i * 3) % 360},100%,${55 + v * 20}%,0.95)`;
        g.beginPath();
        g.moveTo(cx + c * R, cy + s * R);
        g.lineTo(cx + c * (R + len), cy + s * (R + len));
        g.stroke();
      }

      for (let k = 0; k < 3; k++) {
        g.strokeStyle = `hsla(${(hue + k * 120) % 360},100%,62%,0.75)`;
        g.lineWidth = 3.5 - k;
        g.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const idx = Math.floor((x / W) * (wave.length - 1));
          const y = cy + ((wave[idx] - 128) / 128) * H * (0.3 + k * 0.07);
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }

    function frame(ts: number) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(64, ts - last || 16);
      last = ts;
      if (mode !== prevMode) {
        prevMode = mode;
        rings = [];
        if (mode === 'retro') {
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = 1;
          g.fillStyle = '#000';
          g.fillRect(0, 0, W, H);
        } else g.clearRect(0, 0, W, H);
      }
      read(ts);
      if (mode === 'eq') drawEq(ts, dt);
      else drawRetro(ts, dt);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });
</script>

<canvas bind:this={canvas} width={W} height={H} class:retro={mode === 'retro'}></canvas>

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  canvas.retro {
    background: #000;
  }
</style>
