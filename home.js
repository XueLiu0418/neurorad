'use strict'
const byId=id=>document.getElementById(id)
const group=s=>Array.from(document.querySelectorAll(s))
const marks=JSON.parse(byId('slices').textContent)
const buttons=group('#trace button'),views=group('.views button'),dirs=group('.orientation b')
const direction=['RLAP','RLSI','APSI']
let ch=0,plane=0
function option(g,i){g.forEach((b,k)=>b.setAttribute('aria-pressed',i===k?'true':'false'))}
function show(){
 option(buttons,ch);option(views,plane)
 const pick=marks[ch],s=pick.images[plane]
 const image=byId('t1'),point=byId('target')
 point.style.left=100*s[1]+'%';point.style.top=100*s[2]+'%'
 image.alt=pick.id+' · 术前 T1 '+views[plane].textContent+'，圆环为触点坐标'
 image.src='data:image/png;base64,'+s[0]
 dirs.forEach((v,k)=>v.textContent=direction[plane][k])
 byId('chan').textContent=pick.id
}
buttons.forEach((b,i)=>b.onclick=()=>{ch=i;show()})
views.forEach((b,i)=>b.onclick=()=>{plane=i;show()})

show()
group('[data-filter]').forEach(b=>b.onclick=()=>{
 const id=b.dataset.filter
 group('[data-filter]').forEach(k=>k.setAttribute('aria-pressed',k===b?'true':'false'))
 group('[data-group]').forEach(a=>a.hidden=id!=='0'&&a.dataset.group!==id)
})