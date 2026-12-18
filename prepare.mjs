import fs from 'node:fs'
import {buildSync} from 'esbuild'
const read=p=>fs.readFileSync(p,'utf8')
const files=fs.readdirSync('public/ridge').filter(f=>/\.(glb|jpg|png)$/.test(f))
const assets=Object.fromEntries(files.map(f=>[f.split('.')[0],'/ridge/'+f]))
buildSync({entryPoints:['game/game.js'],minify:true,bundle:true,outfile:'public/ridge/game.js',banner:{js:'window.FROSTLINE_HOST=true;const ASSETS='+JSON.stringify(assets)+';'}})
let page=read('game/layout.html').replace('data:font/woff2;base64,FONTDATA','/ridge/race.woff2').replace('<script>CODEDATA</script>','<script src="/ridge/game.js"></script>').replace('<title>', '<link rel="icon" href="/favicon.svg"><meta name="description" content="Carve through alpine gates, beat your best and race friends on the public leaderboard."><title>')
fs.writeFileSync('worker/game-page.js','export default '+JSON.stringify(page))
for(let f of ['physics','challenge'])fs.copyFileSync('game/'+f+'.js','simulation/'+f+'.js')
// Worker checks only terrain cells touched by the skier. Preserve the client Float32 interpolation.
const source=read('game/world.js')
let terrain=source.slice(source.indexOf('const {sin'),source.indexOf('function build()'))
 .replace('1200,trees=[]','1200').replace(/let field=.*/,'const cells=new Map()')
 .replace(/field\[(.*?)\]/g,'height($1)')
let cell=source.slice(source.indexOf(' let s=j*.5-50'),source.indexOf(' mask[k]=')).replace(' for(let i=0;i<W;i++){','').replace('field[k]=','return ')
let crags=source.split('\n').find(l=>l.startsWith('const crags='))
fs.writeFileSync('simulation/world.js',terrain+'\n'+crags+'\nexport {trees} from "./trees.js"\nfunction height(key){if(!cells.has(key)){if(cells.size>=90000)cells.clear();cells.set(key,Math.fround(calc(key%W,floor(key/W))))}return cells.get(key)}\nfunction calc(i,j){\n'+cell+'}\n')
