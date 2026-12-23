import {software} from './soft'
import * as T from 'three'
import {landscape} from './landscape'
import {makeModel} from './models'
const sky=document.querySelector('#sky'),snow=document.querySelector('#snow'),stage=document.querySelector('#stage')
const pi=Math.PI,r=Math.random,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
let W,H,X,Y,D,mobile
function backdrop(){
 let c=sky.getContext('2d'),s=Math.min(devicePixelRatio,2)
 sky.width=W*s;sky.height=H*s;c.scale(s,s);snow.width=W;snow.height=H
 let g=c.createLinearGradient(0,0,0,H)
 ;['#031126','#092642','#194665','#5796ad','#163350'].forEach((k,i)=>g.addColorStop(i/4,k));c.fillStyle=g;c.fillRect(0,0,W,H)
 function glow(x,y,size,col){let g=c.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)}
 glow(X,Y,D*.85,'#47abc790')
 for(let i=0;i<460;i++){let x=r()*W,y=r()*H*.76,b=r()**4*1.6+.3;c.fillStyle='rgba(233,250,255,'+(.2+.66*r())+')';c.beginPath();c.arc(x,y,b*.67,0,7);c.fill();if(b>1.8){glow(x,y,10,'#bdf4ff77');c.fillRect(x-4,y-.3,8,.6);c.fillRect(x-.3,y-5,.6,10)}}
 for(let j=0;j<4;j++){
 let line=x=>H*(.66+j*.067+.05*Math.sin(x/W*9+4*j)+.02*Math.cos(x/W*17+j))
 c.fillStyle=['#244564','#1a3854','#0c2945','#061c36'][j]
 c.beginPath();c.moveTo(0,H);for(let x=0;x<W+4;x+=3)c.lineTo(x,line(x)-r()*6);c.lineTo(W,H);c.fill()
 if(j)for(let x=-6;x<W+35;x+=2+r()*7){
 let y=line(x)+7,h=(.02+r()**3*.047)*H*j*(x<W*.1||x>W*.91?1.75:1)
 c.beginPath();c.moveTo(x,y-h)
 for(let k=1;k<=14;k++){let b=k*h*.012*(.65+r()*.55);c.lineTo(x-b,y-h+k*h/14);c.lineTo(x-b*.41,y-h+k*h/14)}
 for(let k=14;k>=1;k--){let b=k*h*.012*(.65+r()*.55);c.lineTo(x+b,y-h+k*h/14);c.lineTo(x+b*.41,y-h+k*h/14)}c.fill()
 }}
 let floor=Y+D*.4;g=c.createLinearGradient(0,floor-40,0,H);g.addColorStop(0,'#7796af');g.addColorStop(.35,'#344f6d');g.addColorStop(1,'#081831');c.fillStyle=g;c.beginPath();c.moveTo(0,H);c.lineTo(0,floor-18);c.quadraticCurveTo(W*.32,floor+15,W*.64,floor-7);c.lineTo(W,floor-25);c.lineTo(W,H);c.fill()
 c.save();c.translate(X,floor);c.scale(1,.19);glow(0,0,D*.72,'#c4e8ffcc');glow(0,15,D*.49,'#00091fff');glow(0,15,D*.42,'#00091fff');c.restore()
 for(let i=0;i<1000;i++){c.fillStyle='rgba(220,238,255,'+r()*.4+')';c.fillRect(r()*W,floor+r()*(H-floor),r()*2,1)}
 g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#021328aa');g.addColorStop(.31,'#03162a66');g.addColorStop(.6,'transparent');c.fillStyle=g;if(!mobile)c.fillRect(0,0,W,H)
}
let flakes=Array.from({length:135},()=>[r(),r(),r()**3*3+.4])
function flurry(t){let c=snow.getContext('2d');c.clearRect(0,0,W,H);for(let [a,b,size] of flakes){let x=a*W+Math.sin(t*.5+a*40)*18,y=(b*H+t*(6+size*7))%H;c.fillStyle='rgba(245,250,255,'+(.24+.28*a)+')';c.beginPath();c.arc(x,y,size*.65,0,7);c.fill()}}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.03,60),world=new T.Group()
let renderer
try{if(!stage.getContext("webgl2",{alpha:true,antialias:true}))throw Error();renderer=new T.WebGLRenderer({canvas:stage,alpha:true,antialias:true})}catch(e){renderer=null}
scene.add(world);world.add(landscape())
scene.add(new T.HemisphereLight(0xfffaff,0x9fbaff,1.65))
function sun(x,y,z,color,intensity){let l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l)}
sun(-4,7,4,0xffe1b5,2.1);sun(3,3,-5,0xa0e9ff,3.5)
let light=new T.PointLight(0xffa034,3,4);light.position.set(.3,1.2,0);world.add(light)
function mesh(g,m,y=0,p=world){let o=new T.Mesh(g,m);o.position.y=y;p.add(o);return o}
let gold=new T.MeshStandardMaterial({color:0xf1b65c,metalness:.42,roughness:.28})
let tex=document.createElement('canvas');tex.width=2048;tex.height=256
let ctx=tex.getContext('2d');ctx.fillStyle='#58201a';ctx.fillRect(0,0,2048,256)
for(let i=0;i<900;i++){let x=r()*2048,y=r()*256;ctx.strokeStyle=r()>.5?'#f18d4714':'#1c071227';ctx.beginPath();ctx.moveTo(x-500,y);ctx.quadraticCurveTo(x,y+r()*35,x+500,y);ctx.stroke()}
ctx.fillStyle='#ffce7b';ctx.textAlign='center';for(let i=0;i<24;i++){ctx.font=i%2?'48px serif':'88px serif';ctx.fillText(i%2?'✦':'❄',(i+.5)*2048/24,128+(i%2?16:31))}
let map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace
function disk(rad,bot,y,h,m){mesh(new T.CylinderGeometry(rad,bot,h,128),m,y)}
let wood=new T.MeshStandardMaterial({color:0x512019,roughness:.36})
disk(2.47,2.55,-.395,.48,new T.MeshStandardMaterial({map}))
disk(2.55,2.72,-.69,.15,wood);disk(2.72,2.68,-.79,.12,wood);disk(2.67,2.47,-.135,.14,wood)
for(let [y,rad,a] of [[-.065,2.64,.049],[-.2,2.51,.027],[-.60,2.56,.032],[-.75,2.71,.036],[-.83,2.68,.022]])mesh(new T.TorusGeometry(rad,a,12,144),gold,y).rotation.x=pi/2
let glass=mesh(new T.SphereGeometry(3,128,96,0,2*pi,0,Math.acos(-.485)),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 n,v;
void main(){vec3 N=normalize(n);float f=1.-max(0.,dot(N,normalize(v)));float a=.022+.31*pow(f,2.)+.65*pow(f,10.);
vec2 p=N.xy;
float streak=exp(-pow((length(p)-.885)*32.,2.))*smoothstep(.86,.99,dot(normalize(p),vec2(-.76,.65)));
float glint=exp(-pow((length(p)-.91)*55.,2.))*smoothstep(.87,.998,dot(normalize(p),vec2(.92,.39)));
float patch=exp(-dot((p-vec2(-.52,.73))*vec2(4.,11.),(p-vec2(-.52,.73))*vec2(4.,11.)));
gl_FragColor=vec4(mix(vec3(.58,.85,1.),vec3(1.),min(1.,streak+glint+patch+pow(f,7.))),a+streak*.58+glint*.6+patch*.22);}`.replaceAll('pow((length(p)-.885)*32.,2.)','pow(abs(length(p)-.885)*32.,2.)').replaceAll('pow((length(p)-.91)*55.,2.)','pow(abs(length(p)-.91)*55.,2.)')}),1.4,scene);glass.renderOrder=20
let cloud=new T.BufferGeometry(),positions=new Float32Array(480*3),dust=Array.from({length:480},()=>[r()*6.28,Math.sqrt(r()),r(),.045+r()*.1])
cloud.setAttribute('position',new T.BufferAttribute(positions,3))
let points=new T.Points(cloud,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(48./-q.z,1.,12.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.,.98,.93,.86*(1.-smoothstep(.2,.5,length(gl_PointCoord-.5))));}'}));points.frustumCulled=false;world.add(points)
let models=[],items=[],angle=0,velocity=0,drag,movie=0,done,select,spin=0,first=performance.now(),last=0
export function populate(list,click){
 select=click;items=list;models.forEach(m=>{world.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})})
 models=list.map(({type,color},i)=>{
 let m=makeModel(type,color),[x,z,s,a]=[[.12,-.78,1.36,-.15],[-1.15,.64,1,.32],[.95,.8,.89,-.44],[-.28,1.66,.58,.2],[1.64,-.22,.55,-.6],[-1.7,-.41,.62,.5]][i]||[0,0,.5,0]
 if(list.length>6){let j=i<6?i:i-6,b=j*2*pi/(i<6?6:12),l=i<6?.77:1.66;x=l*Math.sin(b);z=l*Math.cos(b);s=i<6?.64:.53;a=b}
 m.position.set(x,.025,z);m.rotation.y=a;m.scale.setScalar(s);world.add(m)
 let shade=mesh(new T.PlaneGeometry(1.8,1.2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(.09,.15,.29,.52*(1.-smoothstep(.05,.5,length(u-.5))));}'}),-.01,m);shade.rotation.x=-pi/2;shade.raycast=()=>{}
 return m})
}
function resize(){W=innerWidth;H=innerHeight;mobile=W<=H;X=W*(mobile?.5:.71);Y=H*(mobile?.691:.5);D=Math.min(W*(mobile?.89:.51),H*(mobile?.5:.79));renderer?.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer?.setSize(W,H);backdrop()}
renderer??=software(stage,world,camera,positions);resize();addEventListener('resize',resize)
stage.onpointerdown=e=>{if(transition)return;drag=[e.clientX,e.clientX,e.clientY];stage.setPointerCapture(e.pointerId)}
stage.onpointermove=e=>{if(!drag||movie)return;velocity=(e.clientX-drag[1])*5/D;angle+=velocity;drag[1]=e.clientX}
stage.onpointerup=e=>{if(drag&&!movie&&Math.hypot(e.clientX-drag[0],e.clientY-drag[2])<6){let ray=new T.Raycaster;ray.setFromCamera({x:e.clientX/W*2-1,y:1-e.clientY/H*2},camera);let hit=ray.intersectObjects(models,true)[0]?.object;while(hit&&hit.parent!==world)hit=hit.parent;if(hit)select(models.indexOf(hit))}drag=null}
export function reveal(cb){movie=performance.now();done=cb;velocity=0;angle=0}
export function stop(){movie=0;angle=0}
let journey,transition=0
export function visit(factory){
 if(transition||journey?.active)return
 journey??=factory(renderer,stage,()=>{transition=0;stop();drag=null;resize()})
 drag=null;velocity=0;angle=0;transition=performance.now()
}
function frame(ms){requestAnimationFrame(frame);let t=ms/1000,dt=Math.min(.06,t-last);last=t;flurry(t)
 if(journey?.active){journey.frame(t,dt);return}
 if(transition&&ms-transition>1550){journey.start();journey.frame(t,dt);return}
 let elapsed=movie?(ms-movie)/1000:0,k=smooth(elapsed/3.7)*(1-smooth((elapsed-5)/2)),intro=smooth((ms-first)/1750)
 if(!drag){angle+=velocity;velocity*=.90}
 world.rotation.y=angle+.07*Math.sin(t*.48)-.42*(1-intro)+2*pi*smooth(elapsed/5.3)
 let size=D+(Math.min(W,H)*1.27-D)*k,dist=13-4*k+1.4*(1-intro),pitch=.171+.07*k
 camera.aspect=W/H;camera.fov=360/pi*Math.atan(3.28*H/size/13);camera.setViewOffset(W,H,(W/2-X)*(1-k),(H/2-Y)*(1-k),W,H)
 camera.position.set(0,1.09+dist*Math.sin(pitch),dist*Math.cos(pitch));camera.lookAt(0,1.09-.37*k,0)
 if(transition){
 let u=smooth((ms-transition)/1550)
 camera.setViewOffset(W,H,(W/2-X)*(1-u),(H/2-Y)*(1-u),W,H)
 camera.position.lerp(new T.Vector3(0,1.05,2.32),u)
 camera.lookAt(0,1.09-.45*u,0)
 document.getElementById('veil').style.opacity=smooth((u-.82)/.18)
 }
 light.intensity=2+4*k;spin+=dt*(.14+k*2.5)
 dust.forEach(([a,radius,h,s],i)=>{let y=((h+10-t*s*.25+spin*.12)%1+1)%1*4.28+.04,l=radius*Math.sqrt(8.73-(y-1.4)**2);positions.set([l*Math.sin(a+spin),y,l*Math.cos(a+spin)],3*i)})
 cloud.attributes.position.needsUpdate=true
 models.forEach(m=>m.userData.animate?.(t));renderer?.render(scene,camera)
 if(elapsed>=7){stop();done()}
}
requestAnimationFrame(frame)
