'use strict'
let catalog=null,book=getCache('nr.reader.study.1',{}),code='training',period=1,plan=[],item=null,focus=[],imgs=[],plane=0,marks=[],choice=0,jumps=0,elapsed=0,began=0,ctl=null,loaded=false,practice=[]
let contrast=[{ww:255,wl:127},{ww:255,wl:127}]
const key=()=>code+'/'+period
const current=()=>code==='training'?practice:book[key()]||[]
const seconds=()=>elapsed+(began?Math.max(0,performance.now()-began)/1000:0)
const timing=()=>{elapsed=seconds();began=loaded&&!document.hidden?performance.now():0}
function count(){const s=Math.floor(seconds());el('clock').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function save(){
 if(!saveCache('nr.reader.study.1',book))tip('本浏览器无法持久保存，请使用备份按钮')
 info()
}
function info(){
 let c=el('arm').value,f=c==='training'
 el('period').disabled=f;el('period').querySelector('option[value="2"]').disabled=f||(book[c+'/1']||[]).length<56
 if(f||el('period').selectedOptions[0]?.disabled)el('period').value='1'
 el('saved').textContent=f?'练习不写入持久存储。':c+'　第一期 '+(book[c+'/1']||[]).length+' / 56　第二期 '+(book[c+'/2']||[]).length+' / 56'
 el('erase').disabled=f
}
function status(t,p,loading=false){el('status').hidden=false;el('status').querySelector('h2').textContent=t;el('report').textContent=p;el('loading').hidden=!loading;el('loading').removeAttribute('value')}
function stop(){
 if(ctl)ctl.abort()
 timing();loaded=false;began=0;el('work').hidden=el('info').hidden=true
 el('arm').disabled=false;el('start').textContent='开始或继续';info()
}
function restore(){
 contrast=[{ww:255,wl:127},{ww:255,wl:127}]
 el('hair').checked=true;el('zoom').value=1
 for(let j of [0,1]){el('width'+j).value=255;el('level'+j).value=127}
 draw()
}
function draw(){
 if(!loaded)return
 const axis=PLANES[plane].k,sl=Math.round(focus[axis])
 selectBtns('.switch button',plane)
 const arr=marks.map((p,i)=>({pt:p,r:6,c:'#8cadff',label:String(i+1),l:2,tol:.51}))
 if(item.assist)catalog.files[item.id].cues.forEach((p,i)=>arr.push({pt:p,mm:9,c:'#ffac5c',dash:[4,3],l:1.7,tol:2.01,label:'C'+(i+1)}))
 imgs.forEach((v,i)=>drawMRI(el('m'+i),v,plane,focus,{...contrast[i],zoom:+el('zoom').value,marks:arr,tag:i?'FLAIR':'T1',crosshair:el('hair').checked}))
 el('layer').max=imgs[0].shape[axis]-1;el('layer').value=sl;el('slice').textContent=(sl+1)+' / '+imgs[0].shape[axis]
 el('xyz').textContent='x, y, z   '+focus.join(', ')+'   vox'
 el('points').replaceChildren(...marks.map((p,i)=>{let b=document.createElement('button');b.textContent='点 '+(i+1);b.title=p.join(', ');b.onclick=()=>setPoint(p);return b}))
 el('undo').disabled=!marks.length;el('add').disabled=marks.length>=3
 all('[data-level]').forEach(n=>n.setAttribute('aria-pressed',String(+n.dataset.level===choice)))
}
function setPoint(q){focus=q.map((x,i)=>clamp(Math.round(x),0,imgs[0].shape[i]-1));draw()}
function step(num){let q=focus.slice();q[PLANES[plane].k]+=num;setPoint(q)}
function add(){if(marks.length<3&&!marks.some(a=>a.join()===focus.join())){marks.push(focus.slice());draw()}else tip('同一位置只标一次，最多三处')}
function undo(){marks.pop();draw()}
async function openNext(){
 const index=current().length
 loaded=false;began=0;el('work').hidden=el('info').hidden=true
 if(index>=plan.length){stop();status('本期已完成',code==='training'?'两例练习完成，可切换到任意 T 编号继续训练。':'进度已保存，可导出本次训练记录或备份全部进度。');return}
 item=plan[index];let source=catalog.files[item.id]
 const request=ctl=new AbortController()
 el('arm').disabled=true;el('period').disabled=true;el('start').textContent='退出本期'
 status('正在载入第 '+(index+1)+' / '+plan.length+' 例','图像将在本机解压。',true)
 try{
 let bytes=new Uint8Array(await getblob('data/'+source.data.file,source.data,request.signal,n=>el('loading').value=n/source.data.bytes))
 if(ctl!==request||request.signal.aborted)return
 if(source.delta)for(let k=0;k<bytes.length;k+=176)for(let j=k+1;j<k+176;j++)bytes[j]+=bytes[j-1]
 assert(bytes.length===2*176*224*192)
 // The archived NRV stores FLAIR first and T1 second. Display T1 on the left, as in the source reader.
 imgs=[1,0].map(i=>volume(bytes.subarray(i*bytes.length/2,(i+1)*bytes.length/2),[176,224,192],[0,0,0]))
 marks=[];choice=0;plane=0;focus=[88,112,96];elapsed=0;jumps=0
 el('phase').textContent=item.assist?'辅助阅片':'独立阅片'
 el('progress').textContent=(code==='training'?'操作练习':code+' / 第 '+period+' 期')+'　'+(index+1)+' / '+plan.length
 el('cues').hidden=!item.assist;el('independent').hidden=item.assist
 el('jumps').replaceChildren(...(item.assist?source.cues:[]).map((p,i)=>{let b=document.createElement('button');b.textContent='候选 '+(i+1);b.onclick=()=>{jumps++;setPoint(p)};return b}))
 el('status').hidden=true;el('work').hidden=el('info').hidden=false;loaded=true
 restore();timing();count()
 }catch(err){if(request.signal.aborted)return;stop();status('载入未完成',efmt(err)+'。点击开始或继续重试。')}
}
function submit(){
 if(!loaded)return
 if(!choice)return tip('请先选择总体判断')
 if(choice>=4&&!marks.length)return tip('疑似或高度怀疑时请至少定位一处')
 timing();began=0
 if(!confirm('已选择 '+choice+' 级，标记 '+marks.length+' 处。确认后跳到下一例，本例不能回改。')){timing();return}
 let r={id:item.id,assist:item.assist,rating:choice,positions:marks.map(p=>p.slice()),seconds:Math.round(seconds()*10)/10,jumps}
 if(code!=='training'&&!book[key()])book[key()]=[]
 current().push(r)
 if(code!=='training')save()
 openNext()
}
function pick(){
 if(!catalog)return location.reload()
 if(el('arm').disabled){if(!loaded||confirm('退出将丢弃当前例未确认的标记。此前确认的记录将保留。')){stop();status('已退出','可以继续此前序列。')}return}
 code=el('arm').value;period=+el('period').value
 if(code==='training'){plan=catalog.training;practice=[]}
 else{if(period===2&&(book[code+'/1']||[]).length!==56)return tip('请先完成第一期');plan=catalog.arms[code][period-1]}
 openNext()
}
function verify(a){
 assert(a&&typeof a==='object'&&!Array.isArray(a),'训练格式不符')
 for(let [key,rs] of Object.entries(a)){
 assert(/^T(0[1-9]|1[0-2])\/[12]$/.test(key)&&Array.isArray(rs)&&rs.length<=56)
 let [c,p]=key.split('/');if(p==='2')assert(a[c+'/1']?.length===56)
 rs.forEach((r,i)=>{
 let source=catalog.arms[c][+p-1][i]
 assert(r.id===source.id&&r.assist===source.assist&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&Number.isFinite(r.seconds)&&r.seconds>=0&&Number.isInteger(r.jumps)&&r.jumps>=0)
 assert(Array.isArray(r.positions)&&r.positions.length<=3&&(r.rating<4||r.positions.length>0)&&r.positions.every(v=>v.length===3&&v.every((z,j)=>Number.isInteger(z)&&z>=0&&z<[176,224,192][j])))
 })
 }
 return a
}
async function init(){
 wireDialogs()
 el('start').onclick=pick
 try{
 catalog=await data('data/index.json')
 verify(book)
 options(el('arm'),[['training','操作练习 · 2 例'],...Object.keys(catalog.arms).map(k=>[k,k+' · 56 例 / 期'])]);info()
 el('report').textContent='每期 56 例，独立与辅助条件各 28 例。按需读取图像。首次使用请选择“操作练习”。'
 }catch(e){status('训练目录或本地记录异常',efmt(e));return}
 el('arm').onchange=info;el('submit').onclick=submit;el('reset').onclick=restore
 ;['hair','zoom'].forEach(i=>el(i).oninput=draw)
 for(let i of [0,1]){
 let set=(ww,wl)=>{contrast[i]={ww:Math.round(ww),wl:Math.round(wl)};el('width'+i).value=ww;el('level'+i).value=wl;draw()}
 bindMRI(el('m'+i),()=>loaded&&contrast[i],q=>setPoint(q),set,step)
 el('width'+i).oninput=el('level'+i).oninput=()=>set(+el('width'+i).value,+el('level'+i).value)
 }
 all('.switch button').forEach(b=>b.onclick=()=>{plane=+b.dataset.val;draw()})
 all('[data-level]').forEach(b=>b.onclick=()=>{choice=+b.dataset.level;draw()})
 el('add').onclick=add;el('undo').onclick=undo;el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1)
 el('layer').oninput=e=>step(+e.target.value-focus[PLANES[plane].k])
 document.addEventListener('visibilitychange',timing)
 document.addEventListener('keydown',e=>{
 if(!loaded||el('guide').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return
 if(/^F[1-3]$/.test(e.key)){plane=+e.key[1]-1;draw()}
 else if(/^[1-5]$/.test(e.key)){choice=+e.key;draw()}
 else if(e.key==='Backspace')undo()
 else if(e.code==='Space'&&!e.target.matches('button'))add()
 else if(e.key.startsWith('Arrow')&&!e.target.matches('canvas'))step(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)
 else return;e.preventDefault()
 })
 el('export').onclick=()=>{
 let c=el('arm').value,q=[['schema','sequence','period','order','id','assist','rating','points_xyz_voxel','seconds','cue_jumps']]
 for(let p of [1,2])for(let [i,r]of (c==='training'?(p===1?practice:[]):book[c+'/'+p]||[]).entries())q.push(['TeachingOnly-v1',c,p,i+1,r.id,+r.assist,r.rating,JSON.stringify(r.positions),r.seconds,r.jumps])
 if(q.length===1)return tip('尚无已确认的记录')
 csvfile(q,'TEACHING-'+c+'.csv')
 }
 el('backup').onclick=()=>jsonfile({version:'NR-Training-1',book},'NR-Training-backup.json')
 el('import').onclick=()=>!el('arm').disabled?el('file').click():tip('请先退出本期')
 el('file').onchange=async e=>{
 try{const f=e.target.files[0];if(!f)return;assert(f.size<1000000);const s=JSON.parse(await f.text());assert(s.version==='NR-Training-1')
 let b=verify(s.book)
 if(confirm('将用备份替换本浏览器的全部双期训练进度。继续吗？')){book=b;save();tip('已恢复')}}
 catch(e){showerror(e)}finally{el('file').value=''}
 }
 el('erase').onclick=()=>{if(el('arm').disabled)return tip('请先退出本期')
 const c=el('arm').value;if(confirm('清除 '+c+' 两期的全部进度？此操作不可撤销。')){delete book[c+'/1'];delete book[c+'/2'];save()}}
 window.addEventListener('resize',draw);setInterval(count,500)
}
init()
