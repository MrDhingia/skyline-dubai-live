export const designs=[
 [680,13.8,'Dubai Opera',4],[226,79.9,'Burj Vista',65],[282,30.8,'Burj Vista',20],
 [800,81.6,'Address Residences',65],[929,72.2,'Address Residences',53],
 [388,96.1,'Address Downtown',63],[885,111.8,'Il Primo',77],[110,86.4,'Kempinski',67],
 [948,87.6,'Grande',73],[392,90.4,'Opera Grand',66]
]
export function landmark(b,p,tools){
 const design=designs.find(([id,height])=>id===b.s&&height===b.h)
 if(!design)return false
 const {bucket,facadeMat,limestone,titanium,bronze,recessed,neon,polygon,roofMat}=tools
 const [id,h,name,floors]=design
 const opera=id===680,vista=name==='Burj Vista',address=id===388,sails=id===800||id===929
 const x=p.map(v=>v[0]),z=p.map(v=>v[1]),cx=(Math.min(...x)+Math.max(...x))/2,cz=(Math.min(...z)+Math.max(...z))/2
 const led=neon(0xffc776,1.32),ice=neon(0xc6eaff,1.06)
 const frame=opera?bronze:address||vista||id===392?limestone:titanium
 const glass=facadeMat('curtain',opera?'#49747b':address?'#5c656e':vista?'#568078':sails?'#25455b':id===885?'#59667a':'#455975')
 const at=(q,y,r=1)=>[cx+(q[0]-cx)*r,typeof y==='function'?y(q):y,cz+(q[1]-cz)*r]
 const outline=(r,y,material=roofMat)=>polygon(bucket(material),p.map(q=>[cx+(q[0]-cx)*r,cz+(q[1]-cz)*r]),y,9)
 const uv=[0,0]
 function band(mat,y,Y,r,R=r,only=()=>true){
 let u=0
 for(let j=0;j<p.length;j++){
 const a=p[j],d=p[(j+1)%p.length],dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz)
 if(l<.001||!only(a,d,j))continue
 const A=at(a,y,r),B=at(d,y,r),C=at(d,Y,R),D=at(a,Y,R),v=u+l/10
 const n=y===Y?[0,1,0]:[dz/l,0,-dx/l]
 bucket(mat).quad(A,B,C,D,n,[u,A[1]/10],[v,B[1]/10],[v,C[1]/10],[u,D[1]/10])
 u=v
 }
 }
 function rib(a,d,t,y,Y,r,width,mat){
 const dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz)
 if(l<.001)return
 const point=k=>[a[0]+dx*k,a[1]+dz*k],left=point(t-width/l/2),right=point(t+width/l/2)
 bucket(mat).quad(at(left,y,r),at(right,y,r),at(right,Y,r),at(left,Y,r),[dz/l,0,-dx/l],uv,uv,uv,uv)
 }
 if(opera){
 const roof=q=>10.4+3.35*Math.pow((q[0]-cx)/21,2)+.055*(q[1]-cz)
 band(glass,0,roof,.88,1)
 for(let j=0;j<p.length;j++){
 const a=p[j],d=p[(j+1)%p.length],count=Math.ceil(Math.hypot(a[0]-d[0],a[1]-d[1])/.92)
 for(let k=0;k<count;k++)rib(a,d,k/count,0,roof,1.003,.085,titanium)
 const A=at(a,roof,1.07),B=at(d,roof,1.07)
 
 const point=(v,f)=>[cx+(v[0]-cx)*f,12.7+(v[1]-12.7)*f+.86*Math.sin(f*Math.PI),cz+(v[2]-cz)*f]
 for(let k=0;k<9;k++){
 const l=k/9,r=(k+1)/9,edge=r-.009
 bucket(j%6===1?limestone:titanium).quad(point(A,l),point(B,l),point(B,edge),point(A,edge),[0,1,0],uv,uv,uv,uv)
 bucket(bronze).quad(point(A,edge),point(B,edge),point(B,r),point(A,r),[0,1,0],uv,uv,uv,uv)
 }
 }
 for(let j=0;j<24;j++){
 const y=1+j*.36
 band(bronze,y,y+.12,.919+j*.004,.919+j*.004,(a,d,i)=>i<13||i>23)
 }
 for(let j=0;j<3;j++)band(j===1?led:limestone,q=>roof(q)-.76+j*.26,q=>roof(q)-.51+j*.26,1.065)
 band(titanium,roof,roof,1,1.065)
 band(led,1,1.12,.93)
 return true
 }
 const top=h*(address?.9:id===110?.89:sails?.94:.965)
 const dh=(top-3)/floors
 band(glass,0,3,1)
 band(frame,2.7,3.1,1.08)
 band(led,2.66,2.72,1.08)
 const profile=i=>{
 const u=i/floors
 return address?1-.07*Math.floor(Math.max(0,u-.48)*9):id===110?1-.11*Math.floor(Math.max(0,u-.68)*10):sails?1-.24*u*u:id===885?1-.1*u:1
 }
 for(let i=0;i<floors;i++){
 const y=3+i*dh,r=profile(i),R=profile(i+1)
 band(glass,y,y+dh,r,R)
 const ext=vista?.045+.13*Math.abs((i%8)-4)/4:address?.06:sails?.04+.048*(i%2):.048
 const visible=(a,d,j)=>vista?(a[0]+d[0]>2*cx||a[1]+d[1]>2*cz):sails?j%2===0:true
 band(frame,y,y,r-.002,r+ext,visible)
 band(frame,y,y+(vista?.21:.135),r+ext,r+ext,visible)
 band(recessed,y+(vista?.21:.135),y+.36,r+ext-.01,r+ext-.01,visible)
 band(frame,y+.36,y+.394,r+ext,r+ext,visible)
 if(i%9===0||i>floors-3)band(address&&i%2?ice:led,y+.1,y+.17,r+ext+.004,r+ext+.004,visible)
 if(R<r-.025)band(frame,y+dh,y+dh,R,r)
 }
 const r=profile(floors)
 outline(r,top)
 for(let i=0;i<p.length;i++){
 const a=p[i],d=p[(i+1)%p.length],l=Math.hypot(d[0]-a[0],d[1]-a[1]),count=Math.ceil(l/(id===885?1.05:2.9))
 if(address||id===110){
 if(i%3===0)for(let k=0;k<floors;k++){
 const rr=profile(k)
 rib(a,d,.5,3+k*dh,3+(k+1)*dh,rr+.065,.18,frame)
 if(i%2===0)rib(a,d,.5,3+k*dh,3+(k+1)*dh,rr+.072,.073,led)
 }
 continue
 }
 for(let j=0;j<count;j++){
 const t=j/count
 for(let k=0;k<6;k++){
 const y=3+(top-3)*k/6
 rib(a,d,t,y,y+(top-3)/6,profile(floors*(k+.5)/6)+.01,j===0?.21:.085,frame)
 }
 if(j===0&&i%3===0&&!sails)rib(a,d,t,3,top,r+.075,.075,led)
 }
 }
 if(sails){
 const peak=q=>top+(h-top)*(.55+.45*(q[0]-cx)/8)
 band(recessed,top,peak,r)
 band(ice,q=>peak(q)-.23,peak,r+.015)
 for(let i=0;i<p.length;i++)rib(p[i],p[(i+1)%p.length],.01,top,peak,r+.01,.22,frame)
 }else{
 const levels=address?6:id===110?4:2
 for(let i=0;i<levels;i++){
 const y=top+(h-top)*i/levels,H=y+(h-top)/levels,R=r*(1-.7*i/levels)
 band(glass,y,H,R)
 band(i%2?ice:led,H-.19,H,R+.02)
 outline(R,H)
 }
 }
 return true
}
