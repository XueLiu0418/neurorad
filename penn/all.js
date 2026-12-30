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
async function nrpair(p){const load=d=>nrread({...d,file:'data/'+d.file}).then(t=>JSON.parse(t));const [brain,info]=await Promise.all([load(p.brain),load(p.info)]);return {...info,...brain}}
window.caseList=[{"id":"P01","brain":{"file":"P01.brain","bytes":1881611,"n":2490468,"sha256":"73db7ff6d8ca544cf6388e4d9105c96e6a86d678419bf525ea1d1feb9f56ced9"},"info":{"file":"P01.all","bytes":3923316,"n":5184069,"sha256":"bfe1979176a04ba929563f919fef53504dee0d4e7ff122e162266921c54fbc0f"},"count":18,"contacts":36},{"id":"P02","brain":{"file":"P02.brain","bytes":1982506,"n":2623916,"sha256":"f224d7e96cbe4f5c3a162d7d79ce04d97d80677cb0293feef8a52618cd2d8819"},"info":{"file":"P02.all","bytes":8401263,"n":11104227,"sha256":"2e4fef9bb0e61c84b471909baea78ac9bc1a3cb944761b35905c0c6d17ddf686"},"count":14,"contacts":100},{"id":"P03","brain":{"file":"P03.brain","bytes":2144193,"n":2837768,"sha256":"2bd7c54309b6993b120e03a9bcd7bba45135e5a2be66bc1edeea4b56f3f4685d"},"info":{"file":"P03.all","bytes":4972304,"n":6573644,"sha256":"82f871a798f72aee998ad4180d91aa425c74f12fa3cf9721505fd611de10dc66"},"count":7,"contacts":117},{"id":"P04","brain":{"file":"P04.brain","bytes":1918624,"n":2544160,"sha256":"2074d7fb986fc5b28651e2703c196ae7202fa149feab2134131bbda110b74873"},"info":{"file":"P04.all","bytes":1985467,"n":2626598,"sha256":"edfb41b72eae697ec2c716c1e74260b6bbfb6fe79c531770a4950dce29fc7c92"},"count":2,"contacts":165},{"id":"P05","brain":{"file":"P05.brain","bytes":2053589,"n":2717472,"sha256":"3fd38e8ca0d255481ca77d428948638cea294143c8b624cd3055a47b9c10ada3"},"info":{"file":"P05.all","bytes":2409415,"n":3185514,"sha256":"901674a0929dc7b95a00bbfb7266de5b7812ef80cff83941e8a1a52c5a1e2d57"},"count":4,"contacts":100},{"id":"P06","brain":{"file":"P06.brain","bytes":2018861,"n":2675672,"sha256":"d0bcf75830a3931181235d1b6983967e9230d52327a9401cdd03491fa565a08a"},"info":{"file":"P06.all","bytes":3962707,"n":5238996,"sha256":"485e317df62b2c7d77b17b00cb421c7924ff3c75359a11202b25a9ac2d6849b6"},"count":5,"contacts":131},{"id":"P07","brain":{"file":"P07.brain","bytes":1905895,"n":2526752,"sha256":"c50ad2bde7b48da5d247176452c002c20d1f8ac71afa9636d26252de781772be"},"info":{"file":"P07.all","bytes":11005431,"n":14547751,"sha256":"c62473ed378facdab091e16119e787a75525d3836646bc97dc23f6a0adc44e1d"},"count":13,"contacts":140},{"id":"P08","brain":{"file":"P08.brain","bytes":2292797,"n":3043992,"sha256":"be43a3b59e5e3aeea95d2f0945b62e02ee139a5529e1e8c3ecb83236f5c20d80"},"info":{"file":"P08.all","bytes":9353824,"n":12361387,"sha256":"e1aea37f1525bd4cb62e6db32c472632375b1f67a92ecb1ae30d311d3b70a596"},"count":20,"contacts":77},{"id":"P09","brain":{"file":"P09.brain","bytes":2344357,"n":3107400,"sha256":"28bb0569d759639241cb880ac218dffb46401491895ab48afb70404456affaf0"},"info":{"file":"P09.all","bytes":7297295,"n":9646008,"sha256":"ceb696d5e3b1c4cebdac369f66c2a17acba2ace458d7cfc1722460a821128a61"},"count":10,"contacts":120},{"id":"P10","brain":{"file":"P10.brain","bytes":1976356,"n":2622340,"sha256":"26783a7d1051822006d6e8b20198aa48c372686b9fa7c8c8c8076d0677e7602a"},"info":{"file":"P10.all","bytes":9298253,"n":12288125,"sha256":"8a3a20db702235007bee40ae29bc5a21b039e705a5a8f0834237b4cc140e9786"},"count":17,"contacts":91},{"id":"P11","brain":{"file":"P11.brain","bytes":2032605,"n":2695000,"sha256":"11563ff1c98a3b85672f45eeed87ebb0f85a9020ab2b3b88e4f15c9ed48acf90"},"info":{"file":"P11.all","bytes":10171217,"n":13444336,"sha256":"0010147c47cc298a97c69c07ed6ce0f4798af5db6cef5962bb681a73e91b0f8a"},"count":13,"contacts":129},{"id":"P12","brain":{"file":"P12.brain","bytes":2383683,"n":3163220,"sha256":"63c00b87d833c71c1239edfe286220b8ef8c29f8baa3dfb8f72593112e5972a8"},"info":{"file":"P12.all","bytes":1510680,"n":1997678,"sha256":"e40912e3b856562cfbd6434fbd2e4df388b8016e7701c739a4f4607392058b52"},"count":3,"contacts":84},{"id":"P13","brain":{"file":"P13.brain","bytes":1730692,"n":2292380,"sha256":"87e211da135d1a74dda47cc4aa0418b67c2bc4157b3023750c36099c4c8519f3"},"info":{"file":"P13.all","bytes":4630978,"n":6123198,"sha256":"978a55dae8d1e98f011d1088120e30639a07a5d0ec788fa5bb75cb9e6d038c0f"},"count":5,"contacts":154},{"id":"P14","brain":{"file":"P14.brain","bytes":1719098,"n":2277824,"sha256":"617663456f859e6960ef72565bf6f2918afcbf3bbcc6d16f48ad1d57437582dd"},"info":{"file":"P14.all","bytes":2892690,"n":3825049,"sha256":"0abb554453f2820407b70238249cacfd17a149f169d5f32ec3149eaa0f0af069"},"count":4,"contacts":120},{"id":"P15","brain":{"file":"P15.brain","bytes":1953335,"n":2587172,"sha256":"a9dab96244d4ddce5ca5c6f63fd325b310fa537e420cddd6d3deda20adaea569"},"info":{"file":"P15.all","bytes":2552969,"n":3376376,"sha256":"3c08c0d52ae19511795cc5a48b609a5f72bc6415a80ad8366702217611af5ebd"},"count":3,"contacts":141}];
'use strict';
(() => {
const $=s=>document.getElementById(s), css=(el,c)=>Object.assign(el.style,c);
const iris='#9fafff',warm='#ffb762',ink='#d4d9ed',soft='#858daa',bg='#020408';
const axes=[['ax',0,1,2,'R','L','A','P'],['co',0,2,1,'R','L','S','I'],['sa',1,2,0,'A','P','S','I']];
const planes={}, frames=new Map(),notebook=new Map();
let subject=null,record=null,seq=0,point=[0,0,0],picks=[],selected=0,dist=[],targets=new Set(),trace=null,curves=[],wx=null,epoch=0;
let rawMRI=null,rawGM=null,prepped=false,currentScript=null;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function option(v,s){let el=document.createElement('option');el.value=v;el.textContent=s;return el}
function fail(e){$('desk').hidden=true;$('message').hidden=false;$('message').textContent='未能读取示教病例。请用新版 Edge 或 Chrome 打开，检查网络连接后重试。'+(e?.message||'');setControls(false)}
function setControls(on){for(const id of ['save','event','prev','next','strategy','reveal'])$(id).disabled=!on}
async function inflate(b64,Type=Uint8Array){
 let raw=atob(b64),arr=new Uint8Array(raw.length);
 for(let i=0;i<arr.length;++i)arr[i]=raw.charCodeAt(i);
 const readable=new Blob([arr]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Type(await new Response(readable).arrayBuffer());
}
function key(){return subject.subject+'_'+record.id+'_'+$('strategy').value}
function saveNote(){if(record&&prepped&&$('memo').dataset.key)notebook.set($('memo').dataset.key,$('memo').value)}
function loadNote(){const k=key();$('memo').dataset.key=k;$('memo').value=notebook.get(k)||'';$('exportStatus').textContent=''}
function openCase(){
 saveNote();prepped=false;seq++;frames.clear();$('message').hidden=false;$('desk').hidden=true;setControls(false);
 $('message').textContent='正在解压 '+$('patient').value+' 的 MRI 和脑电数据…';
 const entry=window.caseList.find(v=>v.id===$('patient').value);
 nrpair(entry).then(window.receiveCase).catch(e=>{if(entry.id===$('patient').value)fail(e)});
}
window.receiveCase=async data=>{
 if(data.subject!==$('patient').value)return;
 const token=++seq;
 try{
  const [m,g]=await Promise.all([inflate(data.mri),inflate(data.mask)]);
  if(token!==seq)return;
  if(data.dims.reduce((a,b)=>a*b,1)!==m.length||g.length!==m.length)throw Error('体积校验失败。');
  delete data.mri;delete data.mask;subject=data;rawMRI=m;rawGM=g;record=null;
  $('event').replaceChildren(...data.events.map((e,i)=>option(i,'发作 '+String(i+1).padStart(2,'0')+' / '+data.events.length)));
  $('contact').replaceChildren(...data.labels.map((n,i)=>option(i,n)));
  $('overlay').querySelector('[value=gm7]').disabled=!data.field;
  if(!data.field&&$('overlay').value==='gm7')$('overlay').value='none';
  $('brightness').value=100;$('zoom').value=100;
  await openRecording(0);
 }catch(e){fail(e)}
};
async function openRecording(k){
 saveNote();const token=++seq;epoch=k;prepped=false;record=subject.events[k];
 $('event').value=k;setControls(false);
 try{
  const y=await inflate(record.wave,Int16Array);
  if(token!==seq)return;
  if(y.length!==3072*subject.labels.length)throw Error('波形长度校验失败。');
  trace=y;prepped=true;targets=new Set(record.target);$('rate').textContent=record.fs+' Hz';
  $('event').title=record.id;$('message').hidden=true;$('desk').hidden=false;setControls(true);$('prev').disabled=k===0;$('next').disabled=k===subject.events.length-1;
  changeStrategy();requestAnimationFrame(repaint);
 }catch(e){fail(e)}
}
function euclid(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
function changeStrategy(){
 if(!prepped)return;
 saveNote();picks=record.picks[$('strategy').value];
 dist=subject.coords.map(p=>Math.min(...picks.map(j=>euclid(p,subject.coords[j]))));
 loadNote();selectElectrode(picks[0]);
}
function selectElectrode(i){
 if(!prepped)return;
 selected=i;$('contact').value=i;point=subject.coords[i].map((v,a)=>Math.round(v-subject.origin[a]));wx=null;
 updatePanel();repaint();
}
function updatePanel(){
 const reveal=$('reveal').checked;
 $('channelOrder').querySelector('[value=rank]').disabled=!reveal;
 if(!reveal&&$('channelOrder').value==='rank')$('channelOrder').value='near';
 $('conceal').hidden=reveal;$('wave').hidden=!reveal;
 $('targetText').textContent=reveal?'早期活跃':'留出结果已隐藏';
 $('targetText').previousElementSibling.style.opacity=reveal?'1':'.22';
 $('locations').replaceChildren(...picks.map((i,j)=>{
  const b=document.createElement('button');b.className='site'+(i===selected?' chosen':'');b.setAttribute('aria-label','复阅中心 '+(j+1)+' '+subject.labels[i]);
  b.innerHTML='<span class="number">'+(j+1)+'</span><b></b><small></small>';
  b.querySelector('b').textContent=subject.labels[i];
  const inside=subject.coords.filter(x=>euclid(x,subject.coords[i])<=10).length;
  b.querySelector('small').textContent='球内 '+inside+' 个电极';b.onclick=()=>selectElectrode(i);return b
 }));
 const covered=dist.filter(v=>v<=10).length,hit=record.target.filter(j=>dist[j]<=10).length,n=record.target.length;
 const pct=(hit/n*100).toFixed(1);
 $('meter').innerHTML=(reveal?'<div class="percent"><span>早期活跃电极覆盖率</span><strong>'+pct+'%</strong></div><div class="track"><div style="width:'+pct+'%"></div></div>':'')+'<div class="explain">'+(reveal?'命中 '+hit+' / '+n+' 个活跃电极 · ':'')+'共覆盖 '+covered+' / '+subject.labels.length+' 个电极</div>';
 $('detail').replaceChildren();
 function line(label,val,cls=''){const term=document.createElement('dt'),desc=document.createElement('dd');term.textContent=label;desc.textContent=val;desc.className=cls;$('detail').append(term,desc)}
 line('坐标 RAS (mm)',subject.coords[selected].map(n=>n.toFixed(1)).join('  '));
 line('至 3T 灰质',subject.d3[selected]>8?'> 8 mm':subject.d3[selected].toFixed(2)+' mm',subject.gate[selected]?'ok':'');
 line('距最近复阅中心',dist[selected].toFixed(1)+' mm');
 line('其余记录活跃次数',record.votes[selected]+' / '+(subject.events.length-1));
 if(reveal){
  line('本次活跃度排名',record.ranks.length-record.ranks[selected]+1+' / '+record.ranks.length,targets.has(selected)?'caution':'');
  line('线长对数比',record.ll[selected].toFixed(3));
 }
 const notes=[subject.labels.length+' 个有效电极，标签匹配率 '+(subject.matched*100).toFixed(1)+'%。','3T 与 7T 全脑组织 Dice 为 '+subject.reg.toFixed(3)+'。'+(subject.field?'可叠加 7T 灰质。':'本例不显示 7T 叠加。')];
 if(subject.flag)notes.push('体素与毫米坐标记录存在差异，本例采用体素表。');
 if(subject.matched<.8)notes.push('电极标签匹配率低，复阅范围有限。');
 $('quality').replaceChildren(...notes.map((note,i)=>{const p=document.createElement('p');p.textContent=note;if(i>1)p.className='caution';return p}));
}
function setupCanvas(c){
 const w=c.clientWidth,h=c.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1);
 if(w<10||h<10)return null;
 const ctx=c.getContext('2d');if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);return {ctx,w,h}
}
function makeSlice(a,b,c){
 const shape=subject.dims,ww=shape[a],hh=shape[b],z=point[c],light=+$('brightness').value/100;
 const which={none:0,gm3:1,gm7:2}[$('overlay').value];
 const key=[c,z,which,light].join('/');
 if(frames.has(key))return frames.get(key);
 const layer=document.createElement('canvas');layer.width=ww;layer.height=hh;
 const g=layer.getContext('2d'),im=g.createImageData(ww,hh),p=im.data;
 const steps=[shape[1]*shape[2],shape[2],1],step=steps[a];
 for(let v=0;v<hh;v++){
  let idx=z*steps[c]+(hh-1-v)*steps[b]+(ww-1)*step;
  for(let u=0;u<ww;u++,idx-=step){
   const k=4*(v*ww+u),val=rawMRI[idx]*light;
   if(which&&(rawGM[idx]&which)){p[k]=val*.62+18;p[k+1]=val*.68+63;p[k+2]=val*.62+112}
   else{p[k]=val;p[k+1]=val;p[k+2]=val}
   p[k+3]=255;
  }
 }
 g.putImageData(im,0,0);
 if(frames.size>=30)frames.delete(frames.keys().next().value);frames.set(key,layer);
 return layer
}
function drawPlane(axis){
 const [id,a,b,c,left,right,top,bottom]=axis,cv=$(id),area=setupCanvas(cv);
 if(!area)return;
 const {ctx:g,w,h}=area,s=subject.dims,empty=8;
 g.fillStyle='#010104';g.fillRect(0,0,w,h);
 const layer=makeSlice(a,b,c),ww=layer.width,hh=layer.height;
 const sc=Math.min((w-2*empty)/ww,(h-2*empty)/hh)*(+$('zoom').value/100);
 const offset=(n,dim,idx)=>dim*sc<=n?(n-dim*sc)/2:clamp(n/2-(dim-idx-.5)*sc,n-empty-dim*sc,empty);
 const x=offset(w,ww,point[a]),y=offset(h,hh,point[b]);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(layer,x,y,ww*sc,hh*sc);
 const xy=t=>[x+(ww-t[a]-.5)*sc,y+(hh-t[b]-.5)*sc];
 const [cx,cy]=xy(point);
 g.strokeStyle='#889dfeaa';g.lineWidth=.8;g.beginPath();
 for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){g.moveTo(cx+dx*10,cy+dy*10);g.lineTo(cx+dx*Math.max(w,h),cy+dy*Math.max(w,h))}
 g.stroke();
 const loc=subject.coords.map(v=>v.map((n,k)=>n-subject.origin[k]));
 function circ(X,Y,r,fill,stroke,lw=1){g.beginPath();g.arc(X,Y,r,0,2*Math.PI);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}}
 if($('balls').checked)picks.forEach((i,j)=>{
  const t=loc[i],depth=Math.abs(point[c]-t[c]);if(depth>10)return;
  const [X,Y]=xy(t),r=sc*Math.sqrt(100-depth*depth);
  circ(X,Y,r,'#808bff27',iris,1.3);g.fillStyle=iris;
  g.font='bold 11px Consolas,monospace';g.textAlign='left';g.textBaseline='alphabetic';
  g.strokeStyle='#0f1330';g.lineWidth=2.5;g.strokeText(String(j+1),X+r*.78+3,Y-r*.75);g.fillText(String(j+1),X+r*.78+3,Y-r*.75);
 });
 const clickable=[];
 loc.forEach((t,i)=>{
  if(Math.abs(t[c]-point[c])>2||!$('showContacts').checked)return;
  const [X,Y]=xy(t);clickable.push([X,Y,i]);
  const marked=$('reveal').checked&&targets.has(i);
  circ(X,Y,marked?3.5:2.35,marked?warm:ink,'#0b0e23',.9);
  if(picks.includes(i))circ(X,Y,4.6,null,iris,1.4);
  if(i===selected)circ(X,Y,6.7,null,'#ffffff',1.2);
 });
 g.font='bold 11px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.shadowColor=bg;g.shadowBlur=4;g.fillStyle='#c8cee3';
 for(const [txt,X,Y] of [[left,12,h/2],[right,w-12,h/2],[top,w/2,13],[bottom,w/2,h-13]])g.fillText(txt,X,Y);
 const len=sc*20;g.lineWidth=1;g.beginPath();g.moveTo(w-12-len,h-11);g.lineTo(w-12,h-11);g.strokeStyle='#9098b3';g.stroke();
 g.font='10px Consolas,monospace';g.fillText('20 mm',w-12-len/2,h-20);g.shadowBlur=0;
 cv.parentNode.querySelector('.sliceinfo').textContent='XYZ'[c]+' '+(point[c]+subject.origin[c])+' mm';
 planes[id]={a,b,c,x,y,sc,ww,hh,clickable};
}
function drawImages(){if(prepped)axes.forEach(drawPlane)}
function drawWave(){
 if(!prepped||!$('reveal').checked){$('cursorInfo').textContent='留出波形已隐藏';return}
 const area=setupCanvas($('wave'));if(!area)return;
 const {ctx:g,w,h}=area,l=63,r=16,t=24,bt=18,n=Math.max(3,Math.min(10,Math.floor((h-t-bt)/28))),row=(h-t-bt)/n;
 const left=selected,mode=$('channelOrder').value;
 const order=subject.labels.map((_,i)=>i);
 const sim=i=>euclid(subject.coords[i],subject.coords[left]);
 order.sort((a,b)=>mode==='votes'?record.votes[b]-record.votes[a]||a-b:mode==='rank'?record.ranks[b]-record.ranks[a]:sim(a)-sim(b)||a-b);
 curves=order.slice(0,n);
 const tx=s=>l+(w-l-r)*(s+4)/12,innerW=w-l-r;
 const vals=[];for(let i of curves)for(let j=0;j<3072;j+=8)vals.push(Math.abs(trace[i*3072+j]*record.scale[i]));
 vals.sort((a,b)=>a-b);
 const gain=$('gain').value==='auto'?Math.max(5,Math.ceil(vals[Math.floor(vals.length*.985)]/5)*5):+$('gain').value;
 g.fillStyle='#0d1429';g.fillRect(0,0,w,h);g.fillStyle='#2635727f';g.fillRect(tx(0),t,tx(5)-tx(0),n*row);
 g.font='11px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';
 for(let a=-4;a<=8;a++){
  const xx=tx(a);
  g.strokeStyle=a===0?'#a5aeff':'#262d44';g.lineWidth=a===0?1.4:.7;g.beginPath();g.moveTo(xx,t-4);g.lineTo(xx,h-bt);g.stroke();
  if(w>580||a%2===0){g.fillStyle=a===0?iris:soft;g.fillText(a===0?'0 s':String(a),xx,h-8)}
 }
 g.fillStyle=iris;g.font='11px "Microsoft YaHei",sans-serif';g.textAlign='left';g.fillText('发作起始',tx(0)+5,11);
 g.fillStyle=soft;g.font='11px Consolas,monospace';g.fillText('±'+gain+' µV',8,11);
 g.textAlign='right';g.fillText('0–5 s',tx(5),11);
 for(let j=0;j<n;j++){
  const ch=curves[j],yy=t+row*(j+.5),target=targets.has(ch),sel=ch===selected;
  if(sel){g.fillStyle='#8c9aff16';g.fillRect(0,yy-row*.5,w,row)}
  g.strokeStyle='#3b4966';g.lineWidth=.55;g.beginPath();g.moveTo(l,yy);g.lineTo(w-r,yy);g.stroke();
  g.fillStyle=target?warm:sel?iris:'#b8bed5';g.textAlign='right';g.font=(sel?'bold ':'')+'11px Consolas,monospace';g.fillText(subject.labels[ch],l-9,yy);
  if(picks.includes(ch)){g.fillStyle=iris;g.fillRect(4,yy-5,2,10)}
  g.save();g.beginPath();g.rect(l,yy-row*.5,innerW,row);g.clip();
  g.lineWidth=sel?1.04:.78;g.strokeStyle=target?warm:sel?iris:'#a3accc';g.beginPath();
  const scale=.47*row*record.scale[ch]/gain,base=ch*3072;
  for(let k=0;k<3072;k++){const xx=l+k/3072*innerW,Y=yy-trace[base+k]*scale;k?g.lineTo(xx,Y):g.moveTo(xx,Y)}
  g.stroke();g.restore()
 }
 if(wx&&wx.x>l&&wx.x<w-r&&wx.y>=t&&wx.y<h-bt){
  const smp=clamp(Math.round((wx.x-l)/innerW*3072),0,3071);
  const ch=curves[clamp(Math.floor((wx.y-t)/row),0,n-1)];
  g.strokeStyle='#e8ebf5bb';g.lineWidth=.85;g.beginPath();g.moveTo(wx.x,t);g.lineTo(wx.x,h-bt);g.stroke();
  $('cursorInfo').textContent=subject.labels[ch]+'  ·  '+(smp/256-4).toFixed(3)+' s  ·  '+(trace[ch*3072+smp]*record.scale[ch]).toFixed(1)+' μV';
 }else $('cursorInfo').textContent='点击波形定位电极 · 统一增益 ±'+gain+' μV';
 $('wave').rowInfo={t,row,n};
}
function repaint(){if(prepped){drawImages();drawWave()}}
for(let [id] of axes){
 const cv=$(id);
 cv.addEventListener('wheel',e=>{
  if(!prepped)return;e.preventDefault();const c=planes[id].c;
  point[c]=clamp(point[c]+Math.sign(e.deltaY),0,subject.dims[c]-1);drawImages()
 },{passive:false});
 cv.onclick=e=>{
  if(!prepped)return;
  const {a,b,x,y,sc,ww,hh,clickable}=planes[id];
  const nearby=clickable.map(([u,v,i])=>[Math.hypot(e.offsetX-u,e.offsetY-v),i]).sort((a,b)=>a[0]-b[0]);
  if(nearby.length&&nearby[0][0]<6){selectElectrode(nearby[0][1]);return}
  point[a]=clamp(Math.round(ww-.5-(e.offsetX-x)/sc),0,ww-1);point[b]=clamp(Math.round(hh-.5-(e.offsetY-y)/sc),0,hh-1);
  drawImages();
 }
}
$('wave').onmousemove=e=>{wx={x:e.offsetX,y:e.offsetY};drawWave()};
$('wave').onmouseleave=()=>{wx=null;drawWave()};
$('wave').onclick=e=>{if(!$('wave').rowInfo)return;const {t,row,n}=$('wave').rowInfo;const i=Math.floor((e.offsetY-t)/row);if(i>=0&&i<n)selectElectrode(curves[i])};
$('patient').onchange=openCase;$('event').onchange=()=>openRecording(+$('event').value);
$('prev').onclick=()=>{if(epoch>0)openRecording(epoch-1)};$('next').onclick=()=>{if(epoch<subject.events.length-1)openRecording(epoch+1)};
$('strategy').onchange=changeStrategy;
$('contact').onchange=()=>selectElectrode(+$('contact').value);
$('reveal').onchange=()=>{updatePanel();repaint()};
for(const id of ['brightness','zoom','overlay','balls','showContacts'])$(id).oninput=drawImages;
for(const id of ['channelOrder','gain'])$(id).onchange=drawWave;
$('reset').onclick=()=>{$('zoom').value=100;$('brightness').value=100;selectElectrode(selected)};
$('about').onclick=()=>$('help').showModal();
$('save').onclick=()=>{
 if(!prepped)return;
 saveNote();const revealed=$('reveal').checked;
 const spec={source:'10.26275/aosz-hj9u',subject:subject.subject,event:record.id,method:$('strategy').value,
  radius_mm:10,selected:subject.labels[selected],RAS_mm:subject.coords[selected],display_crosshair_RAS_mm:point.map((a,i)=>a+subject.origin[i]),
  centres:picks.map(i=>subject.labels[i]),n_covered:dist.filter(v=>v<=10).length,n_contacts:subject.labels.length,heldout_displayed:revealed,
  note:$('memo').value,scope:'Research only. Neither clinical ground truth nor a blinded reading.'};
 if(revealed)Object.assign(spec,{early_n:record.target.length,early_captured:record.target.filter(j=>dist[j]<=10).length});
 const blob=URL.createObjectURL(new Blob([JSON.stringify(spec,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=blob;a.download='NeuroRad_'+key()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(blob),3000);$('exportStatus').textContent='已生成本次复阅的 JSON 文件。'
};
window.addEventListener('resize',repaint);new ResizeObserver(repaint).observe($('slices'));
if(!window.caseList?.length){fail(new Error('缺少病例索引。'));return}
$('patient').replaceChildren(...window.caseList.map(r=>option(r.id,r.id+' · '+r.count+' 段')));
$('patient').value='P06';openCase();
})();
