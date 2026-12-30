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
const nrtext=await nrread({"file":"index.pack","bytes":18718232,"n":24964805,"sha256":"162fcc9fc3589457352f2e91dac88cdd1f9ca2f06b6f6b65082b012cc4cd8737"})
document.getElementById('nrload').remove()

const cases=JSON.parse(nrtext);
const $=id=>document.getElementById(id),readings=cases.map(c=>({z:c.start,pin:null,locked:false,choice:'',side:'',lobe:'',conf:'3',note:'',elapsed:0,overlay:false})),diag={none:'未见病理改变',other:'其他改变，未疑及 FCD',suspicion:'提示 II 型 FCD','n/a':'对照，原字段不适用'},hem={L:'左侧',R:'右侧','n/a':'不适用'},lobes={FL:'额叶',PL:'顶叶',TL:'颞叶',OL:'枕叶',IL:'岛叶','n/a':'不适用'};
let active=0,page=0,begin=Date.now();const current=()=>readings[active],who=()=>cases[active];
function time(){let t=Date.now();if(!page&&!current().locked&&!document.hidden)current().elapsed+=t-begin;begin=t}
document.addEventListener('visibilitychange',()=>{begin=Date.now()});
function tab(n){time();page=n;[0,1,2].forEach(i=>{$('page'+i).hidden=i!==n;$('tab'+i).className=i===n?'current':''});if(n===0)draw()}
$('images').innerHTML=['FLAIR','T1 加权'].map((name,i)=>`<div class="im" id="im${i}" onclick="mark(event,${i})"><img id="pic${i}" alt="${name} 影像"><img id="mask${i}" alt="研究标注" hidden><span class="seq">${name}</span><span class="left">R</span><span class="right">L</span><span class="slice" id="sl${i}"></span><span class="mark" hidden id="dot${i}"></span></div>`).join('');
function select(i){time();active=i;draw()}
function controls(){
 $('count').textContent='已初读 '+readings.filter(r=>r.locked).length+' / 8';
 $('cases').innerHTML=readings.map((r,i)=>`<button class="${i===active?'active ':''}${r.locked?'done':''}" onclick="select(${i})">0${i+1}</button>`).join('')
}
function adjust(){for(let i of [0,1])$('pic'+i).style.filter='brightness('+$('light').value+'%) contrast('+$('con').value+'%)'}
function resetDisplay(){$('light').value=105;$('con').value=110;adjust()}
function geometry(i){const box=$('im'+i).getBoundingClientRect(),p=who(),k=Math.min(box.width/p.width,box.height/p.height);return {x:(box.width-p.width*k)/2,y:(box.height-p.height*k)/2,box,k}}
function pin(){
 const r=current();
 for(let i of [0,1]){let dot=$('dot'+i),g=geometry(i);dot.hidden=!r.pin||r.pin.slice!==r.z+1;if(!dot.hidden){dot.style.left=(g.x+(r.pin.x+.5)*g.k)+'px';dot.style.top=(g.y+(r.pin.y+.5)*g.k)+'px'}}
 $('gotoPin').disabled=!r.pin;$('clear').disabled=!r.pin||r.locked;
 if($('where'))$('where').textContent=r.pin?'蓝色标记位于第 '+r.pin.slice+' 层':'尚未标记位置'
}
function mark(e,i){let g=geometry(i),r=current(),p=who();if(r.locked)return;
 let x=Math.floor((e.clientX-g.box.left-g.x)/g.k),y=Math.floor((e.clientY-g.box.top-g.y)/g.k);
 if(x>=0&&x<p.width&&y>=0&&y<p.height){r.pin={x,y,slice:r.z+1};pin()}}
function showPin(){if(current().pin)slice(current().pin.slice-1)}
function clearPin(){if(!current().locked)current().pin=null;pin()}
function move(d){slice(current().z+d)}
function slice(z){
 let c=who(),r=current();z=r.z=Math.max(0,Math.min(c.n-1,z));$('range').value=z+1;$('pos').textContent=(z+1)+' / '+c.n;
 for(let i of [0,1]){
 $('pic'+i).src='data:image/webp;base64,'+c.z[z][i];
 let o=$('mask'+i),visible=r.locked&&r.overlay&&c.layers[z];
 o.hidden=!visible;if(visible)o.src='data:image/png;base64,'+c.layers[z];
 $('sl'+i).textContent=visible?'研究标注 · 第 '+(z+1)+' 层':'第 '+(z+1)+' 层'}
 pin()
}
function field(id,name,opts,r){return `<div class="field"><label for="${id}">${name}</label><select id="${id}" onchange="current()['${id}']=this.value">${opts.map(t=>`<option ${r[id]===t?'selected':''}>${t}</option>`).join('')}</select></div>`}
function submitRead(){
 let r=current();if(r.locked)return;
 if(!r.choice||(r.choice==='可疑 FCD'&&(!r.lobe||!r.side))){$('message').textContent='请先选择初读判断。怀疑 FCD 时需填写侧别和脑叶，可选不确定。';return}
 time();r.locked=true;r.overlay=false;draw()
}
function reveal(){const r=current();if(!r.locked||who().target===null)return;r.overlay=true;r.z=who().target;draw()}
function draw(){
 let r=current(),c=who(),m=c.meta;controls();
 let body=`<div class="row"><h2>病例 0${active+1}</h2><span class="badge">${r.locked?'初读已锁定':'独立初读'}</span></div>`;
 if(!r.locked){
 body+='<p class="sub">先查看两种序列，再记录所见。提交后可查看公开参考标注和原始术前判断。</p>';
 body+=field('choice','初读判断',['','未见明确异常','可疑 FCD','其他结构改变','无法判断'],r);
 body+='<div class="pair">'+field('side','侧别',['','左侧','右侧','双侧','不确定'],r)+field('lobe','脑叶',['','额叶','顶叶','颞叶','枕叶','岛叶','多叶','不确定'],r)+'</div>';
 body+=field('conf','判断信心（1 低，5 高）',['1','2','3','4','5'],r);
 body+=`<div class="field"><label for="note">影像征象</label><textarea maxlength="600" placeholder="记录皮层形态、灰白质交界、信号变化等" id="note" oninput="current().note=this.value"></textarea></div><div class="sub" id="where"></div><div id="message" role="alert"></div><button class="hot" onclick="submitRead()">锁定初读并查看参考</button>`
 }else{
 body+=`<div class="tip"><b>你的初读</b><br>${[r.choice,r.side,r.lobe].filter(Boolean).join(' · ')}　信心 ${r.conf}/5<br><span id="where"></span></div><div class="line"></div><h3>示教编号 · ${c.id}</h3><div class="answers"><span>原始 MRI 判断</span><b>${diag[m.mri_diagnosis]}</b><span>病灶参考</span><b>${c.v?hem[m.hemisphere]+lobes[m.lobe]:'健康对照'}</b><span>标注体积</span><b>${c.v?c.v.toFixed(3)+' mL':'无掩模'}</b><span>侵入性 EEG</span><b>${m.invasive_EEG==='1'?'做过':m.invasive_EEG==='0'?'未做':'不适用'}</b></div>`;
 if(c.v)body+=`<button class="hot" onclick="reveal()">跳至标注最大层并叠加</button><label class="gold"><input type="checkbox" onchange="current().overlay=this.checked;slice(current().z)" ${r.overlay?'checked':''}> 显示人工标注</label><small>标注覆盖第 ${Math.min(...Object.keys(c.layers).map(Number))+1} 至 ${Math.max(...Object.keys(c.layers).map(Number))+1} 层。T1 上的轮廓由 FLAIR 配准映射。</small>`;
 body+='<div class="tip gold">该库未提供 EEG 波形或定位。橙色区域来自人工病灶标注，不能当作脑电放电区。</div><button onclick="nextFCD()">下一例</button>'
 }
 $('side').innerHTML=body;if($('note'))$('note').value=r.note;slice(r.z);adjust()
}
function download(){
 time();let payload={dataset:'ds004199 v1.0.6',date:new Date().toISOString(),coordinates:'zero-based screen x,y in radiological display, one-based axial slice; not scanner coordinates',records:readings.map((r,i)=>({case:i+1,read:r.locked,choice:r.choice,side:r.side,lobe:r.lobe,confidence:r.conf,note:r.note,location:r.pin,approx_seconds:Math.round(r.elapsed/1000),source:r.locked?cases[i].id:null,reference:r.locked?cases[i].meta:null}))};
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download='NeuroRad-readings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('images').addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();move(e.deltaY<0?1:-1)},{passive:false});
window.addEventListener('resize',pin);document.addEventListener('keydown',e=>{if(page||['TEXTAREA','SELECT','INPUT'].includes(e.target.tagName))return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){move(e.key==='ArrowUp'?1:-1);e.preventDefault()}});
draw();

Object.assign(window,{adjust,clearPin,current,download,mark,move,resetDisplay,reveal,select,showPin,slice,submitRead,tab})

window.nextFCD=()=>select((active+1)%cases.length)

})().catch(e=>{const p=document.getElementById('nrstage');if(p){p.textContent='读取中断，请刷新页面重试。'+e.message}else{console.error(e);alert('初始化失败，请刷新。'+e.message)}});