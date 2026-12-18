import {mix,y,clamp} from './world.js'
const $=id=>document.getElementById(id)
export function timeline(invalidate,getAudio){
 let frames=[],n=0,at=0,playing=false,speed=1,active=false,rec=null,stream=null
 let canvas=document.querySelector('canvas')
 const end=()=>frames.at(-1)?.time||0
 function label(){
 $('backplay').textContent=playing?'Pause':at>=end()?'Restart':'Play'
 $('track').value=at
 $('stamp').textContent=at.toFixed(1)+' / '+end().toFixed(1)+'s'
 $('slow').textContent=speed+'×'
 }
 function seek(x){at=clamp(x,0,end());label();invalidate()}
 function finishRecording(){
 if(rec&&rec.state!=='inactive')rec.stop()
 }
 function record(){
 if(rec)return finishRecording()
 const type=['video/mp4;codecs=avc1.42002a,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!type){$('capture').textContent='Unavailable';return}
 if(at>=end()-.04)at=0
 let chunks=[]
 try{
 stream=canvas.captureStream(30)
 const audio=getAudio();if(audio)stream.addTrack(audio)
 rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:11000000})
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onstop=()=>{
 const blob=new Blob(chunks,{type}),a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='Frostline-'+Date.now()+'.'+(type.includes('mp4')?'mp4':'webm')
 if(blob.size)a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 stream.getTracks().forEach(t=>t.stop());rec=null;$('capture').textContent='Save clip'
 }
 rec.start();playing=true;$('capture').textContent='Stop & save';label()
 }catch(e){rec=null;stream?.getTracks().forEach(t=>t.stop());$('capture').textContent='Unavailable'}
 }
 $('capture').hidden=!canvas.captureStream||!window.MediaRecorder
 $('capture').onclick=record
 $('track').oninput=e=>{playing=false;seek(+e.target.value)}
 $('backplay').onclick=()=>{if(at>=end())at=0;playing=!playing;label();invalidate()}
 $('slow').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;label()}
 return {
 reset(){frames=[];n=0},
 push(p){if(n++%4===0)frames.push({...p})},
 open(p){
 if(!frames.length||end()<p.time)frames.push({...p})
 $('track').max=end()
 active=true;playing=true;speed=1;seek(end()-10)
 },
 close(){active=false;playing=false;finishRecording()},
 key(k){if(k===' '||k==='enter')$('backplay').click()
 if(k==='arrowleft'||k==='arrowright'){playing=false;seek(at+(k==='arrowright'?.25:-.25))}
 },
 get active(){return active},get playing(){return playing},
 frame(dt){
 if(playing){
 at=Math.min(end(),at+dt*speed)
 if(at>=end()){playing=false;finishRecording()}
 label()
 }
 let i=clamp(Math.floor(at*30),0,frames.length-1)
 while(i>0&&frames[i].time>at)i--
 while(i<frames.length-1&&frames[i+1].time<=at)i++
 let A=frames[i],B=frames[i+1]
 if(!B)return A
 let u=clamp((at-A.time)/(B.time-A.time),0,1),out={}
 for(let k in A)out[k]=mix(A[k],B[k],u)
 return out
 }}
}