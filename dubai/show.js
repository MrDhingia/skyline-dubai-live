import * as T from 'three'
export function fountain(root,inside,waterY){
 const jets=[],v=new T.Vector3(),axis=new T.Vector3(0,1,0),obj=new T.Object3D()
 // Register the lake shoreline against the Esri overhead reference
 function add(x,z,id,a,core=false){
 x=(x-407)*.697;z=(z-284)*.697
 if(!inside(x,z))throw Error('Fountain outside water '+x+' '+z)
 jets.push({position:new T.Vector3(x,.19,z),id,a,core})
 }
 const rings=[[429,399,8.4],[462,386.8,10.5],[497,355,6],[521,351.5,8.5],[543,359,6.2]]
 rings.forEach(([x,z,r],i)=>{
 const n=Math.round(r*3.4)
 for(let j=0;j<n;j++){
 const a=j/n*Math.PI*2
 add(x+r*Math.cos(a),z+r*Math.sin(a),i,a)
 }
 for(let j=0;j<7;j++)add(x+1.5*Math.cos(j*.898),z+1.5*Math.sin(j*.898),i,j*.898,true)
 })
 function arc(coords,id,n){
 const curve=new T.CubicBezierCurve(...coords.map(p=>new T.Vector2(...p)))
 curve.getSpacedPoints(n).forEach((p,i)=>add(p.x,p.y,id,i/n*6.28))
 }
 arc([[435,422],[433,381],[472,345],[543,363]],5,81)
 arc([[498,355],[496,319],[526,327],[543,359]],6,39)
 const geo=new T.CylinderGeometry(.14,.115,1,7,8,true)
 geo.translate(0,.5,0)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:{value:0},dark:{value:0}},vertexShader:`
 varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float clock,dark;
 void main(){
 float f=fract(sin(dot(floor(vec2(st.x*10.,st.y*66.-clock*40.)),vec2(127.1,311.7)))*43758.5453);
 float alpha=(.52+.45*f)*(1.-smoothstep(.56,1.,st.y));
 vec3 c=mix(vec3(.59,.88,1.),vec3(.72,1.06,1.34),dark)+f*.27;
 gl_FragColor=vec4(c,alpha);
 }`})
 const streams=new T.InstancedMesh(geo,mat,jets.length)
 const feet=new T.InstancedMesh(new T.CylinderGeometry(.38,.38,.08,10),new T.MeshBasicMaterial({color:0xb5f7ff}),jets.length)
 for(const m of [streams,feet]){m.frustumCulled=false;m.renderOrder=7;root.add(m)}
 jets.forEach((j,i)=>feet.setMatrixAt(i,new T.Matrix4().makeTranslation(...j.position.toArray())))
 const spray=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(jets.length*12*3),3)
 spray.setAttribute('position',pts)
 const mist=new T.Points(spray,new T.PointsMaterial({size:.16,color:0xe7faff,transparent:true,opacity:.72,depthWrite:false}))
 mist.frustumCulled=false;mist.renderOrder=8;root.add(mist)
 // Cover the highest beat, spray spread and reflected jets in map coordinates.
 const bounds=new T.Box3().setFromPoints(jets.map(j=>j.position))
 bounds.expandByVector(new T.Vector3(7,0,7))
 bounds.max.y=54
 bounds.min.y=2*waterY-bounds.max.y
 function update(count,k,beat,view){
 const visible=view.intersectsBox(bounds)
 streams.visible=feet.visible=mist.visible=visible
 if(!visible)return
 const t=count*.5,bar=count*Math.PI/2
 mat.uniforms.clock.value=t;mat.uniforms.dark.value=k
 feet.material.color.setRGB(.32+.55*k+.42*beat,.85+.3*k,1.1+.31*k)
 jets.forEach(({position:p,id,a,core},i)=>{
 const wave=.5+.5*Math.sin(bar-id*1.14+a*(id<5?2:1))
 const pulse=.5+.5*Math.sin(bar*.5-id*.91+Math.PI/2)
 const h=(1+.13*beat)*(core?6+Math.pow(pulse,3)*(id===1?39:24):1.25+wave*(id<5?8:4.5))
 const lean=h*(core?.031:.20+.13*Math.sin(bar+id))
 v.set(Math.cos(a)*lean,h,Math.sin(a)*lean)
 obj.position.copy(p);obj.quaternion.setFromUnitVectors(axis,obj.up.copy(v).normalize())
 obj.scale.set(core?1.6:1,v.length(),core?1.6:1);obj.updateMatrix();streams.setMatrixAt(i,obj.matrix)
 for(let j=0;j<12;j++){
 const q=(j/12+t*.78+i*.13)%1,b=j*2.4+i
 const spread=.08+q*(core?.85:.52)
 pts.setXYZ(i*12+j,p.x+v.x*(.86+q*.5)+Math.cos(b)*spread,.19+h*(.95-.85*(q-.27)**2),p.z+v.z*(.86+q*.5)+Math.sin(b)*spread)
 }
 })
 streams.instanceMatrix.needsUpdate=true;pts.needsUpdate=true
 }
 return {jets,update}
}
