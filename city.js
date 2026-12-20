import { lean } from './performance.js?v=34'
import { createSparkle } from './dubai/sparkle.js?v=25'
import * as THREE from 'three'
import { buildCity as downtown } from './dubai/city.js?v=37'
import { createSky } from './dubai/sky.js'
import { createTraffic } from './dubai/vehicles.js?v=37'
import { architecture,rig } from './dubai/rig.js?v=35'
import MAP from './dubai/map.js'

// Restore the map's metre scale around the club. Align the line from the host to the Burj with local -Z.
const host=MAP.buildings.find(b=>b.s===786 && b.h===65.9)
function center(i){
  const p=host.p.filter((_,j)=>j%2===i)
  return (Math.min(...p)+Math.max(...p))/2
}
const x=center(0),z=center(1),distance=Math.hypot(x,z)/MAP.scale
export const TOWER={height:host.h/MAP.scale+1.4}
export const ATM={uTime:{value:0}}

function towerLights(scene,city){
const U={uNight:{value:1},uTime:{value:0}}
let sparkle,crown=[],burjMat
city.ready.then(tower=>{
  tower.updateWorldMatrix(true,false)
  sparkle=createSparkle(tower,lean?4500:14000,U)
  scene.parent.add(sparkle.points)
  burjMat = new THREE.MeshPhysicalMaterial({
    color: 0xa9bdd4, metalness: 0.8, roughness: 0.1, flatShading: true,
    clearcoat: 1, clearcoatRoughness: 0.02,
    iridescence: 0.85, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 820,
    envMapIntensity: 1.35, emissive: 0xdde6ff, emissiveIntensity: .22,
  })
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(225,235,255,.55)'); r.addColorStop(1, 'rgba(180,200,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
  crown = [[720, 80, 0.35], [795, 46, 0.7]].map(([y, size, k]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xe6eeff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
    sp.position.set(0, y*MAP.scale, 0); sp.scale.set(size*MAP.scale, size*2.2*MAP.scale, 1); sp.userData.k = k; scene.add(sp); return sp
  })

 tower.material=burjMat
})
return (count,beat)=>{
  U.uTime.value=count*.5
  if(burjMat)burjMat.emissiveIntensity=.20+.075*beat
  sparkle?.update()
  crown.forEach(sp=>sp.material.opacity=sp.userData.k*(.75+.25*beat))
}
}

export function buildCity(scene,renderer){
  const map=new THREE.Group()
  map.name='Downtown Dubai'
  map.scale.setScalar(1/MAP.scale)
  map.rotation.y=-Math.atan2(x,z)
  map.position.z=-distance
  scene.add(map)
  const sky=createSky(scene,renderer)
  sky.setNight(1,0)
  scene.fog.density=.00037
  const city=downtown(map,{x,z}),traffic=createTraffic(map,city)
  const lasers=rig(map,city),district=architecture(map),phase=towerLights(map,city)
  district(1)
  city.water.material.uniforms.sunDirection.value.copy(sky.sunDir)
  city.water.material.uniforms.sunColor.value.setScalar(.25)
  // A stepped structural cap seats the terrace on the existing roof.
  for(const [side,h,y,c] of [[44,1.1,-.57,0x101930],[43,.12,-1.15,0x4287ff],[42,.4,-1.41,0x14213a]]){
    const slab=new THREE.Mesh(new THREE.BoxGeometry(side,h,side),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:h<.2?2:.09}))
    slab.position.y=TOWER.height+y;scene.add(slab)
  }
  // Avoid a second full downtown render on every frame for the lake's reflection.
  const reflect=city.water.onBeforeRender
  let pass=0
  city.water.onBeforeRender=function(...args){
    if(pass++%(lean?30:8)===0)reflect.apply(this,args)
  }
  const eye=new THREE.Vector3(),view=new THREE.Frustum(),clip=new THREE.Matrix4()
  let t=5, trafficDt=0
  return {ready:city.ready,map,distance,update(camera,dt,beat,count){
    t+=dt
    map.updateWorldMatrix(true,false)
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(map.matrixWorld)
    view.setFromProjectionMatrix(clip)
    city.update(dt,t,1,count,beat,view)
    // Only background traffic is rate limited. Music cues still run every frame.
    trafficDt+=dt
    if(lean || trafficDt>=1/30-0.0005){
      traffic.update(trafficDt,t,1,map.worldToLocal(eye.copy(camera.position)),view)
      trafficDt=0
    }
    lasers(true,count,beat)
    phase(count,beat)
  }}
}
