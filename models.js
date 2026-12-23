import * as THREE from 'three';

// Painted wooden miniatures. Batch all the static pieces of each moving part
// by surface finish, so that a whole figurine costs just a handful of draws.
const shapes = new Map();
function shape(id, build) {
  if (!shapes.has(id)) shapes.set(id, build());
  return shapes.get(id);
}
const ball = () => shape('ball', () => new THREE.SphereGeometry(1, 18, 12));
const bead = () => shape('bead', () => new THREE.SphereGeometry(1,10,8));
const tube = ratio => shape('tube'+ratio, () => new THREE.CylinderGeometry(ratio,1,1,20));
const ring = ratio => shape('ring'+ratio, () => new THREE.TorusGeometry(1,ratio,8,24));
const cube = () => shape('cube', () => {
  const g = new THREE.BoxGeometry(1,1,1,4,4,4);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(p,i);
    for(const k of ['x','y','z']) if(Math.abs(v[k])===.25) v[k]*=1.68;
    const c=v.clone().clampScalar(-.42,.42);
    const d=v.sub(c).normalize();
    c.addScaledVector(d,.08);
    p.setXYZ(i,c.x,c.y,c.z);
    n.setXYZ(i,d.x,d.y,d.z);
  }
  return g;
});
const gable = () => shape('gable', () => {
  const p=new THREE.Shape();
  p.moveTo(-.5,0);p.lineTo(.5,0);p.lineTo(0,1);p.closePath();
  return new THREE.ExtrudeGeometry(p,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
});
const half=Math.PI/2;
const white='#fff9e9',snow='#f7fcff',coal='#251d2c',pine='#14534b',green='#287464',
      honey='#ffbd46',gold='#db8631',rose='#ff998c',red='#bf2733',wood='#84442c',dark='#492434',light='#ce7742';
export function makeModel(type, color='#dc3545') {
  const accent=color || red, root=new THREE.Group(), batches=new Map(), motions=[];
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72});
  const lamp=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const matrix = new THREE.Matrix4(), norm=new THREE.Matrix3(), v=new THREE.Vector3();
  let part=root;
  function moving(x,y,z,animate) {
    part=new THREE.Group();
    part.position.set(x,y,z);root.add(part);
    const joint=part;
    motions.push(t=>animate(joint,t));
  }
  function put(geometry,c,x,y,z,w,h,d,rz=0,rx=0,ry=0,glow=false) {
    if (!batches.has(part)) batches.set(part,[null,null]);
    const batch=batches.get(part);
    const b=batch[+glow] ??= {pos:[],normal:[],color:[],index:[]};
    const col=new THREE.Color(c);
    matrix.makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ'));
    matrix.scale(new THREE.Vector3(w,h,d));
    matrix.setPosition(x,y,z);
    norm.getNormalMatrix(matrix);
    const {position,normal}=geometry.attributes, offset=b.pos.length/3;
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(matrix);
      b.pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(norm);
      b.normal.push(v.x,v.y,v.z);
      b.color.push(col.r,col.g,col.b);
    }
    const idx=geometry.index;
    for(let i=0;i<(idx?idx.count:position.count);i++) b.index.push(offset+(idx?idx.getX(i):i));
  }
  const oval=(c,x,y,z,a,b=a,d=a,rz=0,rx=0,ry=0,glow=false)=>put(Math.max(a,b,d)<.1?bead():ball(),c,x,y,z,a,b,d,rz,rx,ry,glow);
  const box=(c,x,y,z,w,h,d,rz=0,rx=0,ry=0,glow=false)=>put(cube(),c,x,y,z,w,h,d,rz,rx,ry,glow);
  const cyl=(c,x,y,z,r,h,ratio=1,rz=0,rx=0)=>put(tube(ratio),c,x,y,z,r,h,r,rz,rx);
  const hoop=(c,x,y,z,r,thick,rx=0)=>put(ring(thick),c,x,y,z,r,r,r,0,rx);
  const both=f=>{f(-1);f(1)};
  function eyes(y,x,z,r=.035){
    both(s=>{
      oval(coal,s*x,y,z,r,r*1.23,r*.67);
      oval(white,s*x-r*.22,y+r*.4,z+r*.6,r*.25);
    });
  }
  function muffler(y,r){
    oval(accent,0,y,0,r,.089,r*.93);
    oval(accent,.152,y-.126,r*.84,.068,.18,.046,.31);
    box(honey,.19,y-.234,r*.89,.117,.03,.042,.31);
    both(s=>box(accent,.20+s*.023,y-.29,r*.88,.025,.067,.024,.31));
  }
  function wreath(x,y,z,r){
    hoop(pine,x,y,z,r,.29);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      oval(i%2?green:pine,x+Math.sin(a)*r,y+Math.cos(a)*r,z+.01,r*.32,r*.44,r*.24,-a);
      if(i%3===1) oval(honey,x+Math.sin(a)*r,y+Math.cos(a)*r,z+r*.34,r*.13);
    }
    both(s=>oval(red,x+s*r*.31,y+r*.96,z+r*.42,r*.39,r*.24,r*.22,s*.35));
    oval(red,x,y+r*.98,z+r*.53,r*.22);
  }

  if(type==='cottage'){
    box('#92472d',0,.32,0,1.02,.64,.81);
    put(gable(),'#b95832',0,.63,0,1.02,.49,.81);
    for(let j=0;j<7;j++) {
      const y=.066+j*.088;
      box(j%2?'#bc603c':'#c66a45',0,y,0,1.04,.084,.828);
    }
    both(s=>{
      box(dark,s*.49,.32,0,.07,.64,.872);
      // Paired leaded windows and snowy sills.
      const x=s*.326;
      box(wood,x,.345,.432,.253,.30,.043);
      box('#ffbf57',x,.345,.46,.195,.242,.018,0,0,0,true);
      box(wood,x,.345,.473,.02,.252,.018);
      box(wood,x,.345,.473,.202,.019,.018);
      box(white,x,.195,.47,.287,.04,.079);
      box(wood,s*.528,.34,0,.042,.31,.34);
      box('#ffbb50',s*.553,.34,0,.016,.245,.272,0,0,0,true);
      box(wood,s*.566,.34,0,.017,.255,.023);
      box(wood,s*.566,.34,0,.017,.02,.28);
      box(white,s*.55,.182,0,.083,.044,.38);
      const slant=-s*.75;
      box(dark,s*.302,.88,0,.902,.112,1.04,slant);
      box(snow,s*.34,.938,0,.925,.123,1.063,slant);
      for(let j=0;j<7;j++) {
        const u=j/6;
        oval(snow,s*(.043+u*.59),1.212-u*.55,.515,.086,j%3===1?.105:.075,.056);
        oval(['#ffe788','#ff6246','#a5fff0'][j%3],s*(.05+u*.54),1.037-u*.50,.532,.025,.03,.025,0,0,0,true);
      }
      oval(snow,s*.432,.05,.39,.208,.05,.112);
    });
    box(wood,0,.231,.448,.292,.472,.055);
    box(accent,0,.22,.49,.23,.428,.055);
    box(white,0,.037,.545,.332,.074,.157);
    wreath(0,.306,.526,.068);
    oval(honey,.075,.163,.526,.023);
    cyl('#ffdb78',0,.8,.432,.088,.04,1,0,half);
    oval('#ffdc78',0,.80,.455,.085,.085,.01,0,0,0,true);
    hoop(wood,0,.8,.457,.093,.19);
    box(wood,0,.8,.467,.017,.17,.018);box(wood,0,.8,.467,.17,.017,.018);
    box(wood,.325,1.034,-.175,.165,.432,.18);
    box(dark,.325,1.239,-.175,.209,.084,.213);
    box(snow,.325,1.286,-.175,.211,.052,.22);
    for(let i=0;i<3;i++) {
      moving(.325,1.285,-.175,(joint,t)=>{
        const p=(t*.38+i/3)%1;
        joint.position.y=1.295+p*.39;
        joint.position.x=.325+.12*p+.046*Math.sin(5*p);
        joint.scale.setScalar(.01+Math.sin(p*Math.PI)*.9);
      });
      oval('#dfe9ef',0,0,0,.057,.063,.057);
    }
  } else if(type==='snowman'){
    oval(snow,0,.331,0,.39,.331,.365);
    both(s=>{
      cyl(wood,s*.403,.577,0,.029,.394,.66,-s*.83);
      cyl(wood,s*.492,.693,0,.017,.143,.62,-s*.085);
      oval(wood,s*.546,.708,0,.019);
    });
    for(const [y,z] of [[.211,.347],[.37,.361],[.506,.309]]) oval(coal,0,y,z,.035);
    muffler(.603,.309);
    moving(0,.6,0,(j,t)=>j.rotation.z=.075*Math.sin(1.6*t)-.065);
    oval(snow,0,.235,0,.301,.285,.293);
    eyes(.274,.105,.27);
    both(s=>oval(rose,s*.182,.19,.229,.05,.03,.017,0,0,s*.59));
    cyl('#fd7724',.021,.204,.366,.053,.2,.05,-.18,half);
    for(let i=-2;i<=2;i++) oval(coal,i*.043,.115+i*i*.009,.27-Math.abs(i)*.003,.014);
    cyl('#233046',0,.45,0,.363,.052);
    cyl('#233046',0,.589,0,.21,.277,1.13);
    cyl(accent,0,.514,0,.226,.08);
    oval(snow,-.042,.731,0,.206,.035,.199);
    both(s=>oval(green,.139+s*.042,.567,.165,.033,.08,.023,-s*.88));
    oval(red,.139,.544,.199,.038);
  } else if(type==='fox'||type==='bunny'){
    const fox=type==='fox', fur=fox?'#e77129':'#efe4d4', paws=fox?dark:'#e7d4b9';
    oval(fur,0,.319,0,.261,.312,.235);
    oval(white,0,.30,.141,.177,.247,.118);
    both(s=>{
      oval(paws,s*.173,.088,.123,.129,.088,.162);
      oval(fur,s*.202,.327,.132,.077,.148,.077,s*.4);
      oval(paws,s*.17,.234,.147,.072,.067,.078);
    });
    muffler(.53,.267);
    if(fox){
      moving(.16,.11,-.16,(j,t)=>j.rotation.z=.135*Math.sin(2*t));
      oval(fur,.202,.178,0,.151,.294,.142,-.7);
      oval(white,.364,.376,0,.102,.15,.096,-.5);
    } else oval(snow,.246,.193,-.134,.137);
    moving(0,.53,0,(j,t)=>{j.rotation.z=.058*Math.sin(t*1.43);j.rotation.y=.14*Math.sin(.87*t)});
    both(s=>{
      if(fox){
        cyl(fur,s*.235,.485,0,.138,.34,.09,-s*.31);
        cyl('#853935',s*.24,.49,.072,.08,.25,.05,-s*.31);
      } else {
        oval(fur,s*.136,.527,0,.089,.269,.077,-s*.207);
        oval(rose,s*.135,.546,.043,.049,.197,.042,-s*.207);
      }
    });
    oval(fur,0,.261,0,.355,.286,.292);
    if(fox) both(s=>oval(white,s*.145,.16,.121,.226,.109,.152,s*.307));
    eyes(.284,.137,.269,.036);
    both(s=>{
      oval(rose,s*.207,.219,.23,.05,.028,.019,0,0,s*.57);
      oval(white,s*.048,.173,.264,.071,.063,.07);
    });
    oval(fox?coal:'#ac6559',0,.222,.321,.048,.033,.036);
  } else if(type==='bench'){
    both(s=>{
      const x=s*.449;
      both(q=>box(pine,x,.1824,q*.143,.062,.36,.06,q*.026,-q*.16));
      box(pine,x,.297,0,.074,.067,.47);
      box(pine,x,.605,-.211,.063,.633,.065,0,-.135);
      box(pine,x,.42,.162,.049,.183,.048);
      box(wood,x,.521,0,.087,.059,.434);
      box(snow,x,.555,0,.089,.03,.43);
    });
    for(let i=0;i<4;i++) box(light,0,.358,-.165+i*.11,1.117,.055,.099);
    for(let i=0;i<3;i++) {
      box(i===1?wood:light,0,.543+i*.132,-.179-i*.017,1.12,.115,.048,0,-.135);
      both(s=>oval(honey,s*.446,.543+i*.132,-.15-i*.017,.015));
    }
    box(snow,0,.879,-.217,1.126,.051,.083);
    oval(snow,-.293,.395,-.026,.242,.027,.143);
    wreath(0,.768,-.114,.169);
    box(accent,.23,.489,.028,.187,.207,.185);
    box(accent,.23,.576,.028,.209,.05,.206);
    box(honey,.23,.496,.028,.041,.22,.212);
    box(honey,.23,.496,.028,.211,.222,.035);
    both(s=>oval(honey,.23+s*.039,.63,.028,.055,.024,.023,s*.45));
  } else if(type==='train'){
    // Side-on locomotive with its headlight at the left.
    box(dark,0,.257,0,1.133,.125,.505);
    box(red,0,.325,0,1.18,.066,.53);
    box(accent,.313,.599,0,.453,.531,.478);
    both(s=>{
      box(wood,.312,.672,s*.25,.325,.291,.034);
      box('#ffcc69',.312,.672,s*.27,.283,.252,.019,0,0,0,true);
      box(wood,.312,.672,s*.286,.032,.26,.022);
    });
    box(pine,.312,.886,0,.568,.095,.605);
    box(snow,.312,.942,0,.579,.051,.616);
    cyl(accent,-.214,.518,0,.207,.625,1,half);
    for(const x of [-.52,-.389,-.055]) cyl(honey,x,.518,0,.213,.032,1,half);
    cyl(coal,-.549,.518,0,.18,.057,1,half);
    cyl(honey,-.592,.518,0,.092,.058,1,half);
    oval('#ffed9c',-.629,.518,0,.037,.074,.074,0,0,0,true);
    cyl(dark,-.352,.799,0,.076,.233,1.49);
    cyl(honey,-.352,.914,0,.125,.05);
    oval(gold,-.109,.722,0,.067,.104,.067);
    for(const x of [-.38,-.102,.315]){
      const r=x>0?.193:.13;
      both(s=>{
        cyl(coal,x,r,s*.268,r,.073,1,0,half);
        cyl(red,x,r,s*.31,r*.807,.022,1,0,half);
        hoop(honey,x,r,s*.322,r*.765,.078);
        cyl(honey,x,r,s*.33,r*.26,.031,1,0,half);
      });
    }
    for(let i=0;i<3;i++){
      moving(-.352,.95,0,(j,t)=>{
        const p=(i/3+t*.57)%1;
        j.position.set(-.352+.35*p*p,.944+.406*p,0);
        j.scale.setScalar(.001+Math.sin(p*Math.PI));
      });
      oval(white,0,0,0,.089,.082,.082);
    }
  } else {
    const skin='#d99768',hair='#542e29';
    both(s=>{
      box('#29394f',s*.101,.216,0,.145,.259,.139);
      oval(wood,s*.101,.079,.035,.104,.079,.147);
      oval(white,s*.101,.142,0,.1,.039,.094);
    });
    cyl(accent,0,.457,0,.24,.371,.713);
    cyl(white,0,.278,0,.248,.05,.99);
    both(s=>{
      oval(accent,s*.232,.512,0,.081,.181,.091,s*.463);
      oval(white,s*.29,.4,0,.077,.038,.083,s*.463);
      oval(pine,s*.309,.356,0,.077,.092,.081,s*.463);
      oval(honey,0,.468+s*.06,.21-s*.01,.026);
    });
    oval(pine,0,.665,0,.25,.077,.232);
    moving(0,.657,0,(j,t)=>j.rotation.y=.28*Math.sin(t*1.15));
    oval(hair,0,.209,-.027,.313,.283,.271);
    oval(skin,0,.206,.038,.272,.252,.252);
    eyes(.199,.105,.269);
    both(s=>oval(rose,s*.164,.14,.224,.048,.026,.024,0,0,s*.53));
    oval(hair,-.095,.37,.181,.17,.075,.085,.31);
    oval(hair,.141,.366,.175,.111,.073,.079,-.51);
    for(let i=-2;i<=2;i++) oval(wood,i*.018,.103+i*i*.005,.267,.011);
    oval(accent,0,.409,0,.315,.215,.303);
    cyl(white,0,.411,0,.323,.088,.976);
    oval(white,0,.642,0,.095);
  }
  for(const [joint,sets] of batches) sets.forEach((b,i)=>{
    if(!b)return;
    const g=new THREE.BufferGeometry();
    for(const [name,data] of [['position',b.pos],['normal',b.normal],['color',b.color]]) g.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
    g.setIndex(b.index);
    const mesh=new THREE.Mesh(g,i?lamp:mat);
    mesh.castShadow=!i;mesh.receiveShadow=!i;
    joint.add(mesh);
  });
  root.userData.animate=t=>motions.forEach(fn=>fn(t));
  return root;
}
