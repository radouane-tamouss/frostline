import * as T from 'three'
import {rand,y,clamp,mix} from './world.js'
const {cos,sin,max,min,abs,exp}=Math
// World-space particles retain launch velocity and lag behind a moving edge.
export function powder(scene){
 const g=new T.BufferGeometry(),cap=1700,attrs=new Float32Array(cap*3),xyz=new Float32Array(cap*3)
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('particle',new T.BufferAttribute(attrs,3))
 const m=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{tint:{value:new T.Vector3()}},vertexShader:`
 attribute vec3 particle; varying float opacity,seed;
 void main(){
 vec4 mv=viewMatrix*vec4(position,1.);
 seed=particle.z;
 opacity=particle.y*smoothstep(.14,.55,-mv.z);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(particle.x/max(.1,-mv.z),1.,192.);
 }`,fragmentShader:`
 varying float opacity,seed;uniform vec3 tint;
 void main(){
 vec2 q=gl_PointCoord-.5;
 float d=dot(q,q);
 float turbulence=sin(seed+q.y*18.)*cos(seed-q.x*11.)*.135;
 gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.0,.23,d+turbulence*d)));
 }`})
 let mesh=new T.Points(g,m);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)
 let list=[],t=-1
 return (p,weather,lit)=>{
 if(t===p.time)return
 if(p.time<t||p.time-t>.23)list=[]
 let dt=clamp(p.time-t,0,.05);t=p.time
 let snow=p.h>.13?0:clamp((.09+.25*max(0,p.snow)+p.spray+2*p.impact)*min(1,p.v/12),0,2.4)
 let angle=p.angle,u=sin(angle),w=cos(angle)
 for(let i=0;i<dt*snow*2100&&list.length<cap;i++){
 let side=rand()<p.load?-1:1
 const dust=rand()<.27,forward=rand()*1.45-.64
 let x=p.x+side*.19*w+u*forward,s=p.s+forward*w-side*.19*u
 let sideV=side*(.5+rand()*3.25)*(1+snow*.43)
 const drag=dust?.33+rand()*.22:.56+rand()*.45
 let lift=(.6+rand()*4.3)*(.38+snow*.51)
 list.push({x,z:y(x,s)+.048,s,vx:p.vx*drag+w*sideV,vs:p.vs*drag-u*sideV,vz:lift+min(0,p.vz)*drag,age:0,life:dust?.52+rand()*.34:.16+rand()*.33,size:dust?72+rand()*185:1.3+rand()*4.6,seed:rand()*48})
 }
 let j=0
 for(let a of list){
 a.age+=dt
 if(a.age>a.life)continue
 let fog=a.size>8,drag=exp(-dt*(fog?4.6:1.6))
 a.x+=a.vx*dt;a.s+=a.vs*dt;a.z+=a.vz*dt
 a.vx*=drag;a.vs*=drag;a.vz=a.vz*drag-(fog?2.7:9.81)*dt
 if(a.z<y(a.x,a.s)-.1)continue
 let progress=a.age/a.life
 xyz[3*j]=a.x;xyz[3*j+1]=a.z;xyz[3*j+2]=-a.s
 attrs[3*j]=a.size*(fog?.31+progress*1.63:1)
 attrs[3*j+1]=(fog?.142:.93)*(1-progress)**1.5;attrs[3*j+2]=a.seed
 list[j++]=a
 }
 list.length=j
 g.setDrawRange(0,j);g.attributes.position.needsUpdate=g.attributes.particle.needsUpdate=true
 m.uniforms.tint.value.set(.78+.22*lit,.856+.14*lit,.99-(weather===1?.19*lit:0))
 }
}
// Paired snow grooves, with a pushed-up lip and a compressed blue interior.
export function tracks(scene){
 const g=new T.BufferGeometry(),cap=1700,columns=6
 const xyz=new Float32Array(cap*columns*2*3),rgba=new Float32Array(cap*columns*2*4),indices=new Uint16Array(cap*(columns-1)*12)
 const pos=new T.BufferAttribute(xyz,3),color=new T.BufferAttribute(rgba,4),idx=new T.BufferAttribute(indices,1)
 g.setAttribute('position',pos);g.setAttribute('color',color);g.setIndex(idx)
 let mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 mesh.frustumCulled=false;scene.add(mesh);g.setDrawRange(0,0)
 let prev=null,n=0,t=-1,enabled=0
 return p=>{
 if(p.time<t||p.time-t>.35){prev=null;n=enabled=0;g.setDrawRange(0,0)}
 t=p.time
 if(p.h>.09){prev=null;return}
 if(prev&&Math.hypot(p.x-prev.x,p.s-prev.s)<.16)return
 const base=(n%cap)*12,w=cos(p.yaw),u=sin(p.yaw)
 const offset=(n%cap)*60
 indices.fill(0,offset,offset+60)
 let a=offset
 for(let side of [-1,1]){
 let load=side===1?1-p.load:p.load
 const b=base+(side===1?6:0)
 const spread=.09+.09*p.brake+.07*abs(p.slip)
 const opacity=clamp(.21+.16*p.snow+.33*load+.08*p.brake,.045,.75)
 for(let i=0;i<columns;i++){
 let d=(.16+.081*p.brake)*side+spread*[-1.45,-.94,-.66,.69,.95,1.45][i]
 let x=p.x+w*d,s=p.s-u*d
 pos.setXYZ(b+i,x,y(x,s)+[.012,.042,.009,.009,.042,.012][i],-s)
 if(i===2||i===3)color.setXYZW(b+i,.13,.245,.415,opacity*(i===2?1:.52))
 else color.setXYZW(b+i,1,1,1,i===0||i===5?0:opacity*.78)
 if(i<5&&prev){
 let l=prev.base+(b-base)+i,k=b+i
 indices.set([l,l+1,k,k,k+1,l+1],a);a+=6
 }
 }
 }
 prev={x:p.x,s:p.s,base};n++
 enabled=min(cap,n)
 g.setDrawRange(0,enabled*60);pos.needsUpdate=color.needsUpdate=idx.needsUpdate=true
 }
}
