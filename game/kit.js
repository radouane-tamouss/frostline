import {powder,tracks} from './powder.js'
import {hands} from './hands.js'
import * as T from 'three'
import {clamp,mix,rand,y,exposure} from './world.js'
const {sin,cos,max,min,abs,exp}=Math
export function equipment(scene,cam,body,tex,shadow){
 const gloves=hands(cam,scene)
 const rig=new T.Group();scene.add(rig);rig.add(body)
 const ambient=new T.HemisphereLight(0xf0f7ff,0xabceff,1.76)
 const sun=new T.DirectionalLight(0xfff3e6,2.5);sun.position.set(8,6,-3)
 scene.add(ambient,sun)
 const pieces=Object.fromEntries(body.children.map(o=>[o.name,o]))
 const skis=[]
 let mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{noise:{value:tex.snow_02_disp},sun:{value:1}},vertexShader:`
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 p;uniform sampler2D noise;uniform float sun;
 void main(){
 float u=p.x,v=-p.z;
 float a=texture2D(noise,p.xz*4.).r;
 float b=texture2D(noise,p.xz*13.).r;
 float stripe=v+abs(u)*.75;
 vec3 c=mix(vec3(.025,.066,.112),vec3(.025,.24,.31),smoothstep(.52,1.12,v));
 if(stripe>.891)c=vec3(.97,.26,.055);
 if(abs(stripe-.858)<.005||abs(stripe-.84)<.004)c=vec3(.93);
 if(abs(stripe-.949)<.013&&abs(u)<.032)c=vec3(.07,.08,.11);
 if(abs(u)>.076||v>1.095)c=vec3(.05,.06,.07);
 c+=.19*(b-.55);
 c=mix(c,vec3(.84,.92,.97),smoothstep(.68,.78,a*.7+b*.3+.13*abs(u)*11.-.14*v));
 gl_FragColor=vec4(c*mix(vec3(.48,.64,.85),vec3(1.),sun),1.);
 }`})
 for(let i of [-1,1]){
 let g=new T.PlaneGeometry(1,1,6,96),pos=g.attributes.position
 for(let j=0;j<pos.count;j++){
 let d=pos.getY(j)*1.99+.115,u=pos.getX(j)
 let width=.138+.023*d*d
 if(d>1.012)width*=Math.sqrt(max(.005,1-((d-1.012)/.098)**2))
 pos.setXYZ(j,u*width,.018+max(0,d-.78)**2*1.32+max(0,-d-.68)**2*.85+.005*cos(u*3),-d)
 }
 let ski=new T.Mesh(g,mat);ski.rest=pos.array.slice();ski.position.x=i*.16;skis.push(ski);rig.add(ski)
 }
 const plume=powder(scene)
 const local=new T.Vector3(),axis=new T.Vector3(),marks=tracks(scene)
 return (p,menu,dt,weather)=>{
 const {x,s,z,yaw,angle,h,edge,crouch,recover,impact,v}=p
 let light=exposure(x,s,weather)
 sun.color.setHex(weather===1?0xffb371:0xfff3e6)
 ambient.color.setHex(weather===1?0xadc5fa:0xf0f7ff)
 ambient.intensity=weather===1?1.32:1.76
 mat.uniforms.sun.value=light;sun.intensity=light*2.55
 let lean=.64*(p.load-.5)*min(1,v/11)+.14*edge,bend=.103*crouch+.117*impact+.06*abs(edge)+.08*min(h,1)+.056*p.grab+p.legs
 let pitch=p.pitch
 let a=.72*sin(yaw),b=.72*cos(yaw)
 let groundPitch=Math.atan((y(x+a,s+b)-y(x-a,s-b))/1.44)
 let contact=max(0,1-h*3)
 let bootPitch=mix(pitch,clamp(groundPitch,-1.12,.53),contact)
 rig.position.set(x,z+.035,-s);rig.rotation.order='YXZ';rig.rotation.set(bootPitch,-yaw,p.side*.76-lean*.13)
 if(!body.userData.shadowOnly){
 body.userData.shadowOnly=true
 body.traverse(m=>m.layers.set(1))
 skis.forEach(m=>m.layers.enable(1))
 }
 let shell=pieces.Shell
 shell.position.set(lean*.54,.815-bend,.15+bend*.37)
 shell.rotation.set(-.22*crouch-bend*.45,0,-lean*.48)
 for(let i of [-1,1]){
 let id=i===1?'R':'L',ski=skis[i===1?1:0]
 let boot=pieces['Boot'+id],thigh=pieces['Thigh'+id],arm=pieces['Arm'+id]
 let offset=clamp((y(x+i*.16*cos(yaw),s-i*.16*sin(yaw))-y(x,s))-.16*i*sin(p.side),-.08,.08)*max(0,1-h*4)
 ski.position.set(i*(.16+.081*p.brake-.035*p.grab),offset+(i<0?.26:.09)*p.grab,-.076*i*edge-.11*p.grab)
 ski.rotation.order='YXZ'
 ski.rotation.set(.012*sin(s*2+i)+min(h,3)*.027+p.grab*(i<0?.25:.08),.013*i-.07*edge+.21*i*p.brake+.076*i*p.grab,-lean*.95+i*.17*p.grab)
 // Flex both ends up against the exact terrain triangles under the edges.
 ski.updateWorldMatrix(true,false)
 let matrix=ski.matrixWorld,vertices=ski.geometry.attributes.position
 axis.set(0,1,0).transformDirection(matrix)
 for(let row=0;row<=96;row++){
 let correction=0
 for(let col of [0,6]){
 let idx=(row*7+col)*3
 local.fromArray(ski.rest,idx).applyMatrix4(matrix)
 correction=max(correction,(y(local.x,-local.z)+.012-local.y)/max(axis.y,.48))
 }
 for(let col=0;col<=6;col++){
 let k=row*7+col;vertices.setY(k,ski.rest[k*3+1]+min(.25,correction)+.21*(i<0?p.left:p.right)*Math.abs(ski.rest[k*3+2]))
 }}
 vertices.needsUpdate=true
 boot.position.set(ski.position.x,.03+ski.position.y,ski.position.z);boot.rotation.x=bend*1.1;boot.rotation.y=ski.rotation.y
 thigh.position.set(i*.16,.526+ski.position.y-.16*bend,-.14-.47*bend-.13*p.grab)
 thigh.rotation.set(-bend*2.25,lean*.62,-lean*.79)
 arm.position.set(.246*i+lean*.75,1.24-bend-.1*crouch,.15+bend*.37-.26-.11*crouch)
 arm.rotation.set(.22*crouch+i*.34*edge-(i<0?.49*p.grab:0),0,i*min(.78,h*.42)+lean*.55+(i<0?.94*p.grab:0))
 if(i<0){arm.position.y-=.155*p.grab;arm.position.z-=.125*p.grab}
 }
 plume(p,weather,light)
 marks(p);shadow.draw(rig.position,weather)
 let shake=(sin(s*2.3)*.0025+cos(4.2*s)*.0028*max(0,-p.snow))*v/22+sin(p.time*40)*impact*.036
 let heading=angle*.73+yaw*.11,look=clamp(.56*pitch-.208,-.88,-.295)
 let back=.175+.12*crouch
 cam.position.set(x+lean*.58*cos(heading)-back*sin(heading),z+1.37-bend+shake,-s+back*cos(heading)+lean*.58*sin(heading))
 cam.position.y=max(cam.position.y,y(cam.position.x,-cam.position.z)+.48)
 cam.rotation.order='YXZ'
 cam.rotation.set(menu?-.396:look-.054*impact+shake,-heading,-lean*.53+p.side*.18+shake)
 cam.fov=(cam.aspect<1?91:78)+min(9,v*.33)
 cam.updateProjectionMatrix()
 gloves(p,!menu)
 
 }
}

export function shadowPass(r,scene){
 const depth=new T.WebGLRenderTarget(512,512)
 depth.depthTexture=new T.DepthTexture(512,512)
 const sunCam=new T.OrthographicCamera(-3,3,3,-3,.1,50)
 sunCam.layers.set(1)
 const matrix=new T.Matrix4(),material=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 return {map:depth.depthTexture,matrix,draw(position,weather){
 sunCam.position.copy(position).add(weather===1?new T.Vector3(8.7,1.5,-15):new T.Vector3(15,11.4,-4.8))
 sunCam.lookAt(position)
 sunCam.updateMatrixWorld()
 matrix.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)
 scene.overrideMaterial=material;r.setRenderTarget(depth);r.render(scene,sunCam);r.setRenderTarget(null);scene.overrideMaterial=null
 }}
}

