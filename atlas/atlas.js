'use strict'
let pos=0, lang=0, ratio=100
function menu(){
 const q=el('search').value.trim().toLowerCase()
 let previous=-1,n=0
 const host=el('catalog')
 const top=host.scrollTop
 host.replaceChildren()
 plates.forEach((r,i)=>{
  if(q&&![r.code,...r.label,...r.titles,...r.captions,sections[lang][r.sec]].some(k=>k.toLowerCase().includes(q)))return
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
 el('plate').style.width=ratio+'%'
 el('zoom').textContent=ratio+'%'
 el('more').disabled=ratio>=300
 el('less').disabled=ratio<=60
}
function go(i,l=lang,push=true){
 const scrolling=el('search')===document.activeElement
 pos=clamp(i,0,plates.length-1);lang=l
 const x=plates[pos]
 if(push)history.pushState({},'', '?fig='+x.code+(lang?'&lang=en':''))
 document.documentElement.lang=lang?'en':'zh-CN'
 document.title=x.titles[lang]+' · NeuroRad'
 const label=x.label[lang]
 el('section').textContent=sections[lang][x.sec]+'　/　'+label
 el('name').textContent=x.titles[lang]
 el('legend').textContent=x.captions[lang]
 el('legendtitle').textContent=lang?'Figure legend':'图注'
 el('dims').textContent=(lang?'Original size  ':'原图尺寸　')+x.w+' × '+x.h+' mm　·　R 4.5.3　·　PNG 320 ppi'
 const src=x.code==='Route1'?['Penn · Utrecht · HUP/CHOP · Cao & Sinha','utrecht']:x.code==='Route2'?['HUP · CHOP · UMC Utrecht','onset']:x.sec===3?['Cao & Sinha · Zenodo','functional']:x.sec>=4?['HUP · CHOP · UMC Utrecht','onset']:['FigS2','FigS3','Fig6'].includes(x.code)?['Public iEEG reference studies','other']:['FigS5','FigS6'].includes(x.code)?['Penn · 3 T & 7 T','penn']:['Route1','Fig1','Fig4','Fig5','FigS4'].includes(x.code)?['Penn · UMC Utrecht','penn']:['UMC Utrecht · RESPect','utrecht']
 el('credit').textContent=src[0]
 el('sources').href='../sources/#'+src[1]
 el('detail').href='../evidence/'+(x.code==='MS4'?'#offset':x.sec===3||x.sec===1||x.sec===2?'#other':x.code==='M7'||x.code==='Route2'||x.code==='MS3'?'#moe':'#design')
 el('prev').disabled=!pos;el('next').disabled=pos===plates.length-1
 el('page').textContent=String(pos+1).padStart(2,'0')+' / '+plates.length
 let path=(lang?'en/':'zh/')+x.code
 const im=el('plate')
 im.alt=label+'　'+x.titles[lang]
 im.src=path+'.png'
 im.style.aspectRatio=x.w+'/'+x.h
 el('png').href=im.src;el('pdf').href=path+'.pdf'
 for(let c of ['zh','en'])el(c).setAttribute('aria-pressed',(c==='en')===!!lang?'true':'false')
 document.body.classList.remove('browse')
 menu()
 if(!scrolling&&push&&document.querySelector('article').getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'instant'})
 zoom(100)
 el('wrap').scrollLeft=0
}
function fromURL(){
 let p=new URLSearchParams(location.search)
 let i=plates.findIndex(x=>x.code.toLowerCase()===(p.get('fig')||'Route1').toLowerCase())
 go(Math.max(0,i),Number(p.get('lang')==='en'),false)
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
el('plate').ondblclick=()=>zoom(ratio===100?180:100)
el('plate').onerror=()=>tip('读取图版失败，请刷新或打开 PDF。')
addEventListener('keydown',e=>{
 if(e.key==='Escape')document.body.classList.remove('browse')
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(pos+(e.key==='ArrowRight'?1:-1))}
})
addEventListener('popstate',fromURL)
fromURL()
