export function hash(input) {
  let h = 2166136261
  for (const c of String(input)) {
    h ^= c.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
export function random(seed) {
  let state = typeof seed === 'number' ? seed : hash(seed)
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffled(items, next) {
  const array = items.slice()
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi))
export const ease = t => (t = clamp(t), t*t*(3-2*t))
export const mix = (a, b, t) => a + (b - a) * t
export const damp = (a,b,r,dt) => mix(a,b,1 - Math.exp(-r * dt))
