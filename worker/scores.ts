
import {playerName} from '../game/nickname.js'
export async function scores(request:Request,db:D1Database){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 const error=(status:number)=>Response.json({error:'Invalid request'},{status,headers})
 if(request.method==='POST'){
 if(!request.headers.get('content-type')?.startsWith('application/json'))return error(415)
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return error(403)
 if(Number(request.headers.get('content-length'))>320000)return error(413)
 const body=await request.text()
 if(body.length>320000)return error(413)
 let raw
 try{raw=JSON.parse(body)}catch{return error(400)}
 if(typeof raw?.name!=='string'||!['sprint','descent'].includes(raw.id))return error(400)
 const name=playerName(raw.name)
 if(!name||!/[\p{L}\p{N}]/u.test(name))return error(400)
 const {verify}=await import('../simulation/challenge.js')
 const row=verify(raw.id,raw.events)
 if(!row)return error(422)
 await db.prepare('INSERT INTO results(course,nickname,time,run) VALUES(?,?,?,?) ON CONFLICT(course,nickname) DO UPDATE SET time=excluded.time,run=excluded.run WHERE excluded.time < results.time')
 .bind(raw.id,name.toLowerCase(),Math.round(row.time*100),JSON.stringify({...row,name})).run()
 }else if(request.method!=='GET')return error(405)
 const rows=await db.prepare('SELECT course,run FROM results ORDER BY time,nickname').all<{course:string,run:string}>()
 const board=(id:string)=>rows.results.filter(r=>r.course===id).map(r=>JSON.parse(r.run))
 return Response.json({sprint:board('sprint'),descent:board('descent')},{headers})
}
