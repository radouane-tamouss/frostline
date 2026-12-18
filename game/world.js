import * as T from 'three'
const {sin,cos,min,max,abs,floor,exp,sqrt}=Math
export const clamp=(x,l,h)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t
let seed=841
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const values=Float32Array.from({length:65536},()=>rand()*2-1)
function hash(x,y){return values[(x&255)+((y&255)<<8)]}
function smooth(t){return t*t*(3-2*t)}
function n(x,y){let i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
const bell=a=>exp(-a*a)
export const line=s=>9*sin(s*.016)+4.5*sin(s*.036)
export const route=s=>line(s)+9*bell((s-180)/43)-10*bell((s-610)/48)
export const end=1200,trees=[]
const W=521,N=3001,half=130
let field=new Float32Array(W*N),mask=field.slice(),light=field.slice(),occlusion=field.slice(),late=field.slice()
function idx(x,s){return Math.round((s+50)*2)*W+Math.round((x+half)*2)}
export function y(x,s){
 let a=clamp((x+half)*2,0,W-1.001),b=clamp((s+50)*2,0,N-1.001),i=floor(a)+floor(b)*W
 let u=a%1,v=b%1
 return u+v<1?field[i]+u*(field[i+1]-field[i])+v*(field[i+W]-field[i]):
 field[i+W+1]+(1-u)*(field[i+W]-field[i+W+1])+(1-v)*(field[i+1]-field[i+W+1])
}
// Positive values are loose powder. Negative values mark wind-scoured hardpack.
export function surface(x,s){
 return clamp(.28+.8*n(x*.063+5,s*.038)+.31*n(x*.16,s*.092)-1.14*bell((s-91+.85*x)/12)-.96*bell((s-251-.62*x)/19)-1.22*bell((s-668+.6*x)/17),-1,1)
}
function build(){
 for(let j=0;j<N;j++){
 let s=j*.5-50,c=line(s),bowl=bell((s-28)/61)+bell((s-495)/83)+bell((s-1020)/85)
 let base=-.508*s+3.3*cos(.031*s)+.86*sin(s*.078)-6*Math.tanh((s-47)*.075)-5*Math.tanh((s-276)*.12)-4*Math.tanh((s-724)*.13)
 let width=13+18*bowl+4*sin(s*.043)+5*cos(s*.018)
 for(let i=0;i<W;i++){
 let x=i*.5-half,k=j*W+i,d=x-c,ad=abs(d)
 let a=n(x*.026,s*.025),b=n(.091*x,.076*s),f=n(.205*x,.202*s),g=n(.61*x,.48*s)
 let flank=max(0,ad-width+a*6+b*2-10*smooth(clamp((s-300)/100,0,1))),wall=smooth(clamp(flank/14,0,1))
 let mass=flank*(.26+.17*cos(s*.014)+.17*sin(x*.064)+.21*a)
 let ridge=wall*((s>340?5:10)+7*a+5*b+3*f+1.3*g)
 let spire=0
 for(let [z,X,l,w,H] of crags){
 if(abs(z-s)>l*1.5||abs(x-X)>w*1.8)continue
 let q=((s-z)/l)**2+((x-X)/w)**2
 spire+=H*max(0,1-q+.18*b+.1*f+.04*g)**.76
 }
 let stone=clamp(wall+spire*.26,0,1)
 let cut=n(x*.71+s*.21,s*.42)+.47*n(x*1.12,s*1.04)
 let shelves=Math.tanh(3*sin((mass+ridge+spire)*1.94+.18*s+.51*x))
 let out=mass+ridge+spire+stone*(.81*cut+.35*shelves+.64*f)
 let ripple=.62*b+.128*f+.033*g+.1*sin(.43*x+.21*s+a*3)
 field[k]=base+1.9*a+ripple+out+1.92*bell((s-81)/4.9)*bell((x-8)/8)+1.55*bell((s-511)/4.8)*bell((x-2)/7)+1.85*bell((s-39)/5.9)*bell((x-3)/8)+1.45*bell((s-365)/6)*bell((x+4)/7)+1.5*bell((s-805)/6)*bell((x-1)/9)
 mask[k]=clamp(.65*wall+spire*.34,0,1)
 }}
 // Directional horizon sweep including the tree canopy.
 let blocker=field.slice()
 for(let i=0;i<4800;i++){
 let s=rand()*1420,x=line(s)+(rand()-.5)*80,offset=abs(x-line(s))
 if(s<300&&offset<42||offset<6||mask[idx(x,s)]>.49||abs(x-route(s))<5)continue
 if(s<300||s<470&&rand()<.65||s>900&&s<1070&&rand()<.91||offset<14&&rand()<.68)continue
 if(n(.08*x,.05*s)<-.21)continue
 let h=3+rand()*11,base=y(x,s)
 trees.push({x,s,h,base,type:floor(rand()*4)})
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
 let k=idx(x,s)+j*W+i,r=sqrt(i*i+j*j)*.5
 blocker[k]=max(blocker[k],base+h-r*(5+rand()*2))
 occlusion[k]=max(occlusion[k],.39*bell(r/1.45))
 }}
 let evening=blocker.slice()
 for(let j=N-2;j>=0;j--)for(let i=0;i<W-1;i++){
 let k=i+j*W,top=mix(evening[k+W],evening[k+W+1],.58)-.051
 evening[k]=max(top,evening[k])
 late[k]=clamp(1-(top-field[k]+.095)*1.07,0,1)
 }
 for(let i=W-2;i>=0;i--)for(let j=0;j<N-1;j++){
 let k=i+j*W,top=mix(blocker[k+1],blocker[k+1+W],.32)-.38
 blocker[k]=max(top,blocker[k])
 light[k]=clamp(1-(top-field[k]+.18)*1.35,0,1)
 }
}
const crags=[[-3,-14,20,8,7],[15,21,17,9,9],[67,-16,21,10,15],[97,26,29,9,21],[137,-7,24,8,13],[180,line(180)-2,19,5,10],[213,13,25,10,15],[235,-21,28,9,20],[272,-8,11,5,4],[316,-18,37,9,9],[420,18,22,6,6],[547,-15,29,10,13],[580,19,34,12,22],[610,line(610)+2,23,7,14],[651,-25,33,10,16],[675,11,33,9,12],[722,-19,27,8,17],[757,8,18,6,7],[943,-10,19,6,7],[1000,5,11,4,5],[1080,-23,30,11,15],[1114,12,21,8,8]]
build()
export function exposure(x,s,weather){return weather===2?.26:(weather===1?late:light)[idx(x,s)]??1}
const vert=`
varying vec3 wp,N,info; varying float cover; uniform float weather;
attribute vec3 data; attribute vec2 surfaceInfo;
void main(){
 wp=position;N=normal;info=data;cover=surfaceInfo.x;if(weather==1.)info.x=surfaceInfo.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const frag=`
varying vec3 wp,N,info; varying float cover; uniform float weather;
uniform sampler2D snow,rock,stone,drift;
uniform vec3 rider;
uniform float yaw;
uniform sampler2D caster;
uniform mat4 shadowMatrix;
void main(){
 vec3 n=normalize(N);
 bool dusk=weather==1.,storm=weather==2.;
 vec3 sun=normalize(dusk?vec3(.58,.1,-1.):vec3(1.,.76,-.32));
 vec2 p=wp.xz;
 float d=length(wp-cameraPosition);
 vec2 bump=texture2D(snow,p*.24).xy-.5;
 vec2 rough=texture2D(snow,p*.071+vec2(.17)).xy-.5;
 float height=texture2D(drift,p*.083).r-.54;
 vec2 micro=texture2D(snow,p*1.65).xy-.5;
 vec3 ns=normalize(n+vec3(bump.x,0.,bump.y)*.95+vec3(rough.x,0.,rough.y)*.91+vec3(micro.x,0.,micro.y)*.57);
 float ice=smoothstep(.25,.94,-cover+height*.54);
 float powder=max(0.,cover);
 ns=normalize(mix(ns,n,.7*ice));
 float light=smoothstep(.08,.97,info.x);
 float diff=max(0.,dot(ns,sun));
 float scatter=clamp(.18+diff*.99,0.,1.);
 vec3 shade=vec3(.43,.553,.71)*(.8+.21*ns.y+.09*ns.x);
 if(dusk)shade=vec3(.361,.431,.595)*(.84+.2*ns.y+.155*ns.x);
 if(storm){shade=vec3(.55,.63,.74)*(.81+.25*ns.y+.14*ns.x);light=.52+.18*light;}
 vec3 direct=dusk?vec3(1.09,.815,.583):vec3(1.006,.999,1.01);
 if(dusk)scatter=smoothstep(-.06,.78,diff);
 vec3 col=mix(shade,direct,scatter*light);
 vec3 halfDir=normalize(sun+normalize(cameraPosition-wp));
 float reflection=max(.0,dot(halfDir,ns));
 col=mix(col,col*vec3(.67,.843,.952)+vec3(.31,.32,.32)*pow(reflection,26.),ice);
 col+=vec3(.08,.08,.072)*pow(reflection,45.)*light;
 col+=vec3(.041)*powder*(.55+height*4.);
 
 col*=1.+height*.16-info.z*.62;
 float grit=texture2D(drift,p*2.41).r-.55;
 col+=grit*.113;
 col+=.048*max(0.,dot(ns,normalize(sun+normalize(cameraPosition-wp)))-.88)*7.;
 col=min(col,vec3(1.));
 vec2 uv=vec2(wp.z+wp.x*.66,wp.y+wp.x*.27)*.17;
 vec3 rn=texture2D(stone,uv).xyz*2.-1.;
 float veins=texture2D(drift,uv*1.7).r-.56;
 float cliff=smoothstep(.13,.32,info.y)*smoothstep(.31,.52,1.-n.y+height*.58+rn.y*.2+veins*.91);
 
 vec3 cliffColor=texture2D(rock,uv).rgb*(.73+texture2D(rock,uv*.385).r*.6);
 cliffColor=mix(cliffColor,vec3(dot(cliffColor,vec3(.3,.6,.1))),.78);
 cliffColor=clamp(cliffColor*1.57-.29,.08,.88);
 cliffColor*=vec3(.39,.49,.63)+vec3(.76,.76,.72)*light*max(0.,dot(normalize(n+rn.xyy*.77),sun));
 if(dusk)cliffColor*=vec3(1.12,.86,.76);
 col=mix(col,cliffColor,cliff);
 vec2 a=p-rider.xz;
 a=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*a;
 float dx=(abs(a.x)-.16)*10.;
 float ao=.26*exp(-dx*dx-a.y*a.y)*clamp(1.-(rider.y-wp.y)*.86,0.,1.);
 vec3 st=(shadowMatrix*vec4(wp,1.)).xyz*.5+.5;
 float shadow=0.;
 if(max(abs(st.x-.5),abs(st.y-.5))<.498&&st.z<1.){
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 shadow+=step(texture2D(caster,st.xy+vec2(float(i),float(j))*.002).x+.00018,st.z)/9.;
 }}
 col=mix(col,shade,shadow*light*.87);
 col*=1.-ao;
 float fog=1.-exp(-(storm?.000219:(dusk?.00001:.000006))*d*d);
 vec3 haze=storm?vec3(.776,.819,.862):dusk?vec3(.605,.59,.682):vec3(.61,.735,.86);
 if(dusk){
 float facing=max(dot(normalize(wp-cameraPosition),sun),0.);
 col+=vec3(.31,.159,.074)*pow(facing,9.)*(1.-exp(-d*.021));
 haze+=vec3(.35,.18,.05)*pow(facing,7.);
 }
 gl_FragColor=vec4(mix(col,haze,fog),1.);
}`
export function alpine(scene,tex,shadow){
 const weather={value:1};const range=new T.Group();scene.add(range)
 let sky=new T.Mesh(new T.SphereGeometry(1850,56,38),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{weather,pano:{value:tex.pano}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 uniform float weather;uniform sampler2D pano; varying vec3 p;
 void main(){vec3 d=normalize(p);
 float v=.626+.82*asin(d.y);
 vec2 t=vec2(.526+atan(d.x,-d.z)/3.1,clamp(v,.002,.998));
 vec3 c=texture2D(pano,t).rgb;
 c=mix(c,vec3(.07,.21,.4),smoothstep(.96,1.48,v));
 c=mix(c,vec3(.52,.65,.8),1.-smoothstep(-.03,.16,v));
 if(weather==2.)c=mix(vec3(.776,.819,.862),c,.048+.24*smoothstep(.08,.55,d.y));
 gl_FragColor=vec4(c,1.);}`}))
 sky.renderOrder=-100;scene.add(sky)
 const uniforms={weather,caster:{value:shadow.map},shadowMatrix:{value:shadow.matrix},rock:{value:tex.rock_face_03_diff},stone:{value:tex.rock_face_03_nor_gl},drift:{value:tex.snow_02_disp},snow:{value:tex.snow_02_nor_gl},rider:{value:new T.Vector3()},yaw:{value:0}}
 let mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag})
 const chunks=[]
 for(let z=0;z<N-1;z+=100){
 let chunk=new T.Group();range.add(chunk);chunks.push(chunk)
 let lods=[]
 for(let step of [1,4]){
 let width=(W-1)/step,height=100/step
 let g=new T.PlaneGeometry(1,1,width,height),p=g.attributes.position,normal=g.attributes.normal,data=new T.BufferAttribute(new Float32Array(p.count*3),3)
 let surf=new T.BufferAttribute(new Float32Array(p.count*2),2)
 for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
 let k=(z+j*step)*W+i*step,m=j*(width+1)+i
 p.setXYZ(m,i*step*.5-half,field[k],50-(z+j*step)*.5)
 let a=(field[k-1]??field[k])-(field[k+1]??field[k]),b=(field[k+W]??field[k])-(field[k-W]??field[k]),l=Math.hypot(a,b,1)
 normal.setXYZ(m,a/l,1/l,b/l)
 data.setXYZ(m,light[k],mask[k],occlusion[k]);surf.setXY(m,surface(p.getX(m),-p.getZ(m)),late[k])
 }
 // PlaneGeometry faces toward negative Y after remapping.
 let indices=g.index.array;for(let k=0;k<indices.length;k+=3){let tmp=indices[k];indices[k]=indices[k+1];indices[k+1]=tmp}
 g.setAttribute('data',data);g.setAttribute('surfaceInfo',surf)
 let mesh=new T.Mesh(g,mat);chunk.add(mesh);lods.push(mesh)
 }
 chunk.lods=lods
 }
 const forest=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{weather,atlas:{value:tex.pines}},vertexShader:`
 varying vec2 v; varying vec2 l;attribute float lum;
 void main(){v=uv;l=vec2(lum,length(position-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;varying vec2 l;uniform sampler2D atlas;uniform float weather;void main(){
 vec4 c=texture2D(atlas,v);if(c.a<.46)discard;
 vec3 tint=weather==1.?vec3(.92,.789,.777):vec3(1.);
 vec3 haze=weather==2.?vec3(.776,.819,.862):weather==1.?vec3(.605,.59,.682):vec3(.61,.735,.86);
 gl_FragColor=vec4(mix(c.rgb*l.x*tint,haze,1.-exp(-(weather==2.?.000219:.000008)*l.y*l.y)),1.);}`})
 for(let [j,chunk] of chunks.entries()){
 let pos=[],uv=[],lum=[],bases=[]
 for(let tree of trees){
 let {x,s,h,base,type}=tree
 if(floor((s+50)/50)!==j)continue
 bases.push(tree)
 let a=rand()*Math.PI
 let u=[.001,.202,.5,.75, .998],w=h*(u[type+1]-u[type])*1.5
 for(let i=0;i<3;i++){
 let angle=a+i*Math.PI/3
 for(let [dx,dy] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
 let q=(dx-.5)*w
 pos.push(x+q*cos(angle),base-.36+dy*h,-s+q*sin(angle))
 uv.push(mix(u[type],u[type+1],dx),dy)
 lum.push(.64+dy*.54+.07*cos(angle))
 }}}
 if(pos.length){
 // Solid tapered trunks give the collision volume depth from all directions.
 let trunks=new T.InstancedMesh(new T.CylinderGeometry(.032,.22,1,9),new T.MeshLambertMaterial({color:0x3c312c}),bases.length)
 let transform=new T.Object3D()
 bases.forEach(({x,s,base,h},k)=>{
 transform.position.set(x,base+h*.38-.3,-s);transform.scale.set(.72+.028*h,h*.76+.75,.72+.028*h)
 transform.updateMatrix();trunks.setMatrixAt(k,transform.matrix)
 })
 chunk.add(trunks);chunk.trunks=trunks
 let g=new T.BufferGeometry()
 for(let [key,arr,num] of [['position',pos,3],['uv',uv,2],['lum',lum,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,num))
 chunk.add(new T.Mesh(g,forest))}
 }
 return (cam,x,s,h,yaw,lightMode)=>{
 weather.value=lightMode
 sky.material.uniforms.pano.value=lightMode===1?tex.dusk:tex.pano
 sky.position.copy(cam.position);sky.position.y+=s*.081
 uniforms.rider.value.set(x,y(x,s)+h,-s);uniforms.yaw.value=yaw
 chunks.forEach((chunk,j)=>{
 let d=j*50-50-s;chunk.visible=d>-150&&d<480;if(chunk.trunks)chunk.trunks.visible=d<58
 chunk.lods[0].visible=d<110;chunk.lods[1].visible=d>=110})
 }
}
