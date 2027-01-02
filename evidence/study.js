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

;(()=>{
'use strict'
const comparisons=[{"code":"decile","cohort":"乌得勒支","series":"Utrecht","reference":"relative","baseline":"G","alternative":"M","panel":"Fig2","change":"在电极几何特征上加入组织与 T1 特征","people":5,"records":7,"marks":50,"gained":10,"lost":3,"restored":3,"lost_all":0,"hits_before":4,"hits_after":11,"changed":7,"patient_before_pct":10.714285714,"patient_after_pct":24.444444444,"patient_delta_pp":13.73015873,"record_before_pct":9.693877551,"record_after_pct":23.696145125,"record_delta_pp":14.002267574,"target_before_pct":8.0,"target_after_pct":22.0,"target_delta_pp":14.0,"note":"相对名次始终可以排出前 10%。即使线长低于基线，触点仍可能进入这一组。"},{"code":"rise","cohort":"乌得勒支","series":"Utrecht","reference":"positive","baseline":"G","alternative":"M","panel":"FigS1","change":"在电极几何特征上加入组织与 T1 特征","people":5,"records":7,"marks":47,"gained":8,"lost":3,"restored":3,"lost_all":1,"hits_before":4,"hits_after":9,"changed":7,"patient_before_pct":25.714285714,"patient_after_pct":14.444444444,"patient_delta_pp":-11.26984127,"record_before_pct":20.408163265,"record_after_pct":16.553287982,"record_delta_pp":-3.854875283,"target_before_pct":8.510638298,"target_after_pct":19.14893617,"target_delta_pp":10.638297872,"note":"有一位患者仅有一个符合条件的目标，换道后漏掉了它。按患者等权时它占 1/5，合并目标时仅占 1/47。"},{"code":"onset","cohort":"乌得勒支","series":"Utrecht","reference":"onset","baseline":"G","alternative":"M","panel":"Fig2","change":"在电极几何特征上加入组织与 T1 特征","people":5,"records":7,"marks":83,"gained":8,"lost":16,"restored":1,"lost_all":2,"hits_before":18,"hits_after":10,"changed":7,"patient_before_pct":35.2,"patient_after_pct":14.457142857,"patient_delta_pp":-20.742857143,"record_before_pct":34.571428571,"record_after_pct":18.612244898,"record_delta_pp":-15.959183674,"target_before_pct":21.686746988,"target_after_pct":12.048192771,"target_delta_pp":-9.638554217,"note":"按患者平均，去掉一例后差值从 −20.74 变为 −0.93 个百分点。起始标注和线长变化回答不同问题。"},{"code":"zone","cohort":"乌得勒支","series":"Utrecht","reference":"SOZ","baseline":"G","alternative":"M","panel":"Fig2","change":"在电极几何特征上加入组织与 T1 特征","people":5,"records":5,"marks":66,"gained":8,"lost":11,"restored":1,"lost_all":2,"hits_before":14,"hits_after":11,"changed":5,"patient_before_pct":27.535014006,"patient_after_pct":13.901960784,"patient_delta_pp":-13.633053221,"record_before_pct":27.535014006,"record_after_pct":13.901960784,"record_delta_pp":-13.633053221,"target_before_pct":21.212121212,"target_after_pct":16.666666667,"target_delta_pp":-4.545454546,"note":"同一患者的固定起始区只计一次，不随发作次数重复。"},{"code":"geom","cohort":"宾大","series":"Penn","reference":"relative","baseline":"G","alternative":"M","panel":"Fig5","change":"在电极几何特征上加入组织与 T1 特征","people":15,"records":138,"marks":1441,"gained":268,"lost":77,"restored":36,"lost_all":19,"hits_before":134,"hits_after":325,"changed":138,"patient_before_pct":8.183076441,"patient_after_pct":19.96860196,"patient_delta_pp":11.785525519,"record_before_pct":10.312130798,"record_after_pct":26.251017501,"record_delta_pp":15.938886703,"target_before_pct":9.299097849,"target_after_pct":22.553782096,"target_delta_pp":13.254684247,"note":"目标为留出发作中线长变化前 10% 的触点。其他发作可以早于或晚于本次记录。"},{"code":"history","cohort":"宾大","series":"Penn","reference":"relative","baseline":"EG","alternative":"EM","panel":"Fig5","change":"在其他发作与几何特征上加入组织与 T1 特征","people":15,"records":138,"marks":1441,"gained":31,"lost":22,"restored":4,"lost_all":1,"hits_before":539,"hits_after":548,"changed":66,"patient_before_pct":34.017460578,"patient_after_pct":35.003826065,"patient_delta_pp":0.986365486,"record_before_pct":44.821818267,"record_after_pct":45.429564988,"record_delta_pp":0.607746722,"target_before_pct":37.404580153,"target_after_pct":38.029146426,"target_delta_pp":0.624566273,"note":"目标为留出发作中线长变化前 10% 的触点。其他发作可以早于或晚于本次记录。"},{"code":"t2","cohort":"宾大四序列","series":"Penn4","reference":"relative","baseline":"EM","alternative":"EM+T2","panel":"FigS6","change":"在其他发作、几何、组织与 3 T T1 上增加T2","people":7,"records":41,"marks":545,"gained":5,"lost":6,"restored":0,"lost_all":0,"hits_before":133,"hits_after":132,"changed":16,"patient_before_pct":21.827759375,"patient_after_pct":22.187798196,"patient_delta_pp":0.360038822,"record_before_pct":25.478283871,"record_after_pct":25.37405206,"record_delta_pp":-0.104231811,"target_before_pct":24.403669725,"target_after_pct":24.220183486,"target_delta_pp":-0.183486239,"note":"加 T2 后1 人覆盖率上升，1 人下降，5 人持平。按患者或按目标算，差值的绝对值均不足 0.4 个百分点。"},{"code":"flair","cohort":"宾大四序列","series":"Penn4","reference":"relative","baseline":"EM","alternative":"EM+FLAIR","panel":"FigS6","change":"在其他发作、几何、组织与 3 T T1 上增加FLAIR","people":7,"records":41,"marks":545,"gained":2,"lost":2,"restored":0,"lost_all":0,"hits_before":133,"hits_after":133,"changed":8,"patient_before_pct":21.827759375,"patient_after_pct":21.827759375,"patient_delta_pp":0.0,"record_before_pct":25.478283871,"record_after_pct":25.478283871,"record_delta_pp":0.0,"target_before_pct":24.403669725,"target_after_pct":24.403669725,"target_delta_pp":0.0,"note":"改变了 8 份清单，每位患者的平均覆盖率都保持不变。命中总数相同也可能换掉原有触点。"},{"code":"t7","cohort":"宾大四序列","series":"Penn4","reference":"relative","baseline":"EM","alternative":"EM+7T","panel":"FigS6","change":"在其他发作、几何、组织与 3 T T1 上增加7 T T1","people":7,"records":41,"marks":545,"gained":6,"lost":3,"restored":0,"lost_all":0,"hits_before":133,"hits_after":136,"changed":11,"patient_before_pct":21.827759375,"patient_after_pct":22.081351936,"patient_delta_pp":0.253592561,"record_before_pct":25.478283871,"record_after_pct":26.041135654,"record_delta_pp":0.562851782,"target_before_pct":24.403669725,"target_after_pct":24.95412844,"target_delta_pp":0.550458716,"note":"这一组与加 T2、加 FLAIR 的比较使用同样的 7 人，观察目标均为线长变化前 10%。"},{"code":"sequences","cohort":"宾大四序列","series":"Penn4","reference":"relative","baseline":"EM","alternative":"EM+all","panel":"FigS6","change":"在其他发作、几何、组织与 3 T T1 上增加全部三项","people":7,"records":41,"marks":545,"gained":6,"lost":3,"restored":0,"lost_all":0,"hits_before":133,"hits_after":136,"changed":17,"patient_before_pct":21.827759375,"patient_after_pct":22.560438377,"patient_delta_pp":0.732679002,"record_before_pct":25.478283871,"record_after_pct":26.140155875,"record_delta_pp":0.661872003,"target_before_pct":24.403669725,"target_after_pct":24.95412844,"target_delta_pp":0.550458716,"note":"同时加入 T2、FLAIR 和 7 T T1，3 位患者的平均覆盖率上升，4 位持平。不能由此判断哪种序列更适合寻找病灶。"},{"code":"rest","cohort":"静息态功能影像","series":"fMRI","reference":"treated","baseline":"iEEG","alternative":"joint","panel":"H2","change":"用脑电和功能 MRI 的平均秩替代脑电单项秩","people":12,"records":12,"marks":98,"gained":15,"lost":14,"restored":2,"lost_all":2,"hits_before":25,"hits_after":26,"changed":12,"patient_before_pct":23.35988086,"patient_after_pct":31.280756281,"patient_delta_pp":7.920875421,"record_before_pct":23.35988086,"record_after_pct":31.280756281,"record_delta_pp":7.920875421,"target_before_pct":25.510204082,"target_after_pct":26.530612245,"target_delta_pp":1.020408163,"note":"仅 12 人有治疗范围标注。98 个可评分目标净增 1 个。既往治疗范围不能直接代表发作起始。"},{"code":"augment","cohort":"美国自发发作","series":"S","reference":"majority","baseline":"E","alternative":"EA","panel":"M2","change":"在脑电模型上加入四项解剖标记","people":22,"records":43,"marks":212,"gained":18,"lost":13,"restored":7,"lost_all":3,"hits_before":28,"hits_after":33,"changed":43,"patient_before_pct":11.96969697,"patient_after_pct":16.639309764,"patient_delta_pp":4.669612795,"record_before_pct":14.560723514,"record_after_pct":18.956718346,"record_delta_pp":4.395994832,"target_before_pct":13.20754717,"target_after_pct":15.566037736,"target_delta_pp":2.358490566,"note":"美国两院各留出一次，另一家医院用于训练。美国数据提供解剖分区标签，没有新增个人 MRI 扫描。 目标为过半数专家标出的起始触点。"},{"code":"induced","cohort":"美国诱发发作","series":"I","reference":"majority","baseline":"E","alternative":"EA","panel":"M5","change":"在脑电模型上加入四项解剖标记","people":28,"records":33,"marks":229,"gained":35,"lost":28,"restored":6,"lost_all":6,"hits_before":56,"hits_after":63,"changed":32,"patient_before_pct":24.192830979,"patient_after_pct":24.171245421,"patient_delta_pp":-0.021585557,"record_before_pct":25.457042957,"record_after_pct":26.681235431,"record_delta_pp":1.224192474,"target_before_pct":24.454148472,"target_after_pct":27.510917031,"target_delta_pp":3.056768559,"note":"按患者等权时差值接近零。21 位患者也出现在自发发作资料中，不能相加计算人数。 目标为过半数专家标出的起始触点。"},{"code":"augment-u","cohort":"乌得勒支","series":"U","reference":"onset","baseline":"E","alternative":"EA","panel":"M5","change":"在脑电模型上加入四项解剖标记","people":5,"records":7,"marks":83,"gained":5,"lost":10,"restored":0,"lost_all":0,"hits_before":34,"hits_after":29,"changed":7,"patient_before_pct":50.95,"patient_after_pct":45.642857143,"patient_delta_pp":-5.307142857,"record_before_pct":46.357142857,"record_after_pct":40.816326531,"record_delta_pp":-5.540816326,"target_before_pct":40.963855422,"target_after_pct":34.939759036,"target_delta_pp":-6.024096386,"note":"此处模型使用本次发作的波形和解剖分区。结构 MRI 研究则不看本次波形。两项分析复用同一批患者。 目标为逐次发作的起始标注。"},{"code":"expert","cohort":"美国自发发作","series":"S","reference":"majority","baseline":"Gate2","alternative":"Gate3","panel":"M7","change":"在两个脑电专家基础上加入解剖专家","people":22,"records":43,"marks":212,"gained":11,"lost":70,"restored":1,"lost_all":17,"hits_before":96,"hits_after":37,"changed":43,"patient_before_pct":53.424122174,"patient_after_pct":16.929713805,"patient_delta_pp":-36.494408369,"record_before_pct":54.015319306,"record_after_pct":17.877906977,"record_delta_pp":-36.137412329,"target_before_pct":45.283018868,"target_after_pct":17.452830189,"target_delta_pp":-27.830188679,"note":"额外的解剖专家在这组比较中降低了患者平均覆盖率。这里只检验了一种探索性门控设计。 目标为过半数专家标出的起始触点。"},{"code":"expert-i","cohort":"美国诱发发作","series":"I","reference":"majority","baseline":"Gate2","alternative":"Gate3","panel":"M7","change":"在两个脑电专家基础上加入解剖专家","people":28,"records":33,"marks":229,"gained":17,"lost":62,"restored":1,"lost_all":11,"hits_before":94,"hits_after":49,"changed":32,"patient_before_pct":44.141096998,"patient_after_pct":20.39344584,"patient_delta_pp":-23.747651158,"record_before_pct":43.061332607,"record_after_pct":22.063353313,"record_delta_pp":-20.997979293,"target_before_pct":41.048034934,"target_after_pct":21.397379913,"target_delta_pp":-19.650655022,"note":"额外的解剖专家在这组比较中降低了患者平均覆盖率。这里只检验了一种探索性门控设计。 目标为过半数专家标出的起始触点。"},{"code":"expert-u","cohort":"乌得勒支","series":"U","reference":"onset","baseline":"Gate2","alternative":"Gate3","panel":"M7","change":"在两个脑电专家基础上加入解剖专家","people":5,"records":7,"marks":83,"gained":3,"lost":6,"restored":0,"lost_all":0,"hits_before":30,"hits_after":27,"changed":6,"patient_before_pct":46.342857143,"patient_after_pct":45.142857143,"patient_delta_pp":-1.2,"record_before_pct":43.959183673,"record_after_pct":42.244897959,"record_delta_pp":-1.714285714,"target_before_pct":36.144578313,"target_after_pct":32.530120482,"target_delta_pp":-3.614457831,"note":"额外的解剖专家在这组比较中降低了患者平均覆盖率。这里只检验了一种探索性门控设计。 目标为逐次发作的起始标注。"},{"code":"mute","cohort":"美国自发发作","series":"S","reference":"majority","baseline":"Gate3","alternative":"Off3","panel":"M7","change":"拟合三专家后屏蔽解剖分支","people":22,"records":43,"marks":212,"gained":69,"lost":10,"restored":17,"lost_all":1,"hits_before":37,"hits_after":96,"changed":43,"patient_before_pct":16.929713805,"patient_after_pct":52.855940356,"patient_delta_pp":35.926226551,"record_before_pct":17.877906977,"record_after_pct":53.918420081,"record_delta_pp":36.040513105,"target_before_pct":17.452830189,"target_after_pct":45.283018868,"target_delta_pp":27.830188679,"note":"保留三专家已拟合的参数，去掉解剖权重后对其余权重重新归一化，没有重新拟合双专家。 目标为过半数专家标出的起始触点。"},{"code":"mute-i","cohort":"美国诱发发作","series":"I","reference":"majority","baseline":"Gate3","alternative":"Off3","panel":"M7","change":"拟合三专家后屏蔽解剖分支","people":28,"records":33,"marks":229,"gained":66,"lost":16,"restored":11,"lost_all":1,"hits_before":49,"hits_after":99,"changed":32,"patient_before_pct":20.39344584,"patient_after_pct":46.42818491,"patient_delta_pp":26.03473907,"record_before_pct":22.063353313,"record_after_pct":45.118442164,"record_delta_pp":23.05508885,"target_before_pct":21.397379913,"target_after_pct":43.231441048,"target_delta_pp":21.834061135,"note":"保留三专家已拟合的参数，去掉解剖权重后对其余权重重新归一化，没有重新拟合双专家。 目标为过半数专家标出的起始触点。"},{"code":"mute-u","cohort":"乌得勒支","series":"U","reference":"onset","baseline":"Gate3","alternative":"Off3","panel":"M7","change":"拟合三专家后屏蔽解剖分支","people":5,"records":7,"marks":83,"gained":6,"lost":3,"restored":0,"lost_all":0,"hits_before":27,"hits_after":30,"changed":5,"patient_before_pct":45.142857143,"patient_after_pct":46.342857143,"patient_delta_pp":1.2,"record_before_pct":42.244897959,"record_after_pct":43.959183673,"record_delta_pp":1.714285714,"target_before_pct":32.530120482,"target_after_pct":36.144578313,"target_delta_pp":3.614457831,"note":"保留三专家已拟合的参数，去掉解剖权重后对其余权重重新归一化，没有重新拟合双专家。 目标为逐次发作的起始标注。"},{"code":"offset","cohort":"美国自发发作","series":"S","reference":"majority","baseline":"LL","alternative":"Offset","panel":"MS4","change":"用解剖信息重新排列全部触点","people":22,"records":43,"marks":212,"gained":10,"lost":79,"restored":2,"lost_all":18,"hits_before":105,"hits_after":36,"changed":43,"patient_before_pct":57.003667629,"patient_after_pct":16.513047138,"patient_delta_pp":-40.490620491,"record_before_pct":59.94232189,"record_after_pct":18.375322997,"record_delta_pp":-41.566998893,"target_before_pct":49.528301887,"target_after_pct":16.981132075,"target_delta_pp":-32.547169811,"note":"以已知起始时刻的线长变化为基线，用解剖校正项改变全体次序。分析仅适用于已经记录的发作。 目标为过半数专家标出的起始触点。"},{"code":"offset-i","cohort":"美国诱发发作","series":"I","reference":"majority","baseline":"LL","alternative":"Offset","panel":"MS4","change":"用解剖信息重新排列全部触点","people":28,"records":33,"marks":229,"gained":27,"lost":89,"restored":1,"lost_all":9,"hits_before":135,"hits_after":73,"changed":32,"patient_before_pct":62.852504638,"patient_after_pct":28.941272022,"patient_delta_pp":-33.911232617,"record_before_pct":63.749533295,"record_after_pct":30.7495745,"record_delta_pp":-32.999958795,"target_before_pct":58.951965066,"target_after_pct":31.877729258,"target_delta_pp":-27.074235808,"note":"以已知起始时刻的线长变化为基线，用解剖校正项改变全体次序。分析仅适用于已经记录的发作。 目标为过半数专家标出的起始触点。"},{"code":"offset-u","cohort":"乌得勒支","series":"U","reference":"onset","baseline":"LL","alternative":"Offset","panel":"MS4","change":"用解剖信息重新排列全部触点","people":5,"records":7,"marks":83,"gained":3,"lost":5,"restored":0,"lost_all":0,"hits_before":28,"hits_after":26,"changed":6,"patient_before_pct":41.292857143,"patient_after_pct":39.642857143,"patient_delta_pp":-1.65,"record_before_pct":38.887755102,"record_after_pct":36.530612245,"record_delta_pp":-2.357142857,"target_before_pct":33.734939759,"target_after_pct":31.325301205,"target_delta_pp":-2.409638554,"note":"以已知起始时刻的线长变化为基线，用解剖校正项改变全体次序。分析仅适用于已经记录的发作。 目标为逐次发作的起始标注。"},{"code":"limited","cohort":"美国自发发作","series":"S","reference":"majority","baseline":"LL","alternative":"Limited","panel":"MS4","change":"保留线长前八位，只替换第九位","people":22,"records":43,"marks":212,"gained":2,"lost":2,"restored":0,"lost_all":0,"hits_before":105,"hits_after":105,"changed":25,"patient_before_pct":57.003667629,"patient_after_pct":56.299001924,"patient_delta_pp":-0.704665705,"record_before_pct":59.94232189,"record_after_pct":59.790974529,"record_delta_pp":-0.151347361,"target_before_pct":49.528301887,"target_after_pct":49.528301887,"target_delta_pp":0.0,"note":"只在原第 9 至 12 名中选最后一道。换道次数和命中数的变化是两种统计量。 目标为过半数专家标出的起始触点。"},{"code":"limited-i","cohort":"美国诱发发作","series":"I","reference":"majority","baseline":"LL","alternative":"Limited","panel":"MS4","change":"保留线长前八位，只替换第九位","people":28,"records":33,"marks":229,"gained":5,"lost":2,"restored":0,"lost_all":0,"hits_before":135,"hits_after":138,"changed":17,"patient_before_pct":62.852504638,"patient_after_pct":63.659510133,"patient_delta_pp":0.807005495,"record_before_pct":63.749533295,"record_after_pct":64.550815346,"record_delta_pp":0.801282051,"target_before_pct":58.951965066,"target_after_pct":60.262008734,"target_delta_pp":1.310043668,"note":"只在原第 9 至 12 名中选最后一道。换道次数和命中数的变化是两种统计量。 目标为过半数专家标出的起始触点。"},{"code":"limited-u","cohort":"乌得勒支","series":"U","reference":"onset","baseline":"LL","alternative":"Limited","panel":"MS4","change":"保留线长前八位，只替换第九位","people":5,"records":7,"marks":83,"gained":0,"lost":2,"restored":0,"lost_all":0,"hits_before":28,"hits_after":26,"changed":4,"patient_before_pct":41.292857143,"patient_after_pct":39.642857143,"patient_delta_pp":-1.65,"record_before_pct":38.887755102,"record_after_pct":36.530612245,"record_delta_pp":-2.357142857,"target_before_pct":33.734939759,"target_after_pct":31.325301205,"target_delta_pp":-2.409638554,"note":"只在原第 9 至 12 名中选最后一道。换道次数和命中数的变化是两种统计量。 目标为逐次发作的起始标注。"}]
const views={"Fig2":{"png":"../atlas/zh/Fig2.png","link":"../atlas/?fig=Fig2","title":"图 2　四种参照下的患者内覆盖率"},"Fig5":{"png":"../atlas/zh/Fig5.png","link":"../atlas/?fig=Fig5","title":"图 5　区域数、道数与其他发作信息"},"FigS1":{"png":"../atlas/zh/FigS1.png","link":"../atlas/?fig=FigS1","title":"图 S1　病例筛选、坐标与权重对结果的影响"},"FigS6":{"png":"../atlas/zh/FigS6.png","link":"../atlas/?fig=FigS6","title":"图 S6　相同七名患者中逐项增加影像序列"},"H2":{"png":"../atlas/zh/H2.png","link":"../atlas/?fig=H2","title":"H2　患者与触点两种权重下的治疗区覆盖率"},"M2":{"png":"../atlas/zh/M2.png","link":"../atlas/?fig=M2","title":"M2　跨院测试中加入解剖分区后的覆盖率"},"M5":{"png":"../atlas/zh/M5.png","link":"../atlas/?fig=M5","title":"M5　复阅容量与重拟合分布"},"M7":{"png":"../atlas/zh/M7.png","link":"../atlas/?fig=M7","title":"M7　混合专家加入解剖分支后的变化"},"MS4":{"png":"../atlas/zh/MS4.png","link":"../atlas/?fig=MS4","title":"MS4　在线长排序上加入解剖信息"}}
const select=document.getElementById('wt-case'),field=k=>document.getElementById('wt-'+k)
const labels=['每位患者','每次发作','每个目标']
const keys=['patient','record','mark']
const buttons=[...document.querySelectorAll('[data-wunit]')],jump=[...document.querySelectorAll('[data-wpick]')]
let unit=0
const sign=n=>Math.abs(n)<.005?'0.00':(n>0?'+':'−')+Math.abs(n).toFixed(2)
function choose(code,w){
 select.value=comparisons.some(d=>d.code===code)?code:'rise'
 unit=keys.includes(w)?keys.indexOf(w):0
 renderWeight(false)
}
function renderWeight(change=true){
 const idx=select.selectedIndex,d=comparisons[idx]
 if(!d||d.code!==select.value)throw Error('对照清单不一致')
 const stat=d.reference==='SOZ'||d.reference==='treated'
 const pic=views[d.panel],evt=stat?'份记录':'次发作'
 const matches=[[d.patient_before_pct,d.patient_after_pct,d.patient_delta_pp],[d.record_before_pct,d.record_after_pct,d.record_delta_pp],[d.target_before_pct,d.target_after_pct,d.target_delta_pp]]
 field('page').textContent=String(idx+1).padStart(2,'0')+' / '+comparisons.length
 field('counts').textContent=d.cohort+'　'+d.people+' 人，'+d.records+' '+evt+'，'+d.marks+' 个'+(stat?'目标触点':'目标触点事件')
 field('rule').textContent=d.change
 buttons.forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===unit?'true':'false')
  const a=b.querySelector('span'),v=b.querySelector('strong')
  a.textContent=stat&&i===1?'每份记录':labels[i]
  v.textContent=sign(matches[i][2]);v.classList.toggle('loss',matches[i][2]<-.005)
  b.setAttribute('aria-label',a.textContent+'等权，覆盖率差值 '+v.textContent+' 个百分点')
 })
 const [x,y,z]=matches[unit]
 field('equation').textContent='对照 '+x.toFixed(2)+'%，比较 '+y.toFixed(2)+'%，相差 '+sign(z)+' 个百分点'
 field('formula').textContent=unit===0?(stat?'每人一份记录。先算个人覆盖率，再对 '+d.people+' 人取平均。':'先对同一患者的各次发作取平均，再对 '+d.people+' 位患者取平均。'):unit===1?(stat?'每人只有一份记录，结果与患者等权相同。':'逐次用命中数除以该次目标数，再对 '+d.records+' 次发作的覆盖率取平均。'):'把所有可评价目标合并。对照命中 '+d.hits_before+'/'+d.marks+'，比较命中 '+d.hits_after+'/'+d.marks+'。'
 field('hits').textContent='换道后新增 '+d.gained+' 个目标，失去 '+d.lost+' 个。'+d.lost_all+' '+evt+'从有命中变为全漏，'+d.restored+' '+evt+'从全漏变为有命中。'
 field('comment').textContent=d.note
 field('show').setAttribute('href',pic.link)
 field('open').setAttribute('href',pic.link)
 field('img').alt=pic.title
 if(field('img').getAttribute('src')!==pic.png)field('img').setAttribute('src',pic.png)
 field('caption').textContent=pic.title
 jump.forEach(b=>b.setAttribute('aria-current',b.dataset.wpick===d.code?'true':'false'))
 if(change){
  const url=new URL(location.href)
  url.searchParams.set('contrast',d.code);url.searchParams.set('unit',keys[unit]);url.hash='weights'
  try{history.replaceState(null,'',url.href)}catch(e){}
 }
}
function readSelection(){
 const loc=new URL(location.href)
 choose(loc.searchParams.get('contrast'),loc.searchParams.get('unit'))
}
field('next').onclick=()=>{select.selectedIndex=(select.selectedIndex+1)%comparisons.length;renderWeight()}
field('prev').onclick=()=>{select.selectedIndex=(select.selectedIndex+comparisons.length-1)%comparisons.length;renderWeight()}
select.onchange=()=>renderWeight()
jump.forEach(b=>b.onclick=()=>{select.value=b.dataset.wpick;renderWeight()})
buttons.forEach((b,i)=>b.onclick=()=>{unit=i;renderWeight()})
field('export').onclick=()=>{
 const cols=Object.keys(comparisons[0])
 csvfile([cols,...comparisons.map(d=>cols.map(k=>d[k]))],'NeuroRad_weighting_26.csv')
}
window.addEventListener('popstate',readSelection)
readSelection()
})()
