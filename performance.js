// Include tablets with an attached mouse, even in desktop browsing mode.
export const lean = matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent)) ||
  new URLSearchParams(location.search).get('performance') === '1'

export function renderScale(width, height, dpr, level) {
  if (!lean) return Math.min(dpr, 1.4)
  const limit = Math.sqrt(600000 / Math.max(1, width * height))
  return Math.min(dpr, 1, limit) * [1, .85, .72][level]
}

// Ignore loading stalls. Downshift quickly, recover only after sustained headroom.
export function adaptiveScale(change) {
  let level = 0, elapsed = 0, samples = 0, fast = 0
  return dt => {
    if (dt <= 0 || dt > .5) return
    elapsed += dt
    samples++
    if (elapsed < 2) return
    const fps = samples / elapsed
    samples = elapsed = 0
    fast = fps > 48 ? fast + 1 : 0
    if (fps < 28 && level < 2) change(++level)
    else if (fast >= 4 && level > 0) { fast = 0; change(--level) }
  }
}
