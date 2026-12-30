'use strict'
// Viewer world convention: scanner RAS in millimetres. No contact snapping.
const PLANES=[{name:'轴位',k:2,u:0,v:1,sx:-1,sy:-1,dirs:'RLAP'}, {name:'冠状位',k:1,u:0,v:2,sx:-1,sy:-1,dirs:'RLSI'}, {name:'矢状位',k:0,u:1,v:2,sx:-1,sy:-1,dirs:'APSI'}]
function mul3(a,p){return a.map(r=>r[0]*p[0]+r[1]*p[1]+r[2]*p[2]+(r[3]||0))}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function inv34(a){
 const t=[0,1,2].map(j=>a.map(r=>r[j]))
 const b=[cross(t[1],t[2]),cross(t[2],t[0]),cross(t[0],t[1])]
 const det=sum(b[0].map((x,i)=>x*t[0][i]))
 assert(Math.abs(det)>1e-9,'MRI 坐标变换不可逆')
 return b.map(r=>[...r.map(v=>v/det),-sum(r.map((v,j)=>v*a[j][3]))/det])
}
function volume(dat,shape,origin,step=[1,1,1],scale=1,offset=0){
 assert(dat.length===shape[0]*shape[1]*shape[2],'体积维数不符')
 return {dat,shape,origin,step,scale,offset,world:p=>p.map((v,i)=>origin[i]+v*step[i]),voxel:p=>p.map((v,i)=>(v-origin[i])/step[i])}
}
function nifti(a){
 const h=new DataView(a)
 assert(a.byteLength>=352,'NIfTI 文件过短')
 const le=h.getInt32(0,true)===348
 const f=i=>h.getFloat32(i,le),s=i=>h.getInt16(i,le)
 assert(h.getInt32(0,le)===348&&String.fromCharCode(...new Uint8Array(a,344,3))==='n+1','需要单文件 NIfTI-1（.nii 或 .nii.gz）')
 const shape=[s(42),s(44),s(46)],n=shape.reduce((x,y)=>x*y,1)
 assert(s(40)>=3&&s(40)<=7&&(s(40)===3||idx(s(40)-3).every(i=>s(48+2*i)===1))&&shape.every(v=>v>1&&v<=1024)&&n<=67000000,'仅支持三维 MRI，需小于 6700 万体素')
 const map={2:['getUint8',1],4:['getInt16',2],8:['getInt32',4],16:['getFloat32',4],64:['getFloat64',8],256:['getInt8',1],512:['getUint16',2],768:['getUint32',4]}
 let t=map[s(70)],off=f(108);assert(t&&s(72)===8*t[1]&&Number.isInteger(off)&&off>=352&&off+n*t[1]<=a.byteLength,'像素类型或文件长度无效')
 const unit=h.getUint8(123)&7,uf=unit===1?1000:unit===3?.001:1
 assert([1,2,3].includes(unit),'空间单位不明，请先在原软件中确认毫米坐标系')
 let A
 if(s(254)>0)A=idx(3).map(i=>idx(4).map(j=>f(280+16*i+4*j)))
 else if(s(252)>0){
 let b=f(256),c=f(260),d=f(264),a0=1-(b*b+c*c+d*d)
 if(a0<1e-7){let m=Math.hypot(b,c,d);a0=0;b/=m;c/=m;d/=m}else a0=Math.sqrt(a0)
 const step=[Math.abs(f(80)),Math.abs(f(84)),Math.abs(f(88))*(f(76)<0?-1:1)]
 A=[[a0*a0+b*b-c*c-d*d,2*(b*c-a0*d),2*(b*d+a0*c)],[2*(b*c+a0*d),a0*a0+c*c-b*b-d*d,2*(c*d-a0*b)],[2*(b*d-a0*c),2*(c*d+a0*b),a0*a0+d*d-b*b-c*c]].map((r,i)=>[...r.map((v,j)=>v*step[j]),f(268+4*i)])
 }else throw new Error('缺少有效 sform 或 qform，无法与触点坐标配对')
 A=A.map(r=>r.map(v=>v*uf))
 assert(A.flat().every(Number.isFinite),'坐标含非有限数值')
 const B=inv34(A)
 const box=idx(8).map(k=>mul3(A,shape.map((n,i)=>k&(1<<i)?n-1:0)))
 const low=idx(3).map(i=>Math.min(...box.map(v=>v[i]))),high=idx(3).map(i=>Math.max(...box.map(v=>v[i])))
 const span=high.map((v,i)=>v-low[i]);assert(span.every(v=>v>=10&&v<1500),'物理视野超出支持范围')
 const spacing=Math.max(Math.max(...span)/319,Math.min(...idx(3).map(j=>Math.hypot(...A.map(r=>r[j])))),.48)
 const sz=span.map(x=>1+Math.ceil(x/spacing)),dest=new Uint8Array(sz[0]*sz[1]*sz[2])
 const slope=Number.isFinite(f(112))&&f(112)!==0?f(112):1,inter=Number.isFinite(f(116))&&f(112)!==0?f(116):0
 const raw=i=>h[t[0]](off+i*t[1],le)*slope+inter
 let sample=[];for(let i=0;i<n;i+=Math.max(1,Math.floor(n/260000))){let x=raw(i);if(Number.isFinite(x)&&x!==0)sample.push(x)}
 assert(sample.length>32,'MRI 内有效体素过少');sample.sort((u,v)=>u-v)
 const lo=Math.min(0,sample[Math.floor(.001*sample.length)]),hi=sample[Math.floor(.999*sample.length)]
 assert(hi>lo,'没有有效灰度范围')
 const D=mul3(B,low),step=B.map(r=>r.slice(0,3).map(x=>x*spacing))
 let i=0
 for(let k=0;k<sz[2];k++)for(let j=0;j<sz[1];j++){
 let x=D[0]+step[0][2]*k+step[0][1]*j,y=D[1]+step[1][2]*k+step[1][1]*j,z=D[2]+step[2][2]*k+step[2][1]*j
 for(let q=0;q<sz[0];q++){
 const u=Math.round(x),v=Math.round(y),w=Math.round(z)
 if(u>=0&&u<shape[0]&&v>=0&&v<shape[1]&&w>=0&&w<shape[2])dest[i]=clamp(Math.round((raw(u+shape[0]*(v+shape[1]*w))-lo)*255/(hi-lo)),0,255)
 x+=step[0][0];y+=step[1][0];z+=step[2][0];i++
 }}
 const out=volume(dest,sz,low,[spacing,spacing,spacing]);out.native=p=>mul3(B,p);out.infield=p=>mul3(B,p).every((v,i)=>v>=-.5&&v<=shape[i]-.5)
 return out
}
function viewport(v,pl,focus,zoom,w,h){
 const p=PLANES[pl],{u,v:j,k,sx,sy}=p
 const scale=Math.min(w/(v.shape[u]*v.step[u]),h/(v.shape[j]*v.step[j]))*zoom
 const cx=zoom>1?focus[u]:(v.shape[u]-1)/2,cy=zoom>1?focus[j]:(v.shape[j]-1)/2
 const ax=scale*v.step[u]*sx,ay=scale*v.step[j]*sy
 const convert=q=>[w/2+(q[u]-cx)*ax,h/2+(q[j]-cy)*ay]
 const back=(x,y)=>{let q=focus.slice();q[u]=clamp(cx+(x-w/2)/ax,0,v.shape[u]-1);q[j]=clamp(cy+(y-h/2)/ay,0,v.shape[j]-1);return q}
 return {convert,back,ax,ay,scale,p,loc:convert(focus)}
}
function drawMRI(c,vol,plane,focus,{zoom=1,ww=244,wl=117,marks=[],crosshair=true,info='',dots=true,scaleMm=20,tag='',noBars=false}={}){
 const [g,w,h]=setup(c),screen=viewport(vol,plane,focus,zoom,w,h),{p,convert,scale}=screen
 const {u,v,k,sx,sy}=p,S=vol.shape,a=S[u],b=S[v],sl=clamp(Math.round(focus[k]),0,S[k]-1)
 const layer=c.layer??(c.layer=document.createElement('canvas'))
 if(layer.width!==a||layer.height!==b){layer.width=a;layer.height=b}
 const l=layer.getContext('2d'),buf=l.createImageData(a,b),rgba=buf.data
 const stride=[1,S[0],S[0]*S[1]],st=sl*stride[k],i0=sx>0?0:a-1,j0=sy>0?0:b-1
 let px=0
 for(let j=0;j<b;j++){
  let pos=st+(j0+j*sy)*stride[v]+i0*stride[u]
  for(let i=0;i<a;i++,pos+=sx*stride[u]){
   const q=(vol.dat[pos]*vol.scale+vol.offset-wl)*255/ww+127.5
   rgba[px++]=q;rgba[px++]=q;rgba[px++]=q;rgba[px++]=255
  }
 }
 l.putImageData(buf,0,0)
 const corner=focus.slice();corner[u]=i0-sx*.5;corner[v]=j0-sy*.5
 const [x,y]=convert(corner)
 g.fillStyle='#05060a';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=true
 g.drawImage(layer,x,y,a*vol.step[u]*scale,b*vol.step[v]*scale)
 const [X,Y]=screen.loc
 if(crosshair){
 const ink='#ffe19b'
 for(let sign of [-1,1]){line(g,X+sign*8,Y,X+sign*27,Y,ink,1);line(g,X,Y+sign*8,X,Y+sign*27,ink,1)}
 ring(g,X,Y,5.2,ink,1.3)
 }
 if(dots)for(const d of marks){
 if(Math.abs(d.pt[k]-sl)>(d.tol??1.55))continue
 const [x,y]=convert(d.pt),r=d.mm?scale*d.mm:d.r??3.25
 ring(g,x,y,r,d.c||'#b5c8ff',d.l||1.25,d.fill||null,d.dash||[])
 if(d.label)write(g,d.label,clamp(x+r+3,4,w-43),clamp(y,34,h-22),d.c||'#b5c8ff',11)
 }
 g.shadowColor='#000';g.shadowBlur=4
 if(!noBars){
 const d=p.dirs
 ;[[d[0],12,h/2],[d[1],w-12,h/2],[d[2],w/2,14],[d[3],w/2,h-13]].forEach(([s,x,y])=>write(g,s,x,y,'#eef4ff',12,'center'))
 let mm=scaleMm;while(mm*scale>w*.31)mm/=2
 line(g,w-13-mm*scale,h-12,w-13,h-12,'white',1.6)
 write(g,mm+' mm',w-13,h-23,'#e1e8fe',11,'right')
 }
 if(tag)write(g,tag,12,15,'#ffffff',12)
 if(info)write(g,info,12,h-14,'#bbc9e9',11)
 g.shadowBlur=0;c.view=screen;return screen
}
function bindMRI(canvas,get,onPoint,onWindow,onScroll){
 let state
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('pointerdown',e=>{
 if(!canvas.view||!get())return
 const [x,y]=cursor(canvas,e);state={x,y,level:e.button===2||e.shiftKey,start:get(),id:e.pointerId};canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
 if(!state||state.id!==e.pointerId)return
 const [x,y]=cursor(canvas,e)
 if(state.level)onWindow(clamp(state.start.ww+(x-state.x)*1.7,10,600),clamp(state.start.wl+y-state.y,-60,320))
 })
 canvas.addEventListener('pointerup',e=>{
 if(!state||e.pointerId!==state.id)return
 const [x,y]=cursor(canvas,e)
 if(!state.level)onPoint(canvas.view.back(x,y),e)
 state=null
 })
 canvas.addEventListener('pointercancel',()=>state=null)
 canvas.addEventListener('wheel',e=>{if(get()){e.preventDefault();onScroll(Math.sign(e.deltaY))}},{passive:false})
 canvas.addEventListener('keydown',e=>{
 if(!get())return
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();onScroll(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)}
 })
}
