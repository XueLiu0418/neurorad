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
const nrtext=await nrread({"file":"index.pack","bytes":2894174,"n":4176640,"sha256":"47391345556f34de230991c2c027df124bc1a66ff31efa77a13044655bec2a10"})
document.getElementById('nrload').remove()

const D=JSON.parse(nrtext), $=id=>document.getElementById(id), tabs=['结构与脑电','同步信号','反馈回放','模型评估'], col=['#97aaff','#ffc174','#d3a5ff'], s=D.stats;
let view=0,idx=[0,0,0,0],scan=0,step=0,timer=null, lag=6, saved;
const fmt=(v,d=2)=>v==null?'—':Number(v).toFixed(d), sign=(v,d=2)=>(v>0?'+':'')+fmt(v,d), stat=(t,n,u='',c='')=>`<div><span>${t}</span><b class="${c}">${n}<small>${u}</small></b></div>`, legend=(a,b)=>`<div class="legend"><span class="eeg"><i class="dot"></i>${a}</span><span class="mri"><i class="dot"></i>${b}</span></div>`;
const svg=(w,h,z)=>`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">${z}</svg>`, line=(x,y,u,v,color='#384765',wide=1)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${wide}"/>`, txt=(x,y,t,anchor='middle',c='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${c}">${t}</text>`;
function curve(a,X,Y,c,stroke=2.2){let d='',go=false;a.forEach((v,i)=>{if(v==null){go=false;return}d+=(go?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);go=true});return `<path d="${d}" stroke="${c}" stroke-width="${stroke}" stroke-linejoin="round" fill="none"/>`}
const xp=[...new Set(D.feedback.map(r=>r.subject))];
function stop(){clearInterval(timer);timer=null}
function pick(lst){
 $('selector').innerHTML=(lst?`<span class="label">参与者</span><button onclick="choose(-1)" aria-label="上一位">‹</button><select aria-label="参与者" onchange="change(+this.value)">${lst.map((p,i)=>`<option value="${i}" ${idx[view]===i?'selected':''}>${p}</option>`).join('')}</select><button onclick="choose(1)" aria-label="下一位">›</button>`:'')+'<button id="export" onclick="save()">导出数据</button>'
}
function change(i){idx[view]=i;step=0;render()}
function choose(d){let n=document.querySelector('select').length;change((idx[view]+d+n)%n)}
function save(){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.href=url;a.download='NeuroBridge_'+(saved.subject||'metrics')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function render(j=view){
 stop();view=j;document.querySelector('nav').innerHTML=tabs.map((t,i)=>`<button aria-pressed="${i===j}" onclick="render(${i})" class="${i===j?'on':''}">${t}</button>`).join('');
 $('title').textContent=['个体脑影像与 α 节律','脑电与血氧信号的时间关系','双模态神经反馈回放','结构 MRI 能改善预测吗？'][j];
 $('context').textContent=[`MPI-LEMON · ${s.n} 人  /  T1、T2 与睁闭眼 EEG 分时采集`,'MULTI-CLARID · 3 人  /  同步静息态 EEG 与 fMRI，单次 10 分钟','XP2 · 15 人  /  右手运动想象任务，按人校准后离线回放','MPI-LEMON · 跨受试者验证  /  5 折交叉验证，重复 10 次'][j];
 pick([D.people.map(x=>x.subject),D.sync.map(x=>x.subject),xp,null][view]);
 let src=['https://fcon_1000.projects.nitrc.org/indi/retro/MPI_LEMON.html','https://doi.org/10.18112/openneuro.ds005795.v1.0.0','https://doi.org/10.18112/openneuro.ds002338.v2.0.1'];
 $('source').innerHTML=`<a href="${src[j]||src[0]}" target="_blank" rel="noopener">查看数据来源 ↗</a>`;
 [profile,sync,feedback,models][view]();
}
function spectrum(p){
 const pwr=[...p.spec.eo,...p.spec.ec],low=Math.floor(Math.min(...pwr)/5)*5,high=Math.ceil(Math.max(...pwr)/5)*5;
 const X=f=>43+(f-3)/22*482,Y=v=>215-(v-low)/(high-low)*177;
 let g=`<rect x="${X(8)}" y="30" width="${X(13)-X(8)}" height="185" fill="#343e79" opacity=".7"/>`+txt(X(10.5),20,'α  8–13 Hz','middle','bright')+txt(5,17,'dB/Hz','start');
 for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;g+=line(43,Y(v),525,Y(v))+txt(35,Y(v)+4,fmt(v,1),'end')}
 for(let f of [3,6,8,10,13,16,20,25])g+=txt(X(f),235,f);
 g+=txt(548,235,'Hz')+curve(p.spec.eo,i=>X(3+i/4),Y,col[0])+curve(p.spec.ec,i=>X(3+i/4),Y,col[1]);
 if(p.peak_hz){let f=p.peak_hz;g+=`<circle cx="${X(f)}" cy="${Y(p.spec.ec[(f-3)*4])}" r="4.4" fill="#ffc174" stroke="#121a30" stroke-width="1.6"/>`}
 return svg(566,245,g)
}
function profile(){
 const p=D.people[idx[0]],{scans,...val}=p;saved=val;
 $('panel').innerHTML=`<div class="grid"><section class="box"><div class="row"><h2>结构 MRI</h2><div class="tabs">${['T1 加权','T2 加权'].map((t,i)=>`<button class="${scan===i?'on':''}" onclick="jumpScan(${i})">${t}</button>`).join('')}</div></div>
 <div class="film"><img alt="${p.subject} 配准后的匿名脑部三视图" src="${scans[scan]}"><div class="filmnames"><span>轴位</span><span>冠状位</span><span>矢状位</span></div></div>
 <div class="row"><span class="label">T1 掩模体积　<strong>${fmt(p.t1_mask_ml,0)} mL</strong></span><span class="label">配准后强度相关　<strong>${fmt(p.r_registered,3)}</strong></span></div>
 <p class="hint">T2 刚体配准至 T1，显示相同坐标处的切片。强度相关仅用于粗筛配准质量。未进行皮层源定位。</p></section>
 <section class="box"><div class="row"><h2>后部脑电功率谱</h2>${legend('睁眼','闭眼')}</div>
 <div class="read">${spectrum(p)}</div><div class="stats">${stat('睁眼 α 功率',fmt(p.eo_test),'dB','cool')+stat('闭眼 α 功率',fmt(p.ec_test),'dB','hot')+stat('闭眼峰频',fmt(p.peak_hz),'Hz')}</div>
 <p class="hint">${p.electrodes.split(',').join('、')}　·　有效 4 秒窗　睁眼 ${p.n_eo2}/14，闭眼 ${p.n_ec2}/14</p></section></div>
 <section class="box strip"><div class="stats">${stat('实测闭眼减睁眼',sign(p.alpha_db),'dB','cool')+stat('仅脑电预测',sign(p.cv.eeg),'dB')+stat('融合预测',sign(p.cv.fusion),'dB')}</div>
 <div class="note"><b>如何读这组数值</b>实测差值越大，闭眼时后部 α 功率相对越高。预测为同一人在 10 次测试折中的平均值。该变化反映睁闭眼状态，不能判断干预获益。</div></section>`
}

function sync(){
 let m=D.sync[idx[1]],a=D.time.filter(r=>r.subject===m.subject),x=[],y=[],dt=lag/2;
 a.forEach((r,i)=>{let j=a[i+dt];let ok=r.usable&&j&&j.usable;x.push(ok?r.alpha_detrended_db:null);y.push(ok?j.posterior_detrended_pct:null)});
 let k=lag===6?'r_posterior_6s':lag===0?'r_posterior_0s':'r_posterior_minus6s';
 saved={subject:m.subject,lag,stats:m,raw:a};const X=i=>54+i*632/300;
 let g='';
 [x,y].forEach((b,t)=>{
  let lim=Math.max(...b.map(v=>Math.abs(v))),h=93+148*t,Y=v=>h-v/lim*50;
  g+=txt(54,h-63,t?'后部 BOLD 变化 (%)':'后部 α 功率变化 (dB)','start');
  for(let v of [-lim,0,lim])g+=line(54,Y(v),686,Y(v))+txt(47,Y(v)+4,fmt(v,1),'end');
  b.forEach((v,i)=>{if(v==null)g+=line(X(i),h-50,X(i),h+50,'#272e47',2.15)});
  g+=curve(b,X,Y,col[t],1.7);
 });
 for(let i=0;i<=300;i+=50)g+=txt(X(i),317,i*2+' s');
 $('panel').innerHTML=`<div class="grid sync"><section class="box"><div class="row"><h2>按 EEG 时间对齐</h2><div class="tabs">${[-6,0,6].map(l=>`<button onclick="jumpLag(${l})" class="${lag===l?'on':''}">${sign(l,0)} 秒</button>`).join('')}</div></div>
 ${svg(713,331,g)}
 <p class="hint">偏移量为 BOLD 时间减 EEG 时间。当前${lag===0?'两者同窗':lag>0?'脑电领先血氧 6 秒':'血氧领先脑电 6 秒'}。阴影标出未配对的窗口，纵轴分别缩放。</p></section>
 <section class="box"><h2>同人配对结果</h2><div class="stats">${stat('后部 Pearson r',sign(m[k],3),'','cool')+stat('可用配对',x.filter(v=>v!=null).length,'窗')}</div>
 <div class="rule"></div><table><thead><tr><th>参与者</th><th>−6 秒</th><th>同窗</th><th>+6 秒</th></tr></thead><tbody>${D.sync.map(t=>`<tr class="${t===m?'focus':''}"><td>${t.subject}</td><td>${sign(t.r_posterior_minus6s,3)}</td><td>${sign(t.r_posterior_0s,3)}</td><td>${sign(t.r_posterior_6s,3)}</td></tr>`).join('')}</tbody></table>
 <p class="hint">每人 300 个扫描触发标记，匹配 300 帧 BOLD。去趋势后，排除高幅伪迹、影像突变和起始 5 帧。</p>
 </section></div><div class="box"><div class="note"><b>结果对质控方式敏感</b>在 +6 秒条件下，C01 保留异常帧时的相关为 −0.030，剔除后为 +0.105。三例不足以说明稳定的脑电与血氧关系。后部仅按图像几何范围定义，未做解剖脑区定位。</div></div>`
}
function feedback(){
 const s=xp[idx[2]],all=D.feedback.filter(x=>x.subject===s),seq=all.slice(8),r=seq[step],q=D.nf_stats;
 saved={subject:s,blocks:all};
 const labels={both:'两项均高于个人参照',neither:'两项均未超过个人参照',eeg:'仅 EEG 高于个人参照',bold:'仅 BOLD 高于个人参照',hold:'异常幅度，暂停判读'};
 const X=v=>235+Math.min(6,Math.max(-6,v))*24,Y=v=>178-Math.min(6,Math.max(-6,v))*24;
 let g=`<rect x="235" y="34" width="144" height="144" fill="#2c3768"/>`;
 for(let i=-6;i<=6;i+=3){g+=line(X(i),34,X(i),322,i?'#3b4865':'#a5abbf')+line(91,Y(i),379,Y(i),i?'#3b4865':'#a5abbf')+txt(X(i),340,i)+txt(79,Y(i)+5,i,'end')}
 g+=txt(235,360,'脑电去同步 · 标准分')+txt(91,20,'M1 血氧 · 标准分','start')+txt(364,55,'双高','end','bright');
 seq.slice(0,step+1).forEach((b,i)=>{
  if(b.state==='hold')return;
  let x=X(b.z_eeg),y=Y(b.z_bold);
  if(i&&seq[i-1].state!=='hold')g+=line(X(seq[i-1].z_eeg),Y(seq[i-1].z_bold),x,y,'#7881a2',1.3);
  g+=`<circle cx="${x}" cy="${y}" r="${step===i?7:3.5}" fill="${step===i?col[1]:'#a3b4d8'}"/>`;
  if(i===step)g+=`<circle cx="${x}" cy="${y}" r="12" stroke="#ffc174" fill="none" />`
 });
 if(r.state==='hold')g+=`<rect x="91" y="153" width="288" height="50" fill="#4e2a40"/>`+txt(235,183,'当前块超出范围，未绘制');
 const cell=(t,v,b,z,c)=>`<div class="cell"><span class="label">${t}</span><b class="${c}">${v}%</b><small>个人参照 ${b}%<br>标准分 ${sign(z)}</small></div>`;
 $('panel').innerHTML=`<div class="grid"><section class="box"><div class="row"><h2>个人反馈轨迹</h2><span class="label">第 ${r.run} 轮　任务块 ${r.block} / 8</span></div>
 <div style="max-width:475px;margin:auto">${svg(470,367,g)}</div>
 <div class="action"><button class="primary" id="play" onclick="play()">${timer?'暂停':'播放'}</button><button onclick="shiftOne(-1)" ${step===0?'disabled':''}>上一块</button><button onclick="shiftOne(1)" ${step===15?'disabled':''}>下一块</button><button onclick="go(0)">重置</button></div>
 <div class="playline">${seq.map((z,i)=>`<button title="第 ${z.run} 轮第 ${z.block} 块" class="block ${z.state} ${i===step?'on':''}" onclick="go(${i})">${z.block}</button>`).join('')}</div>
 <p class="hint">前 8 块为第 2 轮，后 8 块为第 3 轮。橙点为当前任务块，蓝紫色区域表示双高。回放已加速。</p></section>
 <section class="box"><div class="row"><h2>相对第 1 轮的变化</h2><span class="label">原实验使用${r.display==='1d'?'一':'二'}维显示</span></div>
 <div class="status ${r.state==='hold'?'hot':'cool'}">${labels[r.state]}</div>
 <div class="pair">${cell('EEG 去同步',fmt(100*r.eeg),fmt(100*r.ref_eeg),r.z_eeg,'cool')+cell('M1 血氧变化',fmt(r.bold,3),fmt(r.ref_bold,3),r.z_bold,'hot')}</div>
 <p class="hint">两项信号均取任务开始后第 5 至 18 秒内的中位数。各自以本人第 1 轮 8 块的中位数作参照，按 1.4826 倍中位绝对偏差换算标准分。任一绝对值大于 6 时标记复核。</p><div class="rule"></div>
 <h2>${s} 的后两轮</h2>
 <div class="stats">${stat('双高',seq.filter(v=>v.state==='both').length,'块')+stat('仅一项高',seq.filter(v=>['eeg','bold'].includes(v.state)).length,'块')+stat('需复核',seq.filter(v=>v.state==='hold').length,'块')}</div>
 <p class="hint">全部 15 人共 240 个回放块，其中 ${q.both} 块双高，${q.eeg+q.bold} 块仅一项高，${q.neither} 块两项均未超过参照，${q.review} 块需复核。此处未剔除头动标记。</p></section></div>
 <section class="box"><div class="note"><b>这是新规则对历史数据的回放</b>使用公开的离线衍生分数，未还原原实验实时画面。双高只描述当前块与本人参照的关系。两轮均有反馈，无法判断训练是否有效。</div></section>`
}
function go(i){stop();step=Math.min(15,Math.max(0,i));feedback()}
function play(){if(timer){stop();feedback();return}if(step===15)step=0;timer=setInterval(()=>{step++;if(step>=15)stop();feedback()},1350);feedback()}
function models(){
 saved=s;
 const names={median:'训练折中位数',eeg:'仅 EEG',mri:'T1 + T2',fusion:'T1 + T2 + EEG',t1_eeg:'T1 + EEG'};
 let X=x=>52+(x+6)*392/24,Y=y=>286-(y+6)*254/24,g='';
 for(let v=-6;v<=18;v+=6)g+=line(X(v),32,X(v),286)+line(52,Y(v),444,Y(v))+txt(X(v),305,v)+txt(40,Y(v)+5,v,'end');
 g+=line(X(-6),Y(-6),X(18),Y(18),'#8e9dbe',1.8)+txt(52,19,'融合预测 (dB)','start')+txt(250,330,'实测闭眼减睁眼 (dB)');
 D.people.forEach((p,i)=>{g+=`<circle cx="${X(p.alpha_db)}" cy="${Y(p.cv.fusion)}" r="4.3" opacity=".82" fill="${col[0]}" stroke="#152142" style="cursor:pointer" onclick="jumpEntry(${i})"><title>${p.subject}　实测 ${fmt(p.alpha_db)}　预测 ${fmt(p.cv.fusion)}</title></circle>`});
 $('panel').innerHTML=`<div class="grid models"><section class="box"><h2>同一批人的折外误差</h2><p class="hint">平均绝对误差（MAE）越小越好。表中误差与区间的单位均为 dB。</p><div class="break"><table><thead><tr><th>模型</th><th>MAE</th><th>95% 描述区间</th><th>R²</th></tr></thead><tbody>${s.models.map(m=>`<tr class="${['eeg','fusion'].includes(m.model)?'focus':''}"><td>${names[m.model]}</td><td>${fmt(m.mae,3)}</td><td>${fmt(m.lo)} – ${fmt(m.hi)}</td><td>${fmt(m.r2,3)}</td></tr>`).join('')}</tbody></table></div>
 <div class="rule"></div><div class="note"><b>本次融合未降低误差</b>加入 T1、T2 后，MAE 比单用 EEG 高 ${fmt(-s.gain,3)} dB。按人配对的描述区间为 ${fmt(-s.gain_ci[1],3)} 至 ${fmt(-s.gain_ci[0],3)} dB。两种模型都未优于简单基线。</div></section>
 <section class="box"><h2>每个点代表一名参与者</h2>${svg(471,341,g)}<p class="hint">斜线为预测与实测相等的位置。点为 10 次折外预测的平均值，点击可查看对应切片和频谱。</p></section></div>
 <section class="box strip"><div><h2>短时个人校准</h2><p class="aside">用该人早段睁闭眼差值直接估计另一段，MAE 为 ${fmt(s.ref_mae)} dB，Spearman 相关为 ${fmt(s.ref_spearman,3)}。此方法额外使用了早段闭眼 EEG，属于另一种输入设置。</p></div><div><h2>防止信息泄漏</h2><p class="aside">主分析只使用前段睁眼脑电和结构影像。目标为另一段睁闭眼差值。每人只占一行，标准化在训练折内完成。区间来自固定折外损失的按人重采样，未涵盖重训不确定性。</p></div></section>`
}
render();

Object.assign(window,{change,choose,go,play,render,save})

Object.assign(window,{jumpScan:i=>{scan=i;profile()},jumpLag:i=>{lag=i;sync()},jumpEntry:i=>{idx[0]=i;render(0)},shiftOne:i=>go(step+i)})

})().catch(e=>{const p=document.getElementById('nrstage');if(p){p.textContent='读取中断，请刷新页面重试。'+e.message}else{console.error(e);alert('初始化失败，请刷新。'+e.message)}});