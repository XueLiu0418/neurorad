'use strict'
const models={LL:'线长',Offset:'解剖全重排',Limited:'只换第九道',HF:'高频幅度',E:'脑电模型',EA:'脑电 + 解剖',A:'仅解剖',Random:'均匀随机',Gate2:'门控 · 双专家',Gate3:'门控 · 三专家',Off3:'屏蔽解剖',Equal2:'等权 · 双专家',Equal3:'等权 · 三专家',Const2:'固定 · 双专家',Const3:'固定 · 三专家'}
for(let i of [1,2,3]){
 models['TreeE360'+i]='树模型 E · '+i
 models['TreeEA360'+i]='树模型 EA · '+i
}
const measures={recall:'参照触点覆盖率',ppv:'清单命中比例',miss:'完全遗漏比例',first:'首次命中位置',ap:'平均精确率'}
const targets={primary:'主要参照',any:'任一专家选中',all:'全体专家一致',individual:'分别对照每位专家',spread10:'早期传播标注',fixed_soz:'固定起始区',all_named:'计入无法匹配的参照',mapped_gm_wm:'仅有灰白质标签的触点'}
const budgets=['1','3','6','9','12','18','10%','20%','30%','50%']
let domain='S',rows=[]
const value=id=>el(id).value
const pp=(n)=>Math.abs(n)<0.005?'0.00':(n>0?'+':'−')+Math.abs(n).toFixed(2)
function repop(id,pairs,preferred=''){
 if(!pairs.length)throw Error('该组合没有结果')
 const sel=el(id)
 const val=pairs.some(x=>x[0]===sel.value)?sel.value:pairs.some(x=>x[0]===preferred)?preferred:pairs[0][0]
 options(sel,pairs,val)
 sel.disabled=pairs.length===1
}
function render(){
 let D=research.summary.filter(t=>t.domain===domain)
 repop('hospital',['combined','HUP','CHOP'].filter(k=>D.some(x=>x.site===k)).map(k=>[k,k==='combined'?(domain==='U'?'UMC Utrecht':'两院 · 患者等权'):k]))
 D=D.filter(x=>x.site===value('hospital'))
 repop('target',Object.entries(targets).filter(([k])=>D.some(r=>r.target===k)).map(([k,v])=>[k,k==='primary'?(domain==='U'?'逐次发作起始标注':'严格多数起始标注'):v]))
 D=D.filter(x=>x.target===value('target'))
 repop('budget',budgets.filter(k=>D.some(x=>x.budget===k)).map(k=>[k,k.includes('%')?'前 '+k:k+' 道']),'9')
 rows=D.filter(x=>x.budget===value('budget'))
 repop('metric',Object.entries(measures).filter(([k])=>rows.every(r=>Number.isFinite(r[k]))))
 const l=Object.entries(models).filter(([k])=>rows.some(r=>r.method===k)).map(([k,v])=>[k,v])
 repop('m1',l,'EA');repop('m0',l,'E')
 if(value('m1')===value('m0'))el('m0').value=l.find(x=>x[0]!==value('m1'))[0]
 all('[data-d]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===domain?'true':'false'))
 display()
}
function range(a,b,m){
 if(value('hospital')!=='combined'||value('budget')!=='9'||value('target')!=='primary')return null
 for(let [x,y,s] of [[a,b,1],[b,a,-1]]){
  let r
  if(x==='EA'&&y==='E'){
   let t=research.refit.find(o=>o.domain===domain&&o.metric===m)
   if(t)r=[t.low,t.high,t.finite]
  }
  if(y==='LL'&&(x==='Offset'||x==='Limited')){
   let t=research.anchor_summary.find(o=>o.domain===domain&&o.method===x&&o.metric===m)
   if(t)r=[t.low,t.high,t.finite]
  }
  if(m==='recall'){
   let t=research.moe_differences.find(o=>o.domain===domain&&o.A===x&&o.B===y)
   if(t)r=[t.lo,t.hi,t.finite]
   t=research.signal_contrasts.find(o=>o.domain===domain&&o.metric===y&&o.contrast===x+'_minus')
   if(t)r=[t.lo,t.hi,t.valid]
  }
  if(r)return s===1?r:[-r[1],-r[0],r[2]]
 }
 return null
}
function display(){
 const a=value('m1'),b=value('m0'),m=value('metric')
 const score=x=>rows.find(y=>y.method===x)[m]
 const rank=m==='first',down=rank||m==='miss'
 const max=rank?Math.ceil(Math.max(...rows.map(r=>r[m]))/5)*5:1
 let r=rows[0],t=value('target')
 el('cohort').textContent=r.patients+' 名患者 · '+r.events+' 次发作　'+(t!=='primary'?'替代参照或纳入条件仅提供九道结果。':domain==='S'?'主要队列。每人先在发作内计算，再平均多次发作。':domain==='I'?'诱发组与自发组共用 21 名患者。':'跨队列复核。起始标注来源与美国两院不同。')
 let block=el('ranks')
 block.replaceChildren()
 el('graphTitle').textContent=measures[m]
 el('direction').textContent=down?'越低越好':'越高越好'
 let op=[...rows].sort((f,g)=>((f[m]-g[m])*(down?1:-1)))
 const line=document.createElement('div');line.className='scale'
 for(let i=0;i<=4;i++){let v=document.createElement('span');v.textContent=+(max*i*(rank?.25:25)).toFixed(2)+(rank?'':'%');line.appendChild(v)}
 block.appendChild(line)
 for(let r of op){
  let h=document.createElement('div');h.className='score'+(a===r.method?' a':b===r.method?' b':'');h.setAttribute('role','listitem')
  let l=document.createElement('span'),p=document.createElement('span'),t=document.createElement('span')
  l.textContent=models[r.method];l.title=r.method
  p.className='path';p.style.setProperty('--pc',r[m]/max*100+'%')
  t.textContent=rank?fix(r[m],2):pct(r[m],2)
  h.append(l,p,t)
  block.appendChild(h)
 }
 let delta=(score(a)-score(b))*(rank?1:100),ci=range(a,b,m)
 el('diff').textContent=pp(delta)+(rank?' 位':' 个百分点')
 el('interval').textContent=ci?'95% 重拟合区间　'+pp(100*ci[0])+' 至 '+pp(100*ci[1]):'该组合仅报告描述性差值。'
 let h=ci?(ci[0]<=0&&ci[1]>=0?'区间包含零，变化方向仍不确定。':'该区间未跨零，结论只适用于本次重抽样设定。')+'有效重拟合 '+ci[2].toLocaleString('en-US')+' / 5,000 次。':'该比较未单独重拟合，不能从两项均值推断差异是否稳定。'
 el('explanation').textContent=h
 const g=[a,b].some(k=>/^(Gate|Off|Equal|Const)/.test(k))
 const limited=[a,b].some(k=>['Offset','Limited'].includes(k))
 el('pfigure').href='../atlas/?fig='+(limited?'MS4':g?'M7':t!=='primary'?'M6':domain==='S'&&r.budget==='9'?'M2':'M5')
 el('pfigure').textContent=limited?'查看每次发作的标注得失 ↗':g?'查看混合专家对照图 ↗':t!=='primary'?'查看参照定义对照图 ↗':domain==='S'&&r.budget==='9'?'查看九道逐人分布 ↗':'查看复阅容量比较图 ↗'
 el('ranknote').textContent=(rank||m==='ap'?'按完整排序计算。':'')+'蓝色方块为比较方法，橙色菱形为对照方法。'+(g?'门控结果为事后探索。':'')+(limited?'两种解剖校正均为事后探索。只换第九道时，其余触点保持相对顺序。':'')
}
function swap(e){
 let o=e.target.id==='m1'?'m0':'m1'
 if(value(o)===e.target.value)el(o).value=rows.find(t=>t.method!==value(o)).method
 display()
}
all('[data-d]').forEach(b=>b.onclick=()=>{domain=b.dataset.d;render()})
for(let k of ['hospital','target','budget','metric'])el(k).onchange=render
for(let k of ['m1','m0'])el(k).onchange=swap
el('reset').onclick=()=>{domain='S';for(let k of ['hospital','target','budget','metric','m1','m0'])el(k).replaceChildren();render()}
el('export').onclick=()=>{
 const a=value('m1'),b=value('m0'),m=value('metric'),r=range(a,b,m)
 let keys=Object.keys(rows[0])
 csvfile([[...keys,'compared','reference','metric','difference','low','high','valid'],...rows.map(x=>[...keys.map(k=>x[k]),a,b,m,rows.find(q=>q.method===a)[m]-rows.find(q=>q.method===b)[m],...(r||['','',''])])],'NeuroRad_'+domain+'_'+rows[0].target+'_'+rows[0].budget+'.csv')
}
render()
