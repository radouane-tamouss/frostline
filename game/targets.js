import * as T from 'three'
import {gates} from './challenge.js'
import {y} from './world.js'
export function targets(parent){
 const gem=new T.Group()
 const frame=new T.Mesh(new T.TorusGeometry(.45,.052,8,4),new T.MeshBasicMaterial({color:0xffae1e}))
 gem.add(frame)
 const core=new T.Mesh(new T.OctahedronGeometry(.266),new T.MeshStandardMaterial({color:0xffbd0f,emissive:0xff7600,emissiveIntensity:.69,flatShading:true}))
 core.scale.set(.78,1.28,.78);gem.add(core)
 const rim=new T.Mesh(new T.TorusGeometry(.514,.023,8,4),new T.MeshBasicMaterial({color:0xfff4c2}))
 gem.add(rim)
 const light=new T.Sprite(new T.SpriteMaterial({map:glow(),transparent:true,blending:T.AdditiveBlending,color:0xffaa18,opacity:.65,depthWrite:false}))
 light.scale.setScalar(2.5);gem.add(light)
 parent.add(gem)
 // Gate markers are cosmetic and stay at ski height in the recorded timeline.
 return (p,total,menu)=>{
 const g=gates[p.index]
 gem.visible=!!g&&p.index<total&&!menu&&g.s-p.s>1.5
 if(!gem.visible)return
 gem.position.set(g.x,y(g.x,g.s)+1.22+.1*Math.sin(3*p.time),-g.s)
 core.rotation.y=p.time*2.48
 gem.scale.setScalar(Math.min(1.16,.68+(g.s-p.s)*.018))
 }
}
function glow(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d'),d=ctx.createRadialGradient(48,48,1,48,48,48)
 d.addColorStop(0,'white');d.addColorStop(.52,'rgba(255,240,190,.32)');d.addColorStop(1,'transparent')
 ctx.fillStyle=d;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
