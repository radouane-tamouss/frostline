import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {sin,cos,min,max}=Math
function cloth(color,shiny=false){
 let m=new T.MeshStandardMaterial({color,roughness:shiny?.28:.81,metalness:shiny?.37:.01})
 m.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float grain=fract(sin(dot(floor(vViewPosition.xy*1450.),vec2(41.73,113.56)))*3545.21);
 diffuseColor.rgb*=.84+.29*grain;
 `)
 }
 return m
}
export function hands(cam,scene){
 scene.add(cam)
 const ink=cloth(0x263446),rubber=cloth(0x0b0f14),jacket=cloth(0xff450d),strap=cloth(0x455361),snow=cloth(0xc9d8e4),alloy=cloth(0x9aaabd,true)
 const palms=[]
 for(let side of [-1,1]){
 let hand=new T.Group();cam.add(hand);palms.push(hand)
 function mesh(g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(side*x,y,z);hand.add(o);o.renderOrder=15;return o}
 function pad(x,y,z,w,h,d,r,m){return mesh(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)}
 function rod(a,b,r1,r2,m){
 let p=new T.Vector3(side*a[0],a[1],a[2]),q=new T.Vector3(side*b[0],b[1],b[2])
 let o=mesh(new T.CylinderGeometry(r2,r1,p.distanceTo(q),16),m,0,0,0)
 o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return o}
 // Pole grip, cap, woven retention loop and telescoping shaft.
 rod([-.015,-.111,-.036],[-.038,.094,-.058],.019,.021,rubber)
 rod([-.038,.087,-.058],[-.039,.094,-.059],.027,.025,jacket)
 rod([-.039,.094,-.059],[-.04,.102,-.059],.025,.019,ink)
 rod([-.015,-.1,-.036],[.154,-.94,.04],.009,.005,alloy)
 rod([-.015,-.104,-.036],[.048,-.42,-.008],.01,.008,jacket)
 for(let i=0;i<3;i++)rod([.002+i*.003,-.19-i*.015,-.028],[.003+i*.003,-.197-i*.015,-.027],.0104,.0104,ink)
 let strapPath=new T.CatmullRomCurve3([[-.03,.077,-.058],[.053,.095,-.019],[.102,.031,.039],[.073,-.08,.082],[.024,-.06,.099]].map(([x,y,z])=>new T.Vector3(side*x,y,z)))
 mesh(new T.TubeGeometry(strapPath,24,.0055,6,false),rubber,0,0,0)
 // Separate fingers wrap around the handle with flexible seams.
 pad(.008,0,.004,.129,.148,.116,.046,ink)
 for(let i=0;i<4;i++){
 let h=.052-i*.036,dx=i===3?.012:0
 pad(dx,h,-.054,.112,.038,.074,.017,rubber).rotation.z=.055*side
 pad(dx+.016,h,-.068,.077,.033,.056,.015,strap)
 pad(-.037+dx,h,-.06,.047,.032,.068,.015,ink)
 }
 pad(-.049,.02,-.001,.061,.106,.069,.029,ink).rotation.z=.47*side
 pad(-.063,.054,-.039,.049,.053,.064,.022,rubber)
 pad(.011,.003,.051,.106,.117,.032,.014,rubber)
 for(let j=0;j<4;j++)pad(.013,.042-j*.026,.068,.086,.021,.009,.004,strap)
 for(let i=0;i<2;i++)pad(-.023+i*.015,.039,.075,.008,.034,.004,.001,snow).rotation.z=-.55*side
 // Jacket cuff with ribbing and stitched accent.
 rod([.029,-.031,.048],[.194,-.21,.39],.075,.125,jacket)
 for(let i=0;i<4;i++){
 let a=.048+i*.027
 rod([a*.47,-a*.54,a],[a*.47+.014,-a*.54-.014,a+.026],.079+i*.004,.083+i*.004,[rubber,ink,strap,rubber][i])
 }
 pad(.044,-.004,.144,.066,.041,.015,.006,rubber).rotation.x=.44
 pad(.044,-.001,.152,.034,.009,.009,.003,jacket).rotation.x=.44
 }
 return (p,visible)=>{
 for(let i=0;i<2;i++){
 let hand=palms[i],side=i*2-1
 hand.visible=visible
 if(!visible)continue
 const hf=Math.tan(cam.fov*Math.PI/360),wide=hf*cam.aspect
 let move=side*p.edge,drive=min(1,p.v/14),air=min(1,p.h*1.23)
 let reach=.64+.07*move+.025*p.crouch+.02*sin(p.time*4+side)*drive
 let xpos=.799+.04*move-.12*p.crouch+.04*air
 let ypos=.804+.085*move-.155*air-.08*p.brake+.022*sin(p.time*4.6+side)*drive+.06*p.crouch
 if(side===-1){xpos=xpos*(1-p.grab)+p.grab*.146;ypos=ypos*(1-p.grab)+p.grab*.71}
 hand.position.set(side*xpos*reach*wide,-ypos*reach*hf,-reach)
 hand.scale.setScalar(min(.94,cam.aspect*.62)*hf)
 hand.rotation.set(.14+.15*p.brake+.12*move,-side*.31-.21*p.edge,side*(.13+.24*air)+.3*p.edge-(side<0?.76*p.grab:0))
 }
 }
}
