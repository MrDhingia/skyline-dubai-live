import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

import { lean } from './performance.js?v=34'
export function buildLounge(root,colliders,seats,stage){
  const tau=2*Math.PI, {cos,sin}=Math
  const finish=(color,metalness=.05,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness})
  const lit=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
  const chrome=finish(0x839ada,.82,.28), ink=finish(0x121735,.45,.21), velvet=finish(0xb3c5ea,.03,.76)
  const blue=lit(.02,.45,4), ice=lit(.19,1.24,3), rose=lit(3,.29,1.75), slate=finish(0x394474,.32,.42)
  const batches=new Map(), dummy=new T.Object3D()
  function put(geo,m,x,y,z,sx=1,sy=1,sz=1,a=0,lean=0){
    if(!batches.has(geo)) batches.set(geo,new Map())
    const group=batches.get(geo)
    if(!group.has(m)) group.set(m,[])
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz)
    dummy.rotation.set(0,-a,lean,'YXZ');dummy.updateMatrix()
    group.get(m).push(dummy.matrix.clone())
  }
  const drum=new T.CylinderGeometry(1,1,1,lean?36:80), small=new T.CylinderGeometry(1,1,1,12)
  const cyl=(x,z,r,h,y,m)=>put(r<.14?small:drum,m,x,y,z,r,h,r)
  const arcs=new Map()
  function arc(x,z,r,y,w,m,start=0,len=tau){
    const key=[r,w,len].join()
    if(!arcs.has(key)) arcs.set(key,new T.TorusGeometry(r,w,lean?5:8,Math.ceil((lean?48:96)*len/tau),len).rotateX(Math.PI/2))
    put(arcs.get(key),m,x,y,z,1,1,1,start)
  }
  function glow(x,y,z,color,power,d){
    const l=new T.PointLight(color,power,d);l.position.set(x,y,z);root.add(l)
  }
  function block(x,z,r){colliders.push([x-r,z-r,x+r,z+r])}
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'rgba(0,0,15,.94)');g.addColorStop(.57,'rgba(0,0,15,.64)');g.addColorStop(1,'rgba(0,0,15,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
  const plane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  function shadow(x,z,r,y=.025){put(plane,shade,x,y,z,r,1,r)}
  const X=-17,Z=0
  shadow(X,Z,4.8)
  block(X,Z,2.23)
  for(let a=0;a<tau;a+=.32)block(X+2.55*cos(a),Z+2.55*sin(a),.52)
  for(const [r,h,y,m] of [[3.25,.045,.04,chrome],[2.88,.98,.54,ink],[2.92,.66,.57,chrome],[3.09,.14,1.07,velvet],[3.14,.055,1.16,chrome],[1.02,2.47,2.38,slate],[.92,.14,3.65,chrome]])cyl(X,Z,r,h,y,m)
  for(const [r,y,w,m] of [[2.89,.14,.045,blue],[2.93,.24,.018,ice],[2.93,.6,.028,slate],[2.94,.9,.045,blue],[3.08,1.04,.021,ice],[1.02,3.51,.042,rose],[1,3.62,.025,rose]])arc(X,Z,r,y,w,m)
  const glass=[0x256387,0x401862,0x091632,0x108583,0xa14265].map(c=>finish(c,.35,.12))
  const bottle=new T.LatheGeometry([[0,0],[.048,0],[.052,.016],[.052,.21],[.022,.265],[.019,.35],[0,.35]].map(p=>new T.Vector2(...p)),12)
  for(let j=0;j<4;j++){
    const r=1.68-j*.15,y=1.27+j*.55
    cyl(X,Z,r,.075,y,chrome);arc(X,Z,r,y,.018,j===3?rose:ice)
    for(let i=0;i<40;i++){
      const a=tau*i/40,x=X+(r-.125)*cos(a),z=Z+(r-.125)*sin(a),h=.86+.28*sin(i*38+j)**2
      put(bottle,glass[(i*3+j)%5],x,y+.04,z,1,h,1)
      cyl(x,z,.053,.081,y+.04+.12*h,i%3?velvet:slate)
      cyl(x,z,.022,.036,y+.04+.35*h,chrome)
    }
  }
  // Open crescent supported at both ends, clear sky over the shelves.
  const len=3.64,start=-len/2
  for(const a of [start,start+len]){
    const x=X+3.45*cos(a),z=Z+3.45*sin(a)
    cyl(x,z,.18,4,2,chrome);block(x,z,.22)
    for(let i=0;i<5;i++)cyl(x,z,.19+.042*i,.09,3.47+i*.09,chrome)
  }
  const shape=new T.Shape()
  shape.absarc(0,0,3.94,start,start+len,false)
  shape.absarc(0,0,3.01,start+len,start,true);shape.closePath()
  put(new T.ExtrudeGeometry(shape,{depth:.61,bevelThickness:.045,bevelSize:.045,bevelSegments:4,curveSegments:64}).rotateX(Math.PI/2),slate,X,4.52,Z)
  for(const [r,y,w,m] of [[3.96,4.48,.045,chrome],[3.98,4.33,.045,blue],[3.99,4.14,.016,ice],[3.97,3.95,.04,blue],[3.77,3.86,.025,ice],[3.09,3.86,.022,blue]])arc(X,Z,r,y,w,m,start,len)
  for(let i=0;i<9;i++){
    const a=(i-4)*.345,x=X+3.68*cos(a),z=Z+3.68*sin(a)
    cyl(x,z,.29,.04,.055,chrome);cyl(x,z,.042,.74,.42,chrome)
    arc(x,z,.22,.31,.015,chrome);cyl(x,z,.29,.055,.775,chrome);cyl(x,z,.3,.092,.84,velvet)
    shadow(x,z,.58);block(x,z,.22)
  }
  glow(X+2.3,2.6,Z,0xff52b9,6,5);glow(X+3.5,2.64,Z-2,0x208aff,15,8)
  glow(X+3.65,.57,Z+.6,0x126aff,2,4)

  const rib=new RoundedBoxGeometry(.31,.74,.236,lean?1:3,.094)
  const cushion=new RoundedBoxGeometry(.99,.29,.52,lean?1:3,.12)
  const base=new RoundedBoxGeometry(.89,.22,.52,lean?1:2,.06)
  const leaf=new T.SphereGeometry(1,12,10)
  const green=finish(0x0c6066),jade=finish(0x198582)
  function planter(x,z){
    block(x,z,.39)
    for(let i=0;i<10;i++)cyl(x,z,.36+.062*sin(i*.36),.083,.09+i*.079,i%2?chrome:slate)
    for(let i=0;i<19;i++){
      const a=i*2.4,b=.23+i*.056,h=.65+.17*cos(i*3)
      put(leaf,i%3?green:jade,x+h*sin(b)*cos(a),.8+h*cos(b),z+h*sin(b)*sin(a),.043,h,.15,a,-b)
    }
  }
  function lounge(x,z){
    // Place the curved back opposite the booth so the open side faces the DJ.
    const dir=Math.atan2(z-stage.z,x-stage.x)
    shadow(x,z,4.4)
    cyl(x,z,3.37,.056,.034,slate)
    arc(x,z,3.37,.065,.029,chrome);arc(x,z,3.31,.066,.011,blue)
    for(const offset of [-.8,0,.8]){
      const a=dir+offset
      const sx=x+2.28*cos(a),sz=z+2.28*sin(a)
      seats.push({x:sx,z:sz,yaw:Math.atan2(sx-stage.x,sz-stage.z)})
    }
    const a0=dir-1.24
    for(let i=0;i<=32;i++){
      const a=a0+i*2.48/32
      put(rib,velvet,x+2.76*cos(a),.787,z+2.76*sin(a),1,1,1,a,-.14)
      if(i%2===0){
        const u=x+2.45*cos(a),v=z+2.45*sin(a)
        put(cushion,velvet,u,.46,v,1,1,1,a)
        put(base,ink,u,.24,v,1,1,1,a)
        block(u,v,.45);shadow(u,v,.78,.067)
      }
    }
    arc(x,z,2.07,.14,.032,blue,a0,2.48)
    arc(x,z,1.993,.33,.013,chrome,a0,2.48)
    cyl(x,z,.37,.05,.1,chrome);cyl(x,z,.085,.42,.32,chrome);cyl(x,z,.725,.061,.54,ink)
    arc(x,z,.72,.55,.012,chrome);block(x,z,.52);shadow(x,z,.94,.067)
    cyl(x,z,.11,.15,.651,rose);cyl(x,z,.13,.024,.74,chrome)
    for(const s of [-1,1]){
      const a=dir+s*2.15,u=x+1.61*cos(a),v=z+1.61*sin(a)
      cyl(u,v,.45,.28,.225,ink);cyl(u,v,.5,.19,.455,velvet)
      arc(u,v,.47,.45,.07,velvet);arc(u,v,.36,.136,.015,blue);block(u,v,.4);shadow(u,v,.81,.067)
    }
    planter(x+3.52*cos(dir),z+3.52*sin(dir))
  }
  lounge(4.45,14.5);lounge(-5,16);lounge(-15,11)
  lounge(-17,-8.7);lounge(-12,-15);lounge(11,-15)
  planter(14,12);planter(12.5,13.6)
  glow(2,1.55,12,0xe544ad,17,7);glow(5,1.9,16,0x367fff,17,7)
  glow(-16,2,-8,0x447aff,48,13);glow(-1,2,-14,0xc544dc,36,12)
  // Continuous recessed lines between the social spaces and central floor.
  for(let k=0;k<2;k++){
    const path=new T.CatmullRomCurve3([[9,21],[9,17],[8.32,14],[6.8,11.77],[1,10],[-6,11],[-11,7],[-10,-4],[-6,-10],[4,-11],[12,-10],[15,-8]].map(([x,z])=>new T.Vector3(x-k*.13,.028,z-k*.14)))
    put(new T.TubeGeometry(path,300,k?.014:.052,8,false),k?blue:chrome,0,0,0)
  }
  for(const [geo,group] of batches) for(const [mat,transforms] of group){
    const mesh=new T.InstancedMesh(geo,mat,transforms.length)
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    root.add(mesh)
  }
}



