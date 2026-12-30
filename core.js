'use strict'
const el=id=>document.getElementById(id)
const all=(s,p=document)=>Array.from(p.querySelectorAll(s))
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const idx=n=>Array.from({length:n},(_,i)=>i)
const sum=a=>Array.from(a).reduce((v,w)=>v+w,0)
const mean=a=>sum(a)/a.length
const fix=(v,d=1)=>Number.isFinite(v)?v.toFixed(d):'—'
const pct=(v,d=1)=>fix(v*100,d)+'%'
const fmtid=i=>'K'+String(i+1).padStart(3,'0')
function showerror(error){tip(error.message||String(error),5500)}
let tipTimer
function tip(s,delay=2600){
 let t=el('notice')
 if(!t){t=document.createElement('div');t.id='notice';t.setAttribute('role','status');t.className='floatnote';document.body.appendChild(t)}
 t.hidden=false;t.textContent=String(s);clearTimeout(tipTimer);tipTimer=setTimeout(()=>t.hidden=true,delay)
}
function jsonfile(obj,fn){download(JSON.stringify(obj,null,2),fn,'application/json;charset=utf-8')}
function download(str,fn,mime='text/plain;charset=utf-8'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([str],{type:mime}));a.href=url;a.download=fn;a.click();setTimeout(()=>URL.revokeObjectURL(url),1300)
}
function csvfile(rows,fn){
 const q=s=>'"'+(typeof s==='string'&&/^[\t\r\n =@+-]/.test(s)?"'":"")+String(s??'').replaceAll('"','""')+'"'
 download('\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'),fn,'text/csv;charset=utf-8')
}
function options(node,rows,v){
 node.replaceChildren(...rows.map(r=>new Option(r[1],r[0])));if(v!==undefined)node.value=String(v)
}
function assert(ok,msg='文件内容与预期不符'){if(!ok)throw new Error(msg)}
async function data(url,signal){let f=await fetch(url,{credentials:'omit',signal});assert(f.ok,'读取示教文件失败 ('+f.status+')');return f.json()}
async function ungzip(buf,max=280*1024*1024,fn){
 const sig=new Uint8Array(buf,0,Math.min(2,buf.byteLength));if(sig[0]!==31||sig[1]!==139){assert(buf.byteLength<=max,'文件超出本机读取上限');return buf}
 assert('DecompressionStream'in globalThis,'请用最新版 Chrome、Edge、Firefox 或 Safari 打开')
 const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
 let chunks=[],n=0
 try{while(true){const {value,done}=await stream.read();if(done)break;n+=value.byteLength
 if(n>max){await stream.cancel();throw new Error('解压后超过本机读取上限')}
 chunks.push(value);if(fn)fn(n)
 }}finally{stream.releaseLock()}
 return new Blob(chunks).arrayBuffer()
}
async function getblob(url,info,signal,tick){
 const resp=await fetch(url,{credentials:'omit',signal})
 assert(resp.ok,'下载失败 ('+resp.status+')，可重新加载此例')
 let buf
 if(!resp.body)buf=await resp.arrayBuffer()
 else{
 const rd=resp.body.getReader(),p=[];let n=0
 try{while(true){const {done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;if(tick)tick(n)}}finally{rd.releaseLock()}
 buf=await new Blob(p).arrayBuffer()
 }
 if(info){
 const raw=await ungzip(buf,info.n);assert(raw.byteLength===info.n,'数据长度校验不符，请刷新缓存')
 if(info.sha256&&globalThis.crypto?.subtle){
 const sig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),c=>c.toString(16).padStart(2,'0')).join('')
 assert(sig===info.sha256,'示教文件完整性校验不符')
 }
 return raw
 }
 return buf
}
function downloadCanvas(c,fn){const link=document.createElement('a');link.download=fn;link.href=c.toDataURL('image/png');link.click()}
function dims(c){
 const r=c.getBoundingClientRect()
 return [Math.max(2,Math.round(r.width)),Math.max(2,Math.round(r.height))]
}
function setup(c){
 const [w,h]=dims(c);const ratio=Math.min(2.5,window.devicePixelRatio||1)
 if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
 const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);g.clearRect(0,0,w,h);return [g,w,h]
}
function line(g,x,y,a,b,cl='#8e9bb2',width=1,dash=[]){g.strokeStyle=cl;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.setLineDash(dash);g.stroke();g.setLineDash([])}
function write(g,s,x,y,c='#374464',sz=12,align='left',face='Arial, "Microsoft YaHei",sans-serif'){
 g.font=sz+'px '+face;g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)
}
function ring(g,x,y,r,col,l=1.4,fill=null,dash=[]){if(!(r>0)||!Number.isFinite(r))return;g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}g.lineWidth=l;g.strokeStyle=col;g.setLineDash(dash);g.stroke();g.setLineDash([])}
function cursor(c,e){const b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
function saveCache(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function getCache(k,d){try{let v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}}
function median(v){let a=Array.from(v).sort((x,y)=>x-y),n=a.length;return n?0.5*(a[n>>1]+a[(n-1)>>1]):NaN}
function rank01(x){
 const n=x.length,r=idx(n).sort((i,j)=>x[i]-x[j]),out=[]
 for(let a=0;a<n;){let b=a;while(b<n-1&&x[r[b+1]]===x[r[a]])b++;for(let i=a;i<=b;i++)out[r[i]]=(a+b)/Math.max(n-1,1)-1;a=b+1}
 return out
}
function weighted(scores,weights){let w=sum(weights);assert(w>0,'至少保留一个非零权重');return scores.map(row=>sum(row.map((s,j)=>s*weights[j]/w)))}
function ranks(scores){return idx(scores.length).sort((i,j)=>scores[j]-scores[i]||i-j)}
function wireDialogs(){all('[data-open]').forEach(b=>b.onclick=()=>el(b.dataset.open).showModal());all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())}
function selectBtns(query,val){all(query).forEach(b=>b.setAttribute('aria-pressed',b.dataset.val===String(val)?'true':'false'))}
function efmt(e){return e.name==='AbortError'?'已取消':String(e.message||e)}
