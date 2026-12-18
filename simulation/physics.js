import {y,clamp,mix,trees,route,end,surface} from './world.js'
const {sin,cos,abs,min,max,hypot,atan2,atan,exp}=Math
export function reset(){
 return {x:0,s:0,v:6,z:y(0,0),vz:0,vx:0,vs:5,yaw:0,edge:0,angle:0,h:0,air:0,longest:0,impact:0,recover:0,crouch:0,spray:0,time:0,count:0,index:0,penalty:0,peak:0,crashes:0,pitch:-.45,side:0,load:.5,snow:0,slip:0,brake:0,left:0,right:0,legs:0,spring:0,shake:0,airTotal:0,landings:0,grab:0,hold:0,grabs:0,buffer:0,landing:0,clean:0}
}
const grid=Array.from({length:160},()=>[])
for(let tree of trees)for(let j=-1;j<=1;j++)grid[Math.floor(tree.s/10)+j]?.push(tree)
// Tip, waist and tail support determine the pitch and compression of each ski.
function contact(x,s,i,u,w){
 let X=x+i*.16*w,S=s-i*.16*u
 const front=y(X+.72*u,S+.72*w),rear=y(X-.65*u,S-.65*w),waist=y(X,S)
 return {slope:(front-rear)/1.37,bend:(front+rear)*.5-waist,base:waist,snow:surface(X,S)}
}
export function step(p,dt,keys,notify){
 let {x,s,v,angle}=p
 p.time+=dt;p.recover=max(0,p.recover-dt)
 const steer=+(!!(keys.d||keys.arrowright))-(!!(keys.a||keys.arrowleft))
 const brake=keys.s||keys.arrowdown,tuck=!brake&&(keys.w||keys.arrowup)
 const damp=(a,b,k)=>mix(a,b,1-exp(-dt*k))
 p.brake=damp(p.brake,brake?1:0,11)
 p.crouch=damp(p.crouch,tuck?1:0,6)
 p.edge=damp(p.edge,steer,8.3)
 p.grab=damp(p.grab,p.air>.08&&keys.shift?1:0,12)
 if(keys[' ']){p.buffer=.15;keys[' ']=false}
 p.buffer=max(0,p.buffer-dt)
 const u=sin(angle),w=cos(angle)
 const L=contact(x,s,-1,u,w),R=contact(x,s,1,u,w)
 p.left=damp(p.left,clamp(L.bend,-.11,.11),23)
 p.right=damp(p.right,clamp(R.bend,-.11,.11),23)
 // Weight moves to the outside ski, adjusted for uneven ground underfoot.
 const cross=clamp((R.base-L.base)/.32,-1.7,1.7)
 p.load=damp(p.load,clamp(.5+.34*p.edge-.16*cross+.62*(p.left-p.right),.08,.92),10)
 const grade=mix(R.slope,L.slope,p.load),pitch=atan(grade)
 const dx=grade*u+cross*w,ds=grade*w-cross*u
 const fall=atan2(-dx,max(.3,-ds))
 const snow=mix(R.snow,L.snow,p.load)
 p.snow=damp(p.snow,snow,12)
 const soft=max(0,snow),ice=max(0,-snow)
 p.impact*=exp(-dt*6.2);p.landing=max(0,p.landing-dt)
 const compression=p.h?-.06:clamp(1.2*mix(p.right,p.left,p.load)*v/18,-.075,.09)
 p.spring+=((compression-p.legs)*176-p.spring*19)*dt;p.legs+=p.spring*dt
 if(!p.h){
 const bias=clamp((abs(x)-65)/10,0,1)
 let target=mix(.91*p.edge+.39*fall,-Math.sign(x)*1.18,bias)
 if(p.recover>.89)target=clamp(fall,-1,1)
 const stiffness=9.6-2.2*ice+2*p.brake
 p.yaw=damp(p.yaw,clamp(target,-1.24,1.24),stiffness)
 const slip=p.yaw-angle
 // Lateral acceleration is limited by the combined grip of the two loaded edges.
 const traction=(a,load)=>(1-.68*max(0,-a)-.13*max(0,a))*Math.pow(load,.84)
 const grip=traction(L.snow,p.load)+traction(R.snow,1-p.load)
 const maxRate=clamp((13+4*abs(p.edge)+3*p.brake)*grip/(v+1),.27,2.15)
 const rate=clamp(slip*6.1-cross*3/(v+3),-maxRate,maxRate)
 angle=clamp(angle+rate*dt,-1.25,1.25)
 p.slip=damp(p.slip,slip,12)
 const drag=(.0063-.003*p.crouch)*v*v
 const friction=(.43+.97*soft-.23*ice)*cos(pitch)
 const resistance=p.brake*(12-5*ice+1.5*soft)+v*(.05*abs(rate)+.16*abs(slip)*grip)
 v=clamp(v+dt*(-9.81*sin(pitch)-friction-drag-resistance),brake?1.2:3.4,41)
 let planar=v*cos(pitch)
 p.vx=sin(angle)*planar;p.vs=cos(angle)*planar
 const launch=v*sin(pitch)
 if(p.buffer>0&&p.recover<.7){
 p.vz=launch+4.1+.68*p.crouch;p.h=.0001;p.buffer=0;p.spring=-.78
 }else{
 const ahead=y(x+p.vx*.09,s+p.vs*.09)
 if(p.z+.09*launch-.04>ahead+.107&&v>10&&pitch<.18)p.h=.001
 p.vz=launch
 }
 p.spray=clamp((.85*p.brake+abs(rate)*.51+abs(slip)*.93+.16*soft)*(1+.4*soft-.72*ice),0,1.35)
 }else{
 const resistance=exp(-.004*v*dt)
 p.vx*=resistance;p.vs*=resistance;p.vz=p.vz*resistance-9.81*dt
 p.yaw=damp(p.yaw,angle+p.edge*.42,4)
 if(p.grab>.6)p.hold+=dt
 p.spray=0
 }
 p.x=x+p.vx*dt;p.s=s+p.vs*dt
 const floor=y(p.x,p.s),next=p.z+p.vz*dt
 if(p.h&&next>floor){
 p.air+=dt;p.h=next-floor;p.z=next;v=hypot(p.vx,p.vs,p.vz)
 }else{
 if(p.air>0){
 const impact=max(0,(dx*p.vx+ds*p.vs-p.vz)/hypot(1,dx,ds))
 const loss=abs(angle-p.yaw)+p.grab*.62
 if(p.air>.11){
 p.impact=clamp(impact*.074+loss*.25,0,1);p.spring=min(1.7,impact*.125)
 }
 p.longest=max(p.longest,p.air)
 v=max(3,hypot(p.vx,p.vs)*cos(pitch)+p.vz*sin(pitch)-loss*4)
 if(p.air>.43){
 p.airTotal+=p.air;p.landings++;p.landing=.6
 const clean=impact<12&&loss<.36
 if(clean)p.clean++
 if(p.hold>.16&&clean)p.grabs++
 notify((clean?(p.hold>.16?'GRAB  ':'CLEAN  '):'AIR  ')+p.air.toFixed(1)+'s',0)
 }
 }
 p.hold=p.h=p.air=0;p.z=floor
 }
 p.angle=angle
 p.pitch=damp(p.pitch,clamp(p.h?atan2(p.vz,hypot(p.vx,p.vs)):pitch,-1.08,.34),7.8)
 p.side=damp(p.side,p.h?0:clamp(atan(cross),-.58,.58),7)
 if(p.recover<=0){
 let collision=!p.h&&grade>.91
 for(let a of grid[Math.floor(p.s/10)]??[]){
 if(abs(a.s-p.s)<.61&&abs(a.x-p.x)<.48&&p.h<a.h){collision=true;break}
 }
 if(collision){
 p.recover=1.35;p.crashes++;p.penalty+=2;p.impact=1;v=4
 p.angle=p.yaw=clamp(fall*.85,-1,1);p.vz=min(0,p.vz);p.vx=sin(p.angle)*v;p.vs=cos(p.angle)*v
 notify('IMPACT  +2s',92)
 }
 }
 p.v=v;p.peak=max(p.peak,v)
 return p.s>=end
}
