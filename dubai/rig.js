import * as T from 'three'
import {records,hosts} from './district.js'
export function architecture(scene){
 const data=new Float32Array(Uint8Array.from(atob(records),c=>c.charCodeAt(0)).buffer)
 const obj=new T.Object3D(),color=new T.Color(),tiles=new Map()
 for(let i=0;i<data.length;i+=9){
 // The club replaces the host tower's ornamental crown.
 if(Math.abs(data[i]-192)<9 && Math.abs(data[i+2]-193.1)<10 && data[i+1]+data[i+4]*.5>66)continue
 const key=[Math.floor(data[i]/100),Math.floor(data[i+2]/100),!!data[i+8]].join()
 if(!tiles.has(key))tiles.set(key,[])
 tiles.get(key).push(i)
 }
 const metal=new T.MeshStandardMaterial({metalness:.38,roughness:.42})
 const light=new T.MeshBasicMaterial()
 const cube=new T.BoxGeometry()
 for(const list of tiles.values()){
 const batch=new T.InstancedMesh(cube,data[list[0]+8]?light:metal,list.length)
 list.forEach((i,j)=>{
 obj.position.fromArray(data,i);obj.scale.fromArray(data,i+3);obj.rotation.y=data[i+6]
 obj.updateMatrix();batch.setMatrixAt(j,obj.matrix)
 batch.setColorAt(j,color.setHex(data[i+7]).multiplyScalar(data[i+8]||1))
 })
 batch.receiveShadow=true;scene.add(batch)
 }
 return k=>light.color.setScalar(.43+k*1.3)
}
export function rig(scene,city){
 // Across and toward the viewing terrace, expressed in the map's own axes.
 const lines=[],P=new T.Vector3(),B=new T.Vector3(192,0,193.1).normalize(),A=new T.Vector3(B.z,0,-B.x)
 // Mini Dubai's two banks per side, in map units.
 for(const side of [-1,1]){
   for(const [size,base,range,soft] of [[35,12,207,false],[125,7,233,true]]){
     for(let j=0;j<size;j++){
       const u=j/(size-1)
       lines.push({p:new T.Vector3(0,base+range*u,0),side,u,j,soft,host:-1})
     }
   }
 }
 // Resolve the two sets independently in map-local space. Never apply tower offsets to roof emitters.
 const tower=lines.slice()
 let fitted=false
 city.ready.then(mesh=>{
   const pos=mesh.geometry.attributes.position
   // Intersect the horizontal plane at each emitter height with the actual triangle edges.
   const a=new T.Vector3(),b=new T.Vector3()
   // Bucket by height so each triangle edge is visited only once.
     const bins=Array.from({length:261},()=>[])
     for(const line of tower){
       line.best=-Infinity
       bins[Math.floor(line.p.y)].push(line)
     }
     const idx=mesh.geometry.index
     for(let i=0;i<(idx?idx.count:pos.count);i+=3){
       for(let j=0;j<3;j++){
         const v=i+j,w=i+(j+1)%3
         a.fromBufferAttribute(pos,idx?idx.getX(v):v)
         b.fromBufferAttribute(pos,idx?idx.getX(w):w)
         if(a.y>b.y){P.copy(a);a.copy(b);b.copy(P)}
         for(let h=Math.max(0,Math.floor(a.y));h<=Math.min(260,b.y);h++){
           for(const line of bins[h]){
             const y=line.p.y
             if(y<a.y||y>=b.y)continue
             P.copy(a).lerp(b,(y-a.y)/(b.y-a.y))
             const score=line.side*P.dot(A)+.33*P.dot(B)
             if(score>line.best){line.best=score;line.p.copy(P);line.p.y=y;line.active=true}
           }
         }
       }
     }
     // These mounts are fixed once the tower geometry has loaded.
     lines.forEach(({p},i)=>starts.setXYZ(i,p.x,p.y,p.z))
     starts.needsUpdate=true
     fitted=true
 })
 const tri=new T.Triangle(),nearest=new T.Vector3()
 hosts.forEach(([x,y,z,id],h)=>{
   // Each fan shares the two measured mounting points on this roof.
   const mounts=[]
   for(const side of [-1,1]){
     const desired=new T.Vector3(x+side*.72,y,z)
     let best=Infinity,point=null
     for(const g of city.roofs){
       const pos=g.attributes.position,idx=g.index
       for(let i=0;i<(idx?idx.count:pos.count);i+=3){
         const v=idx?idx.getX(i):i
         if(Math.abs(pos.getY(v)-y)>.65 || Math.abs(pos.getX(v)-x)>16 || Math.abs(pos.getZ(v)-z)>16)continue
         tri.setFromAttributeAndIndices(pos,v,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2)
         tri.closestPointToPoint(desired,nearest)
         const distance=nearest.distanceToSquared(desired)
         if(distance<best && distance<9){
           best=distance
           point=nearest.clone().lerp(tri.getMidpoint(P),.035)
         }
       }
     }
     if(!point){console.warn('No roof surface for laser',id);return}
     mounts.push(point)
   }
   mounts.forEach((p,j)=>{
     for(let n=j;n<14;n+=2)lines.push({p,side:j?1:-1,u:n/13,soft:n>=2,host:h})
   })
 })
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
 geo.setIndex([0,1,2,2,1,3])
 const attr=n=>new T.InstancedBufferAttribute(new Float32Array(lines.length*n),n)
 const roof=attr(1)
 lines.forEach(({host},i)=>roof.setX(i,host>=0?1:0))
 geo.setAttribute("roof",roof)
 const starts=attr(3),ends=attr(3),style=attr(2)
 geo.setAttribute('origin',starts);geo.setAttribute('dest',ends);geo.setAttribute('style',style);geo.instanceCount=lines.length
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 attribute float roof;varying float rooftop;
 attribute vec3 origin,dest;attribute vec2 style;
 varying vec2 uvRay;varying vec2 power;
 void main(){
 vec3 a=(modelViewMatrix*vec4(origin,1.)).xyz,b=(modelViewMatrix*vec4(dest,1.)).xyz;
 vec3 p=mix(a,b,position.y);
 vec3 right=normalize(cross(b-a,a));
 p+=right*position.x*mix(1.38+.21*roof,style.x,position.y);
 gl_Position=projectionMatrix*vec4(p,1.);
 rooftop=roof;uvRay=position.xy;power=style;
 }`,
 fragmentShader:`
 varying float rooftop;varying vec2 uvRay,power;
 void main(){
 float x=abs(uvRay.x),y=uvRay.y;
 float core=exp(-x*x/(.016+.055*min(1.,fwidth(uvRay.x))));
 float halo=exp(-4.8*x*x);
 vec3 col=vec3(.3,.64,1.85)*core+vec3(.015,.16,.95)*halo;
 if(rooftop>.5){
   float source=exp(-y*21.);
   col=vec3(.48,1.25,1.9)*core+vec3(.025,.32,.95)*halo;
   col+=source*(vec3(.28,.82,1.4)*halo+vec3(.8,1.,1.)*core);
 }else{
   // Concentrate the strongest light near the tower, keeping the outer sky dark.
   float base=exp(-y*6.);
   col=vec3(.55,.98,2.15)*core+vec3(.035,.22,1.05)*halo;
   col+=base*(vec3(.65,.87,1.15)*core+vec3(.075,.25,.68)*halo);
 }
 gl_FragColor=vec4(col,power.y*(1.-smoothstep(.12,1.,y)));
 }`})
 const mesh=new T.Mesh(geo,mat);mesh.name="Dubai lasers";mesh.renderOrder=10;mesh.frustumCulled=false;scene.add(mesh)
 return(on,count,beat=0)=>{
 mesh.visible=on&&fitted;if(!mesh.visible)return
 // Two beats per reference second. Rotate the Burj fans to face the terrace.
 const t=count*.5, heading=Math.atan2(B.x,B.z)
 lines.forEach(({p,side,u,j,soft,host,active},i)=>{
   let az,el,power,length
   if(host>=0){
     az=Math.atan2(-p.x,-p.z)+side*.46+.32*Math.sin(t*.31+host)
     el=soft?1.04+u*.49:.68+.25*Math.sin(.46*t+host)
     power=soft ? .105 : .68
     length=soft?180:290
   }else if(!active){
     ends.setXYZ(i,p.x,p.y,p.z);style.setXY(i,0,0);return
   }else if(!soft){
     const top=T.MathUtils.smoothstep(u,.43,.75)
     az=heading+side*(1.57+.26*Math.sin(j*2.4+t*.32))
     el=.055+.16*Math.sin(t*.48)*(1-top)+top*.61+(j%2?1:-1)*(.17+.08*Math.sin(t*.6+j*.1))+.16*u
     power=1.26+.28*Math.sin(t*1.8+u*6)
     length=410
   }else{
     az=heading+side*1.57+1.25*Math.sin(j*1.47+t*.08)
     el=.53+u*.89+.14*Math.cos(j+t*.3)
     power=.006+.076*Math.max(0,Math.cos(j*.49-t*.7))**12
     length=245
   }
   const span=length*Math.cos(el)
   ends.setXYZ(i,p.x+span*Math.sin(az),p.y+length*Math.sin(el),p.z+span*Math.cos(az))
   style.setXY(i,host>=0 ? (soft?6:3.8) : (soft?8:3.25),power*(.9+.32*beat))
 })
 ends.needsUpdate=style.needsUpdate=true
 }
}
