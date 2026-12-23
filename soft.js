import * as T from 'three'
export function software(canvas,world,camera,dust){
 const c=canvas.getContext('2d'),vp=new T.Matrix4,mat=new T.Matrix4,v=new T.Vector3
 let width,height,z,buf,scale=1
 function size(w,h){
 scale=dust?Math.min(1.35,1400/w,1200/h):Math.min(1.25,920/w,760/h)
 width=canvas.width=Math.round(w*scale);height=canvas.height=Math.round(h*scale)
 buf=c.createImageData(width,height);z=new Float32Array(width*height)
 }
 const frustum=new T.Frustum
 const gamma=Float32Array.from({length:2048},(_,i)=>Math.min(255,Math.pow(i/900,.455)*255))
 function paint(o){
 if(!o.isMesh||o.material.isShaderMaterial||(!dust&&!frustum.intersectsObject(o)))return
 const geo=o.geometry,attrs=geo.attributes,P=attrs.position.array,N=attrs.normal.array,C=attrs.color?.array,I=geo.index?.array,base=o.material.color,basic=o.material.isMeshBasicMaterial,wood=o.material.map
 const A=mat.multiplyMatrices(vp,o.matrixWorld).elements,B=o.matrixWorld.elements
 const out=geo.userData.screen??=new Float32Array(P.length*2)
 for(let i=0;i<P.length;i+=3){
 let x=P[i],y=P[i+1],zz=P[i+2],w=1/(A[3]*x+A[7]*y+A[11]*zz+A[15]),m=i*2
 out[m]=(1+(A[0]*x+A[4]*y+A[8]*zz+A[12])*w)*width*.5
 out[m+1]=(1-(A[1]*x+A[5]*y+A[9]*zz+A[13])*w)*height*.5;out[m+2]=w
 x=N[i];y=N[i+1];zz=N[i+2]
 let nx=B[0]*x+B[4]*y+B[8]*zz,ny=B[1]*x+B[5]*y+B[9]*zz,nz=B[2]*x+B[6]*y+B[10]*zz,len=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.00001)
 let key=Math.max(0,(-nx*.54+ny*.73+nz*.42)*len),rim=Math.max(0,(nx*.6+ny*.5-nz*.65)*len),l=.44+.64*key+.19*ny*len
 let spec=o.material.metalness>.2?Math.pow(Math.max(0,(-nx*.38+ny*.24+nz*.89)*len),24)*.75:0
 let wx=P[i]*B[0]+P[i+1]*B[4]+P[i+2]*B[8]+B[12],wz=P[i]*B[2]+P[i+1]*B[6]+P[i+2]*B[10]+B[14]
 if(C&&Math.abs(P[i+1])<.02&&o.parent.name==="The winter wood"){for(let m of world.children){if(!m.isGroup||m===o.parent)continue;let dx=P[i]-m.position.x,dz=P[i+2]-m.position.z;l-=.48*Math.exp(-5*(dx*dx+dz*dz)/(m.scale.x*m.scale.x))}l=Math.max(.26,l)}
 let warmth=.29/(.42+wx*wx+(wz-.25)**2+P[i+1]**2)
 out[m+3]=gamma[Math.min(2047,Math.floor(900*((wood?.21:C?C[i]:base.r)*(basic?1.7:l+warmth+.33*rim)+spec)))]
 out[m+4]=gamma[Math.min(2047,Math.floor(900*((wood?.036:C?C[i+1]:base.g)*(basic?1.45:l+.44*warmth+.56*rim)+spec*.77)))]
 out[m+5]=gamma[Math.min(2047,Math.floor(900*((wood?.018:C?C[i+2]:base.b)*(basic?1:l+.21+.75*rim)+spec*.44)))]
 }
 let pix=buf.data
 for(let i=0,n=I?I.length:P.length/3;i<n;i+=3){
 let a=(I?I[i]:i)*6,b=(I?I[i+1]:i+1)*6,d=(I?I[i+2]:i+2)*6
 let ax=out[a],ay=out[a+1],bx=out[b],by=out[b+1],cx=out[d],cy=out[d+1]
 let u=bx-ax,v=by-ay,s=cx-ax,t=cy-ay,det=u*t-s*v
 if(out[a+2]<=0||out[b+2]<=0||out[d+2]<=0)continue
 if(det>=-.00001)continue
 let left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(width-1,Math.max(ax,bx,cx)),top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(height-1,Math.max(ay,by,cy))
 for(let y=top;y<=bottom;y++){
 let j=(left-ax)*t-(y-ay)*s,k=(y-ay)*u-(left-ax)*v
 for(let x=left;x<=right;x++,j+=t,k-=v){
 if(j>.00001||k>.00001||j+k<det-.00001)continue
 let f=j/det,g=k/det,h=1-f-g,depth=out[a+2]*h+out[b+2]*f+out[d+2]*g,idx=y*width+x
 if(depth<=z[idx])continue
 z[idx]=depth;idx*=4
 for(let col=3;col<6;col++)pix[idx++]=out[a+col]*h+out[b+col]*f+out[d+col]*g
 pix[idx]=255
 }
 }
 }
 }
 function project(x,y,zz){v.set(x,y,zz).applyMatrix4(world.matrixWorld).applyMatrix4(vp);return [(1+v.x)*width/2,(1-v.y)*height/2]}
 function render(){
 camera.updateMatrixWorld();world.updateMatrixWorld()
 vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 frustum.setFromProjectionMatrix(vp);buf.data.fill(0);z.fill(0);world.traverseVisible(paint);c.putImageData(buf,0,0)
 if(!dust)return
 let [x,y]=project(0,1.4,0),R=height*.5*camera.projectionMatrix.elements[5]*3/Math.sqrt(camera.position.distanceToSquared(new T.Vector3(0,1.4,0))-9)
 c.save()
 c.beginPath();for(let i=0;i<=80;i++){let a=Math.PI*(1-i/80)-world.rotation.y;c.lineTo(...project(2.64*Math.cos(a),-.065,2.64*Math.sin(a)))}
 c.lineTo(x+R+3,y+R*.55);c.lineTo(x+R,y-R-4);c.lineTo(x-R,y-R-4);c.lineTo(x-R-3,y+R*.55);c.clip()
 c.beginPath();c.arc(x,y,R,0,7);c.clip()
 let g=c.createRadialGradient(x,y,0,x,y,R)
 for(let [a,col] of [[0,'#b5ecff02'],[.67,'#8bdcff0c'],[.88,'#8dd6ff27'],[.976,'#a3e4ff70'],[1,'#e0faffee']])g.addColorStop(a,col)
 c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)
 for(let i=0;i<dust.length;i+=3){
 let [xx,yy]=project(dust[i],dust[i+1],dust[i+2])
 if(i%3===0&&dust[i+2]*Math.cos(world.rotation.y)-dust[i]*Math.sin(world.rotation.y)<0&&dust[i+1]<2.3)continue
 c.fillStyle='rgba(255,255,255,'+(.35+(i%7)*.09)+')';c.beginPath();c.arc(xx,yy,R*(.002+(i%11)*.00053),0,7);c.fill()
 }
 c.lineCap='round'
 for(let [a,b,rad,w] of [[3.41,4.56,.906,.058],[3.68,4.35,.94,.011],[4.56,5.92,.97,.012],[5.53,6.45,.92,.021],[2.84,3.42,.95,.014],[.22,.78,.964,.036]]){
 let grad=c.createLinearGradient(x+R*rad*Math.cos(a),y+R*rad*Math.sin(a),x+R*rad*Math.cos(b),y+R*rad*Math.sin(b));grad.addColorStop(0,'#ffffff00');grad.addColorStop(.5,'#ffffffaf');grad.addColorStop(1,'#ffffff00')
 c.strokeStyle=grad;c.lineWidth=w*R;c.beginPath();c.arc(x,y,R*rad,a,b);c.stroke()
 }
 c.restore()
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<32;i++){let a=i*Math.PI/16-world.rotation.y;if(Math.sin(a)<.25)continue
 c.save();c.translate(...project(2.53*Math.cos(a),-.395,2.53*Math.sin(a)));c.scale(Math.sin(a),1);c.fillStyle='#ffd791';c.font=(R*(i%2?.047:.094))+'px serif';c.fillText(i%2?'✦':'❄',0,0);c.restore()}
 }
 return {render,setPixelRatio(){},setSize:size}
}
