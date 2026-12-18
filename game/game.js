import {targets} from './targets.js'
import {timeline} from './replay.js'
import {leaderboard} from './board.js'
import {gates,courses,score,fmt,medal,spawn,advance,bits,rowFor} from './challenge.js'
import {flurries} from './weather.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {alpine,y,route,end,clamp} from './world.js'
import {equipment,shadowPass} from './kit.js'
const $=id=>document.getElementById(id),r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,powerPreference:'high-performance'}),scene=new T.Scene,cam=new T.PerspectiveCamera(75,1,.045,2600)
function resize(){r.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2600000/innerWidth/innerHeight)));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize()
const flags=new T.Group();scene.add(flags)
function box(x,h,s,w,b,d,color){
let m=new T.Mesh(new T.BoxGeometry(w,b,d),new T.MeshBasicMaterial({color}));m.position.set(x,h,-s);flags.add(m);return m}

const poles=gates.map(({x,s,width})=>{
 const group=new T.Group();flags.add(group)
 let color=new T.MeshBasicMaterial({color:0xff4914})
 for(let side of [-1,1]){
 const a=x+side*width,b=y(a,s)
 group.add(box(a,b+1.43,s,.073,3.5,.073,0x24354b))
 let banner=box(a+side*.43,b+2,s,.86,2.06,.05,0xff4914)
 banner.material=color;group.add(banner)
 for(let t of [1.67,2.11])group.add(box(a+side*.43,b+t,s-.04,.84,.14,.03,0xffffff))
 }
 return {group,color}
})
const finish=new T.Group();flags.add(finish)
for(let i of [-1,1])finish.add(box(i*15,2,0,.32,10,.32,0xff4914))
for(let i=0;i<60;i++)for(let j=0;j<2;j++)finish.add(box(i*.5-14.75,6+j*.5,0,.5,.5,.45,(i+j)%2?0xffffff:0x122038))
const aim=new T.Vector3(),showTarget=targets(flags)
const board=leaderboard()
let id='sprint',race=true,p=spawn(id),map=courses[id],splitTimes=[],events=[],tick=0,prior=0,rival=null
function gatesView(q){
 flags.visible=race
 if(!race)return
 showTarget(q,map.total,mode==='menu')
 const gate=gates[q.index],endGate=q.index>=map.total
 for(let [i,{group,color}] of poles.entries()){
 group.visible=i>=q.index-1&&i<map.total&&i<q.index+4
 color.color.setHex(i===q.index?0xff4513:0x225586)
 }
 let x=endGate?route(map.end):gate.x,s=endGate?map.end:gate.s
 finish.visible=q.s>map.end-70
 finish.position.set(route(map.end),y(route(map.end),map.end),-map.end)
 aim.set(x,y(x,s)+2.5,-s).project(cam)
 const marker=$('marker')
 marker.style.left=(50+Math.max(-44,Math.min(44,aim.x*50)))+'%'
 marker.style.top=(50-Math.max(-19,Math.min(47,aim.y*50)))+'%'
 marker.style.opacity=Math.min(1,Math.max(0,(s-q.s-5)/7))
 $('range').textContent=endGate?'FINISH':Math.ceil(s-q.s)+' m'
}
const locations=[['Glacier Ridge',0],['The Narrows',249],['Silver Pines',484]]
let start=0
let weather=1,snowfall,wind,thud,low,soundtrack,prevHit=0,prevLand=0

let mode='menu',keys={},ac,gain,mute=false,edgeGain,edgeFilter,world,kit,ready=false,shown=0
function audio(){if(ac)return
ac=new AudioContext;let a=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),b=a.getChannelData(0)
for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1
let noise=ac.createBufferSource(),f=ac.createBiquadFilter();noise.buffer=a;noise.loop=true;gain=ac.createGain();gain.gain.value=0;f.frequency.value=450;wind=f;noise.connect(f).connect(gain).connect(ac.destination);noise.start()
edgeGain=ac.createGain();edgeGain.gain.value=0;edgeFilter=ac.createBiquadFilter();edgeFilter.type='bandpass';noise.connect(edgeFilter).connect(edgeGain).connect(ac.destination)
 thud=ac.createGain();thud.gain.value=0;low=ac.createBiquadFilter();low.frequency.value=123
 noise.connect(low).connect(thud).connect(ac.destination)
 soundtrack=ac.createMediaStreamDestination()
 for(let node of [gain,edgeGain,thud])node.connect(soundtrack)
}
function tone(freq){if(!ac||mute||!freq)return;let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.connect(g).connect(ac.destination);g.gain.value=.09;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.25);o.start();o.stop(ac.currentTime+.25)}

function play(restart=false){
 if(!ready)return
 if(mode==='menu'&&race&&!board.commit()){$('name').focus();$('name').reportValidity();return}
 if(replay.active)exitReplay()
 audio();ac.resume();last=performance.now()
 if(restart||mode!=='pause'){
 
 p=spawn(id,locations[start][1]);replay.reset();shown=0;keys={};$('note').textContent='';$('delta').textContent=''
 splitTimes=[];events=[];tick=prior=0;rival=race?board.rival():null
 }
 queued=false;rem=0;mode='run';document.body.className=race?'live':'live free'
}
function stop(done){
 mode=done?'done':'pause';keys={};document.body.className=done?'complete':'paused';$('again').hidden=done
 const value=score(p),fail=!!p.failed
 const result=done&&race&&!fail?board.finish(rowFor(p,splitTimes),events):null
 $('title').textContent=fail?'WIPEOUT':done?'FINISH':'PAUSED'
 $('go').innerHTML=(done?'RETRY':'RESUME')
 $('tag').textContent=result?(result.pb?'Personal best':'Rank #'+result.rank)+'   /   '+medal(id,value):race?map.title+'   /   '+Math.floor(p.s)+' m':locations[start][0]
 const speed=Math.round(p.peak*3.6)+' km/h peak'
 const gateLine=p.count+' / '+map.total+' gates   ·   '+p.perfect+' centers   ·   '+p.longestChain+' best streak'
 let headline=fail?'No lives left. '+Math.ceil(map.end-p.s)+' m to the finish.':race?fmt(value)+'   ·   +'+p.penalty+'s penalties   ·   −'+p.bonus.toFixed(2)+'s bonus':speed+'   ·   '+p.longest.toFixed(1)+'s best air'
 $('sub').textContent=headline
 $('stats').textContent=race?gateLine:p.clean+' clean landings   ·   '+p.grabs+' grabs   ·   '+p.crashes+' impacts'
 $('tip').textContent=fail?(p.crashes>p.index-p.count?'Brake before the rocks. Release as you exit the turn.':'Aim for orange. The blue gates show the next turns.'):result?(result.prior?'Compared with your best   '+(value>result.prior.time?'+':'')+(value-result.prior.time).toFixed(2)+'s':'Rank #'+result.rank+'   ·   '+map.title):''
 $('choose').hidden=true;$('home').hidden=false;$('watch').hidden=p.time<.2
 if(done)tone(fail?72:980)
}
function intro(){
 if(!ready)return
 race=id!=='free';map=courses[id]
 document.body.className='menu'+(race?'':' practice')
 mode='menu';$('watch').hidden=true;$('stats').textContent='';$('tip').textContent=''
 p=spawn(id,locations[start][1]);$('title').textContent='FROSTLINE'
 $('tag').textContent=race?map.end+' m   /   '+map.total+' gates   /   3 lives':'0'+(start+1)+'   /   '+locations[start][0]
 $('pick').hidden=race;prev='';$('choose').hidden=false;$('home').hidden=$('again').hidden=true
 $('go').innerHTML=(race?'RACE':'DROP IN')
 $('sub').innerHTML=race?'Miss a gate or crash and lose a life.<br>Five gates in a row restore one. Aim for gold to save 0.4s.':['Find your line from the summit to the pines.','Ride the ice into a steep, rocky chute.','Thread the forest and jump the powder rolls.'][start]+'<br>Hold Shift in the air to grab. Release before landing.'
 for(let btn of document.querySelectorAll('[data-course]'))btn.classList.toggle('selected',btn.dataset.course===id)
 $('best').textContent=race?'Gold   '+fmt(map.medals[0])+'    /    Silver   '+fmt(map.medals[1]):Math.round(end-p.s)+' m to base'
 $('board').hidden=!race;board.select(id)
}
$('last').onclick=()=>{start=(start+2)%3;intro()}
$('next').onclick=()=>{start=(start+1)%3;intro()}
for(let b of document.querySelectorAll('[data-course]'))b.onclick=()=>{id=b.dataset.course;intro()}
$('home').onclick=intro
$('go').onclick=()=>play();$('again').onclick=()=>play(true);$('pause').onclick=()=>stop(false)
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('sound').onclick=()=>{mute=!mute;$('waves').setAttribute('d',mute?'M16 9L22 15M22 9L16 15':'M15 8Q19 12 15 16M18 5Q25 12 18 19')}

onkeydown=e=>{
 if(e.target===$('name'))return
 const k=e.key.toLowerCase()
 if(k===' '||k==='enter'||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 if(replay.active){if(k==='escape'||k==='v')exitReplay();else replay.key(k);return}
 if(k==='v')watch()
 else if(k==='r')play(true)
 else if(k==='p'||k==='escape'){if(mode==='run')stop(false);else if(mode==='pause')play();else if(mode==='done')intro()}
 else if(mode!=='run'&&(k===' '||k==='enter'))play()
 else if(mode==='run'&&k===' ')queued=true
 else if(mode==='menu'&&!race&&(k==='arrowright'||k==='arrowleft'))$(k==='arrowright'?'next':'last').click()
 else keys[k]=true
}
let queued=false
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{if(mode==='run')stop(false)}
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);if(b.dataset.k===' ')queued=true;else keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false})
function say(str,f,type){
 $('note').textContent=str;$('note').className=type;shown=p.time+.84;tone(f)
 if(type==='bonus'){
 if(!mute&&ac){
 const o=ac.createOscillator(),g=ac.createGain(),a=ac.currentTime+.066
 o.connect(g).connect(ac.destination);o.frequency.value=f*1.5
 g.gain.setValueAtTime(.043,a);g.gain.exponentialRampToValueAtTime(.001,a+.27);o.start(a);o.stop(a+.3)
 }
 $('chain').animate([{color:'#ffd36a',transform:'scale(1.2)'},{color:'white',transform:'scale(1)'}],{duration:450})
 }
 $('note').animate([{transform:'scale(.76)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.32},{transform:'scale(1)',opacity:1}],{duration:210})
}
let last=0,rem=0,prev=''
const replay=timeline(()=>prev='',()=>soundtrack?.stream.getAudioTracks()[0]?.clone())
function watch(){
 if(p.time<.2)return
 if(mode==='run')stop(false)
 if(p.time<.2||mode==='menu')return
 replay.open(p);document.body.classList.add('replaying')
}
function exitReplay(){replay.close();document.body.classList.remove('replaying');prev=''}
$('watch').onclick=watch;$('exitReplay').onclick=exitReplay
for(let b of document.querySelectorAll('[data-weather]'))b.onclick=()=>{
 weather=+b.dataset.weather;prev=''
 for(let el of document.querySelectorAll('[data-weather]'))el.setAttribute('aria-pressed',el===b)
}

function frame(now){
 let dt=Math.min(.2,Math.max(0,(now-last)/1000));last=now

 if(mode==='run'){
 rem+=dt
 while(rem>=1/120&&mode==='run'){
 rem-=1/120;replay.push(p)
 keys[' ']=queued;queued=false
 if(race){let bit=bits(keys);if(bit!==prior){events.push([tick,bit]);prior=bit}tick++}
 let done=advance(id,p,keys,say)
 if(race&&p.index>splitTimes.length){
 splitTimes.push(score(p))
 const against=rival?.splits?.[p.index-1]
 if(against!==undefined){
 const gap=score(p)-against
 $('delta').textContent=(gap>0?'+':'')+gap.toFixed(2)+'s  /  '+rival.name
 $('delta').style.color=gap<=0?'#80ffd2':'#ffaf92'
 }}
 if(done)stop(true)
 }
 if(race){
 $('timer').textContent=fmt(score(p));$('fill').style.width=Math.min(100,p.s/map.end*100)+'%'
 $('speed').textContent=Math.round(p.v*3.6);$('count').textContent=p.count+' / '+map.total
 $('hearts').textContent='♥'.repeat(p.lives)+'♡'.repeat(map.lives-p.lives)
 $('chain').textContent=p.streak+' streak'
 if(p.time>shown)$('note').textContent=''
 $('chain').style.color=p.streak>=4?'#ffda82':'white'
 $('hearts').classList.toggle('lastLife',p.lives===1)
 
 }}
 let q=replay.active?replay.frame(dt):p
 if(gain){
 const live=(mode==='run'||replay.playing)&&!mute
 const nowA=ac.currentTime
 if(live&&(q.recover>prevHit+.6||q.landing>prevLand+.3)){
 thud.gain.cancelScheduledValues(nowA);thud.gain.setValueAtTime(.26+.57*q.impact,nowA);thud.gain.exponentialRampToValueAtTime(.001,nowA+.295)
 }
 if(!live){thud.gain.cancelScheduledValues(nowA);thud.gain.value=0}
 prevHit=q.recover;prevLand=q.landing
 gain.gain.setTargetAtTime(live?q.v*.007+(weather===2?.08:0):0,nowA,.07)
 wind.frequency.setTargetAtTime(240+q.v*16+60*Math.sin(q.time*1.6),nowA,.08)
 edgeGain.gain.setTargetAtTime(live&&q.h<.06?.018+q.spray*.158+q.impact*.32+.04*Math.abs(q.slip):0,nowA,.036)
 edgeFilter.frequency.setTargetAtTime(1250+q.spray*980-q.impact*480-550*q.snow,nowA,.04)}

 let state=mode+id+weather+replay.active
 if(mode==='run'||replay.active||state!==prev||mode==='menu'&&weather===2){
 $('flash').style.opacity=Math.max(0,q.recover-1)
 const menu=mode==='menu'
 kit(q,menu,dt,weather)
 cam.updateMatrixWorld()
 gatesView(q)
 world(cam,q.x,q.s,q.h,q.yaw,weather)
 snowfall(menu?now*.001:q.time,weather)
 r.render(scene,cam);prev=state
 }
 requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>prev='')
async function init(){
 let tex={},body
 await Promise.all(Object.entries(ASSETS).map(async ([key,url])=>{
 if(key==='rider'){body=(await new GLTFLoader().loadAsync(url)).scene;return}
 let m=tex[key]=await new T.TextureLoader().loadAsync(url)
 if(key!=='pines'){m.wrapS=m.wrapT=(key==='pano'||key==='dusk')?T.MirroredRepeatWrapping:T.RepeatWrapping}
 m.anisotropy=4
 }))
 snowfall=flurries(scene);const shadow=shadowPass(r,scene);world=alpine(scene,tex,shadow);kit=equipment(scene,cam,body,tex,shadow);ready=true;intro()
 $('go').disabled=false;frame(performance.now())
}
init().catch(e=>{console.error(e);$('sub').innerText='Could not load mountain. '+e.message})
