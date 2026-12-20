// Every texture in the city is painted here on a <canvas> at load time:
// no image downloads, so the site stays tiny and loads fast.
import * as THREE from 'three'

let s = 12345
export const rand = () => {
  s = (s * 16807) % 2147483647
  return s / 2147483647
}
export const pick = arr => arr[Math.floor(rand() * arr.length)]

// A facade tile covers 8 bays x 8 floors: 24m wide, 28m tall (3m bays, 3.5m floors)
export const TILE_W = 24
export const TILE_H = 28

function cv(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = 8
  return t
}
function speckle(g, w, h, amount) {
  const img = g.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  g.putImageData(img, 0, 0)
}
const hex = c => '#' + c.getHexString()
function windowLight() {
  const k = rand()
  if (k < 0.55) return `hsl(${32 + rand() * 12}, 95%, ${55 + rand() * 18}%)` // warm
  if (k < 0.85) return `hsl(45, 40%, ${78 + rand() * 14}%)` // white
  return `hsl(${195 + rand() * 20}, 70%, ${68 + rand() * 15}%)` // cool office
}

// kind: 'curtain' | 'gold' | 'burj' | 'bands' | 'punched'
export function facade(kind, tint) {
  const S = 1024
  const rows = 8
  const cols = kind === 'burj' ? 16 : 8
  const cw = S / cols
  const rh = S / rows
  const [c, g] = cv(S)
  const [e, ge] = cv(S)
  const [r, gr] = cv(S)
  ge.fillStyle = '#000'
  ge.fillRect(0, 0, S, S)
  const base = new THREE.Color(tint)
  const litChance = kind === 'burj' ? 0.19 : 0.24

  if (kind === 'punched') {
    g.fillStyle = tint
    g.fillRect(0, 0, S, S)
    speckle(g, S, S, 16)
    gr.fillStyle = '#d6d6d6'
    gr.fillRect(0, 0, S, S)
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const wx = x * cw + cw * 0.24
        const wy = y * rh + rh * 0.18
        const ww = cw * 0.52
        const wh = rh * 0.56
        g.fillStyle = hex(base.clone().multiplyScalar(0.72))
        g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8)
        g.fillStyle = '#25303b'
        g.fillRect(wx, wy, ww, wh)
        g.fillStyle = 'rgba(255,255,255,0.10)'
        g.fillRect(wx, wy, ww, wh * 0.35)
        g.fillStyle = hex(base.clone().multiplyScalar(0.85))
        g.fillRect(wx - 4, wy + wh + 4, ww + 8, 5) // sill
        gr.fillStyle = '#2a2a2a'
        gr.fillRect(wx, wy, ww, wh)
        if (rand() < litChance) {
          ge.fillStyle = windowLight()
          ge.globalAlpha = 0.6 + rand() * 0.4
          ge.fillRect(wx + 2, wy + 2, ww - 4, wh - 4)
          ge.globalAlpha = 1
        }
      }
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const a=x*cw,b=y*rh
      g.fillStyle=tint;g.fillRect(a,b,cw,rh)
      g.fillStyle='#00000019';g.fillRect(a,b+rh*.91,cw,rh*.085)
      g.fillStyle='#fffcdf';g.fillRect(a,b+rh*.87,cw,rh*.04)
      g.save();g.translate(a,b)
      const arch=(w,top,c)=>{
       g.fillStyle=c;g.beginPath()
       g.moveTo(cw*.5-w,rh*.79);g.lineTo(cw*.5-w,rh*.45)
       g.quadraticCurveTo(cw*.5-w,rh*.26,cw*.5,top)
       g.quadraticCurveTo(cw*.5+w,rh*.26,cw*.5+w,rh*.45)
       g.lineTo(cw*.5+w,rh*.79);g.fill()
      }
      arch(cw*.34,rh*.09,'#f7ecd6')
      arch(cw*.30,rh*.14,'#78563c')
      arch(cw*.266,rh*.18,'#254552')
      g.fillStyle='#182c3b';g.fillRect(cw*.245,rh*.44,cw*.51,rh*.3)
      g.fillStyle='#ab8359';g.fillRect(cw*.49,rh*.24,3,rh*.53)
      g.fillRect(cw*.2,rh*.43,cw*.6,4)
      for(let k=0;k<9;k++)g.fillRect(cw*(.19+k*.075),rh*.62,3,rh*.16)
      g.fillRect(cw*.16,rh*.60,cw*.68,4);g.fillRect(cw*.16,rh*.76,cw*.68,6)
      g.restore()
      ge.fillStyle='#000';ge.fillRect(a,b,cw*.255,rh);ge.fillRect(a+cw*.745,b,cw*.255,rh)
      ge.fillRect(a,b,cw,rh*.37);ge.fillRect(a+cw*.48,b,5,rh)
    }
  } else if (kind === 'bands') {
    gr.fillStyle = '#1c1c1c'
    gr.fillRect(0, 0, S, S)
    const concrete = '#d9d3c7'
    for (let y = 0; y < rows; y++) {
      const top = y * rh
      const glassH = rh * 0.62
      const grd = g.createLinearGradient(0, top, 0, top + glassH)
      grd.addColorStop(0, hex(base.clone().offsetHSL(0, 0, 0.08)))
      grd.addColorStop(1, hex(base.clone().offsetHSL(0, 0, -0.06)))
      g.fillStyle = grd
      g.fillRect(0, top, S, glassH)
      g.fillStyle = concrete
      g.fillRect(0, top + glassH, S, rh - glassH)
      gr.fillStyle = '#bdbdbd'
      gr.fillRect(0, top + glassH, S, rh - glassH)
      for (let x = 0; x < cols; x++) {
        g.fillStyle = '#7d8790'
        g.fillRect(x * cw - 1, top, 2, glassH)
        if (rand() < litChance) {
          ge.fillStyle = windowLight()
          ge.globalAlpha = 0.6 + rand() * 0.4
          ge.fillRect(x * cw + 2, top + 3, cw - 4, glassH - 6)
          ge.globalAlpha = 1
        }
      }
    }
    speckle(g, S, S, 8)
  } else {
    // glass curtain wall: 'curtain', 'gold' (bronze glass), 'burj' (silver with vertical fins)
    gr.fillStyle = '#161616'
    gr.fillRect(0, 0, S, S)
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const col = base.clone().multiplyScalar(0.82 + rand() * 0.32)
        const grd = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh)
        grd.addColorStop(0, hex(col.clone().offsetHSL(0, 0, 0.07)))
        grd.addColorStop(1, hex(col.clone().offsetHSL(0, 0, -0.05)))
        g.fillStyle = grd
        g.fillRect(x * cw, y * rh, cw, rh)
        if (rand() < litChance) {
          ge.fillStyle = windowLight()
          ge.globalAlpha = 0.55 + rand() * 0.45
          ge.fillRect(x * cw + 3, y * rh + 5, cw - 6, rh - 16)
          ge.globalAlpha = 1
        }
      }
    // Interior silhouettes, curtains and suspended ceilings
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const l=x*cw,b=(y+1)*rh
      ge.fillStyle='rgba(8,10,14,.48)'
      ge.fillRect(l,b-rh,cw,rh*.16)
      ge.fillRect(l,b-rh,cw*(.06+rand()*.32),rh)
      ge.fillRect(l+cw*.49,b-rh,cw*.042,rh)
      if(rand()<.6)ge.fillRect(l+cw*.28,b-rh*.37,cw*.68,rh*.37)
      ge.fillStyle='rgba(0,0,0,.83)'
      ge.fillRect(l,b-rh*.2,cw,rh*.2)
    }
    // floor slabs
    g.fillStyle = hex(base.clone().multiplyScalar(0.5))
    for (let y = 0; y < rows; y++) g.fillRect(0, (y + 1) * rh - 9, S, 9)
    // mullions
    const mull = kind === 'gold' ? '#c8a35a' : kind === 'burj' ? '#dfe5ec' : '#97a2ad'
    g.fillStyle = mull
    gr.fillStyle = '#8a8a8a'
    const mw = kind === 'burj' ? 4 : 3
    for (let x = 0; x <= cols; x++) {
      g.fillRect(x * cw - mw / 2, 0, mw, S)
      gr.fillRect(x * cw - mw / 2, 0, mw, S)
    }
    for (let y = 0; y <= rows; y++) {
      g.fillRect(0, y * rh - 1.5, S, 3)
      gr.fillRect(0, y * rh - 1.5, S, 3)
    }
  }
  return { map: tex(c), emissiveMap: tex(e), roughnessMap: tex(r, false) }
}

export function roof() {
  const S = 256
  const [c, g] = cv(S)
  g.fillStyle = '#8d8f91'
  g.fillRect(0, 0, S, S)
  speckle(g, S, S, 26)
  g.strokeStyle = 'rgba(0,0,0,0.18)'
  for (let i = 0; i <= S; i += 64) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i, S)
    g.moveTo(0, i)
    g.lineTo(S, i)
    g.stroke()
  }
  return tex(c)
}

export function asphalt() {
  const S = 512
  const [c, g] = cv(S)
  g.fillStyle = '#34373b'
  g.fillRect(0, 0, S, S)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(0,0,0,${0.04 + rand() * 0.06})`
    g.beginPath()
    g.ellipse(rand() * S, rand() * S, 20 + rand() * 60, 10 + rand() * 30, rand() * 3, 0, Math.PI * 2)
    g.fill()
  }
  speckle(g, S, S, 34)
  return tex(c)
}

export function pavers() {
  const S = 512
  const [c, g] = cv(S)
  const n = 8
  const t = S / n
  g.fillStyle = '#b9a98c'
  g.fillRect(0, 0, S, S)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const l = 74 + rand() * 8
      g.fillStyle = `hsl(38, 30%, ${l}%)`
      const off = y % 2 ? t / 2 : 0
      g.fillRect(x * t + off + 2, y * t + 2, t - 4, t - 4)
      if (off) g.fillRect(off - t + x * t + 2, y * t + 2, t - 4, t - 4)
    }
  speckle(g, S, S, 14)
  return tex(c)
}

export function grass() {
  const S = 512
  const [c, g] = cv(S)
  g.fillStyle = '#4d8a35'
  g.fillRect(0, 0, S, S)
  for (let i = 0; i < 9000; i++) {
    const x = rand() * S
    const y = rand() * S
    g.strokeStyle = `hsl(${85 + rand() * 25}, ${40 + rand() * 25}%, ${25 + rand() * 25}%)`
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rand() - 0.5) * 4, y - 3 - rand() * 6)
    g.stroke()
  }
  return tex(c)
}

export function sand() {
  const S = 512
  const [c, g] = cv(S)
  g.fillStyle = '#ddbb86'
  g.fillRect(0, 0, S, S)
  // wind ripples (tileable: integer number of waves per tile)
  for (let y = 0; y < S; y += 2) {
    const v = Math.sin((y / S) * Math.PI * 2 * 24) * 0.5 + 0.5
    g.fillStyle = `rgba(150,105,55,${0.05 + v * 0.07})`
    g.fillRect(0, y, S, 2)
  }
  speckle(g, S, S, 22)
  return tex(c)
}

export function bark() {
  const W = 64
  const H = 256
  const [c, g] = cv(W, H)
  g.fillStyle = '#7a5a3a'
  g.fillRect(0, 0, W, H)
  for (let y = 0; y < H; y += 12) {
    g.fillStyle = 'rgba(40,25,10,0.45)'
    g.fillRect(0, y, W, 3)
    g.fillStyle = 'rgba(200,160,110,0.18)'
    g.fillRect(0, y + 4, W, 3)
  }
  speckle(g, W, H, 30)
  return tex(c)
}

// Palm frond, length along x (u), transparent background (use alphaTest)
export function frond() {
  const W = 512
  const H = 128
  const [c, g] = cv(W, H)
  g.clearRect(0, 0, W, H)
  g.lineCap = 'round'
  for (let i = 0; i < 46; i++) {
    const x = 20 + (i / 46) * (W - 40)
    const len = (H / 2 - 6) * (1 - Math.pow(i / 46, 1.6) * 0.75)
    for (const side of [-1, 1]) {
      g.strokeStyle = `hsl(${95 + rand() * 20}, ${45 + rand() * 20}%, ${24 + rand() * 14}%)`
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(x, H / 2)
      g.quadraticCurveTo(x + len * 0.5, H / 2 + side * len * 0.6, x + len * 0.9, H / 2 + side * len)
      g.stroke()
    }
  }
  g.strokeStyle = '#6e7a3a'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(0, H / 2)
  g.lineTo(W - 10, H / 2)
  g.stroke()
  const t = tex(c)
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}

// Tileable water normal map built from integer-frequency waves
export function waterNormals() {
  const S = 256
  const [c, g] = cv(S)
  const img = g.createImageData(S, S)
  const waves = []
  for (let i = 0; i < 10; i++) waves.push([Math.floor(rand() * 9) - 4 || 1, Math.floor(rand() * 9) - 4 || 2, rand() * 6.28, 0.3 + rand()])
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      let dx = 0
      let dy = 0
      for (const [kx, ky, ph, a] of waves) {
        const p = ((kx * x + ky * y) / S) * Math.PI * 2 + ph
        const d = Math.cos(p) * a
        dx += d * kx
        dy += d * ky
      }
      const n = new THREE.Vector3(-dx * 0.08, -dy * 0.08, 1).normalize()
      const i = (y * S + x) * 4
      img.data[i] = (n.x * 0.5 + 0.5) * 255
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  return tex(c, false)
}

// Soft round glow (light pools, halos, moon glow)
export function radial(inner = 'rgba(255,255,255,1)') {
  const S = 128
  const [c, g] = cv(S)
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
  grd.addColorStop(0, inner)
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, S, S)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Vertical fade used for fountain jets (bright at the base, fading at the top)
export function jetFade() {
  const [c, g] = cv(8, 128)
  const grd = g.createLinearGradient(0, 0, 0, 128)
  grd.addColorStop(0, 'rgba(255,255,255,0)')
  grd.addColorStop(0.25, 'rgba(255,255,255,0.7)')
  grd.addColorStop(1, 'rgba(255,255,255,1)')
  g.fillStyle = grd
  g.fillRect(0, 0, 8, 128)
  return new THREE.CanvasTexture(c)
}
