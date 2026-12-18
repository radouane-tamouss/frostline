export function playerName(name){
 return String(name??'').normalize('NFKC').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,16)
}
