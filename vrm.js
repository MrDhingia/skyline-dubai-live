// Visitors' own VRM avatars. A VRM is a glTF character with a standard humanoid bone map, so the same
// CC0 idle, walk and dance can be carried onto any of them (retarget.js) through its normalized bones.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { motions } from './avatar.js'
import { bindVRM, applyMotion, bindRig, RIG_MIXAMO } from './retarget.js'

export const VRM_MAX = 25 * 1024 * 1024
let lib = null
const getLib = () => lib ??= import('@pixiv/three-vrm')

// parse a .vrm file (ArrayBuffer) into a VRM ready to animate; throws if it isn't one
export async function parseVRM(buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 20 || buf.byteLength > VRM_MAX) throw new Error('not a VRM file')
  if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'glTF') throw new Error('not a VRM file')
  const len=new DataView(buf).getUint32(12,true)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len)))
  const isVRM=!!(json.extensions?.VRM||json.extensions?.VRMC_vrm)
  for(const r of [...(json.buffers||[]),...(json.images||[])])
    if(r.uri&&!/^data:/i.test(r.uri))throw Error('External resource')
  const { VRMLoaderPlugin, VRMUtils } = await getLib()
  const manager = new THREE.LoadingManager()
  manager.setURLModifier(url => {
    if (!/^(blob:|data:)/i.test(url)) throw new Error('Use a self-contained VRM file')
    return url
  })
  const loader = new GLTFLoader(manager)
  if(isVRM)loader.register(p => new VRMLoaderPlugin(p))
  const gltf = await loader.parseAsync(buf, '')
  if(!isVRM)return inspectGLB(gltf)
  const vrm = gltf.userData.vrm
  if (!vrm?.humanoid?.getNormalizedBoneNode('hips')) throw new Error('not a VRM avatar')
  VRMUtils.removeUnnecessaryVertices(gltf.scene)
  VRMUtils.combineSkeletons?.(gltf.scene)
  VRMUtils.rotateVRM0(vrm)                                 // old VRM 0.x files face the other way
  vrm.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false })
  return vrm
}

// A texture-coloured fill light for imports only. Keep authored emission and outlines intact.
export const uploadFill = { value: .22 }
const litMaterials = new WeakSet()
export function lightUpload(scene) {
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    for (const mat of [mesh.material].flat()) {
      if (!mat || mat.isOutline || litMaterials.has(mat)) continue
      if (!mat.isMToonMaterial && !mat.isMeshStandardMaterial) continue
      litMaterials.add(mat)
      const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey
      mat.customProgramCacheKey = () => key.call(mat) + ':clubFill'
      mat.onBeforeCompile = function(shader, renderer) {
        compile.call(this, shader, renderer)
        shader.uniforms.clubFill = uploadFill
        const anchor = mat.isMToonMaterial ? /col\s*\+=\s*totalEmissiveRadiance\s*;/ : /#include <opaque_fragment>/
        const target = mat.isMToonMaterial ? 'col' : 'outgoingLight'
        shader.fragmentShader = 'uniform float clubFill;\n' + shader.fragmentShader.replace(anchor,
          target + ' += diffuseColor.rgb * clubFill;\n$&')
      }
      mat.needsUpdate = true
    }
  })
}

// put a parsed VRM into a visitor's body group (optionally scaled to a height); animateAvatar drives it
export function dressVRM(body, vrm, height = 0) {
  const u = body.userData
  if (u.model) { u.mixer?.stopAllAction(); body.remove(u.model) }
  if (u.vrm) disposeVRM(u.vrm)
  if(u.upload)disposeVRM(u.upload)
  Object.assign(u,{vrm:null,upload:null,customGLB:null,bones:null,orbit:null,vsave:null})
  lightUpload(vrm.scene)
  if(vrm.glb)return wearGLB(body,vrm,height||1.75)
  const model = new THREE.Group(); model.add(vrm.scene)   // VRMs face +Z; players.js turns the body to where its owner looks
  let baseY = 0
  if (height) {                                            // scale to a set height, feet on the floor
    vrm.scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(vrm.scene, true), sc = height / (box.max.y - box.min.y)
    model.scale.setScalar(sc); baseY = -box.min.y * sc
  }
  model.position.y = baseY
  body.add(model)
  const rig = bindVRM(vrm), M = motions(u), mixer = new THREE.AnimationMixer(vrm.scene), A = {}
  for (const k of ['idle', 'walk', 'dance', 'sit']) { A[k] = mixer.clipAction(applyMotion(rig, M[k])); A[k].play(); A[k].setEffectiveWeight(0) }
  A.idle.time = Math.random() * A.idle.getClip().duration; A.dance.time = Math.random() * A.dance.getClip().duration
  Object.assign(u, { mixer, A, model, baseY, vrm, w: { idle: 1, walk: 0, dance: 0 } })
  u.dancing ??= Math.random() < .3
}

export function disposeVRM(vrm) {
  getLib().then(({ VRMUtils }) => VRMUtils.deepDispose(vrm.scene)).catch(() => {})
}
const clipPatterns={
 idle:/idle|breath|stand(?!up)|restpose/i,
 walk:/walk|stroll/i,
 run:/run|sprint|jog/i,
 dance:/dance|dancing|hip[ _-]?hop|samba|rumba|salsa|groove|shuffle/i,
 sit:/sit|seated|chair/i
}
function inspectGLB(gltf){
 const scene=gltf.scene
 const remove=[]
 let meshes=0
 scene.traverse(o=>{
   if(o.isLight||o.isCamera)remove.push(o)
   if(o.isMesh){o.frustumCulled=false;meshes++}
 })
 remove.forEach(o=>o.removeFromParent())
 scene.updateMatrixWorld(true)
 const box=new THREE.Box3().setFromObject(scene,true)
 const size=box.getSize(new THREE.Vector3())
 if(!meshes||!Number.isFinite(size.length())||size.y<1e-6)throw Error('Empty GLB')
 const clips=gltf.animations.filter(c=>c.duration>0&&c.tracks.length)
 const named={}
 for(const [key,re] of Object.entries(clipPatterns)){
   const clip=clips.find(c=>re.test(c.name))
   if(clip)named[key]=clip
 }
 const rig=bindRig(scene,RIG_MIXAMO)
 const humanoid=!!(rig.hips&&rig.left&&rig.right&&rig.up)
 const labels=Object.keys(named)
 const summary='GLB · '+(labels.join(', ')|| (clips.length?'Playing '+clips[0].name:humanoid?'Club motions':'Static model'))
 return {scene,glb:true,named,clips,box,rig:humanoid?rig:null,summary}
}
function wearGLB(body,file,height){
 const u=body.userData,{scene,named,clips,box,rig}=file
 const scale=height/(box.max.y-box.min.y)
 const center=box.getCenter(new THREE.Vector3())
 const model=new THREE.Group()
 model.scale.setScalar(scale)
 model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale)
 const base=model.position.y
 model.add(scene)
 const mixer=new THREE.AnimationMixer(scene),actions={},M=motions(u)
 const fallback=clips.find(c=>!Object.values(named).includes(c))
 for(const key of Object.keys(clipPatterns)){
   const source=key==='run'?'walk':key
   let c=named[key]||(key==='run'?named.walk:key==='walk'?named.run:null)
   if(!c&&key==='idle')c=fallback
   if(!c&&rig)c=applyMotion(rig,M[source])
   if(!c)c=named.idle||fallback||new THREE.AnimationClip(key,1,[])
   const clip=c.clone()
   clip.userData=c.userData
   // Keep walking in place. The game controller owns horizontal movement.
   for(const track of clip.tracks){
     if(!track.name.endsWith('.position')||track.getValueSize()!==3)continue
     const node=scene.getObjectByName(track.name.slice(0,-9))
     if(!node||!(node===rig?.hips||node.parent===scene||/^(hips|root|pelvis)$/i.test(node.name)))continue
     for(let i=3;i<track.values.length;i+=3){
       track.values[i]=track.values[0];track.values[i+2]=track.values[2]
     }
   }
   actions[key]=mixer.clipAction(clip)
 }
 body.add(model)
 let current=null,sit=0
 Object.assign(u,{model,mixer,baseY:base,upload:file,A:actions,customGLB(dt,walk){
   const state=u.sitting?'sit':walk>.08?(u.running?'run':'walk'):u.dancing?'dance':'idle'
   const action=actions[state]
   if(current!==action){
     current?.fadeOut(.19)
     action.reset().fadeIn(.19).play()
     current=action;u.clipState=state
   }
   action.timeScale=state==='run'&&!named.run?1.55:1
   mixer.update(dt)
   sit+=((u.sitting?1:0)-sit)*(1-Math.exp(-dt*10))
   model.position.y=base
   if(rig&&sit>.001){
     const hip=body.worldToLocal(rig.hips.getWorldPosition(new THREE.Vector3()))
     model.position.y+=(.71-hip.y)*sit
   }
 }})
}

