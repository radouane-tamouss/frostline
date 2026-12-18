import * as T from 'three'
// Snow moves through a camera-centered volume in world coordinates, including during replay.
export function flurries(scene){
 const g=new T.BufferGeometry()
 const points=new Float32Array(5900*3)
 for(let i=0;i<points.length;i++)points[i]=Math.random()*36
 g.setAttribute('position',new T.BufferAttribute(points,3))
 const uniforms={clock:{value:0},weather:{value:0}}
 const flurry=new T.Points(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
 uniform float clock,weather; varying float opacity;
 void main(){
 float gust=.46*sin(clock*2.+position.x)+.06*position.y;
 float snow=weather==2.?1.:.18;
 vec3 wind=vec3(-3.8*clock+gust,-clock*(1.05+position.z*.047),clock*.31);
 vec3 q=mod(position+wind-cameraPosition+18.,36.)-18.;
 float d=length(q);
 vec4 mv=viewMatrix*vec4(cameraPosition+q,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((15.+position.x)*snow/max(.05,-mv.z),.6,32.);
 opacity=(1.-smoothstep(10.,18.,d))*smoothstep(.4,1.8,d)*(.38+position.x*.013);
 }`,fragmentShader:`varying float opacity;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(1.,.99,.964,opacity*(1.-smoothstep(.01,.25,dot(q,q))));}`}))
 flurry.frustumCulled=false;scene.add(flurry)
 return (time,weather)=>{uniforms.clock.value=time;uniforms.weather.value=weather;g.setDrawRange(0,weather===2?5900:650)}
}
