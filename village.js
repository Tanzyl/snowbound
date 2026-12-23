import * as T from 'three'
import {makeModel} from './models'
import {software} from './soft'
const $=id=>document.getElementById(id),P=Math.PI,V=T.Vector3
const wood=0x783e32,pine=0x14515a,cream=0xffeaca,red=0xc53e32,gold=0xffce65
export function village(gl,stage,leave,ui){
 const scene=new T.Scene(),town=new T.Group(),room=new T.Group(),cam=new T.PerspectiveCamera(48,1,.07,105)
 scene.add(town,room,new T.HemisphereLight(0xfff2ec,0x96b5ff,1.65))
 const sun=new T.DirectionalLight(0xffdbab,2);sun.position.set(-6,12,5);scene.add(sun)
 const rim=new T.DirectionalLight(0x99dfff,2.5);rim.position.set(3,6,-8);scene.add(rim)
 scene.fog=new T.FogExp2(0x638abe,.035)
 const renderer=gl.isWebGLRenderer?gl:software(stage,scene,cam,null)
 const mats=new Map(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),cone=new T.ConeGeometry(1,1,10)
 const animated=[],spots=[],blocks=[],keys=new Set(),found=new Set()
 function piece(g,c,x,y,z,w,h,d,parent=town,lit=false){
 let key=c+':'+lit
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.85}))
 const o=new T.Mesh(g,mats.get(key));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const box=(...args)=>piece(cube,...args),dot=(...args)=>piece(ball,...args)
 function model(type,col,x,z,s){
 let o=makeModel(type,col);o.position.set(x,.025,z);o.scale.setScalar(s);town.add(o);animated.push(o);return o
 }
 function spot(obj,x,z,label,action,inside=false){spots.push({obj,x,z,label,action,inside})}
 function lamp(parent,x,y,z){
 let l=new T.PointLight(0xffab45,5,5);l.position.set(x,y,z);parent.add(l)
 }
 function tree(x,z,h,festive=false){
 box(wood,x,h*.16,z,.24,h*.32,.24)
 for(let j=0;j<4;j++){
 let y=h*(.35+j*.16),w=h*(.25-.036*j)
 piece(cone,j%2?pine:0x16434d,x,y,z,w,h*.39,w)
 piece(cone,0xb9d8f2,x,y+.065*h,z,w*.91,h*.31,w*.91)
 if(festive)for(let i=0;i<12;i++){
 let a=i*.524+j*.3;dot(i%3?gold:red,x+Math.sin(a)*w,y-h*.166,z+Math.cos(a)*w,.088,.088,.088,town,true)
 }}
 }
 piece(new T.CylinderGeometry(17,17,.65,80),0x9ab4d4,0,-.33,0,1,1,1)
 for(let i=0;i<58;i++){
 let a=i*2.4,r=12.8+(i%6)*.66;tree(Math.sin(a)*r,Math.cos(a)*r,2.4+i%5)
 }
 for(let x of [-1,1])for(let z of [1,4,8,-5])tree(x*(8.6+Math.cos(z)),z,3.5+Math.sin(z))
 for(let i=-10;i<=10;i++)for(let j=-1;j<=1;j++){
 box(0x738fac,j*.83,.001,i,.8,.024,.97)
 if(Math.abs(i)>1)box(0x738fac,i,.001,3+j*.83,.97,.024,.8)
 }
 for(let i of [-1,1])for(let z of [6.5,1,-4]){
 let x=i*1.8
 box(0x243244,x,1,z,.11,2,.11);box(gold,x,2,z,.32,.5,.32,town,true)
 piece(cone,0x26384d,x,2.38,z,.36,.35,.36);lamp(town,x,1.8,z)
 }
 for(let j=0;j<2;j++)for(let i=0;i<31;i++){
 let x=(i-15)*.4,y=3.9+.035*x*x,z=2-5*j
 dot(i%4?[gold,cream][i%2]:red,x,y,z,.066,.095,.066,town,true)
 box(0x394254,x,y+.11,z,.43,.025,.025).rotation.z=.07*x
 }
 tree(0,-3,5.1,true);blocks.push([0,-3,1,1])
 function star(parent,x,y,z){
 let shape=new T.Shape()
 for(let i=0;i<10;i++){let a=i*P/5,r=i%2?.18:.41;shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))}
 let o=piece(new T.ExtrudeGeometry(shape,{depth:.08,bevelThickness:.025,bevelSize:.025,bevelSegments:1}),gold,x,y,z,1,1,1,parent,true)
 return o
 }
 const topper=star(town,0,5.32,-3)
 const names=['Bakery','Post office','Hearth cottage'],notes=[
 'Zahra, the last cinnamon bun is yours. I saved the one with the most icing.',
 'Of all the places a letter could go, I’m glad this one found you.',
 'If you ever need a quiet evening, the fire is lit and the chair by the window is yours.']
 const houses=[[-5,-1],[5,-1],[0,-8]]
 houses.forEach(([x,z],i)=>{
 const o=model('cottage',['#ad2636','#196457','#975032'][i],x,z,4.45)
 blocks.push([x,z,2.56,2.15]);spot(o,x,z+2.65,'Enter '+names[i],()=>enter(i))
 })
 const bench=model('bench','#a64627',-5,5,1.65)
 spot(bench,-5,6,'Look under the bench',()=>letter('A folded map','Follow the lanterns to the bakery and the post office. The last star is in the cottage behind the Christmas tree.'))
 const fox=model('fox','#207a65',5,5,1.1)
 spot(fox,5,5.85,'Follow the fox',()=>{foxTrail=true;goal.set(8,0,2);ui.toast('Look for the little white ears in the pines.')})
 const bunny=model('bunny','#b23e37',7,-7,1)
 spot(bunny,7,-6,'Open the woodland letter',()=>letter('Behind the pines','You found the quietest place in the village, Zahra. Stay a little. You can hear the train from here.'))
 for(let r of [11.3,11.95])piece(new T.TorusGeometry(r,.05,6,120),0x4a4450,0,.04,0,1,1,1).rotation.x=P/2
 for(let i=0;i<104;i++){let a=i*2*P/104;box(wood,11.62*Math.sin(a),.015,11.62*Math.cos(a),.16,.06,1.16).rotation.y=a}
 const train=model('train','#bc2534',0,0,2),player=model('person','#b42235',0,7,1.22)
 const people=['#2c6688','#138368','#e99122'].map(c=>model('person',c,0,0,.95))
 const shadows=[player,fox,bunny,bench,...people,...spots.slice(0,3).map(s=>s.obj)].map(o=>{
 let r=o.scale.x*.51
 return [o,dot(0x819cb9,0,.032,0,r,.014,r*.7)]
 })
 const playerPos=player.position,goal=playerPos.clone(),ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0)
 const gifts=new T.Group();town.add(gifts)
 function presents(){
 gifts.clear()
 for(let i=spots.length-1;i>=0;i--)if(spots[i].gift)spots.splice(i,1)
 ui.items().forEach((item,i)=>{
 let a=i*2.4,r=1.6+Math.floor(i/6)*.59,x=Math.sin(a)*r,z=-3+Math.cos(a)*r
 let g=new T.Group();gifts.add(g);g.position.set(x,0,z)
 box(item.color,0,.24,0,.52,.48,.52,g);box(gold,0,.25,0,.11,.51,.54,g);box(gold,0,.25,0,.54,.51,.1,g)
 spot(g,x,z,'Open gift '+(i+1),()=>ui.read(i));spots.at(-1).gift=true
 })
 }
 function letter(title,text){ui.dialog('For Zahra',title,'<p>'+text+'</p>')}
 let foxTrail=false,previous=0,inside=-1,near,pending,drag,angle=0,start=0,finale=0,width,height,spark
 const outside=new V(),focus=new V(),savedAngle={value:0}
 function score(){$('stars').textContent='★'.repeat(found.size)+'☆'.repeat(3-found.size);$('stars').ariaLabel=found.size+' of 3 stars'}
 function collect(){
 if(!found.has(inside)){found.add(inside);score();ui.bell(660);setTimeout(()=>ui.bell(880),180)}
 spark.visible=false
 letter(names[inside],notes[inside])
 if(found.size===3&&!finale)ui.modal.addEventListener('close',()=>{if(inside>=0)exitRoom();celebrate()},{once:true})
 }
 function enter(i){
 outside.set(houses[i][0],.03,houses[i][1]+3.25);
 inside=i;savedAngle.value=angle;angle=0
 playerPos.set(0,.03,1.65);goal.copy(playerPos);room.add(player);room.visible=true;town.visible=false
 $('back').textContent='Village';spark.visible=!found.has(i)
 for(let j=0;j<3;j++)themes[j].visible=j===i
 ui.toast(names[i]+' · '+(found.has(i)?'Read the note again':'Find the gold star'))
 }
 function exitRoom(){
 inside=-1;town.add(player);town.visible=true;room.visible=false;playerPos.copy(outside);goal.copy(outside);angle=savedAngle.value;$('back').textContent='Globe';pending=near=null
 }
 const themes=[new T.Group(),new T.Group(),new T.Group()]
 room.add(...themes);room.visible=false
 for(let i=-6;i<=6;i++)box(i%2?0x995336:0x87432b,0,-.07,i*.5,7,.14,.49,room)
 for(let i=0;i<12;i++){
 box(i%2?wood:0x934c32,0,i*.33,-3.2,7,.325,.2,room)
 for(let s of [-1,1])box(wood,3.45*s,i*.33,-.9,.15,.32,4.6,room)
 }
 for(let s of [-1,1]){
 box(0x8dc9e8,2*s,2.2,-3.07,1.55,1.85,.1,room,true)
 box(wood,2*s,2.2,-2.98,.08,1.85,.1,room);box(wood,2*s,2.2,-2.98,1.55,.08,.1,room)
 }
 box(red,0,.01,.65,3.4,.024,3.1,room)
 box(wood,0,.54,-1.55,4.9,1.08,1.2,room);box(0xe0a460,0,1.11,-1.55,5.1,.13,1.35,room)
 for(let i=0;i<8;i++){
 dot(0xe49644,-2+i*.55,1.32,-1.58,.25,.16,.35,themes[0])
 box(cream,i%2?1.5:-1.5,1.2+.053*i,-1.5,.85,.05,.58,themes[1]).rotation.y=i*.14
 box(0xff8c27,Math.sin(i)*.45,1.48,-2.48,.22,.65,.22,themes[2],true).rotation.z=Math.sin(i)*.38
 }
 box(0x342433,0,1.76,-2.81,2.55,1.72,.4,themes[2])
 box(wood,0,2.7,-2.65,3,.2,.8,themes[2])
 lamp(room,0,2,-.4);spark=star(room,0,1.9,-1.25)
 spot(room.children.find(o=>o.isMesh&&o.position.y===1.11),0,-.36,'Read the letter',collect,true)
 spot(spark,0,-.36,'Take the star',collect,true)
 const sparks=Array.from({length:66},(_,i)=>dot(i%2?gold:cream,0,0,0,.055,.055,.055,town,true))
 function celebrate(){
 finale=performance.now()/1000;playerPos.set(0,.03,2);goal.copy(playerPos);angle=0
 ;[392,493.88,587,784,987,1174].forEach((f,i)=>setTimeout(()=>ui.bell(f),i*280))
 ui.toast('Merry Christmas, Zahra! All three stars are home.')
 }
 function distance(s){return Math.hypot(s.x-playerPos.x,s.z-playerPos.z)}
 function use(s){if(!s)return;pending=null;goal.copy(playerPos);s.action()}
 $('use').onclick=()=>use(near)
 $('music').onclick=()=>{$('music').textContent=ui.sound()?'Sound on':'Sound off'}
 $('back').onclick=()=>{
 pending=near=drag=null;keys.clear()
 if(inside>=0)return exitRoom()
 api.active=false;$('veil').style.opacity=0;document.body.classList.remove('inside');$('toast').textContent='';leave()
 }
 function press(e){
 if(!api.active||ui.modal.open)return
 if(e.key==='Escape')$('back').click()
 if(e.key.toLowerCase()==='e')use(near)
 keys.add(e.key.toLowerCase())
 }
 addEventListener('keydown',press);addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',()=>keys.clear());ui.modal.addEventListener('close',()=>keys.clear())
 stage.addEventListener('pointerdown',e=>{if(api.active){stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle]}})
 stage.addEventListener('pointermove',e=>{if(drag&&inside<0)angle=drag[2]-(e.clientX-drag[0])*.009})
 stage.addEventListener('pointercancel',()=>drag=null)
 stage.addEventListener('pointerup',e=>{
 if(!api.active||!drag)return
 let dist=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null;if(dist>7)return
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 const options=spots.filter(s=>s.inside===(inside>=0)&&s.obj.visible)
 let hit=ray.intersectObjects(options.map(s=>s.obj),true)[0]?.object
 pending=null;foxTrail=false
 while(hit&&!pending){pending=options.find(s=>s.obj===hit);hit=hit.parent}
 if(pending){if(inside>=0||spots.indexOf(pending)<3||distance(pending)<1.8)return use(pending);goal.set(pending.x,.03,pending.z)}
 else{let v=ray.ray.intersectPlane(plane,new V());if(v)goal.copy(v)}
 })
 function move(dt,t){
 let x=+keys.has('d')+keys.has('arrowright')-keys.has('a')-keys.has('arrowleft')
 let z=+keys.has('s')+keys.has('arrowdown')-keys.has('w')-keys.has('arrowup')
 if(foxTrail&&playerPos.x>7.65){foxTrail=false;goal.set(8,0,-6)}
 if(x||z){foxTrail=false;pending=null;goal.copy(playerPos).add(new V(x,0,z).applyAxisAngle(new V(0,1,0),angle))}
 if(inside>=0){goal.x=Math.max(-2.95,Math.min(2.95,goal.x));goal.z=Math.max(-.48,Math.min(2.65,goal.z))}
 else{goal.y=0;goal.clampLength(0,10.58)}
 let v=goal.clone().sub(playerPos);v.y=0
 const walking=v.length()>.04
 if(walking){
 player.rotation.y=Math.atan2(v.x,v.z);v.clampLength(0,dt*4.2)
 let valid=(x,z)=>inside>=0||!blocks.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h)
 let old=playerPos.clone()
 if(valid(playerPos.x+v.x,playerPos.z))playerPos.x+=v.x
 if(valid(playerPos.x,playerPos.z+v.z))playerPos.z+=v.z
 if(old.equals(playerPos)){goal.copy(playerPos);pending=null}
 }
 playerPos.y=.04+(walking?.065*Math.abs(Math.sin(t*10)):0)
 player.rotation.z=walking?.075*Math.sin(t*10):0
 if(pending&&distance(pending)<.84)use(pending)
 near=spots.filter(s=>s.inside===(inside>=0)&&s.obj.visible&&distance(s)<1.92).sort((a,b)=>distance(a)-distance(b))[0]
 $('use').hidden=!near
 if(near)$('use').textContent=inside>=0?(spark.visible?'Take the star':'Read the letter'):near.label
 }
 const api={active:false,start(){
 goal.copy(playerPos);
 api.active=true;start=performance.now()/1000;score();presents()
 $('music').textContent=ui.enabled()?'Sound on':'Sound off'
 ui.toast('Tap to walk or enter a house · Drag to turn')
 },frame(t,dt){
 if(width!==innerWidth||height!==innerHeight){width=innerWidth;height=innerHeight;renderer.setSize(width,height)}
 let u=Math.max(0,1-(t-start)/1.85)
 $('veil').style.opacity=Math.max(0,1-(t-start)*2)
 if(!ui.modal.open)move(Math.min(.38,t-previous),t);previous=t
 animated.forEach(o=>o.userData.animate(t))
 let a=-t*.24
 train.position.set(11.62*Math.sin(a),.09,11.62*Math.cos(a));train.rotation.y=a
 people.forEach((o,i)=>{let b=t*.36+i*2;o.position.set(5.8*Math.sin(b),.05+.04*Math.abs(Math.sin(t*8)),3.4+i*.74);o.rotation.y=Math.cos(b)>0?P/2:-P/2;o.rotation.z=.07*Math.sin(t*8)})
 spark.rotation.y=topper.rotation.y=.65*Math.sin(t*2);spark.position.y=1.95+.1*Math.sin(3*t)
 let elapsed=t-finale,show=finale&&elapsed<10
 sparks.forEach((o,i)=>{o.visible=!!show;if(!show)return;let b=i*2.4+elapsed*.45,r=1+(i%9)*.55;o.position.set(r*Math.sin(b),((elapsed+i*.21)%4)*2,r*Math.cos(b)-3)})
 cam.aspect=width/height;cam.fov=width<height?59:48;cam.updateProjectionMatrix()
 const roomView=inside>=0,zoom=roomView?6:10+u*u*13+(show?3:0)
 focus.copy(playerPos);focus.y=roomView?1:.65
 if(roomView){focus.x*=.28;focus.z=-.36}
 else{focus.x-=Math.sin(angle)*1.55;focus.z-=Math.cos(angle)*1.55+u*5}
 cam.position.set(focus.x+Math.sin(angle)*zoom,focus.y+zoom*(roomView?.58:.74)+u*5,focus.z+Math.cos(angle)*zoom)
 cam.lookAt(focus)
 houses.forEach(([x,z],i)=>{let v=new V(x-playerPos.x,0,z-playerPos.z).applyAxisAngle(new V(0,1,0),-angle);spots[i].obj.visible=!(v.z>1&&v.z<8&&Math.abs(v.x)<2.55)})
 for(let [o,shadow] of shadows){shadow.position.x=o.position.x;shadow.position.z=o.position.z;shadow.visible=o.visible}
 renderer.render(scene,cam)
 }}
 return api
}
