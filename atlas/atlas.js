'use strict'
let pos=0, lang=0, ratio=100, right=-1
const relation={Route1:'Route2',Route2:'Route1',Graphical_abstract:'Fig2',Fig1:'Fig2',Fig2:'Fig3',Fig3:'Fig2',Fig4:'Fig3',Fig5:'Fig6',Fig6:'Fig5',FigS1:'FigS4',FigS2:'FigS3',FigS3:'FigS2',FigS4:'FigS1',FigS5:'FigS6',FigS6:'FigS5',FigS7:'Fig2',H1:'H2',H2:'H4',H3:'H5',H4:'H2',H5:'H4',M1:'M2',M2:'M4',M3:'M2',M4:'M2',M5:'M7',M6:'M2',M7:'MS4',MS1:'MS2',MS2:'MS1',MS3:'M7',MS4:'M7'}
const findCode=code=>plates.findIndex(x=>x.code.toLowerCase()===String(code||'').toLowerCase())
const tr=(zh,en)=>lang?en:zh
function listing(x){
 const code=x.code
 if(code==='Route1')return ['Penn · Utrecht · HUP/CHOP · Cao & Sinha','utrecht']
 if(code==='Route2')return ['HUP · CHOP · UMC Utrecht','onset']
 if(x.sec===3)return ['Cao & Sinha · Zenodo 17677314','functional']
 if(['M2','M4','M6'].includes(code))return ['HUP · CHOP · Pennsieve 530','onset']
 if(x.sec>=4)return ['HUP · CHOP · UMC Utrecht','onset']
 if(code==='Fig6')return ['Pennsieve 530 · ds003848 · ds004100 · ds003029','onset']
 if(code==='FigS2')return ['ds003848 · ds004080 · ds004100','other']
 if(code==='FigS3')return ['UMC Utrecht · ds004080','other']
 if(['FigS5','FigS6'].includes(code))return ['Penn · 3 T & 7 T','penn']
 if(['Fig1','Fig2','Fig4','Fig5','FigS4'].includes(code))return ['Penn · UMC Utrecht','penn']
 return ['UMC Utrecht · RESPect','utrecht']
}
function menu(){
 const q=el('search').value.trim().toLowerCase()
 let previous=-1,n=0
 const host=el('catalog')
 const top=host.scrollTop
 host.replaceChildren()
 plates.forEach((r,i)=>{
  if(q&&![r.code,...r.label,...r.titles,...r.captions,sections[lang][r.sec],listing(r)[0],['Route2','M7','MS3'].includes(r.code)?'MoE 混合专家':'',r.code.replace('Fig','Fig. ')].some(k=>k.toLowerCase().includes(q)))return
  n++
  if(previous!==r.sec){let t=document.createElement('h3');t.textContent=sections[lang][r.sec];host.appendChild(t);previous=r.sec}
  let a=document.createElement('a'),k=document.createElement('span'),h=document.createElement('span')
  k.textContent=r.label[lang]
  h.textContent=r.titles[lang]
  a.append(k,h)
  a.href='?fig='+r.code+(lang?'&lang=en':'')
  a.setAttribute('aria-current',i===pos?'page':'false')
  a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();go(i)}
  host.appendChild(a)
 })
 if(!n){let t=document.createElement('p');t.textContent=lang?'No match.':'未找到匹配的图版。';host.appendChild(t)}
 el('n').textContent=n+(lang?' figures':' 幅')
 host.scrollTop=top
 const hit=host.querySelector('[aria-current=page]')
 if(hit&&!q&&host.scrollHeight>host.clientHeight){
  const top=hit.getBoundingClientRect().top-host.getBoundingClientRect().top
  if(top<0||top+hit.offsetHeight>host.clientHeight)host.scrollTop+=top-0.4*host.clientHeight
 }
}

function zoom(p){
 ratio=clamp(p,60,300)
 for(let key of ['plate','plate2'])el(key).style.width=ratio+'%'
 el('zoom').textContent=ratio+'%'
 el('more').disabled=ratio>=300
 el('less').disabled=ratio<=60
}
function drawOne(x,post){
 const at=id=>el(id+post)
 const label=x.label[lang], title=x.titles[lang], src=listing(x)
 at('legend').textContent=x.captions[lang]
 at('dims').textContent=tr('原图尺寸　','Original size  ')+x.w+' × '+x.h+' mm　·　R 4.5.3　·　PNG 320 ppi'
 at('credit').textContent=src[0]
 at('sources').href='../sources/#'+src[1]
 const sub=x.code==='MS4'?'offset':x.sec===3||x.sec===1||x.sec===2||x.code==='Graphical_abstract'?'other':x.code==='M7'||x.code==='Route2'||x.code==='MS3'?'moe':'design'
 at('detail').href='../evidence/#'+sub
 at('detail').textContent=tr('统计方法','Methods')
 at('sources').textContent=tr('数据来源','Sources')
 const path=(lang?'en/':'zh/')+x.code, im=at('plate')
 im.alt=label+'　'+title
 if(im.getAttribute('src')!==path+'.png')im.src=path+'.png'
 im.style.aspectRatio=x.w+'/'+x.h
 at('png').href=im.src;at('pdf').href=path+'.pdf'
 at('png').download=x.code+'_'+(lang?'en':'zh')+'.png'
 at('png').setAttribute('aria-label',label+' PNG')
 at('pdf').setAttribute('aria-label',label+' PDF')
 at('wrap').scrollLeft=0;at('wrap').scrollTop=0
 if(post)at('name').textContent=label+'　'+title
}
function choosePlate(id,k){
 const s=el(id);s.replaceChildren();let group
 plates.forEach((x,i)=>{
  if(i===0||plates[i-1].sec!==x.sec){
   group=document.createElement('optgroup');group.label=sections[lang][x.sec];s.appendChild(group)
  }
  group.appendChild(new Option(x.label[lang]+'　'+x.titles[lang],x.code))
 })
 s.value=plates[k].code
}
function pairedHeader(){
 const txt=['对照选读','五人与 U05','四序列与增量','治疗区与分母','门控与线长','交换左右','左图','右图','单独查看','单独查看']
 const en=['Compare','Five cases and U05','Four MRI sequences','Treated contacts','Gate and line length','Swap','First','Second','View separately','View separately']
 ;['examples','example1','example2','example3','example4','exchange','lpLabel','rpLabel','solo','solo2'].forEach((id,j)=>el(id).textContent=(lang?en:txt)[j])
 choosePlate('leftPlate',pos);choosePlate('rightPlate',right)
 const x=plates[pos],y=plates[right]
 el('name').textContent=x.label[lang]+'　/　'+y.label[lang]
 el('section').textContent=tr('图版对照','Figure comparison')
 el('legendtitle').textContent=x.label[lang]+'　'+x.titles[lang]
 for(const k of ['png','pdf']){
   let a=el(k),b=el(k+'1')
   b.href=a.href
   b.setAttribute('aria-label',a.getAttribute('aria-label'))
   if(k==='png')b.download=a.download
 }
 drawOne(y,'2')
 document.title=x.label[lang]+' / '+y.label[lang]+' · NeuroRad'

}
function go(i,l=lang,push=true,second=right){
 const scrolling=el('search')===document.activeElement
 const old=pos
 pos=clamp(i,0,plates.length-1);lang=l
 right=second>=0&&second<plates.length?second:-1
 if(right===pos)right=old!==pos?old:findCode(relation[plates[pos].code])
 const active=right>=0, x=plates[pos]
 const where='?fig='+x.code+(active?'&with='+plates[right].code:'')+(lang?'&lang=en':'')
 if(push&&location.search!==where)history.pushState({},'',where)
 document.documentElement.lang=lang?'en':'zh-CN'
 document.body.classList.toggle('parallel',active)
 document.body.classList.remove('browse')
 document.title=x.titles[lang]+' · NeuroRad'
 el('section').textContent=sections[lang][x.sec]+'　/　'+x.label[lang]
 el('name').textContent=x.titles[lang]
 el('legendtitle').textContent=tr('图注','Figure legend')
 el('prev').disabled=!pos;el('next').disabled=pos===plates.length-1
 el('page').textContent=String(pos+1).padStart(2,'0')+' / '+plates.length
 el('compareFigures').textContent=active?tr('返回单图','Single figure'):tr('并排对照','Compare')
 el('compareFigures').setAttribute('aria-pressed',String(active))
 el('browse').textContent=tr('选择图版','Browse')
 el('comparisons').hidden=el('pairedFigure').hidden=el('firstFiles').hidden=!active
 drawOne(x,'')
 if(active)pairedHeader()
 else{el('plate2').removeAttribute('src');el('wrap').style.minHeight=''}
 for(let c of ['zh','en'])el(c).setAttribute('aria-pressed',(c==='en')===!!lang?'true':'false')
 menu()
 if(!scrolling&&push&&document.querySelector('article').getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'instant'})
 zoom(100)
}
function fromURL(){
 const p=new URLSearchParams(location.search),i=findCode(p.get('fig')||'Route1'),j=findCode(p.get('with'))
 go(Math.max(0,i),Number(p.get('lang')==='en'),false,j===Math.max(i,0)?-1:j)
}
el('compareFigures').onclick=()=>go(pos,lang,true,right>=0?-1:findCode(relation[plates[pos].code]))
el('leftPlate').onchange=e=>go(findCode(e.target.value))
el('rightPlate').onchange=e=>{const t=findCode(e.target.value);if(t===pos)go(right,lang,true,pos);else go(pos,lang,true,t)}
el('exchange').onclick=()=>go(right,lang,true,pos)
el('solo').onclick=()=>go(pos,lang,true,-1)
el('solo2').onclick=()=>go(right,lang,true,-1)
for(let b of all('button[data-left]'))b.onclick=()=>go(findCode(b.dataset.left),lang,true,findCode(b.dataset.right))
for(let img of [el('plate'),el('plate2')]){
 img.ondblclick=()=>zoom(ratio===100?180:100)
 img.onerror=()=>{if(img.getAttribute('src'))tip(tr('读取图版失败，可打开该图的 PDF。','This figure could not be loaded. Try its PDF.'))}
}
el('browse').onclick=()=>{document.body.classList.add('browse');el('search').focus()}
el('search').oninput=menu
el('zh').onclick=()=>go(pos,0)
el('en').onclick=()=>go(pos,1)
el('prev').onclick=()=>go(pos-1)
el('next').onclick=()=>go(pos+1)
el('less').onclick=()=>zoom(ratio-20)
el('zoom').onclick=()=>zoom(100)
el('more').onclick=()=>zoom(ratio+20)
addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(document.body.classList.contains('browse'))document.body.classList.remove('browse')
  else if(right>=0)go(pos,lang,true,-1)
  return
 }
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(pos+(e.key==='ArrowRight'?1:-1))}
})
addEventListener('popstate',fromURL)
fromURL()
