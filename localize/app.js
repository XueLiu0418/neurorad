'use strict'
let cat,D,V,W,S,M,part=0,peak=0,t=16,focus,show=true,valid=false,controller=null,brainKey='',map=null,maxAbs=0,idxPeak=0,signals=[],clabel=[],mxAmp=0,peakVal=0
const refColor='#8db8ff',peakColor='#ffad62',T=33
const key=()=>el('method').value
const cand=()=>M.centres[part][peak]
const mid=()=>V.voxel(D.ref)
const delta=(x,y)=>x.map((v,i)=>v-y[i])
const norm=x=>Math.hypot(...x)
const unit=x=>x.map(v=>v/norm(x))
const rgba=(x,n)=>x.map((q,i)=>q+n[i])
function linear(v,p){
 let [x,y,z]=p,[a,b,c]=v.shape
 if(!Number.isFinite(x)||x<0||y<0||z<0||x>=a-1||y>=b-1||z>=c-1)return 0
 let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,w=y-j,l=z-k
 let o=i+a*(j+b*k),r=0
 for(let d=0;d<2;d++)for(let e=0;e<2;e++){
 let g=o+a*(d+b*e)
 r+=((1-u)*v.dat[g]+u*v.dat[g+1])*(d?w:1-w)*(e?l:1-l)
 }
 return r
}
function oblique(){
 let c=el('oblique');c.hidden=!show;el('silent').hidden=show
 el('otext').textContent=show?'中点至估计峰斜切面　·　104 mm 视野':'自测模式'
 if(!show)return
 let [g,w,h]=setup(c),a=mid(),b=V.voxel(cand()),dx=unit(delta(b,a)),center=a.map((v,i)=>(v+b[i])*.5)
 let up=Math.abs(dx[2])<.9?[0,0,1]:[0,1,0],p=sum(dx.map((v,i)=>v*up[i]))
 let dy=unit(dx.map((v,i)=>v*p-up[i])),span=Math.max(104,norm(delta(a,b))+25),n=246,gain=+el('gain').value
 let buffer=document.createElement('canvas');buffer.width=buffer.height=n
 let gg=buffer.getContext('2d'),im=gg.createImageData(n,n);let ptr=0
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let x=(i+.5-n/2)*span/n,y=(j+.5-n/2)*span/n,v=linear(V,[center[0]+dx[0]*x+dy[0]*y,center[1]+dx[1]*x+dy[1]*y,center[2]+dx[2]*x+dy[2]*y])*gain
 im.data[ptr++]=v;im.data[ptr++]=v;im.data[ptr++]=v;im.data[ptr++]=255
 }
 gg.putImageData(im,0,0)
 let L=Math.min(w,h),sc=L/span,dist=norm(delta(a,b))*sc
 g.fillStyle='#050609';g.fillRect(0,0,w,h);g.drawImage(buffer,(w-L)/2,(h-L)/2,L,L)
 let x=w/2-dist/2,X=w/2+dist/2,y=h/2
 ring(g,x,y,10*sc,refColor,1.3);ring(g,x,y,3,refColor,1,refColor);line(g,x,y,X,y,'#eceef3',1,[2,3]);drawCross(g,X,y)
 line(g,w-12-sc*10,h-12,w-12,h-12,'white',1.5);write(g,'10 mm',w-12,h-24,'white',11,'right')
 el('otext').textContent='中点至峰 '+(peak+1)+'　·　'+fix(span,0)+' mm 视野'
}
function drawCross(g,x,y){line(g,x-7,y,x+7,y,peakColor,2);line(g,x,y-7,x,y+7,peakColor,2)}
function pictures(){
 if(!valid)return
 const rr=mid(),cc=V.voxel(cand()),gain=+el('gain').value
 for(let i=0;i<3;i++){
 const k=PLANES[i].k,c=el('m'+i),s=el('s'+i)
 let q=drawMRI(c,V,i,focus,{ww:255/gain,wl:127.5/gain,zoom:+el('zoom').value,crosshair:false})
 let gx=c.getContext('2d'),[x,y]=q.loc
 line(gx,x-27,y,x-8,y,'#e6ecff9e');line(gx,x+8,y,x+27,y,'#e6ecff9e')
 line(gx,x,y-27,x,y-8,'#e6ecff9e');line(gx,x,y+8,x,y+27,'#e6ecff9e')
 let j=Math.round(focus[k]);s.min=0;s.max=V.shape[k]-1;s.value=j
 el('l'+i).textContent=(j+1)+'/'+V.shape[k]
 if(show){
 const d=Math.abs(rr[k]-j),[a,b]=q.convert(rr)
 if(d<10)ring(gx,a,b,q.scale*Math.sqrt(100-d*d),refColor,1.16)
 if(Math.round(rr[k])===j)ring(gx,a,b,2.9,refColor,1,refColor)
 }
 if(Math.round(cc[k])===j)drawCross(gx,...q.convert(cc))
 }
 oblique()
}
function place(q){focus=q.map((x,i)=>clamp(x,0,V.shape[i]-1));pictures()}
function capmake(pts,n=108){
 let ids=[],wt=[],num=[],px=[],ds=new Float64Array(12),near=new Uint16Array(12)
 const m=Math.min(pts.length,12)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=2*(i+.5)/n-1,v=1-2*(j+.5)/n
  if(u*u+v*v>1)continue
  ds.fill(Infinity)
  for(let l=0;l<pts.length;l++){
    let dx=pts[l][0]-u,dy=pts[l][1]-v,d=dx*dx+dy*dy
    if(d>=ds[m-1])continue
    let k=m-1
    while(k>0&&d<ds[k-1]){ds[k]=ds[k-1];near[k]=near[k-1];k--}
    ds[k]=d;near[k]=l
  }
  let sum0=0
  for(let k=0;k<m;k++)sum0+=1/Math.max(ds[k],.000001)
  for(let k=0;k<m;k++){ids.push(near[k]);wt.push(1/Math.max(.000001,ds[k])/sum0)}
  px.push(4*(i+n*j))
 }
 return {m,n,ids,wt,px}
}
function scalp(){
 if(!valid||!map)return
 let [g,w,h]=setup(el('topo')),c=document.createElement('canvas'),n=map.n;c.width=c.height=n
 if(w<64||h<64)return
 let gg=c.getContext('2d'),im=gg.createImageData(n,n)
 let index=0
 for(let b of map.px){
 let v=0
 for(let j=0;j<map.m;j++,index++)v+=signals[map.ids[index]][t]*map.wt[index]
 let q=Math.abs(v)/maxAbs,end=v>=0?[178,53,42]:[39,82,159]
 for(let j=0;j<3;j++)im.data[b+j]=Math.round(246*(1-q)+q*end[j])
 im.data[b+3]=255
 }
 gg.putImageData(im,0,0)
 let r=Math.min(w-43,h-40)/2,x=w/2,y=h/2+4
 g.drawImage(c,x-r,y-r,r*2,r*2);ring(g,x,y,r,'#212c48',1.34)
 line(g,x-8,y-r,x,y-r-11,'#212c48',1.24);line(g,x+8,y-r,x,y-r-11,'#212c48',1.24)
 for(let p of clabel)ring(g,x+r*p[0],y-r*p[1],.79,'#192744a1',.27,'#19274493')
 write(g,'L',9,y,'#1c2c4e',12,'center');write(g,'R',w-9,y,'#1c2c4e',12,'center')
 el('scale').textContent='−'+fix(maxAbs,2)+' μV 蓝　/　红 +'+fix(maxAbs,2)+' μV'
}
function wavepaint(){
 if(!valid)return
 const c=el('wave'),[g,w,h]=setup(c),left=46,Wd=w-left-19,X=j=>left+Wd*j/32,Vv=a=>(h-16)/2-(h-64)*a/(maxAbs*2)
 for(let k=0;k<=32;k+=8){line(g,X(k),18,X(k),h-34,'#d5ddea');write(g,(k-16)/8+S,X(k),h-20,'#496082',11,'center')}
 write(g,'ms',w-8,h-9,'#4b5d7a',10,'right')
 line(g,left,Vv(0),w-19,Vv(0),'#a8b3ce')
 for(let k of [-1,0,1])write(g,fix(k*maxAbs,maxAbs<2?2:1),left-6,Vv(k*maxAbs),'#496082',10,'right')
 write(g,'μV',11,11,'#496082',11)
 const paint=(a,col,width)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();for(let i=0;i<33;i++)if(i)g.lineTo(X(i),Vv(a[i]));else g.moveTo(X(i),Vv(a[i]));g.stroke()}
 signals.forEach(a=>paint(a,'#4b619936',.79));paint(signals[idxPeak],'#253a82',1.37)
 line(g,X(t),15,X(t),h-32,'#ae4b2a',1.4,[4,2])
 el('channels').textContent=signals.length+' 导联 · '+D.counts[part]+' 次试验'
 el('timeValue').textContent=fix(S+(t-16)/8,3)+' ms';el('time').value=t
 c.getTime=e=>Math.round((cursor(c,e)[0]-left)/Wd*32)
}
function facts(){
 if(!valid)return
 el('error').textContent=show?fix(M.error[part][peak])+' mm':'自测模式'
 el('split').textContent='奇偶首峰间距 '+fix(M.split)+' mm'
 el('jump').hidden=el('ref').hidden=el('reference').hidden=el('summary').hidden=!show
 el('hide').textContent=show?'隐藏中点':'显示中点'
 el('where').textContent='峰 RAS　'+cand().map(v=>fix(v)).join('  ')+' mm'
 el('reference').textContent=show?'中点 RAS　'+D.ref.map(v=>fix(v)).join('  ')+' mm':''
 let stats=cat.entries.map(r=>r.stats[key()][0])
 el('summary').textContent=show?'当前方法 61 条记录合并试验的首峰误差中位数 '+fix(median(stats))+' mm，'+stats.filter(x=>x<=10).length+' 条位于 10 mm 内。':''
 el('candidates').replaceChildren(...idx(3).map(i=>{
 const b=document.createElement('button');b.setAttribute('aria-pressed',String(i===peak))
 b.textContent='峰 '+(i+1)+(show?'　'+fix(M.error[part][i])+' mm':'　查看位置')
 b.onclick=()=>{peak=i;facts();place(V.voxel(cand()))};return b
 }))
 selectBtns('.switch button',part)
}
function sync(){
 if(!valid)return
 const k=key(),which=k==='pre100'?1:k==='pre150'?2:0
 M=D.methods[k];peak=0;t=M.sample[part];S=[0,-100,-150][which]
 let labels=k==='sparse64'?D.sparse:D.good
 clabel=labels.map(i=>D.caps[k==='archive'?1:0][i]);map=capmake(clabel)
 let a=labels.map(i=>Float64Array.from(W.subarray(((part*256+i)*3+which)*T,((part*256+i)*3+which+1)*T)))
 for(let j=0;j<33;j++){const v=mean(a.map(z=>z[j]));for(let u of a)u[j]-=v}
 signals=a
 const power=idx(33).map(j=>sum(a.map(z=>z[j]*z[j])))
 assert(power.indexOf(Math.max(...power))===t,'场功率校验未通过')
 maxAbs=Math.max(...a.map(z=>Math.max(Math.abs(Math.max(...z)),Math.abs(Math.min(...z)))),1e-8)
 let range=a.map(z=>Math.max(...z)-Math.min(...z));idxPeak=range.indexOf(Math.max(...range))
 facts();place(V.voxel(cand()));wavepaint();scalp()
}
function moveTime(v){if(!valid)return;t=clamp(v,0,32);wavepaint();scalp()}
async function openRecord(){
 if(controller)controller.abort()
 const c=controller=new AbortController(),signal=c.signal,id=el('rec').value
 valid=false;el('desk').hidden=true;el('status').hidden=false;el('save').disabled=el('hide').disabled=true;el('retry').hidden=true
 el('report').textContent='正在核对 '+id+' 的波形和 MRI'
 try{
 assert(cat.entries.some(r=>r.id===id));let m=await data('data/'+id+'.json',signal)
 let [brain,w]=await Promise.all([m.vs.file===brainKey?null:getblob('data/'+m.vs.file,m.vs,signal),getblob('data/'+m.ws.file,m.ws,signal)])
 if(c!==controller)return
 if(brain){V=volume(new Uint8Array(brain),m.shape,m.origin);brainKey=m.vs.file}
 W=new Float32Array(w);D=m;valid=true
 el('status').hidden=true;el('desk').hidden=false;el('save').disabled=el('hide').disabled=false;sync()
 }catch(e){if(c===controller){valid=false;el('status').hidden=false;el('desk').hidden=true;el('retry').hidden=false;el('report').textContent=efmt(e);el('save').disabled=el('hide').disabled=true}}
}
function exportData(){
 if(!valid)return
 let body={schema:'Localize-teaching-1',source:'https://doi.org/10.12751/g-node.1cc1ae',license:'CC BY-NC-SA 4.0',recording:D.id,method:key(),partition:['all','odd','even'][part],trials:D.counts[part],sensors:clabel.length,split_mm:M.split,shown_candidate:peak+1,reference_shown:show,candidates_RAS_mm:M.centres[part],time_ms:S+(t-16)/8}
 if(show)Object.assign(body,{known_pair:D.pair,reference_RAS_mm:D.ref,distances_mm:M.error[part],closest_of_three_mm:Math.min(...M.error[part])})
 jsonfile(body,'NR-Locate-'+D.id+'.json')
}
function reset(){el('gain').value=1;el('zoom').value=1.25;place(V.voxel(cand()))}
function toggle(){show=!show;facts();place(V.voxel(cand()))}
async function init(){
 wireDialogs();el('retry').onclick=()=>location.reload()
 try{
 cat=await data('data/index.json')
 const examples=cat.entries.slice().sort((a,b)=>a.stats.full[0]-b.stats.full[0])
 options(el('rec'),cat.entries.map(r=>[r.id,r.subject+' · '+String(r.run).padStart(2,'0')]),examples[30].id)
 options(el('method'),Object.entries(cat.methods),'full');el('rec').onchange=openRecord
 const move=n=>{let s=el('rec');s.selectedIndex=(s.selectedIndex+n+s.length)%s.length;openRecord()}
 el('previous').onclick=()=>move(-1);el('next').onclick=()=>move(1)
 el('method').onchange=sync;all('[data-val]').forEach(b=>b.onclick=()=>{part=+b.dataset.val;sync()})
 all('[data-example]').forEach(b=>b.onclick=()=>{part=0;el('rec').value=examples[+b.dataset.example*30].id;el('method').value='full';openRecord()})
 el('hide').onclick=toggle;el('save').onclick=exportData;el('ref').onclick=()=>place(mid());el('peak').onclick=()=>place(V.voxel(cand()))
 el('gain').oninput=el('zoom').oninput=pictures;el('reset').onclick=reset
 for(let i of [0,1,2]){
 const c=el('m'+i),k=PLANES[i].k
 const jump=v=>{let q=focus.slice();q[k]=v;place(q)}
 el('s'+i).oninput=e=>jump(+e.target.value)
 c.oncontextmenu=e=>{e.preventDefault();el('zoom').value=+el('zoom').value>1.7?1.15:2.5;pictures()}
 c.onpointerdown=e=>{if(valid&&e.button===0){c.setPointerCapture(e.pointerId);place(c.view.back(...cursor(c,e)))}}
 c.onpointermove=e=>{if(valid&&c.hasPointerCapture(e.pointerId)&&e.buttons===1)place(c.view.back(...cursor(c,e)))}
 c.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey){el('gain').value=+el('gain').value-.075*Math.sign(e.deltaY);pictures()}else jump(Math.round(focus[k])+Math.sign(e.deltaY))},{passive:false})
 }
 el('wave').onclick=e=>moveTime(el('wave').getTime(e));el('time').oninput=e=>moveTime(+e.target.value)
 el('power').onclick=()=>moveTime(M.sample[part]);el('prior').onclick=()=>moveTime(t-1);el('later').onclick=()=>moveTime(t+1)
 el('wave').addEventListener('wheel',e=>{e.preventDefault();moveTime(t+Math.sign(e.deltaY))},{passive:false})
 document.addEventListener('keydown',e=>{
 if(!valid||el('guide').open||e.target.matches('select,input'))return
 if(e.key==='ArrowUp'||e.key==='ArrowDown')moveTime(t+(e.key==='ArrowUp'?1:-1))
 else if(e.key==='Escape')reset()
 else if(e.key==='Enter'&&!e.target.matches('button'))moveTime(M.sample[part])
 else if(e.code==='Space'&&!e.target.matches('button'))toggle()
 else return;e.preventDefault()
 })
 let fr=0
 const again=()=>{cancelAnimationFrame(fr);fr=requestAnimationFrame(()=>{if(!document.hidden){pictures();wavepaint();scalp()}})}
 window.addEventListener('resize',again)
 document.addEventListener('visibilitychange',again)
 await openRecord()
 }catch(e){el('report').textContent=efmt(e);el('retry').hidden=false}
}
init()
