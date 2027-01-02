'use strict'
const methods={ID:'原始编号',LL:'线长变化',Offset:'线长 + 全重排',Limited:'线长 + 只换第九道',HF:'高频变化',E:'脑电模型 E',A:'解剖模型 A',EA:'脑电与解剖 EA',Gate2:'双脑电专家',Gate3:'三专家',Off3:'屏蔽解剖',mix:'自定专家权重',own:'个人复阅'}
const why={ID:'按文件原始次序显示。可逐道筛选并记录判断。',LL:'0–5 秒逐秒线长中位数相对于基线的对数变化。',Offset:'固定线长秩分，加上由美国两院训练的解剖校正。全道重排，仅作事后探索。',Limited:'保留线长前八道，从第 9 至 12 名中选校正分最高的一道，其余按原序后移。无独立分值。',HF:'30–90 Hz 带内均方根幅度相对于基线的对数变化。',E:'七项脑电特征的受试者等权岭模型。',EA:'E 加灰质、白质、内侧颞叶、颞叶四项分区指示量。',A:'只使用解剖分区指示量。位置缺失会导致并列。',Gate2:'两项颅内脑电秩分的加权平均。',Gate3:'两项脑电秩分和一个解剖分支的加权平均。',Off3:'保持三专家中两项脑电权重的比值，令解剖权重为零。',mix:'使用本页手动调整的权重，只用于演示。'}
const AX=['x','y','z']
let events=[],D=null,vol=null,wave=null,work=null,slots=new Map(),loading=null,focus=[],ch=0,seq=[],page=0,full=[],markPage=false,method='ID',reveal=false,blind=false,weights=[],mode='Gate3',requested='U06-2',firstOpen=true,focusMoved=false,localData=null,zoom=1.17
const budget=()=>clamp(Math.floor(+el('budget').value)||1,1,D.n)
const pageSize=()=>el('rows').value==='all'?D.n:+el('rows').value
const id=i=>D.names?D.names[i]:fmtid(i)
const hasRef=()=>Array.isArray(D.ref)&&sum(D.ref)>0
const now=()=>Math.round(performance.now()/1000)
const uniq=a=>Array.from(new Set(a))
const hits=list=>hasRef()?sum(list.map(i=>D.ref[i])):0
function blank(){return {selected:[],pins:[],text:'',lock:null,seen:false,exposed:false,began:now(),seconds:0}}
function stash(){
 if(!D||!work)return
 work.text=el('notes').value;work.seconds+=Math.max(0,now()-work.began);work.began=now();slots.set(D.id,work)
}
function available(){return blind?['ID']:['ID',...Object.keys(methods).filter(k=>Object.hasOwn(D.ranking,k)||k==='mix'&&!D.local)]}
function restoreTools(){
 if(!available().includes(method))method='ID'
 options(el('method'),available().map(k=>[k,methods[k]]),method)
 el('images').hidden=blind;el('mix').hidden=blind||D.local;el('observations').hidden=blind
 el('blind').checked=blind;el('compare').hidden=!reveal
 document.querySelector('.desk').classList.toggle('nopic',blind)
 el('save1').disabled=!!work.lock||work.seen
 el('save1').textContent=work.lock?'初读已锁定':'锁定初读'
 el('reveal').disabled=!hasRef()||reveal
 el('reveal').textContent=!hasRef()?'无起始标注':reveal?'已显示参照':'查看参照'
}
function start(d,v,x){
 D=d;vol=v;wave=x
 el('sideFlag').hidden=d.pid!=='U01'
 work=slots.get(d.id)||blank();work.began=now();el('notes').value=work.text
 el('budget').max=d.n;el('budget').value=Math.min(9,d.n)
 el('episode').value=d.id
 ch=d.id==='U06-2'?82:0;focus=D.vox[ch].slice();focusMoved=false;markPage=false;method='ID';reveal=false;mode='Gate3'
 page=0;el('span').value='8';el('pan').value=-1
 el('hz').textContent=d.fs+' Hz · '+d.n+' 道'
 el('eegTitle').textContent=d.local?'导入脑电':'颅内脑电'
 el('gain').value='auto';el('viewer').hidden=false;el('pending').hidden=true
 el('pan').min=-30;el('pan').max=2;el('pan').value='-1'
 options(el('contact'),idx(d.n).map(i=>[i,id(i)]),ch)
 idx(3).forEach(i=>{const s=el('s'+i);s.min=0;s.max=d.shape[PLANES[i].k]-1})
 settings();restoreTools()
 if(!D.local)setGate('Gate3',false)
 if(!blind)work.exposed=true
 rebuild();drawPins()
}
async function load(idCode){
 if(loading)loading.abort()
 stash()
 const ctl=loading=new AbortController(),sig=ctl.signal
 requested=idCode;el('viewer').hidden=true;el('pending').hidden=false;el('retry').hidden=true;el('progress').hidden=false
 el('stage').textContent='正在读取 '+idCode
 el('report').textContent='先检查文件长度及完整性，再绘制同一人的 MRI 与波形。'
 el('progress').removeAttribute('value')
 try{
 if(idCode==='local'&&localData){start(...localData);return}
 assert(events.some(r=>r.id===idCode),'未找到该编号')
 const d=await data('data/'+idCode+'.json',sig);assert(d.id===idCode&&d.pid===idCode.split('-')[0])
 const q=[0,0],limit=d.wave.bytes+d.vol.bytes
 function tick(j,n){if(ctl!==loading)return;q[j]=n;el('progress').value=Math.min(1,sum(q)/limit);el('report').textContent=fix(sum(q)*1e-6)+' / '+fix(limit*1e-6)+' MB · 文件校验与解压将在本机完成'}
 const [v,x]=await Promise.all([getblob('data/'+d.vol.file,d.vol,sig,n=>tick(0,n)),getblob('data/'+d.wave.file,d.wave,sig,n=>tick(1,n))])
 if(ctl!==loading)return
 assert(x.byteLength===d.n*d.fs*40*4)
 start(d,volume(new Uint8Array(v),d.shape,d.origin),new Float32Array(x))
 }catch(e){if(ctl===loading){el('retry').hidden=false;el('stage').textContent='记录打开失败';el('report').textContent=efmt(e)+'。请检查网络后重试，或选择本地导入。';el('progress').hidden=true;console.error(e)}}
}
function settings(){
 el('ww').value=244;el('wl').value=117;el('zoom').value=1.17;el('cross').checked=el('elec').checked=true
}
function drawImages(){
 if(!D||blind)return
 const ww=+el('ww').value,wl=+el('wl').value;zoom=+el('zoom').value
 const marks=el('elec').checked?D.vox.map((q,i)=>({pt:q,c:i===ch?'#ffdc83':work.selected.includes(i)?'#ff9163':reveal&&D.ref[i]?'#faccdd':'#a5bdff',r:i===ch?4.2:2.45,fill:i===ch?'#e4ad3a88':null})): []
 work.pins.forEach((p,i)=>marks.push({pt:p,c:'#ff9a57',r:6.5,dash:[3,2],label:'P'+(i+1)}))
 el('position').textContent='RAS   '+vol.world(focus).map(v=>fix(v)).join('  ')+' mm'
 el('zval').textContent=fix(zoom,2)+'×';el('level').textContent=ww+' / '+wl
 idx(3).forEach(i=>{
 const k=PLANES[i].k
 el('s'+i).value=Math.round(focus[k]);el('v'+i).textContent=1+Math.round(focus[k])
 drawMRI(el('m'+i),vol,i,focus,{zoom,ww,wl,marks,crosshair:el('cross').checked,tag:focusMoved?'定位线':id(ch),info:AX[k]+' '+fix(vol.world(focus)[k])})
 })
}
function setPoint(q,manual=true){focus=q.map((v,i)=>clamp(v,0,D.shape[i]-1));focusMoved=manual;drawImages()}
function pageFix(){let at=seq.indexOf(ch);if(at<0){ch=seq[0];setPoint(D.vox[ch],false);at=0}page=Math.floor(at/pageSize())}
function select(i,scroll=true){
 if(!D||!Number.isInteger(i)||i<0||i>=D.n)return
 if(!seq.includes(i)){markPage=false;ch=i;rebuild();return}
 ch=i;pageFix();setPoint(D.vox[ch],false)
 el('contact').value=ch;drawEEG();detail()
 all('.chan').forEach(r=>r.classList.toggle('chosen',Number(r.dataset.i)===i))
 if(scroll){let list=el('contactRows'),row=list.querySelector('.chosen');if(row){const a=list.getBoundingClientRect(),b=row.getBoundingClientRect();if(b.bottom>a.bottom||b.top<a.top)list.scrollTop+=b.top-a.top-list.clientHeight/2+b.height/2}}
}
function textnode(tag,t,style=''){let n=document.createElement(tag);n.textContent=t;if(style)n.className=style;return n}
function btn(t,fn,c=''){let b=textnode('button',t,c);b.type='button';b.onclick=fn;return b}
function detail(){
 let anatomy=''
 if(!blind&&D.anatomy){
 const a=D.anatomy[ch];anatomy=['灰质','白质','内侧颞叶','颞叶'].filter((_,i)=>a[i]).join('、')||'无分区指示'
 }
 let t=id(ch)+' · 序位 '+(full.indexOf(ch)+1)+' / '+D.n+(anatomy?' · '+anatomy:'')
 if(reveal)t+=' · '+(D.ref[ch]?'有起始标注':'无起始标注')+(D.soz?' · '+(D.soz[ch]?'静态 SOZ':'非静态 SOZ'):'')
 el('detail').textContent=t
 el('add').textContent=work.selected.includes(ch)?'移出复阅':'加入复阅'
 el('nsel').textContent='已选 '+work.selected.length+' / '+budget()
 let d=D.dist?.[ch]
 el('dist').textContent=blind?'当前仅显示波形。'+(work.exposed?'本例已显示过影像。':''):D.local?'本地数据 · 坐标系和通道顺序须由导入者复核。':(d>0?id(ch)+' 距脑组织掩模 '+fix(d)+' mm，按原坐标显示。':'金色为选中位置，蓝色为邻近层触点，橙色为个人标记。')+(reveal?' 粉色为起始标注。':'')
 el('saveState').textContent=(work.lock?'初读已保留 · ':'')+(work.seen?'已看过参照 · ':'')+'刷新前请导出'
}
function rows(){
 const list=el('contactRows'),frag=document.createDocumentFragment()
 seq.forEach(i=>{
 const pos=full.indexOf(i)+1,selected=work.selected.includes(i),r=document.createElement('div')
 r.className='chan'+(i===ch?' chosen':'')+(pos===budget()?' cut':'');r.dataset.i=i
 const b=btn('',()=>select(i,false),'pick')
 b.append(textnode('i',pos),textnode('b',id(i)))
 if(reveal&&D.ref[i])b.append(textnode('em','起始'))
 b.append(textnode('span',D.scores[method]?fix(D.scores[method][i],3):''))
 const a=btn(selected?'✓':'+',()=>toggle(i),'star')
 a.setAttribute('aria-label',(selected?'取消 ':'加入 ')+id(i));a.setAttribute('aria-pressed',String(selected))
 r.append(b,a);frag.appendChild(r)
 })
 const prev=list.scrollTop;list.replaceChildren(frag);list.scrollTop=prev
 el('chips').replaceChildren(...work.selected.map(i=>btn(id(i)+' ×',()=>toggle(i))))
}
function rebuild(){
 if(!D)return
 full=method==='ID'?idx(D.n):D.ranking[method]
 if(!work.selected.length)markPage=false
 seq=markPage?full.filter(i=>work.selected.includes(i)):full.slice()
 el('only').disabled=!work.selected.length;el('only').setAttribute('aria-pressed',String(markPage));el('only').textContent=markPage?'所有触点':'只看已选'
 el('why').textContent=why[method]+(method==='ID'?'':' 虚线为当前道数上限。')
 pageFix();rows();select(ch);displayResults();if(!D.local)mixView()
}
function toggle(i){
 let a=work.selected
 if(a.includes(i))a.splice(a.indexOf(i),1)
 else{if(a.length>=budget()){tip('已达本次复阅上限，请先移出一个触点或调整道数');return}a.push(i)}
 if(!markPage||a.includes(i))ch=i
 rebuild()
}
function drawPins(){
 const p=el('pinlist')
 p.replaceChildren(...work.pins.map((q,i)=>{
 const row=document.createElement('div');row.className='row'
 row.append(textnode('span','P'+(i+1)+'  '+vol.world(q).map(v=>fix(v)).join('   ')+' mm','mono'),btn('回到位置',()=>setPoint(q)),btn('移除',()=>{work.pins.splice(i,1);drawPins();drawImages()}));return row
 }))
}
function drawEEG(){
 if(!D||!seq.length||el('viewer').hidden)return
 const c=el('wave'),a=page*pageSize(),show=seq.slice(a,a+pageSize()),n=show.length
 const span=+el('span').value;el('pan').max=10-span
 const t0=clamp(+el('pan').value,-30,10-span),t1=t0+span,fs=D.fs,T=40*fs
 const rowHeight=n<=6?56:n<=11?35:28
 c.style.height=(rowHeight*n+44)+'px'
 const [g,width,height]=setup(c),left=width>590?82:65,right=width-15,W=right-left,top=13
 if(W<12||height<=44||n<1||!Number.isFinite(span)||span<=0||!(fs>0))return
 const X=x=>left+W*(x-t0)/span
 const start=Math.max(0,Math.round((t0+30)*fs)),end=Math.min(T,start+Math.round(span*fs))
 const bin=(end-start)/W,pitch=(height-44)/n
 const hi=t=>Math.min(right,Math.max(X(t),left))
 g.fillStyle='#fff';g.fillRect(0,0,width,height)
 g.fillStyle='#f0f1f6';g.fillRect(hi(0),top,hi(5)-hi(0),n*pitch)
 let step=span<=2?.25:span<=8?1:span<=15?2:5
 for(let m=0;m<10&&span/step>W/35;m++)step*=2
 for(let t=Math.ceil(t0/step)*step;t<=t1+1e-5;t+=step){
 const x=X(t);line(g,x,top,x,height-30,t===0?'#bd4835':'#d9dfea',t===0?1.3:.7,t===0?[4,3]:[])
 write(g,t===0?'0 s':String(t),x,height-15,t===0?'#9c341c':'#51607c',11,'center')
 }
 let amplitude=+el('gain').value
 if(el('gain').value==='auto'){
 let vals=[];for(const i of show)for(let j=start;j<end;j+=Math.max(1,Math.ceil((end-start)/450)))vals.push(Math.abs(wave[i*T+j]))
 vals.sort((a,b)=>a-b);let target=2.45*vals[Math.floor(vals.length*.98)]
 amplitude=Math.max(10,Math.ceil(target/Math.pow(10,Math.floor(Math.log10(target||1))))*Math.pow(10,Math.floor(Math.log10(target||1))))
 }
 const unit=pitch/amplitude
 show.forEach((i,k)=>{
 const y=top+(k+.5)*pitch
 if(i===ch){g.fillStyle='#305bb10f';g.fillRect(0,y-pitch/2,width,pitch);g.fillStyle='#365bbc';g.fillRect(0,y-pitch/2,3,pitch)}
 const ink=i===ch?'#204cb1':work.selected.includes(i)?'#a84624':'#1e2942'
 g.save();g.beginPath();g.rect(4,y-pitch/2,left-11,pitch);g.clip()
 write(g,id(i),11,y,ink,12,'left','Consolas,monospace');g.restore()
 if(reveal&&D.ref[i])ring(g,left-8,y,2.5,'#a93932',1,'#ba5247')
 if(work.selected.includes(i))line(g,6,y-pitch*.3,6,y+pitch*.3,'#bd4e24',2.5)
 line(g,left,y,right,y,'#dce1ef',.57)
 g.save();g.beginPath();g.rect(left,top,W,pitch*n);g.clip()
 g.strokeStyle=ink;g.lineWidth=i===ch?1.08:.79;g.beginPath()
 const off=i*T
 for(let px=0;px<W;px++){
 let q=start+Math.floor(bin*px),last=Math.min(end,Math.max(q+1,start+Math.floor(bin*(px+1))))
 let mn=Infinity,mx=-Infinity,mi=0,ma=0
 for(let b=q;b<last;b++){const t=wave[off+b];if(t<mn){mn=t;mi=b}if(t>mx){mx=t;ma=b}}
 let first=mi<ma?mn:mx,second=mi<ma?mx:mn
 if(!px)g.moveTo(left+px,y-first*unit);else g.lineTo(left+px,y-first*unit)
 if(mx!==mn)g.lineTo(left+px+.48,y-second*unit)
 }
 g.stroke();g.restore()
 })
 line(g,left,top+pitch*n,right,top+pitch*n,'#909bb2')
 line(g,right+7,top+3,right+7,top+3+pitch*.5,'#24365d',1.2);line(g,right+4,top+3,right+10,top+3,'#24365d');line(g,right+4,top+3+pitch*.5,right+10,top+3+pitch*.5,'#24365d')
 c.toChannel=e=>show[Math.floor((cursor(c,e)[1]-top)/pitch)]
 el('amp').textContent='右侧标尺 '+fix(amplitude/2,amplitude<20?1:0)+' μV'
 el('page').textContent=(a+1)+'–'+(a+n)+' / '+seq.length
 el('pgPrev').disabled=page===0;el('pgNext').disabled=a+n>=seq.length
 el('earlier').disabled=t0<=-30;el('later').disabled=t1>=10
 el('tleft').textContent=fix(t0)+' s';el('tright').textContent=fix(t1)+' s'
}
function setGate(name,refresh=true){
 mode=name;weights=D.gates[name].slice()
 weights.forEach((x,i)=>el('w'+i).value=Math.round(1000*x))
 D.scores.mix=D.scores[name].slice();D.ranking.mix=D.ranking[name].slice()
 if(refresh)rebuild()
}
function tune(){
 let w=idx(3).map(i=>+el('w'+i).value)
 if(!sum(w)){el('w0').value=1000;w[0]=1000}
 mode='custom';weights=w.map(x=>x/sum(w));D.scores.mix=weighted(D.matrix,weights);D.ranking.mix=ranks(D.scores.mix)
 rebuild()
}
function mixView(){
 selectBtns('.switch button',mode);weights.forEach((x,i)=>el('o'+i).textContent=pct(x))
 const base=D.ranking.Gate2.slice(0,budget()),chosen=D.ranking.mix.slice(0,budget())
 const adds=chosen.filter(i=>!base.includes(i)),drops=base.filter(i=>!chosen.includes(i))
 el('changeTitle').textContent='与双脑电专家相比，'+adds.length+' 个触点更换'
 const p=el('changeTags')
 p.replaceChildren(...chosen.map(i=>btn((adds.includes(i)?'+ ':'')+id(i),()=>select(i),adds.includes(i)?'inlet':'')),...drops.map(i=>btn('− '+id(i),()=>select(i),'exit')))
 el('mixResult').textContent=reveal?'带起始标注的触点由 '+hits(base)+' 个变为 '+hits(chosen)+' 个。共同分母为 '+sum(D.ref)+' 个。':'蓝色加号为进入前列，棕色减号为退出。选择任一编号可联动查看。'
}
function displayResults(){
 el('compare').hidden=!reveal
 if(!reveal)return
 const n=sum(D.ref),k=budget(),mine=work.selected
 el('refText').textContent='可评价标注 '+n+' 个'+(D.total>n?'，另有 '+(D.total-n)+' 个未进入本例候选':'')
 el('result').textContent='个人复阅　命中 '+hits(mine)+' / '+n+'　覆盖 '+pct(hits(mine)/n)+'　已看 '+mine.length+' / '+k+' 道'
 let d=el('points');d.replaceChildren()
 if(work.lock){d.append(textnode('span','锁定时命中 '+hits(work.lock.selected)+' / '+n+'，用时 '+work.lock.seconds+' 秒，复阅 '+work.lock.selected.length+' 道。'))}
 const entries=[['own',mine],...Object.entries(D.ranking)]
 const nodes=entries.map(([m,order])=>{
 const list=order.slice(0,k),h=hits(list),node=document.createElement('div');node.className='measure'
 let bar=document.createElement('progress');bar.value=h;bar.max=n;bar.setAttribute('aria-label',methods[m])
 let label=btn(methods[m],()=>{if(m==='own'){if(work.selected.length){markPage=true;rebuild()}}else{method=m;markPage=false;restoreTools();rebuild();select(full[0])}el('viewer').scrollIntoView()})
 node.append(label,bar,textnode('span',h+'/'+n+' · '+pct(h/n,0),'mono'))
 return node
 })
 el('scores').replaceChildren(...nodes)
 el('compNote').textContent='同一事件内，以被纳入的起始标注触点数作分母。算法每法固定取 '+k+' 个，个人列表按实际所选计。覆盖率无从判断临床获益。'
}
function sessionRecord(){
 stash()
 return {version:'NeuroRad-Lab-1',case:D.id,n:D.n,fs:D.fs,k:budget(),method,weights:weights.slice(),draft:{...work,began:0},position:vol.world(focus),pinsRAS:work.pins.map(p=>vol.world(p)),selected:work.selected.map(id),refVisible:reveal,notice:'Retrospective practice only'}
}
function resume(s){
 assert(s.version==='NeuroRad-Lab-1'&&s.case===D.id&&s.n===D.n&&s.fs===D.fs&&!D.local,'记录须来自同一公开示教事件。本地导入记录无法跨文件自动复用。')
 const valid=a=>Array.isArray(a)&&a.length<=D.n&&a.every(i=>Number.isInteger(i)&&i>=0&&i<D.n)&&uniq(a).length===a.length
 let a=s.draft
 assert(a&&valid(a.selected)&&Number.isInteger(s.k)&&s.k>=a.selected.length&&s.k>0&&s.k<=D.n)
 assert(Array.isArray(a.pins)&&a.pins.length<=32&&a.pins.every(q=>Array.isArray(q)&&q.length===3&&q.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=D.shape[i]-1)))
 assert(typeof a.text==='string'&&a.text.length<=500&&Number.isFinite(a.seconds)&&a.seconds>=0)
 assert(a.lock===null||valid(a.lock.selected)&&Number.isFinite(a.lock.seconds))
 assert(a.seen===true||a.seen===false)
 if((work.selected.length||work.lock||work.pins.length||el('notes').value)&&!confirm('恢复会替换本例当前记录。继续吗？'))return
 a.seen=a.seen||work.seen;a.exposed=a.exposed||work.exposed;work=a;work.began=now();el('notes').value=a.text
 el('budget').value=s.k;reveal=false;markPage=false
 if(s.method==='mix'&&Array.isArray(s.weights)&&s.weights.length===3&&s.weights.every(w=>Number.isFinite(w)&&w>=0)&&sum(s.weights)>0){weights=s.weights.map(w=>w/sum(s.weights));mode='custom';weights.forEach((w,i)=>el('w'+i).value=Math.round(1000*w));D.scores.mix=weighted(D.matrix,weights);D.ranking.mix=ranks(D.scores.mix)}
 method=available().includes(s.method)?s.method:'ID'
 restoreTools();rebuild();drawPins();tip('记录已恢复')
}
function exportCSV(){
 const rows=[['case','rank','method','contact','priority','selected','within_budget',...(!blind?['RAS_X_mm','RAS_Y_mm','RAS_Z_mm']:[]),...(reveal?['onset','static_SOZ']:[])]]
 full.forEach((i,j)=>rows.push([D.id,j+1,method,id(i),D.scores[method]?.[i]??'',+work.selected.includes(i),+(j<budget()),...(!blind?D.xyz[i]:[]),...(reveal?[D.ref[i],D.soz?.[i]??'']:[])]))
 csvfile(rows,'NR-'+D.id+'-'+method+'.csv')
}
function delimited(s){
 const rows=s.trim().replace(/^\uFEFF/,'').split(/\r?\n/),col=rows.shift(),sep=col.includes('\t')?'\t':','
 const split=row=>row.split(sep).map(t=>t.trim())
 return {head:split(col),rows,split}
}
function localPair(v,coords,eeg){
 const c=delimited(coords),f=delimited(eeg),h=c.head.map(t=>t.toLowerCase())
 assert(['name','x','y','z'].every(k=>h.includes(k))&&uniq(h).length===h.length,'触点表头需含 name,x,y,z')
 const n=c.rows.length;assert(n>=2&&n<=256,'支持 2–256 道数据')
 const names=[],xyz=[],ref=[],soz=[]
 for(const line of c.rows){
 const a=c.split(line),val=k=>a[h.indexOf(k)]
 assert(a.length===h.length&&/^[\w.-]{1,24}$/.test(val('name')),'通道名仅允许字母、数字、下划线、点和连字符')
 const p=['x','y','z'].map(k=>val(k)===''?NaN:Number(val(k)))
 assert(p.every(Number.isFinite)&&v.infield(p),'触点坐标无效或位于成像视野外，请复核 RAS 毫米坐标系')
 xyz.push(p);names.push(val('name'))
 for(const field of ['onset','soz'])if(h.includes(field)){
 assert(['1','0'].includes(val(field)),'可选标注必须为 0 或 1')
 ;(field==='onset'?ref:soz).push(Number(val(field)))
 }}
 const cols=names.map(name=>f.head.indexOf(name))
 assert(uniq(names).length===n&&f.head[0]==='time'&&f.head.length===n+1&&cols.every(i=>i>0),'脑电表首列需为 time，其余列名须与触点一一对应')
 const times=f.rows.map(q=>+f.split(q)[0])
 const fs=Math.round((times.length-1)/(times.at(-1)-times[0]))
 assert(fs>=50&&fs<=5000&&times.length<=600001&&times.every((t,i)=>Math.abs(t-times[0]-i/fs)<.1/fs),'请核对秒数列及固定整数采样率 (50–5000 Hz)')
 const first=Math.round((-30-times[0])*fs)
 assert(first>=0&&first+40*fs<=f.rows.length&&Math.abs(times[first]+30)<.1/fs,'需要对齐 −30 秒到 +10 秒的 40 秒区间')
 assert(n*40*fs<26000000,'记录过大，请先在本地分段')
 const x=new Float32Array(n*40*fs)
 for(let j=0;j<40*fs;j++){
 const a=f.split(f.rows[j+first])
 assert(a.length===n+1&&a.every(t=>t!==''&&Number.isFinite(Number(t))&&Math.abs(+t)<1e9),'脑电表存在缺列、无效值或超出支持范围')
 cols.forEach((k,i)=>x[i*40*fs+j]=+a[k])
 }
 const ll=idx(n).map(i=>{
 const m=idx(40).map(t=>{let v=0;for(let b=1,o=(i*40+t)*fs;b<fs;b++)v+=Math.abs(x[o+b]-x[o+b-1]);return v})
 return Math.log(Math.max(1e-12,median(m.slice(30,35))))-Math.log(Math.max(1e-12,median(m.slice(5,25))))
 })
 const d={id:'local',fs,n,local:true,names,xyz,vox:xyz.map(p=>v.voxel(p)),ref:ref.length?ref:null,soz:soz.length?soz:null,total:sum(ref),shape:v.shape,scores:{LL:ll},ranking:{LL:ranks(ll)}}
 return [d,v,x]
}
async function readLocal(){
 const s=el('localStatus');el('loadLocal').disabled=true
 try{
 const [a,b,c]=['localT1','localXYZ','localEEG'].map(k=>el(k).files[0])
 assert(a&&b&&c,'请选择三个文件')
 assert(a.size<280*1024*1024&&b.size<1024*1024&&c.size<=100*1024*1024,'请选择较小的去标识文件')
 s.textContent='在浏览器内校验空间信息和时间轴…'
 const v=nifti(await ungzip(await a.arrayBuffer()))
 const prepared=localPair(v,await b.text(),await c.text())
 if(!el('upload').open)return
 if(localData&&!confirm('将替换本地导入的数据和当前本地记录。继续吗？'))return
 localData=prepared
 if(D?.local){D=null;work=null}
 slots.delete('local')
 if(!all('#episode option').some(o=>o.value==='local'))el('episode').add(new Option('本机配对数据','local'))
 el('upload').close();s.textContent='';await load('local')
 }catch(e){s.textContent=efmt(e)}
 finally{el('loadLocal').disabled=false}
}
function bind(){
 wireDialogs()
 el('episode').onchange=e=>load(e.target.value);el('retry').onclick=()=>events.length?load(requested):init()
 el('contact').onchange=e=>select(+e.target.value)
 el('method').onchange=e=>{method=e.target.value;markPage=false;ch=method==='ID'?0:D.ranking[method][0];rebuild()}
 el('budget').onchange=()=>{if(!D||!work||el('viewer').hidden)return;el('budget').value=Math.max(work.selected.length,budget());rebuild()}
 el('only').onclick=()=>{markPage=!markPage;rebuild()}
 el('add').onclick=()=>toggle(ch)
 el('clear').onclick=()=>{if(!work.selected.length||confirm('清空当前选中的触点？已锁定的初读会保留。')){work.selected=[];rebuild()}}
 el('blind').onchange=e=>{
 blind=e.target.checked;if(blind){reveal=false;method='ID'}else if(D)work.exposed=true
 if(D){restoreTools();rebuild()}
 }
 el('save1').onclick=()=>{
 if(!D||work.lock||work.seen)return
 if(!work.selected.length&&!confirm('未选任何触点，确认按空列表锁定初读？'))return
 stash();work.lock={selected:work.selected.slice(),text:work.text,seconds:work.seconds,k:budget(),method,previousMRI:work.exposed,blind}
 restoreTools();detail();tip('已锁定当前初读选择与用时')
 }
 el('reveal').onclick=()=>{
 if(!D||!hasRef())return
 if(!work.lock&&!work.seen&&!confirm('尚未锁定初读。查看参照后，本例将标为已揭示。继续吗？'))return
 reveal=true;blind=false;work.seen=work.exposed=true;restoreTools();rebuild()
 el('compare').scrollIntoView({block:'nearest'})
 }
 el('hide').onclick=()=>{reveal=false;restoreTools();rebuild()}
 el('focus').onclick=()=>setPoint(D.vox[ch],false)
 el('reset').onclick=()=>{settings();setPoint(D.vox[ch],false)}
 el('markPoint').onclick=()=>{if(work.pins.length>=32)return tip('最多记录 32 个位置');work.pins.push(focus.slice());drawImages();drawPins();tip('已记录位置 P'+work.pins.length)}
 idx(3).forEach(i=>{
 const k=PLANES[i].k,step=v=>{let q=focus.slice();q[k]=v;setPoint(q)}
 el('s'+i).oninput=e=>step(+e.target.value)
 bindMRI(el('m'+i),()=>D&&{ww:+el('ww').value,wl:+el('wl').value},q=>setPoint(q),(ww,wl)=>{el('ww').value=ww;el('wl').value=wl;drawImages()},inc=>step(Math.round(focus[k])+inc))
 el('w'+i).oninput=tune
 })
 ;['elec','cross','zoom','ww','wl'].forEach(k=>el(k).oninput=drawImages)
 const pan=dir=>{el('pan').value=+el('pan').value+dir*.5*+el('span').value;drawEEG()}
 const home=()=>{el('pan').max=10-+el('span').value;el('pan').value=-Math.min(1,+el('span').value*.23);drawEEG()}
 el('earlier').onclick=()=>pan(-1);el('later').onclick=()=>pan(1);el('zero').onclick=home
 el('rows').onchange=()=>{pageFix();drawEEG()}
 el('pan').oninput=drawEEG;el('span').onchange=home;el('gain').onchange=drawEEG
 const pg=i=>select(seq[(page+i)*pageSize()])
 el('pgPrev').onclick=()=>pg(-1);el('pgNext').onclick=()=>pg(1)
 let cv=el('wave')
 cv.onclick=e=>select(cv.toChannel(e))
 cv.ondblclick=e=>{let i=cv.toChannel(e);if(Number.isInteger(i))toggle(i)}
 cv.onkeydown=e=>{
 if(!D)return
 let dir=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1
 if(e.key==='ArrowUp'||e.key==='ArrowDown')select(seq[clamp(seq.indexOf(ch)+dir,0,seq.length-1)])
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft')pan(dir)
 else if(e.code==='Space')toggle(ch)
 else return
 e.preventDefault()
 }
 el('export').onclick=()=>jsonfile(sessionRecord(),'NR-'+D.id+'.json')
 el('csv').onclick=exportCSV;el('resume').onclick=()=>el('file').click()
 el('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;assert(f.size<500000);resume(JSON.parse(await f.text()))}catch(err){showerror(err)}finally{e.target.value=''}}
 all('.switch button').forEach(b=>b.onclick=()=>setGate(b.dataset.val))
 el('apply').onclick=()=>{method='mix';el('method').value=method;ch=D.ranking.mix[0];markPage=false;rebuild();el('viewer').scrollIntoView()}
 el('mixReset').onclick=()=>setGate('Gate3')
 el('template').onclick=()=>download('格式示意，坐标和电压仅作文件语法示范，不对应研究数据。\n\ncontacts.csv\nname,x,y,z,onset,soz\nK01,-12,3,16,1,0\nK02,-15,2,17,0,0\n\neeg.csv（替换为完整 40 秒数据，不要包含省略号）\ntime,K01,K02\n-30.000,1.24,-1.33\n-29.998,1.13,-1.20\n...\n9.998,2.62,-1.16\n','NeuroRad-format.txt')
 el('loadLocal').onclick=readLocal
 let repaint=0
 function refresh(){cancelAnimationFrame(repaint);repaint=requestAnimationFrame(()=>{if(D&&!el('viewer').hidden){drawImages();drawEEG()}})}
 window.addEventListener('resize',refresh)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}
async function init(){
 try{
 events=await data('data/index.json');assert(events.length===7)
 options(el('episode'),events.map(r=>[r.id,r.id.slice(0,3)+' · 事件 '+r.id.at(-1)+' · '+r.n+' 道']))
 let requestedCase=new URLSearchParams(location.search).get('case')
 if(events.some(e=>e.id===requestedCase))el('episode').value=requestedCase
 blind=location.hash==='#blind'||el('blind').checked
 await load(el('episode').value)
 }catch(e){el('stage').textContent='无法载入示教目录';el('report').textContent='请通过 HTTPS 访问或启动本地静态服务器。'+efmt(e);el('retry').hidden=false}
}
bind();init()
