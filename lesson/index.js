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
const nrtext=await nrread({"file":"index.pack","bytes":13770110,"n":18396237,"sha256":"a5017db4948bd16c5a1b4479ca4a179f707ba0f74f59a0a5c8aa5f26a9b23f86"})
document.getElementById('nrload').remove()
document.getElementById('payload').textContent=nrtext;

'use strict';
const $=id=>document.getElementById(id);
const DB=JSON.parse($('payload').textContent);
const names={D:'直接排序',R:'区域限制',G:'几何排序',M:'加入 MRI',A:'全部波形'};
const labels=['轴位','冠状位','矢状位'];
const dirs=[['R','L','A','P'],['R','L','S','I'],['A','P','S','I']];
const state={sid:'U06',route:'D',idx:82,pg:0,show:true,zoom:false,revealed:false,view:0};
const books={U05:{pins:new Set(),seen:false,reads:[]},U06:{pins:new Set(),seen:false,reads:[]}};
const short=j=>'K'+String(j+1).padStart(3,'0'),sum=a=>a.reduce((s,t)=>s+t,0);
let data,signal,focusIds=[],picToken=0,preview=new Map(),graphic={},serial=0;
const active=()=>books[state.sid],all=()=>Array.from({length:data.n},(_,i)=>i);
function press(b,v){b.setAttribute('aria-pressed',String(!!v))}
function log(action,j=state.idx){
  active().reads.push([++serial,Math.round(performance.now()),state.sid,data.event,names[state.route],action,short(j),state.show?1:0,state.revealed?1:0,active().seen?1:0,$('gain').value,$('time').value.replace(',',' to '),[...active().pins].map(short).join(' ')||'none'])
}
function action(s,cb,alt=''){
 const b=document.createElement('button');b.textContent=s;b.onclick=cb;if(alt)b.setAttribute('aria-label',alt);return b
}
function useCase(s){
 state.sid=s;state.route=s==='U06'?'D':'G';state.pg=0;state.view=0;state.zoom=false;state.revealed=false;data=DB[s];
 state.idx=data.strategies[state.route][0];preview.clear();
 const str=atob(data.w),buf=new Uint8Array(str.length);for(let i=0;i<str.length;i++)buf[i]=str.charCodeAt(i);
 signal=new Float32Array(buf.buffer);
 $('menu').hidden=true;$('time').value='-1,6';$('gain').value='1';
 document.querySelectorAll('[data-case]').forEach(b=>press(b,b.dataset.case===s));
 $('caseTitle').textContent='临床发作　·　'+data.n+' 道　·　2,048 Hz';
 $('routes').replaceChildren();
 for(const r of [...(s==='U06'?['D','R']:[]),'G','M','A']){
  const b=action(names[r],()=>route(r));b.dataset.route=r;$('routes').append(b)
 }
 $('promptTitle').textContent=s==='U06'?'更换一道，会遗漏什么？':'排名靠前，信号一定增强了吗？';
 $('source').textContent=s==='U06'?'图 1 · 图 5':'图 2 · 图 3';
 log('进入病例');draw()
}
function route(r){
 if(r===state.route)return;
 state.route=r;state.pg=r==='A'?Math.floor(state.idx/9):0;
 if(r!=='A'&&!data.strategies[r].includes(state.idx))state.idx=data.strategies[r][0];
 $('menu').hidden=true;log('更换清单');draw()
}
function showContact(j){
 if(!focusIds.includes(j)){state.route='A';state.pg=Math.floor(j/9)}
 state.idx=j;$('menu').hidden=true;log('定位');draw();
}
function page(d){
 state.pg=Math.max(0,Math.min(Math.ceil(data.n/9)-1,state.pg+d));state.idx=state.pg*9;
 log('翻页');draw()
}
function openAll(j){state.route='A';state.pg=Math.floor(j/9);state.idx=j;$('menu').hidden=true;log('跳转全部');draw()}
function toggle(j){
 const s=active().pins
 if(s.has(j)){s.delete(j);log('取消标记',j)}else{s.add(j);log('标记',j)}
 controls();notebook();explain();grid()
}
function dim(c){
 const w=c.clientWidth,h=c.clientHeight,d=Math.max(1.5,Math.min(2.5,window.devicePixelRatio||1));
 if(!w||!h)return null;
 c.width=Math.round(w*d);c.height=Math.round(h*d);
 const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);return {g,w,h};
}
function renderPlane(can,k,token){
 const id=state.idx,src=data.images[id][k];
 const key=state.sid+'-'+id+'-'+k;
 let img=preview.get(key);
 const paint=()=>{
  if(token!==picToken||!can.isConnected||!state.show)return;
  const box=dim(can);if(!box)return;
  const {g,w,h}=box,edge=Math.min(w,h);
  const zone=state.zoom?92:214,side=edge*214/zone;
  const x=state.zoom?w/2-side*src[1]:(w-side)/2, y=state.zoom?h/2-side*src[2]:(h-side)/2;
  g.fillStyle='#000';g.fillRect(0,0,w,h);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(img,x,y,side,side);
  const xx=x+side*src[1],yy=y+side*src[2],r=edge>240?6:4;
  g.strokeStyle='#11142a';g.lineWidth=3;g.beginPath();g.arc(xx,yy,r,0,2*Math.PI);g.stroke();
  g.strokeStyle='#adb6ff';g.lineWidth=1.65;g.stroke();
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
   g.beginPath();g.moveTo(xx+u*(r+2),yy+v*(r+2));g.lineTo(xx+u*(r+7),yy+v*(r+7));g.lineWidth=1;g.stroke()
  }
  const f=edge<145?9:edge<230?11:12;g.font='600 '+f+'px Arial';g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';
  g.shadowColor='black';g.shadowBlur=4;
  const pad=edge<145?7:13;[[pad,h/2],[w-pad,h/2],[w/2,pad],[w/2,h-pad]].forEach((q,i)=>g.fillText(dirs[k][i],...q));
  const mm=state.zoom?10:20,pix=side*mm/214;
  g.strokeStyle='#fff';g.lineWidth=1.7;g.beginPath();g.moveTo(w-13-pix,h-12);g.lineTo(w-13,h-12);g.stroke();
  if(edge>87){g.font=f+'px Arial';g.textAlign='right';g.fillText(mm+' mm',w-11,h-23)}
 };
 if(!img){img=new Image();preview.set(key,img);img.src='data:image/png;base64,'+src[0]}
 if(img.complete&&img.naturalWidth)paint();else img.onload=paint;
}
function refreshMRI(){
 $('zoom').hidden=!state.show;press($('zoom'),state.zoom);$('zoom').textContent=state.zoom?'全视野':'局部放大';
 $('anatomy').textContent=state.show?'隐藏 MRI':'显示 MRI';press($('anatomy'),state.show)
 $('focus').textContent=short(state.idx);
 $('views').hidden=!state.show;$('hiddenImage').hidden=state.show;
 $('mriNote').innerHTML=state.show?'<b>蓝紫色圆圈</b>　植入坐标投影　·　放射学方向<br>点击切换主切面。影像已去除颅外结构。':'清单与增益不变。可恢复 MRI 查看对应位置。';
 const token=++picToken;$('views').replaceChildren()
 if(!state.show)return;
 const order=[state.view,...[0,1,2].filter(k=>k!==state.view)]
 order.forEach((k,i)=>{
  const btn=action('',()=>{if(state.view===k)state.zoom=!state.zoom;else state.view=k;log('切面'+labels[k]);refreshMRI()},labels[k]+' '+short(state.idx))
  btn.className='imagepane'+(!i?' major':'');
  const c=document.createElement('canvas');
  const a=[2,1,0][k],pos=['x','y','z'][a]+' = '+data.xyz[state.idx][a].toFixed(1)+' mm';
  btn.title=labels[k]+' · '+pos;btn.append(c);
  const name=document.createElement('span');name.className='tag';name.textContent=labels[k];btn.append(name)
  const loc=document.createElement('span');loc.className='axis';loc.textContent=pos;btn.append(loc)
  $('views').append(btn);renderPlane(c,k,token)
 });
}
function drawEEG(){
 const el=$('traces'),box=dim(el);if(!box)return;
 const {g,w,h}=box,top=33,bot=h-28,lineH=(bot-top)/9;
 const [lo,hi]=$('time').value.split(',').map(Number),n=data.hz*7,px=t=>(t-lo)/(hi-lo)*(w-1)+.5;
 const scale=(state.sid==='U06'?2000:680)/Number($('gain').value),dy=lineH/scale;
 graphic={lo,hi,top,bot,lineH,dy,w};let clipped=0;
 const start=(1+lo)*data.hz,last=Math.min(n,(1+hi)*data.hz);
 const seg=(x,y,x1,y1,col,width=1)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()};
 const txt=(x,y,t,col='#545a71',al='center',f='11px Arial')=>{g.fillStyle=col;g.font=f;g.textAlign=al;g.textBaseline='middle';g.fillText(t,x,y)};
 g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#f0f4ff';g.fillRect(px(Math.max(0,lo)),top,px(Math.min(hi,5))-px(Math.max(0,lo)),bot-top)
 g.fillStyle='#e8eeff';g.fillRect(0,top+lineH*focusIds.indexOf(state.idx),w,lineH)
 for(let r=0;r<=9;r++)seg(0,top+lineH*r,w,top+lineH*r,'#d7dae3',.7);
 for(let j=lo;j<=hi;j++){
  let xx=px(j);
  if(!j)g.setLineDash([4,3]);seg(xx,top,xx,bot,j===0?'#ab4228':'#cdd1e0',j===0?1.2:.75);g.setLineDash([]);
  txt(xx,bot+14,(j===-1?'−1':String(j))+(j===hi?' s':''),j===0?'#a23920':'#454c66',j===lo?'left':j===hi?'right':'center')
 }
 const tick=state.sid==='U06'?500:200,at=Number($('gain').value)>1?tick/Number($('gain').value):tick;
 const cal=at*dy,cy=16;
 seg(4,cy-cal/2,4,cy+cal/2,'#21324e',1.1);seg(1,cy-cal/2,8,cy-cal/2,'#21324e');seg(1,cy+cal/2,8,cy+cal/2,'#21324e');
 txt(14,cy,at+' µV','#363e5a','left')
 if(w>360)txt(w*.46,cy,'SEEG   /   1–100 Hz','#676e85')
 g.lineJoin='round';g.lineCap='round'
 focusIds.forEach((id,i)=>{
  const cy=top+lineH*(i+.5),ymin=cy-lineH*.49,ymax=cy+lineH*.49;
  const startIx=id*n;
  g.save();g.beginPath();g.rect(0,ymin,w,ymax-ymin);g.clip();
  g.beginPath();let cuts=[];
  for(let j=start;j<last;j++){
   const xx=(j-start)/(last-start)*(w-1)+.5, yy=cy-signal[startIx+j]*dy;
   if(j===start)g.moveTo(xx,yy);else g.lineTo(xx,yy);
   if(yy<ymin||yy>ymax)cuts.push([xx,yy<ymin?ymin:ymax]);
  }
  g.strokeStyle=state.idx===id?'#3549d1':'#232a42';
  g.lineWidth=state.idx===id?1.08:.86;g.stroke();g.restore()
  if(cuts.length){clipped++;g.fillStyle='#c5572a';for(let p of cuts)g.fillRect(p[0],p[1]-1,1.8,2.2)}
 });
 txt(w-2,cy,clipped?clipped+' 道超出行高 · 请降低增益':'各道增益相同',clipped?'#ac4121':'#49516f','right','11px "Microsoft YaHei",Arial')
}
function grid(){
 const opened=!$('menu').hidden;
 $('browse').setAttribute('aria-expanded',String(opened));$('browse').textContent='通道索引 '+data.n+(opened?' ▴':' ▾');
 if(!opened)return;
 $('grid').replaceChildren();
 all().forEach(j=>{
  let b=action(short(j),()=>openAll(j))
  if(focusIds.includes(j))b.classList.add('inview');
  if(active().pins.has(j))b.classList.add('pinned')
  press(b,j===state.idx);$('grid').append(b)
 });
}
function controls(){
 $('lanes').replaceChildren();$('markers').replaceChildren();
 focusIds.forEach(j=>{
  const b=action(short(j),()=>showContact(j));b.className='tracebtn';press(b,j===state.idx);$('lanes').append(b)
  const chosen=active().pins.has(j);let flag=action(chosen?'★':'☆',()=>toggle(j),(chosen?'取消标记 ':'标记复查 ')+short(j))
  press(flag,chosen);flag.title=chosen?'取消复查':'添加到我的复查清单';$('markers').append(flag)
 })
}
function notebook(){
 const pins=[...active().pins].sort((a,b)=>a-b);$('tags').replaceChildren();
 $('marks').textContent='· '+pins.length+' 道';
 $('hint').textContent=pins.length?'点击编号重新定位。标记会随病例保留。':'点击波形右侧的星标，可将不同清单或全部波形中的通道加入这里。';
 for(let j of pins){
   const tag=action(short(j)+(state.revealed&&data.onset[j]?' · 起始':''),()=>showContact(j));
   $('tags').append(tag)
 }
 if(state.revealed&&pins.length)$('hint').textContent+=' 与逐次标注重合 '+sum(pins.map(j=>data.onset[j]))+' 道。'
}
function explain(){
 const reveal=state.revealed,is6=state.sid==='U06',j=state.idx;
 $('reveal').textContent=reveal?'收起原始标注':'查看原始标注';press($('reveal'),reveal)
 $('prompt').textContent=is6?'对照直接排序和区域限制。在同样的九道中，前八道完全相同。请比较末道 K058 和 K009，观察空间限制改变了哪一条记录。':'在几何排序与加入 MRI 之间切换，比较各自第一道的空间位置与信号，再回到全部波形查看 K024。';
 $('explain').textContent='';$('compare').replaceChildren();
 $('selectedT').textContent=short(j)+'　'+(active().pins.has(j)?'已标记复查':focusIds.indexOf(j)>=0?'当前触点':'');
 $('detail').textContent='请先查看波形与切面。查看原始标注后可对照线长排名和起始触点。';
 if(!reveal)return
 const p=(data.ratio[j]-1)*100,counts=sum(data.onset)
 const long='线长 '+(p>0?'+':'')+p.toFixed(2).replace('-','−')+'%　·　第 '+data.rank[j]+' / '+data.n+' 名'
 $('selectedT').textContent=short(j)+'　'+long
 $('detail').textContent='逐次起始标注 '+(data.onset[j]?'有':'无')+'　·　固定起始区 '+(data.static[j]?'有':'无')+'　·　前 10% '+(data.active[j]?'是':'否');
 const refs=[data.active,data.active.map((r,i)=>Number(!!r&&data.ratio[i]>1)),data.onset,data.static]
 const t=document.createElement('table');
 t.innerHTML='<thead><tr><th>各选九道</th><th>前 10%</th><th>且上升</th><th>逐次起始</th><th>固定区</th></tr></thead>';
 const body=document.createElement('tbody');t.append(body)
 for(let m of is6?['D','R','G','M']:['G','M']){
  const tr=document.createElement('tr'),q=data.strategies[m];if(m===state.route)tr.className='live';
  [names[m],...refs.map(a=>sum(q.map(k=>a[k]))+' / '+sum(a))].forEach(s=>{const td=document.createElement('td');td.textContent=s;tr.append(td)})
  body.append(tr)
 }
 $('compare').append(t)
 $('explain').textContent=(is6?'两种历史排序均命中 4 个相对高排名触点。换入 K009 后，逐次起始标注从 3 个变成 2 个。':'前四名中只有 K024 的线长升高。几何排序命中全部 4 个逐次起始触点，加入 MRI 后未命中。')+'源事件表有 '+data.nominal+' 个起始标注，'+counts+' 个匹配有效通道。表中为命中数 / 对应参照总数。';
}
function draw(){
 const r=state.route;
 focusIds=r==='A'?all().slice(state.pg*9,state.pg*9+9):data.strategies[r];
 document.querySelectorAll('[data-route]').forEach(b=>press(b,b.dataset.route===r))
 $('how').textContent=({D:'同一人的另一次发作　·　按优先顺序选九道',R:'同一人的另一次发作　·　三处 10 mm 区域内选九道',G:'仅按植入几何选九道　·　不使用其他发作',M:'几何、组织与 T1 联合选九道　·　不使用其他发作',A:'全部有效波形　·　按触点编号排列'})[r];
 $('stepper').hidden=r!=='A';$('pageside').hidden=r==='A';
 $('prev').disabled=state.pg===0;$('next').disabled=state.pg>=Math.ceil(data.n/9)-1;
 $('page').textContent=(state.pg+1)+' / '+Math.ceil(data.n/9);
 $('pointer').textContent='';
 controls();grid();notebook();explain();refreshMRI();drawEEG();
}
function pinpoint(e,choose){
 const b=$('traces').getBoundingClientRect(),p=graphic;
 const i=Math.floor((e.clientY-b.top-p.top)/p.lineH);
 if(i<0||i>=focusIds.length){$('pointer').textContent='';return}
 const j=focusIds[i];if(choose){showContact(j);return}
 const t=p.lo+(p.hi-p.lo)*(e.clientX-b.left)/b.width,n=7*data.hz;
 const at=Math.min(n-1,Math.max(0,Math.round((t+1)*data.hz)))
 const v=signal[j*n+at];$('pointer').textContent=short(j)+' · '+(at/data.hz-1).toFixed(3)+' s · '+v.toFixed(1)+' µV'
}
$('traces').onpointermove=e=>pinpoint(e,false);$('traces').onclick=e=>pinpoint(e,true)
$('traces').onpointerleave=()=>$('pointer').textContent='';
$('anatomy').onclick=()=>{state.show=!state.show;log('影像可见性');refreshMRI()}
$('zoom').onclick=()=>{state.zoom=!state.zoom;log('影像放大');refreshMRI()}
$('reveal').onclick=()=>{state.revealed=!state.revealed;if(state.revealed)active().seen=true;log(state.revealed?'揭示答案':'收起答案');explain();notebook()};
$('browse').onclick=()=>{$('menu').hidden=!$('menu').hidden;grid()}
$('closeMenu').onclick=()=>{$('menu').hidden=true;grid()}
$('prev').onclick=()=>page(-1);$('next').onclick=()=>page(1)
for(const el of ['gain','time'])$(el).onchange=()=>{drawEEG();log('显示参数')}
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{if(b.dataset.case!==state.sid)useCase(b.dataset.case)})
$('help').onclick=()=>$('modal').showModal();$('exit').onclick=()=>$('modal').close()
function save(){
 log('导出练习');const records=Object.values(books).flatMap(b=>b.reads).sort((a,b)=>a[0]-b[0]);
 const body=[['仅供练习_序号','页面毫秒','病例','发作序号','模式','操作','通道','MRI可见','此刻揭示','曾见答案','增益','显示窗_秒','当前复查清单'],...records].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const f=new Blob(['\ufeff'+body],{type:'text/csv;charset=utf-8'});const link=document.createElement('a');link.href=URL.createObjectURL(f);link.download='NeuroRad_practice_only.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
$('save').onclick=$('saveAlso').onclick=save;
const resize=new ResizeObserver(()=>requestAnimationFrame(()=>{drawEEG();refreshMRI()}))
useCase('U06');resize.observe($('traces').parentNode);resize.observe($('views'));


})().catch(e=>{const p=document.getElementById('nrstage');if(p){p.textContent='读取中断，请刷新页面重试。'+e.message}else{console.error(e);alert('初始化失败，请刷新。'+e.message)}});