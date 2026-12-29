// Sounds are synthesised in the browser (no files). Off unless the user turns them on.
let ctx: AudioContext | null = null
export const soundOn = () => { try { return localStorage.getItem('pa.sound') === '1' } catch { return false } }
export const setSound = (v: boolean) => { try { localStorage.setItem('pa.sound', v ? '1' : '0') } catch { /* private mode */ } }
export function click(freq = 180, ms = 45) {
  if (!soundOn()) return
  ctx ??= new AudioContext()
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'square'; o.frequency.value = freq; g.gain.value = 0.04
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000)
}
export const pad = (n: number) => String(n).padStart(2, '0')
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}` }
export const day = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}` }
export const stamp = (iso: string) => { const d = new Date(iso); return `${day(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}` }
