const {sin,cos,min,max,abs,floor,exp,sqrt}=Math
export const clamp=(x,l,h)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t
let seed=841
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const values=Float32Array.from({length:65536},()=>rand()*2-1)
function hash(x,y){return values[(x&255)+((y&255)<<8)]}
function smooth(t){return t*t*(3-2*t)}
function n(x,y){let i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
const bell=a=>exp(-a*a)
export const line=s=>9*sin(s*.016)+4.5*sin(s*.036)
export const route=s=>line(s)+9*bell((s-180)/43)-10*bell((s-610)/48)
export const end=1200
const W=521,N=3001,half=130
const cells=new Map()
function idx(x,s){return Math.round((s+50)*2)*W+Math.round((x+half)*2)}
export function y(x,s){
 let a=clamp((x+half)*2,0,W-1.001),b=clamp((s+50)*2,0,N-1.001),i=floor(a)+floor(b)*W
 let u=a%1,v=b%1
 return u+v<1?height(i)+u*(height(i+1)-height(i))+v*(height(i+W)-height(i)):
 height(i+W+1)+(1-u)*(height(i+W)-height(i+W+1))+(1-v)*(height(i+1)-height(i+W+1))
}
// Positive values are loose powder. Negative values mark wind-scoured hardpack.
export function surface(x,s){
 return clamp(.28+.8*n(x*.063+5,s*.038)+.31*n(x*.16,s*.092)-1.14*bell((s-91+.85*x)/12)-.96*bell((s-251-.62*x)/19)-1.22*bell((s-668+.6*x)/17),-1,1)
}

const crags=[[-3,-14,20,8,7],[15,21,17,9,9],[67,-16,21,10,15],[97,26,29,9,21],[137,-7,24,8,13],[180,line(180)-2,19,5,10],[213,13,25,10,15],[235,-21,28,9,20],[272,-8,11,5,4],[316,-18,37,9,9],[420,18,22,6,6],[547,-15,29,10,13],[580,19,34,12,22],[610,line(610)+2,23,7,14],[651,-25,33,10,16],[675,11,33,9,12],[722,-19,27,8,17],[757,8,18,6,7],[943,-10,19,6,7],[1000,5,11,4,5],[1080,-23,30,11,15],[1114,12,21,8,8]]
export {trees} from "./trees.js"
function height(key){if(!cells.has(key)){if(cells.size>=90000)cells.clear();cells.set(key,Math.fround(calc(key%W,floor(key/W))))}return cells.get(key)}
function calc(i,j){
 let s=j*.5-50,c=line(s),bowl=bell((s-28)/61)+bell((s-495)/83)+bell((s-1020)/85)
 let base=-.508*s+3.3*cos(.031*s)+.86*sin(s*.078)-6*Math.tanh((s-47)*.075)-5*Math.tanh((s-276)*.12)-4*Math.tanh((s-724)*.13)
 let width=13+18*bowl+4*sin(s*.043)+5*cos(s*.018)

 let x=i*.5-half,k=j*W+i,d=x-c,ad=abs(d)
 let a=n(x*.026,s*.025),b=n(.091*x,.076*s),f=n(.205*x,.202*s),g=n(.61*x,.48*s)
 let flank=max(0,ad-width+a*6+b*2-10*smooth(clamp((s-300)/100,0,1))),wall=smooth(clamp(flank/14,0,1))
 let mass=flank*(.26+.17*cos(s*.014)+.17*sin(x*.064)+.21*a)
 let ridge=wall*((s>340?5:10)+7*a+5*b+3*f+1.3*g)
 let spire=0
 for(let [z,X,l,w,H] of crags){
 if(abs(z-s)>l*1.5||abs(x-X)>w*1.8)continue
 let q=((s-z)/l)**2+((x-X)/w)**2
 spire+=H*max(0,1-q+.18*b+.1*f+.04*g)**.76
 }
 let stone=clamp(wall+spire*.26,0,1)
 let cut=n(x*.71+s*.21,s*.42)+.47*n(x*1.12,s*1.04)
 let shelves=Math.tanh(3*sin((mass+ridge+spire)*1.94+.18*s+.51*x))
 let out=mass+ridge+spire+stone*(.81*cut+.35*shelves+.64*f)
 let ripple=.62*b+.128*f+.033*g+.1*sin(.43*x+.21*s+a*3)
 return base+1.9*a+ripple+out+1.92*bell((s-81)/4.9)*bell((x-8)/8)+1.55*bell((s-511)/4.8)*bell((x-2)/7)+1.85*bell((s-39)/5.9)*bell((x-3)/8)+1.45*bell((s-365)/6)*bell((x+4)/7)+1.5*bell((s-805)/6)*bell((x-1)/9)
}
