import {reset,step} from './physics.js'
import {y,route} from './world.js'
export const courses={
 sprint:{title:'Sprint',end:374,total:9,lives:3,medals:[28,32,38]},
 descent:{title:'Descent',end:1200,total:30,lives:3,medals:[73,88,105]},
 free:{title:'Freeride',end:1200,total:0,lives:0}
}
export const gates=[3,10,5,9,10,-3,-16,-5,-4,6,3,9,2,7,-9,-12,-6,-2,-5,4,-3,11,7,10,-2,-11,-4,-8,-2,-5].map((x,i)=>({x,s:i===4?182:32+40*i,width:i<3?3.75:i<9?3.45:i<20?3.2:3}))
export const fmt=t=>{let a=Math.round(t*100);return Math.floor(a/6000)+':'+((a%6000)/100).toFixed(2).padStart(5,'0')}
export const score=p=>Math.round((p.time+p.penalty-p.bonus)*100)/100
export const medal=(id,t)=>['Gold','Silver','Bronze'][courses[id].medals.findIndex(limit=>t<=limit)]||'Finisher'
export function spawn(id,start=0){
 const p=reset(),s=id==='free'?start:0,x=s?route(s):0
 return Object.assign(p,{s,x,z:y(x,s),pitch:Math.atan((y(x,s+1)-y(x,s-1))*.5),lives:courses[id].lives,streak:0,longestChain:0,perfect:0,bonus:0,failed:0})
}
const bitKeys=['a','d','w','s','shift',' ']
export const bits=k=> +(k.a||k.arrowleft||0)|((k.d||k.arrowright)<<1)|((k.w||k.arrowup)<<2)|((k.s||k.arrowdown)<<3)|(k.shift<<4)|(k[' ']<<5)
export function controls(b){return Object.fromEntries(bitKeys.map((key,i)=>[key,!!(b&(1<<i))]))}
export function advance(id,p,keys,emit=()=>{}){
 const map=courses[id]
 let crashes=p.crashes,grabs=p.grabs
 step(p,1/120,keys,()=>{})
 if(id==='free')return p.s>=map.end
 function lose(reason){
 p.lives--;p.streak=0
 emit(reason+'   +'+(reason==='MISSED'?3:2)+'s   −1 ♥',98,'hit')
 if(!p.lives)p.failed=1
 }
 if(p.crashes>crashes)lose('IMPACT')
 if(p.failed)return true
 if(p.grabs>grabs){p.bonus+=.65;emit('GRAB  −0.65s',970,'bonus')}
 let gate=gates[p.index]
 if(gate&&p.index<map.total&&p.s>=gate.s){
 p.index++
 const error=Math.abs(gate.x-p.x)
 if(error>gate.width){p.penalty+=3;lose('MISSED')}
 else{
 p.count++;p.streak++;p.longestChain=Math.max(p.longestChain,p.streak)
 const perfect=error<=1.25
 if(perfect){p.perfect++;p.bonus+=.4}
 const heal=p.streak%5===0&&p.lives<3
 if(heal)p.lives++
 emit(heal?'STREAK   +1 LIFE':perfect?'CENTER   −0.40s':p.streak+' IN A ROW',heal?1120:perfect?880:490+p.streak*16,heal||perfect?'bonus':'gate')
 }
 }
 return !!p.failed||p.s>=map.end
}
export const rowFor=(p,splits)=>({time:score(p),hits:p.count,perfect:p.perfect,chain:p.longestChain,grabs:p.grabs,splits})
// Re-simulate compact input changes so the optional shared board never accepts a client-supplied time.
export function verify(id,events){
 if(!['sprint','descent'].includes(id)||!Array.isArray(events)||events.length>24000)return null
 let prev=-1
 for(const ev of events){
 if(!Array.isArray(ev)||ev.length!==2||!Number.isInteger(ev[0])||ev[0]<=prev||!Number.isInteger(ev[1])||ev[1]<0||ev[1]>63)return null
 prev=ev[0]
 }
 const p=spawn(id),splits=[]
 let j=0,k=controls(0)
 for(let tick=0;tick<120*600;tick++){
 if(events[j]?.[0]===tick)k=controls(events[j++][1])
 const done=advance(id,p,k)
 if(p.index>splits.length)splits.push(score(p))
 if(done)return p.failed||j!==events.length?null:rowFor(p,splits)
 }
 return null
}
