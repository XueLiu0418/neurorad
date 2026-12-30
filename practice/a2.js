async function nrread(p){
 const r=await fetch(p.file,{credentials:'omit'})
 if(!r.ok)throw Error('读取失败 '+r.status)
 if(!window.DecompressionStream)throw Error('请升级浏览器')
 const b=await r.arrayBuffer(),v=new Uint8Array(b)
 const t=(v[0]===31&&v[1]===139)?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b
 if(t.byteLength!==p.n)throw Error('文件长度异常')
 if(globalThis.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',t)),c=>c.toString(16).padStart(2,'0')).join('');if(h!==p.sha256)throw Error('示教数据校验失败')}
 return new TextDecoder('utf-8',{fatal:true}).decode(t)
}
(async function(){
'use strict'
await new Promise(done=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',done,{once:true}):done())
const nrtext=await nrread({"file":"a2.pack","bytes":32067543,"n":42945648,"sha256":"747a1eb0a149102a255dbdd70a4dea915d1d9b5993a3520d509b6251856bfcae"})
document.getElementById('nrload').remove()
document.getElementById('data').textContent=nrtext;
'use strict'
const el=k=>document.getElementById(k),put=(k,s)=>el(k).textContent=s
let data,task,sr,wave,len,first=[],channels=[],idx=0,pins=new Set,expanded=false,once=false,pg=0,windowS=10,time=-5,uv=500
let locked=false,started=false,ready=false,stopped=false,raf=0,zero=0,records=[],response='',statusEvents=0,resizes,clock
function button(text,call,tip=''){let b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{if(ready&&!locked)call()};if(tip){b.title=tip;b.setAttribute('aria-label',tip)}return b}
const state=(b,yes)=>b.setAttribute('aria-pressed',String(yes))
function stamp(){return started?Math.max(.001,(performance.now()-zero)/1000):0}
function log(event,i=idx,at=stamp().toFixed(3)){if(locked||!started)return;records.push([task.trial,at,event,data.ids[i]||'',expanded?pg+1:0,time,windowS,uv,pins.size])}
function fail(e){if(el('intro').open)el('intro').close();ready=false;stopped=true;clearInterval(clock);el('fault').oncancel=ev=>ev.preventDefault();put('err',e?.message||'数据结构异常');if(!el('fault').open)el('fault').showModal()}
function plotArea(c){
 const r=c.getBoundingClientRect(),w=r.width,h=r.height,scale=Math.min(3,Math.max(1,window.devicePixelRatio||1))
 if(!(w>0&&h>0))throw new Error('无可用画布，请核对显示尺寸')
 c.width=Math.round(w*scale);c.height=Math.round(h*scale)
 const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});ctx.setTransform(c.width/w,0,0,c.height/h,0,0)
 return {ctx,w,h}
}
function showSeconds(n){return (n>0?'+':'')+String(Number(n.toFixed(3))).replace('-','−')}
function paint(){
 const {ctx:g,w,h}=plotArea(el('traces')),hh=h-24,rh=hh/9,s=3,vw=w-2*s,n=Math.round(windowS*sr),from=Math.max(0,Math.min(len-n,Math.round((time+30)*sr)))
 const x=t=>s+(t-time)/windowS*vw
 g.fillStyle='white';g.fillRect(0,0,w,h)
 const pos=channels.indexOf(idx)
 if(pos>=0){g.fillStyle='#edf1ff';g.fillRect(0,rh*pos,w,rh)}
 const ln=(xx,yy,x2,y2,col,a=.65)=>{g.beginPath();g.moveTo(xx,yy);g.lineTo(x2,y2);g.strokeStyle=col;g.lineWidth=a;g.stroke()}
 for(let j=0;j<=9;j++)ln(0,rh*j,w,rh*j,'#d8dfef',.7)
 const step=windowS/10,sub=step/5
 g.font='11px Segoe UI,Arial';g.fillStyle='#556487';g.textAlign='center';g.textBaseline='middle'
 let gap=vw<480?2:1
 for(let k=Math.ceil(time/sub-1e-8);k<=(time+windowS)/sub+1e-7;k++){
  const t=k*sub,cx=x(t);if(k!==0)ln(cx,0,cx,hh,k%5?'#e9edf6':'#cdd6e8',k%5?.55:.66)
  if(k%(5*gap)==0&&cx>14&&cx<w-14)g.fillText(showSeconds(t),cx,h-12)
 }
 const m=Math.max(1,Math.floor(vw*(window.devicePixelRatio||1)))
 for(let j=0;j<channels.length;j++){
  const key=channels[j],base=key*len+from,cy=rh*(j+.5),sc=(rh/2-2.5)/uv,dark=idx===key?'#2d43ca':'#213251'
  let clipped=[]
  ln(0,cy,w,cy,'#bfcae1',.48)
  g.save();g.beginPath();g.rect(0,j*rh+1,w,rh-2);g.clip()
  g.beginPath()
  if(n<2*m){
   for(let i=0;i<n;i++){
    const a=wave[base+i],px=s+i*vw/n;g.lineTo(px,cy-a*sc)
    if(Math.abs(a)>uv)clipped.push([px,a>0])
   }
  }else{
   for(let i=0;i<m;i++){
    const i0=Math.floor(n*i/m),i1=Math.floor(n*(i+1)/m)
    let a=Infinity,b=-Infinity,ia=i0,ib=i0
    for(let q=i0;q<i1;q++){const v=wave[base+q];if(v<a){a=v;ia=q}if(v>b){b=v;ib=q}}
    if(ia<ib){g.lineTo(s+ia*vw/n,cy-a*sc);g.lineTo(s+ib*vw/n,cy-b*sc)}
    else{g.lineTo(s+ib*vw/n,cy-b*sc);g.lineTo(s+ia*vw/n,cy-a*sc)}
    if(a< -uv)clipped.push([s+ia*vw/n,false]);if(b>uv)clipped.push([s+ib*vw/n,true])
   }
  }
  g.strokeStyle=dark;g.lineWidth=idx===key?1.18:.91;g.lineJoin='round';g.stroke()
  g.fillStyle='#cf551b';for(let [px,up]of clipped)g.fillRect(px-1.4,up?j*rh+1:(j+1)*rh-3,2.8,2)
  g.restore()
 }
 if(time<=0&&time+windowS>=0){const a=x(0);g.setLineDash([4,3]);ln(a,0,a,hh,'#ba4916',1.36);g.setLineDash([]);g.fillStyle='#a8431c';g.fillRect(Math.max(0,Math.min(w-22,a-11)),hh,22,19);g.fillStyle='#fff';g.fillText('0 s',Math.max(11,Math.min(w-11,a)),hh+9)}
 put('range',showSeconds(time)+' 至 '+showSeconds(time+windowS)+' s')
 el('left').disabled=time<=-30;el('right').disabled=time>=10-windowS
 el('time').style.setProperty('--span',(windowS*2.5)+'%');el('time').disabled=windowS>=40
}
function setTime(next){
 time=Math.max(-30,Math.min(10-windowS,Math.round(next*8)/8))
 el('time').max=String(10-windowS);el('time').value=String(time)
 paint()
}
function move(i){
 if(locked||!ready)return
 if(!channels.includes(i)){expanded=true;once=true;pg=Math.floor(i/9)}
 idx=i;log('定位');draw()
}
function toggle(i){
 if(locked||!ready)return
 idx=i
 if(pins.has(i)){pins.delete(i);log('取消标记')}else{pins.add(i);log('加入标记')}
 draw()
}
function turn(d){pg=Math.min(Math.ceil(data.ids.length/9)-1,Math.max(0,pg+d));idx=pg*9;log('翻页');draw()}
function signalTools(){
 const z=el('roster');z.replaceChildren()
 for(const [k,i] of channels.entries()){
  const b=button('',()=>move(i))
  const p=document.createElement('span');p.textContent=String(k+1).padStart(2,'0')
  const a=document.createElement('b');a.textContent=pins.has(i)?'已标记':idx===i?'已选中':''
  b.append(p,data.ids[i],a);state(b,i===idx);z.append(b)
 }
}
function draw(){
 if(locked||stopped)return
 channels=expanded?Array.from({length:Math.min(9,data.ids.length-pg*9)},(_,i)=>pg*9+i):first
 if(!channels.includes(idx))throw new Error('通道索引异常')
 el('turn').hidden=!expanded;state(el('initial'),!expanded);state(el('all'),expanded)
 put('page',(pg+1)+' / '+Math.ceil(data.ids.length/9))
 el('prev').disabled=pg===0;el('next').disabled=(pg+1)*9>=data.ids.length
 put('chosen',data.ids[idx]);put('mark',pins.has(idx)?'✓ 已标记':'＋ 标记');state(el('mark'),pins.has(idx))
 let rail=el('rail');rail.replaceChildren()
 for(const i of channels){
  const div=document.createElement('div');div.className='ch'+(idx===i?' on':'')
  const c=button(pins.has(i)?'✓':'',()=>toggle(i),(pins.has(i)?'取消标记 ':'标记 ')+data.ids[i])
  c.className='check';state(c,pins.has(i))
  const b=button(data.ids[i],()=>move(i),'定位 '+data.ids[i]);b.className='id';div.append(c,b);rail.append(div)
 }
 put('count',String(pins.size))
 let box=el('list');box.replaceChildren()
 if(!pins.size)box.textContent='点击通道左侧方框添加'
 for(let i of [...pins].sort((a,b)=>a-b))box.append(button(data.ids[i],()=>move(i),'返回 '+data.ids[i]))
 put('cursor','点击波形定位触点');el('pointerLine').hidden=true;paint();side()
}
function inspect(ev){
 const r=el('traces').getBoundingClientRect()
 const i=channels[Math.floor((ev.clientY-r.top)/(r.height-24)*9)]
 if(i===undefined){el('pointerLine').hidden=true;return}
 el('pointerLine').style.left=(ev.clientX-el('area').getBoundingClientRect().left)+'px';el('pointerLine').hidden=false
 let sec=time+Math.max(0,Math.min(1,(ev.clientX-r.left-3)/(r.width-6)))*windowS
 const j=Math.max(0,Math.min(len-1,Math.round((sec+30)*sr)))
 if(ev.type==='click'){move(i);return}
 put('cursor',data.ids[i]+'　'+(j/sr-30).toFixed(3)+' s　'+wave[len*i+j].toFixed(1)+' µV')
}
function localFile(text,name){
 const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a')
 a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
 put('notice','已请求保存 '+name+'。请核对下载文件。')
}
function csv(rows){return '\ufeff'+rows.map(r=>r.map(q=>'"'+String(q).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'}
function names(){return [...pins].sort((a,b)=>a-b).map(i=>data.ids[i]).join(' ')||'NONE'}
function finish(){
 if(!started||locked||!ready)return
 log('核对');put('confirmTitle',pins.size?'核对 '+pins.size+' 个标记':'确认没有待复核触点？')
 put('answer',pins.size?names():'本次将记录为无选择。不能判读或发生故障时，请返回并通知统筹。')
 put('status',task.trial+'　·　'+(once?'已展开全部通道入口':'仅查看首屏九道')+(statusEvents?'　·　有中断记录':''))
 el('confirm').showModal()
}
function commit(){
 if(locked||!ready||!el('confirm').open)return
 const seconds=stamp().toFixed(3);log('锁定',idx,seconds)
 const fixed=['order','trial','participant','event','condition','first_nine']
 response=csv([[...fixed,'final_contacts','opened_full','seconds'],[...fixed.map(k=>task[k]),names(),Number(once),seconds]])
 locked=true;ready=false;clearInterval(clock);el('confirm').close()
 document.body.classList.add('locked')
 put('finaltag',task.trial+(data.practice?'　/　训练答卡':'　/　独立答卡'))
 put('summary','已标记 '+pins.size+' 个触点。用时 '+seconds+' 秒。'+(once?'曾展开全部通道入口。':'仅查看首屏九道。'))
 put('warning',(data.practice?'练习结果不能用于正式分析。':'请将答卡和流程记录同时交由统筹核验。')+(statusEvents?' 页面曾转入后台，请单独记录中断。':''))
 if(data.practice){
  const back=document.createElement('a')
  back.className='continue';back.href='从这里开始.html';back.textContent=task.order==='1'?'返回本组，继续第二例　→':'返回练习首页　→'
  el('done').querySelector('.dialogbody').append(back)
 }
 el('done').showModal()
}
function setup(){
 const bind=(k,fn)=>{el(k).onclick=()=>{if(ready&&!locked)fn()}}
 bind('initial',()=>{expanded=false;pg=0;idx=first.includes(idx)?idx:first[0];log('查看首屏');draw()})
 bind('all',()=>{expanded=true;once=true;pg=Math.floor(idx/9);log('打开全部入口');draw()})
 bind('prev',()=>turn(-1));bind('next',()=>turn(1));bind('mark',()=>toggle(idx))
 bind('left',()=>{setTime(time-windowS/2);log('前移')});bind('right',()=>{setTime(time+windowS/2);log('后移')})
 bind('home',()=>{setTime(-windowS/2);log('回到起点')})
 el('span').onchange=()=>{if(!ready)return;const mid=time+windowS/2;windowS=Number(el('span').value);setTime(mid-windowS/2);log('调整时窗')}
 el('gain').onchange=()=>{if(!ready)return;uv=Number(el('gain').value);paint();log('改变量程')}
 el('time').oninput=()=>{if(!ready){el('time').value=String(time);return}setTime(Number(el('time').value))}
 el('time').onchange=()=>log('时间定位')
 el('traces').onclick=el('traces').onpointermove=e=>{if(ready)inspect(e)}
 el('traces').onpointerleave=()=>{el('pointerLine').hidden=true;put('cursor','点击波形定位触点')}
 bind('info',()=>{log('查看说明');el('help').showModal()})
 bind('closehelp',()=>el('help').close());bind('finish',finish);bind('back',()=>{el('confirm').close();log('返回修改')});bind('lock',commit)
 el('done').oncancel=e=>e.preventDefault()
 el('confirm').oncancel=()=>log('返回修改')
 el('export').onclick=()=>{if(locked)localFile(response,task.trial+'.csv')}
 el('details').onclick=()=>{if(locked)localFile(csv([['trial','elapsed_s','action','focus','all_page','start_s','span_s','range_uV','marks'],...records]),task.trial+'_log.csv')}
 function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(ready){try{paint();side()}catch(e){fail(e)}}})}
 resizes=new ResizeObserver(redraw);resizes.observe(el('area'));resizes.observe(document.querySelector('aside'))
 document.addEventListener('visibilitychange',()=>{
  if(!started||locked)return
  if(document.hidden){statusEvents++;log('进入后台');put('flag','中断待核查')}else{log('回到前台');redraw()}
 })
 window.addEventListener('beforeunload',e=>{if(started&&!locked&&(pins.size||!data.practice)){e.preventDefault();e.returnValue=true}})
}
async function boot(){
 el('intro').oncancel=e=>e.preventDefault()
 el('intro').showModal()
 data=JSON.parse(el('data').textContent);el('data').remove()
 task=data.task;sr=data.sr;len=40*sr;uv=Number(data.range)
 const raw=atob(data.signal),buf=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i)
 delete data.signal;wave=new Float32Array(buf.buffer)
 if(wave.length!==data.ids.length*len||new Uint8Array(Uint16Array.of(1).buffer)[0]!==1||!wave.every(Number.isFinite))throw new Error('波形长度或采样值异常')
 first=task.first_nine.split(' ').map(s=>data.ids.indexOf(s));idx=first[0]
 if(first.length!==9||new Set(first).size!==9||Math.min(...first)<0)throw new Error('首屏通道错误')
 put('mode',data.practice?'复阅演练':'独立复阅')
 put('badge',data.practice?'公开示教　/　非临床':'研究专用　/　禁用作诊断')
 document.title='NeuroRad · '+task.trial+' · '+(data.practice?'复阅演练':'独立复阅')
 put('trial',task.trial+'　·　'+task.participant)
 put('viewmode',task.condition==='A'?'波形复阅':'影像联动')
 put('cal',sr.toLocaleString('en-US')+' Hz　·　'+data.ids.length+' 道　·　µV')
 put('allLabel','全部 '+data.ids.length+' 道')
 put('foot','向上为正电位　·　橙色边线表示超出量程　·　'+(data.practice?'公开练习，禁止纳入试验':'仅供研究'))
 put('credit',data.practice?'UMC Utrecht RESPect · CC0 · Demuru 等，doi.org/10.1007/s12021-022-09567-6。全体合格道中位数参考、50 Hz 陷波、1–100 Hz 零相位带通。本例已经公开用于示教。':'本地练习软件原型。请遵守研究单位核准的采集、显示、权限与存储要求。')
 put('more',task.condition==='A'?'右侧可定位当前页通道。向上为正，单位为微伏。':'侧栏为术前结构像。小图可切换为主图。蓝紫色圆环仅代表触点坐标投影，请留意方向与标尺。')
 el('span').value='10';el('gain').value=String(uv);el('time').value='-5'
 put('introcase',task.trial+'　/　'+(data.practice?'公开病例练习　·　仅供科研':'独立复阅　·　仅供科研'))
 if(!data.practice)put('it','独立复阅一段研究记录')
 await Promise.all([initialiseSide(),document.fonts.ready])
 put('prompt',data.ids.length+' 道脑电　 /　40 秒　 /　'+(task.condition==='A'?'波形复阅':'波形与术前 T1'))
 put('begin','开始复阅　→');el('begin').disabled=false
 await new Promise(r=>{el('begin').onclick=()=>{el('begin').disabled=true;r()}})
 el('intro').close();document.body.classList.remove('waiting');el('time').disabled=true
 await new Promise(r=>requestAnimationFrame(r));draw();setup()
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 if(document.hidden)await new Promise(r=>{const vis=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',vis);r()}};document.addEventListener('visibilitychange',vis)})
 paint();side()
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 zero=performance.now();ready=true;started=true;log('首屏就绪')
 clock=setInterval(()=>{const t=Math.floor(stamp());put('elapsed',String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'))},500)
}

let focusPlane=0,zoomed=false,views=[]
const directions=[['R','L','A','P'],['R','L','S','I'],['A','P','S','I']],labels=['轴位','冠状位','矢状位']
async function initialiseSide(){
 if(data.planes.length!==data.ids.length)throw new Error('触点切面缺失')
 views=await Promise.all(data.planes.map(async v=>{
  if(v.length!==3)throw new Error('三平面不完整')
  return Promise.all(v.map(async q=>{
   const pic=new Image()
   pic.src='data:image/png;base64,'+q[0];await pic.decode()
   if(pic.naturalWidth!==310||pic.naturalHeight!==310)throw new Error('切面尺寸异常')
   return [pic,q[1],q[2]]
  }))
 }))
 delete data.planes
 el('zoom').onclick=()=>{if(ready){zoomed=!zoomed;log(zoomed?'局部放大':'恢复视野');side()}}
}
function plane(canvas,k){
 const [im,x,y]=views[idx][k],{ctx:g,w,h}=plotArea(canvas)
 const edge=Math.min(w,h),width=zoomed?92:214,side=edge*214/width
 const x0=zoomed?w/2-x*side:(w-side)/2,y0=zoomed?h/2-y*side:(h-side)/2
 g.fillStyle='#000';g.fillRect(0,0,w,h)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,x0,y0,side,side)
 const a=x0+x*side,b=y0+y*side,r=Math.min(7,Math.max(4,edge/50))
 for(const [color,line] of [['#10142a',4.15],['#a7aeff',1.95]]){
  g.strokeStyle=color;g.lineWidth=line;g.beginPath();g.arc(a,b,r,0,2*Math.PI);g.stroke()
  for(const [i,j]of [[1,0],[-1,0],[0,1],[0,-1]]){g.beginPath();g.moveTo(a+i*(r+2.2),b+j*(r+2.2));g.lineTo(a+i*(r+7),b+j*(r+7));g.stroke()}
 }
 const sz=edge>260?13:11,pad=edge>260?14:9
 g.font='600 '+sz+'px Arial';g.fillStyle='#f4f6fd';g.textAlign='center';g.textBaseline='middle'
 g.shadowColor='#000';g.shadowBlur=4
 ;[[pad,h/2],[w-pad,h/2],[w/2,pad],[w/2,h-pad]].forEach((p,i)=>g.fillText(directions[k][i],p[0],p[1]))
 const mm=zoomed?10:20,px=edge*mm/width,rx=w-12,ry=h-11
 g.lineWidth=1.5;g.strokeStyle='#fff';g.beginPath();g.moveTo(rx,ry);g.lineTo(rx-px,ry);g.stroke()
 g.font=sz+'px Arial';g.textAlign='right';g.fillText(mm+' mm',rx,ry-12)
}
function side(){
 state(el('zoom'),zoomed);put('zoom',zoomed?'恢复视野':'局部放大')
 const box=el('planes');box.replaceChildren()
 const a=[focusPlane,...[0,1,2].filter(i=>i!==focusPlane)]
 for(const k of a){
  const b=button('',()=>{if(k===focusPlane)zoomed=!zoomed;else focusPlane=k;log('切面'+labels[k]+(zoomed?'局部':'全幅'));side()},labels[k]+' '+data.ids[idx])
  const c=document.createElement('canvas'),l=document.createElement('span')
  l.textContent=labels[k];b.append(c,l);box.append(b)
 }
 ;[...box.querySelectorAll('canvas')].forEach((c,i)=>plane(c,a[i]))
}

boot().catch(fail)

})().catch(e=>{const p=document.getElementById('nrstage');if(p){p.textContent='读取中断，请刷新页面重试。'+e.message}else{console.error(e);alert('初始化失败，请刷新。'+e.message)}});