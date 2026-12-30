# NeuroRad · 脑 MRI 与脑电联合复阅

[打开公共平台](https://xueliu0418.github.io/neurorad/) · [结果与方法](https://xueliu0418.github.io/neurorad/evidence/) · [数据来源](https://xueliu0418.github.io/neurorad/sources/)

Educational secondary research on de-identified, public data. This site is not intended to diagnose or treat any condition. Use a current browser. Serve the root over HTTPS or localhost. To inspect a local copy, run `python -m http.server 8765 --bind 127.0.0.1` in this folder. The tools process user files locally. No author manuscripts or administrative forms are distributed here.

## Data attribution, transformations and licences

Please retain all original credits. The open datasets below have separate terms. Localize-MI and its adaptations are noncommercial and share alike. No affiliation or endorsement by the original authors or sites is implied. No participant linkage across different releases was attempted.

### UMC Utrecht · RESPect

van Blooijs D, Demuru M, et al. Clinical Epilepsy iEEG to BIDS, RESPect long-term recordings. OpenNeuro ds003848 v1.0.3.

提取去标识短时段，重新编号、共中位参考、滤波、提取特征，按原始仿射将触点投影到同例影像，遮去脑外组织。由原始分区及表面数据提取解剖特征。5 人 7 段有明确个体坐标系。U01 存在侧别注释疑点，保留在主分析，并单独检验去除后的结果。投影图不表示深部电极在皮层表面。

[原始发布](https://doi.org/10.18112/openneuro.ds003848.v1.0.3) · [NEMAR 镜像](https://doi.org/10.82901/nemar.on003848) · [原始研究](https://doi.org/10.1007/s12021-022-09567-6) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

### Penn · 3 T 与 7 T 配对影像

Lucas A, Josyula M, Petillo N, et al. Penn 3T–7T Paired Epilepsy Imaging. Pennsieve Discover 662 v1.

保留作者署名及原许可。对去标识影像进行遮罩、裁剪、配准、重采样与分区查询，对触点和事件重编号、滤波并计算排序和覆盖率。15 名患者的 138 次发作，含四序列完整的 7 名患者。两个阅片器使用同一批患者和同一份 3 T 示教体积。7 T 灰质叠加限于质控通过者。

[原始发布](https://doi.org/10.26275/aosz-hj9u) · [NEMAR 镜像](https://doi.org/10.82901/nemar.nm000454) · [Imtiaz 等数据论文](https://doi.org/10.1038/s41597-026-07540-5) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### 跨中心发作起始标注

Ojemann, Zhou, Armstrong, Sinha, Litt and Conrad. Pennsieve Discover 530 v3, NEMAR nm000402 v1.0.2.

使用研究档案中的发作期信号、解剖标签和多专家标注计算匿名汇总、患者内比较、扰动及重抽样结果。美国两院的解剖特征来自已有分区标签。没有将分区标签计作新取得的原始 MRI。自发和诱发样本间有 21 人重合。历史标注不等于医生实际使用平台的结果。

[原始发布](https://doi.org/10.26275/dely-fzwx) · [NEMAR 镜像](https://doi.org/10.82901/nemar.nm000402) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Bonn · FCD 多序列阅片

Schuch F, et al. An open presurgery MRI dataset of people with epilepsy and focal cortical dysplasia type II. University Hospital Bonn. OpenNeuro ds004199 v1.0.6.

重编号、对齐术前 T1 与 FLAIR，生成去标识示教预览、人工掩模对照和队列汇总。双期训练版使用额外的独立练习顺序、三点候选和无答案的重采样显示体。该数据没有提供相应脑电波形，不能据此评价脑电与 MRI 的联合诊断能力。

[原始发布](https://doi.org/10.18112/openneuro.ds004199.v1.0.6) · [数据论文](https://doi.org/10.1038/s41597-023-02386-7) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

### Localize-MI · 已知源定位基准

Mikulan E, et al. A simultaneous EEG and intracranial stimulation dataset. Localize-MI, G-Node.

仅供非商业使用。对原公开数据进行遮罩、裁剪、参考变换、试验平均、场分布插值及定位误差计算。本站 localize 目录的原数据、改编数据及相应图像遵循署名、非商业、相同方式共享的原许可。已知实验脉冲的峰值不能用作自发癫痫定位证据。

[原始数据](https://doi.org/10.12751/g-node.1cc1ae) · [数据论文](https://doi.org/10.1038/s41597-020-0467-x) · [修订记录](https://gin.g-node.org/ezemikulan/Localize-MI) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

### 静息态功能 MRI 与颅内脑电

Cao H, Sinha N. Code and processed data for “Hurst dynamics in functional MRI and intracranial EEG predict epilepsy outcome and surgical targets”. Zenodo v1.0.0, © 2025 the source authors.

使用公开处理后的指标，重新核对触点、计算排序、评估缺失和分母变化。35 人配对，12 人具有治疗区触点标注。没有据此推断应当治疗的位置。

[处理后数据](https://doi.org/10.5281/zenodo.17677314) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### 其他几何与脑电参照

van Blooijs D et al., OpenNeuro ds004080 v1.2.4. Bernabei JM, Li A, Revell AY et al., HUP ds004100 v1.1.3. Li A et al., ds003029 v1.0.7.

使用模板坐标或近邻顺序计算已知标注的理论覆盖上限，另用有重复记录的样本检验前列线长与临床标注是否落在同一触点。各数据源独立报告，可能存在同一患者。

[Utrecht 模板](https://doi.org/10.18112/openneuro.ds004080.v1.2.4) · [HUP](https://doi.org/10.18112/openneuro.ds004100.v1.1.3) · [多中心脑电](https://doi.org/10.18112/openneuro.ds003029.v1.0.7) · [Nature Neuroscience](https://doi.org/10.1038/s41593-021-00901-w) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

### MPI-LEMON · 结构与频谱

Babayan A, et al. Leipzig Study for Mind–Body–Emotion Interactions, MPI-LEMON.

对重编号示教子样本提取结构影像切片、后部 α 频谱和折外模型结果。MRI 和脑电在不同时间采集。

[公开目录](https://fcon_1000.projects.nitrc.org/indi/retro/MPI_LEMON.html) · [数据论文](https://doi.org/10.1038/sdata.2018.308) · [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/)

### MULTI-CLARID · 同步记录

Stadler J, et al. MULTI-CLARID. OpenNeuro ds005795 v1.0.0.

从 3 名参与者的同步记录构建 α 与 BOLD 衍生时序、质量标记及滞后相关。仅用于演示同步与复算。

[原始发布](https://doi.org/10.18112/openneuro.ds005795.v1.0.0) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

### XP2 · 双模态反馈回放

Lioi G, et al. A multi-modal human neuroimaging dataset. OpenNeuro ds002338 v2.0.1.

对 15 人的公开离线 EEG 和 fMRI 衍生分数重编号、按块聚合与回放。屏幕演示无法复现实际训练场景或验证治疗效果。

[原始发布](https://doi.org/10.18112/openneuro.ds002338.v2.0.1) · [数据论文](https://doi.org/10.1038/s41597-020-0498-3) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

