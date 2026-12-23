import {populate,reveal,stop} from './scenery'
const $=id=>document.getElementById(id)
const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>'
$('home').insertAdjacentHTML('afterbegin',svg(Array.from({length:6},(_,i)=>'<path stroke-width="1.15" transform="rotate('+i*60+' 12 12)" d="M12 12V1m-3 3 3 3 3-3M10 2l2 2 2-2"/>').join('')))
const plus=svg('<path d="M5 12h14M12 5v14"/>'),play=svg('<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none"/>')
$('create').insertAdjacentHTML('afterbegin',plus);$('preview').insertAdjacentHTML('afterbegin',play)
$('hint').insertAdjacentHTML('afterbegin',svg('<path d="M9 6C-2 7-1 16 12 16s14-9 3-10M8 13l4 3-4 3"/>'))
const demo=[['cottage','#bc3728','Mia','I still think about that snowy weekend when the power went out and we made pancakes by candlelight.'],['snowman','#cb2336','Noah','Next time we build a snowman, I’m bringing a spare scarf. You can keep mine.'],['fox','#126963','Ella','Thank you for always walking me home the long way so we could talk a little longer.'],['train','#b42122','Sam','Here’s to another year of missing our stop because we’re laughing too hard.']].map(([type,color,from,message])=>({type,color,from,message}))
populate(demo,i=>read(i))
const modal=$('modal'),primary=$('create'),secondary=$('preview'),extra=$('extra'),sound=$('sound')
let id=new URLSearchParams(location.search).get('g'),data,enabled=false,ac,timer,idx=0,toastTimer,playing=false
const saved=()=>JSON.parse(localStorage.snowbound||'{}')
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3800)}
function audioUI(){sound.innerHTML=svg('<path d="M3 9h4l5-4v14l-5-4H3z"/>'+(enabled?'<path d="M16 9q3 3 0 6m3-9q6 6 0 12"/>':'<path d="m16 10 5 5m0-5-5 5"/>'));sound.setAttribute('aria-label',enabled?'Mute music':'Turn music on')}
audioUI()
function bell(f){if(!enabled)return;let osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;osc.frequency.value=f;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.06,t+.03);gain.gain.exponentialRampToValueAtTime(.0001,t+2.4);osc.connect(gain).connect(ac.destination);osc.start();osc.stop(t+2.5)}
sound.onclick=()=>{ac??=new AudioContext();enabled=!enabled;audioUI();if(enabled){ac.resume();let next=()=>bell(261.63*2**([0,7,12,16,14,7,9,4,5,12,16,19,17,12,7,2][idx++%16]/12));next();timer=setInterval(next,615)}else{clearInterval(timer);ac.suspend()}}
function dialog(tag,title,body){modal.innerHTML='<button class=circle id=close aria-label="Close">×</button><div class=tag>'+tag+'</div><h2 id=heading></h2>'+body+'<div role=alert id=error></div>';$('heading').textContent=title;$('close').onclick=()=>modal.close();if(!modal.open)modal.showModal();modal.scrollTop=0}
function button(label,fn){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
$('help').onclick=()=>{dialog('Snowbound','How it works','<p>Tap a path to walk, drag to turn, or use the arrow keys. Tap each cottage and collect its star. The wrapped gifts hold memories.</p><p><b>1. Create a globe.</b> Choose your name and a winter sky. Save your private owner link for Christmas.</p><p><b>2. Invite friends.</b> Anyone with site access and your invite link can add a miniature with a note or photo. Each globe holds 18.</p><p><b>3. Open on December 25, 2026.</b> From midnight UTC, shake your phone or tap Reveal to see the memories. Only the owner can open them.</p><button class=primary id=got>Got it</button>');$('got').onclick=()=>modal.close();if(!data)modal.append(button('Preview reveal',()=>{modal.close();movie()}))}
$('home').onclick=()=>location.assign('/')
function action(label,fn){extra.style.display='flex';extra.textContent=label;extra.onclick=fn}
async function api(path,body,method=body?'POST':'GET'){
 let res=await fetch('/api/'+path,{method,headers:{'content-type':'application/json','x-key':saved()[id]?.key||''},body:JSON.stringify(body)})
 let json=await res.json();if(!res.ok)throw Error(json.error);return json
}
function form(fn){$('form').onsubmit=async e=>{e.preventDefault();let b=e.target.querySelector('.primary');b.disabled=true;try{await fn()}catch(e){$('error').textContent=e.message}finally{b.disabled=false}}}
function create(){
 dialog('New globe','Make it yours','<form id=form><label>Your first name<input id=name maxlength=18 required placeholder="Zahra" autocomplete=given-name></label><label>Winter sky<select id=theme><option>Midnight blue</option><option>Rose dusk</option><option>Northern lights</option></select></label><button class=primary>Create my globe</button></form>')
 form(async()=>{let name=$('name').value.trim(),theme=$('theme').value,{id:newID,key}=await api('create',{name,theme});localStorage.snowbound=JSON.stringify({...saved(),[newID]:{key,name}});id=newID;history.pushState({},'', '/?g='+id);await load();share()})
}
function share(){
 dialog('Invitation','Bring friends in','<p>Send the invitation link to friends who have access to this site. A private site must be shared first.</p><input readonly aria-label="Invitation link" id=link><button class=primary id=copy>Copy invite link</button><p>Your owner link lets you open memories on another device. Keep it private.</p><button class=outline id=backup>Copy private owner link</button>')
 let url=location.origin+'/?g='+id;$('link').value=url
 for(let b of ['copy','backup'])$(b).onclick=async()=>{let text=url+(b==='backup'?'#owner='+saved()[id].key:'');try{await navigator.clipboard.writeText(text);$(b).textContent='Copied'}catch{let field=document.createElement('input');field.value=text;field.readOnly=true;$(b).after(field);field.select()}}
}
async function photo(file){
 if(!file)return ''
 let im=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,800/Math.max(im.width,im.height));c.width=im.width*scale;c.height=im.height*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
 for(let q of [.84,.67,.48,.28,.14]){let result=c.toDataURL('image/jpeg',q);if(result.length<=153600)return result}
 throw Error('Choose a smaller photo.')
}
function add(){
 if(data.items.length>=18)return toast('This globe is full.')
 let colors=['#ce3242','#157a70','#e7992d','#7295ef','#ad6aba','#ec8c97'],color=colors[0]
 dialog('Keepsake','Leave a memory','<form id=form><label>Miniature<select id=type>'+['Snowman','Fox','Bunny','Cottage','Bench','Train','Person'].map(t=>'<option value="'+t.toLowerCase()+'">'+t+'</option>').join('')+'</select></label><label>Accent color</label><div class=row id=colors></div><label>From<input id=from maxlength=60 placeholder="Anonymous"></label><label>Your memory<textarea id=message rows=3 maxlength=1200 placeholder="Remember when…"></textarea></label><label>Photo (optional)<input id=photo type=file accept="image/*"></label><button class=primary>Place inside the globe</button></form>')
 colors.forEach((col,i)=>{let b=button('',()=>{color=col;document.querySelector('.active').classList.remove('active');b.classList.add('active')});b.style.background=col;b.className='swatch'+(i?'':' active');b.ariaLabel=['Red','Teal','Amber','Blue','Purple','Pink'][i];$('colors').append(b)})
 form(async()=>{let item={type:$('type').value,color,from:$('from').value,message:$('message').value,photo:await photo($('photo').files[0])};await api(id,item);modal.close();toast('Your keepsake is inside the globe.');await load()})
}
function read(i){
 let list=data?.items||demo,item=list[i];if(!item)return
 let locked=data&&(!data.owner||!data.open)
 dialog(data?item.type:'Sample memory',locked?'A little secret':('From '+(item.from||'Anonymous')),'<p id=note></p>')
 $('note').textContent=locked?(data.owner?'This memory opens December 25 at midnight UTC.':'Only the globe owner can read this memory.'):item.message
 if(item.photo){let img=document.createElement('img');img.src=item.photo;img.alt='Shared memory';modal.append(img)}
 if(!locked&&list.length>1){let next=button('Next memory · '+(i+1)+' of '+list.length,()=>read((i+1)%list.length));next.className='primary';modal.append(next)}
 if(data?.owner){let remove=button('Remove keepsake',async()=>{if(remove.textContent!=='Confirm permanent removal'){remove.textContent='Confirm permanent removal';return}try{await api(id+'/'+item.id,undefined,'DELETE');modal.close();await load()}catch(e){$('error').textContent=e.message}});remove.className='small';modal.append(remove)}
}
function movie(){
 if(playing||modal.open||document.body.classList.contains('inside'))return
 if(data&&(!data.open||!data.owner||!data.items.length))return toast('No memories are ready to open yet.')
 playing=true;document.body.classList.add('movie');$('exit').textContent=data?'End reveal':'End preview'
 reveal(()=>{playing=false;document.body.classList.remove('movie');read(0)})
}
$('exit').onclick=()=>{stop();playing=false;document.body.classList.remove('movie')}
let listening=false
function motion(){if(listening)return;listening=true;let previous=0
 addEventListener('devicemotion',e=>{let a=e.accelerationIncludingGravity;if(!a)return;let val=Math.hypot(a.x,a.y,a.z);if(previous&&Math.abs(val-previous)>17&&!document.hidden)movie();previous=val})}
function shake(){dialog('Christmas magic','Shake to reveal','<p>Give your phone a gentle shake, or open the memories with a tap.</p><button class=primary id=now>Reveal now</button>');$('now').onclick=()=>{modal.close();movie()}
 if(window.DeviceMotionEvent?.requestPermission){let b=button('Enable shake',async()=>{try{if(await DeviceMotionEvent.requestPermission()==='granted'){motion();modal.close();toast('Shake your phone to reveal')}}catch{$('error').textContent='Tap Reveal now instead.'}});modal.append(b)}else{modal.close();movie()}}
async function load(){
 let g=await api(id);data=g;secondary.style.display='flex';primary.className='primary';$('enter').className='secondary';populate(g.items,read)
 $('sky').style.filter=g.theme==='Rose dusk'?'hue-rotate(90deg)':g.theme==='Northern lights'?'hue-rotate(-38deg)':''
 $('tag').textContent=g.items.length+' of 18 keepsakes'
 $('title').innerHTML='<span></span>’s<br><em>snow globe</em>';$('title').firstChild.textContent=g.name
 $('title').style.fontSize=g.name.length>10?'min(8vw,6vh)':''
 $('desc').textContent=g.owner?(g.open?'Tap a miniature to read its memory.':'Your memories open on December 25 at midnight UTC.'):'Choose a miniature and leave a secret note or photo inside.'
 let ready=g.owner&&g.open&&g.items.length
 primary.innerHTML=ready?play+'Reveal memories':plus+'Add a memory';primary.onclick=ready?shake:add
 secondary.textContent=g.owner?'Invite friends':'Create my globe';secondary.onclick=g.owner?share:create
 if(ready){action('Add a memory',add);if(!window.DeviceMotionEvent?.requestPermission)motion()}
 else action('Refresh globe',()=>load().catch(e=>toast(e.message)))
}
primary.onclick=create;secondary.onclick=movie
if(id){
 if(/^#owner=[a-f0-9-]{36}$/.test(location.hash)){localStorage.snowbound=JSON.stringify({...saved(),[id]:{key:location.hash.slice(7),name:'My globe'}});history.replaceState({},'',location.pathname+location.search)}
 load().catch(e=>toast(e.message))
 setInterval(()=>{if(!document.hidden&&!modal.open&&!playing&&data&&!data.open)load().catch(()=>{})},45000)
}else{
 if(Object.keys(saved()).length)action('My globes',()=>{dialog('Snowbound','My globes','<div class=stack id=list></div>');for(let [k,g] of Object.entries(saved()))$('list').append(button(g.name,()=>location.assign('/?g='+k)))})
 if(!window.DeviceMotionEvent?.requestPermission)motion()
}
window.onpopstate=()=>location.reload()
import {visit} from './scenery'
import {village} from './village'
$('enter').onclick=()=>{
 if(id&&!data)return toast('Wait for your globe to load.')
 document.body.classList.add('inside')
 visit((renderer,stage,leave)=>village(renderer,stage,leave,{
 toast,bell,modal,dialog,read,items:()=>data?.items||demo,
 sound:()=>{sound.click();return enabled},enabled:()=>enabled
 }))
}
