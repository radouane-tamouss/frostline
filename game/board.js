import {fmt,medal,courses} from './challenge.js'
const $=id=>document.getElementById(id)
import {playerName} from './nickname.js'
const key=name=>playerName(name).toLowerCase()
export function order(rows){return [...rows].sort((a,b)=>a.time-b.time||a.name.localeCompare(b.name))}
export function update(rows,name,row){
 let previous=rows.find(r=>key(r.name)===key(name))
 if(previous&&previous.time<=row.time)return {rows,improved:false}
 return {rows:order([...rows.filter(r=>key(r.name)!==key(name)),{...row,name:playerName(name)}]),improved:true}
}
export function leaderboard(){
 const shared=!!window.FROSTLINE_HOST
 const localKey='Frostline4.results'
 let ephemeral=false,active='sprint',rider='',expanded=false,message=''
 let data={sprint:[],descent:[]}
 function load(){
 try{
 if(!shared){
 let stored=JSON.parse(localStorage.getItem(localKey))
 if(stored&&Array.isArray(stored.sprint)&&Array.isArray(stored.descent))data=stored
 }
 rider=playerName(localStorage.getItem('Frostline4.name'))||rider
 }catch{ephemeral=true}
 }
 load()
 $('name').value=rider
 function mine(id=active){return data[id]?.find(row=>key(row.name)===key(rider))}
 function rank(rows,r){return rows.findIndex(row=>row.time===r.time)+1}
 function view(){
 const id=active,rows=data[id]||[],me=mine()
 $('scope').textContent=shared?'Global · '+courses[id].title:ephemeral?'This session · '+courses[id].title:'This browser · '+courses[id].title
 $('ranking').replaceChildren()
 const list=expanded?rows:rows.slice(0,5)
 if(!expanded&&me&&!list.includes(me))list.push(me)
 for(let row of list){
 const li=document.createElement('li')
 if(row===me)li.className='own'
 for(let v of ['#'+rank(rows,row),row.name,medal(id,row.time),fmt(row.time)]){
 const x=document.createElement('span');x.textContent=v;li.append(x)
 }
 li.title=row.hits+' gates · '+row.perfect+' centers · '+row.grabs+' grabs'
 $('ranking').append(li)
 }
 $('empty').hidden=!!rows.length
 $('all').hidden=rows.length<=5
 $('all').textContent=expanded?'Top five':'All '+rows.length+' players'
 let rival=me?rows.filter(r=>r.time<me.time).at(-1):rows[0]
 const next=courses[id].medals.filter(v=>!me||v<me.time).at(-1)
 $('target').textContent=message||(rival?'Chase '+rival.name+'  ·  '+fmt(rival.time):next?medal(id,next)+' target  ·  '+fmt(next):'Personal best  ·  '+fmt(me.time))
 $('badge').textContent=rider+(me?'   /   #'+rank(rows,me):'')
 }
 $('all').onclick=()=>{expanded=!expanded;view()}
 function commit(){
 rider=playerName($('name').value);$('name').value=rider
 if(!/[\p{L}\p{N}]/u.test(rider)){$('name').setCustomValidity('Enter a nickname with at least one letter or number.');return false}
 $('name').setCustomValidity('')
 try{localStorage.setItem('Frostline4.name',rider)}catch{ephemeral=true}
 message='';view();return true
 }
 $('name').oninput=()=>$('name').setCustomValidity('')
 $('name').onfocus=e=>e.target.select()
 $('name').onchange=commit
 $('name').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(commit()){e.target.blur();$('go').click()}else e.target.reportValidity()}if(e.key==='Escape'){e.target.value=rider;e.target.blur()}}
 async function refresh(){
 if(!shared)return
 try{
 const resp=await fetch('/scores',{cache:'no-store'})
 if(!resp.ok)throw Error()
 data=await resp.json();message=''
 }catch{message='Shared board unavailable'}
 view()
 }
 if(shared)setInterval(()=>{
 if(!document.hidden&&document.body.classList.contains('menu')&&!$('board').hidden)refresh()
 },12000)
 window.addEventListener('storage',e=>{if(!shared&&e.key===localKey){const old=rider;load();rider=old;view()}})
 return {
 select(id){active=id==='free'?'sprint':id;expanded=false;message='';view();refresh()},
 commit,
 rival(){const me=mine(),rows=data[active];return me?rows.filter(r=>r.time<me.time).at(-1)||me:rows[0]},
 finish(row,events){
 const id=active,name=rider,prior=mine()
 const result=update(data[id],name,row)
 if(!shared){
 data[id]=result.rows
 try{localStorage.setItem(localKey,JSON.stringify(data))}catch{ephemeral=true}
 }else{
 message='Checking run…'
 fetch('/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name,events})}).then(async res=>{
 if(!res.ok)throw Error()
 data=await res.json();message='';view()
 }).catch(()=>{message='Time not saved. Try again.';view()})
 }
 view()
 return {pb:result.improved,prior,rank:rank(result.rows,result.rows.find(r=>key(r.name)===key(name)))}
 }
 }
}
