import * as T from 'three'
export const time={value:0},kick={value:0}
const noiseData=new Uint8Array(64**3)
let randomSeed=173
for(let i=0;i<noiseData.length;i++){
 randomSeed=(Math.imul(1664525,randomSeed)+1013904223)>>>0
 noiseData[i]=randomSeed>>>24
}
const cloudMap=new T.Data3DTexture(noiseData,64,64,64)
cloudMap.format=T.RedFormat
cloudMap.wrapS=cloudMap.wrapT=cloudMap.wrapR=T.RepeatWrapping
cloudMap.minFilter=cloudMap.magFilter=T.LinearFilter
cloudMap.needsUpdate=true
const cosmos=`
uniform highp sampler3D clouds;
uniform float clockTime;
float dust(vec3 p){
 float n=0.,amp=.5;
 for(int i=0;i<5;i++){
  n+=amp*texture(clouds,p/64.).r;
  p=p.yzx*2.17+vec3(7.2,11.,3.);
  amp*=.52;
 }
 return n;
}
float glints(vec2 p,float chance,float scale){
 vec2 cell=floor(p);
 vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 vec3 rnd=fract((h.xxy+h.yzz)*h.zyx);
 vec2 a=abs(fract(p)-.2-.6*rnd.xy);
 float d=length(a);
 float aa=clamp(length(fwidth(p))*.32,.001,.31);
 float blink=.73+.27*sin(clockTime*1.8+rnd.x*71.);
 float size=.027*scale;
 float star=1.-smoothstep(max(0.,size-aa),size+aa,d);
 float rays=exp(-min(a.x,a.y)*95.-d*13.)*scale;
 return step(chance,rnd.z)*blink*(star*min(1.,size/aa)+rays+.25*exp(-d*19.));
}
vec3 vortex(vec2 p, vec3 hue, vec3 core,float phase){
 float r=length(p);
 float a=atan(p.y,p.x+.0001)+phase+.09*clockTime;
 float swirl=a*2.+6.3*log(r+.19);
 float n=dust(vec3(p*6.,phase+2.));
 float spiral=pow(.5+.5*cos(swirl+3.5*n),3.);
 float glow=exp(-r*r*2.);
 float flecks=texture(clouds,vec3(p*1.9,.17)).r;
 return (hue*(.13+spiral*(.39+2.1*n)+.63*n*n)*glow*(.55+.82*flecks)
 +core*(exp(-r*6.)*1.48+exp(-r*r*105.)*1.4)
 +glints(p*12.,.64,1.)*glow*vec3(.94,.81,1.));
}
`
export function stardust(pink){
 const shell=new T.MeshStandardMaterial({color:0x101629,metalness:0,roughness:1})
 shell.customProgramCacheKey=()=>pink?'IrisSky':'IonSky'
 shell.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{clockTime:time,pulse:kick,clouds:{value:cloudMap}})
  s.vertexShader='varying vec3 rest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
  s.fragmentShader=cosmos+'varying vec3 rest; uniform float pulse;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 V=normalize(vViewPosition),N=normalize(normal);
  float edge=1.-clamp(dot(N,V),0.,1.);
  vec3 tint=${pink?'vec3(1.,.39,.65)':'vec3(.31,.64,1.)'};
  vec3 nucleus=${pink?'vec3(1.,.476,.24)':'vec3(.19,.96,1.)'};
  vec3 cloudColor=${pink?'vec3(.38,.064,.28)':'vec3(.044,.15,.63)'};
  float mask=smoothstep(1.51,1.59,rest.y);
  vec2 uv=rest.xy+rest.z*vec2(.38,-.25);
  float softness=dust(rest*9.+.5);
  float gas=dust(rest*36.+softness*3.);
  float fold=abs(sin(rest.y*10.-rest.x*7.+softness*4.2+rest.z*5.));
  float stream=exp(-fold*4.)*smoothstep(.19,.8,gas);
  float facing=smoothstep(-.04,.068,rest.z);
  vec3 color=vec3(.003,.004,.011)+reflectedLight.directDiffuse*.38;
  color+=vec3(.012,.019,.049)*softness*softness;
  color+=mix(vec3(.045,.085,.38),cloudColor,gas)*stream*(.12+.68*gas*gas);
  color+=cloudColor*.19*pow(gas,4.);
  color+=mix(tint,vec3(.95,.955,1.),.64)*(glints(uv*125.,.84,.82)*.74+glints(uv*26.,.91,.93)*1.32);
  vec2 face=vec2(rest.x,rest.y-1.635)/.091;
  color+=mask*(cloudColor*.08+vortex(face,cloudColor*1.45,nucleus,.42)*(.96+.06*pulse)*mix(.32,1.,facing));
  vec2 heart=(rest.xy-vec2(.083,1.337))/.093;
  heart.y=(heart.y-heart.x*.46)*2.15;
  color+=vortex(heart,vec3(.133,.19,.46),vec3(1.,.64,.38),2.6)*facing*${pink?'.15':'.63'};
  vec2 thigh=(rest.xy-vec2(-.099,.715))/.073;
  thigh.x=(thigh.x+thigh.y*.33)*2.;
  color+=vortex(thigh,vec3(.19,.14,.47),vec3(1.,.62,.35),1.6)*facing*${pink?'.43':'.13'};
  color+=tint*(.052*edge+.19*pow(edge,3.)+1.16*pow(edge,8.))*(.72+.28*N.y+.33*mask);
  color+=tint*(.075+.11*mask)*pow(max(0.,N.y),3.);
  outgoingLight=color;
  #include <opaque_fragment>`)
 }
 return shell
}

function createOrbits(pink,intensity){
 const mat=new T.ShaderMaterial({
  uniforms:{intensity:{value:intensity},clockTime:time,hue:{value:new T.Color(pink?0xff85bf:0x73beff)}},
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`#include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 p;
  void main(){p=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   #include <logdepthbuf_vertex>
  }`,
  fragmentShader:`#include <logdepthbuf_pars_fragment>
  uniform vec3 hue;uniform float intensity;
  uniform float clockTime;
  varying vec2 p;
  void main(){
   #include <logdepthbuf_fragment>
   float radius=length(p);
   float d=radius-1.;
   float a=atan(p.y,p.x);
   float aa=max(.002,fwidth(radius)*.45);
   float shimmer=.67+.33*sin(a*3.+clockTime*.57);
   vec2 cell=floor(vec2(a*172.-clockTime*7.,radius*138.));
   float grain=fract(sin(dot(cell,vec2(11.13,72.62)))*6764.);
   float halo=exp(-abs(d)*21.)*(.26+pow(grain,7.)*1.8);
   float band=.45*exp(-abs(d)/(.008+aa))*.012/(.012+aa);
   float dust=.19*exp(-abs(d-.095)/(.005+aa))+.13*exp(-abs(d+.061)/(.004+aa));
   gl_FragColor=vec4(hue*(halo+band+dust)*shimmer,intensity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 mat.forceSinglePass=true
 return mat
}
const orbitMat=[false,true].map(p=>[.82,.32,.17].map(i=>createOrbits(p,i)))
const orbitGeo=new T.RingGeometry(.72,1.32,128)
export function orbits(pink,parent,base){
 function ring(bone,y,r,angle){
  const disc=new T.Mesh(orbitGeo,orbitMat[+pink][bone===parent?0:y>0?1:2])
  disc.rotation.order='ZXY'
  disc.rotation.set(-Math.PI/2+.21,0,angle)
  disc.position.set(0,y,0);disc.scale.setScalar(r);bone.add(disc)
  return disc
 }
 const head=ring(parent,.116,.216,.345)
 const hip=ring(base,.083,.334,pink?-.26:.31)
 const ankle=ring(base,-.596,.27,.36)
 return (t,near)=>{
  head.rotation.x=-1.24;head.rotation.z=.339+.042*Math.sin(t*.43)
  hip.visible=ankle.visible=near
  hip.rotation.x=-1.36+.066*Math.sin(.76*t)
  ankle.rotation.z=.29+.09*Math.cos(.48*t)
 }
}

