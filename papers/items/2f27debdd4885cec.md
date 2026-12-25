---
layout: page
title: "Learning-Aided IMM Filtering for Robust Predictive Beamforming in ISAC-Enabled V2X Networks"
permalink: /papers/items/2f27debdd4885cec/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=2f27debdd4885cec)

[本篇日报说明](/papers/items/2f27debdd4885cec/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-26-6f3ca15c919491627ac912a9/)

**推荐日期：** 2026-12-26 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 3. Learning-Aided IMM Filtering for Robust Predictive Beamforming in ISAC-Enabled V2X Networks

Chen Shang, Dinh Thai Hoang, Diep N. Nguyen, Carlos Kuhn, Yibeltal F. Alem, Mohammad Abu Alsheikh。IEEE GLOBECOM 2026 主会 MWN-5，2026 年。场次日期 2026-12-08。运动切换与噪声失配

车辆转弯时，滤波器能否识别运动模型变化？IMM-KNet 从感知回波提取时延、多普勒和到达角，在匀速与协调转弯模型之间混合预测，学习卡尔曼增益，利用更新后的状态辅助波束指向。

第 IV 节用 0.25 s 采样，生成轨迹的过程噪声协方差为标称值的 100 倍。图 3、5 中，进入训练窗口外路段后其速率优于普通循环网络，转弯时位置和速度误差仍会抬升。

**适用条件** 式中有一步状态先验，也有当步感知更新。图中速率不能据此视为无新观测的提前 0.25 s 复信道预测。仿真沿环岛模板生成，跨路段结论限于该设置。

**迁移对照** 可作失配诊断基线。相较固定状态转移，用相同历史创新量驱动模型切换，分别记录更新前、更新后误差，并分直行段与转弯段统计速率尾部。

**发表核验** 已接受待刊。会议论文集 2026008346.pdf。议程确认录用，尚未核实 Xplore 出版。网页题名截短，完整题名及署名以编号原文为准。[会议议程](https://globecom2026.ieee-globecom.org/events/mwn-5-isac-systems-and-networks#:~:text=Learning-Aided%20IMM%20Filtering%20for%20Robust%20Predictive%20Beamforming%20)。

**代码** 未发现公开代码。原文与来源页未给实现链接。GitHub 精确题名未命中作者实现。[精确题名检索](https://github.com/search?q=%22Learning-Aided+IMM+Filtering+for+Robust+Predictive+Beamforming+in+ISAC-Enabled+V2X+Networks%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-26

**标题：** Learning-Aided IMM Filtering for Robust Predictive Beamforming in ISAC-Enabled V2X Networks

**内容：** Chen Shang, Dinh Thai Hoang, Diep N. Nguyen, Carlos Kuhn, Yibeltal F. Alem, Mohammad Abu Alsheikh。车辆转弯时，滤波器能否识别运动模型变化？IMM-KNet 从感知回波提取时延、多普勒和到达角，在匀速与协调转弯模型之间混合预测，学习卡尔曼增益，利用更新后的状态辅助波束指向。 第 IV 节用 0.25 s 采样，生成轨迹的过程噪声协方差为标称值的 100 倍。图 3、5 中，进入训练窗口外路段后其速率优于普通循环网络，转弯时位置和速度误差仍会抬升。

**契合方向：** 运动切换与噪声失配

**推荐理由：** 可作失配诊断基线。相较固定状态转移，用相同历史创新量驱动模型切换，分别记录更新前、更新后误差，并分直行段与转弯段统计速率尾部。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会 MWN-5，2026 年。场次日期 2026-12-08。已接受待刊。会议论文集 2026008346.pdf。议程确认录用，尚未核实 Xplore 出版。网页题名截短，完整题名及署名以编号原文为准。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/mwn-5-isac-systems-and-networks#:~:text=Learning-Aided%20IMM%20Filtering%20for%20Robust%20Predictive%20Beamforming%20
主办方议程。原文见会议论文集 2026008346.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/mwn-5-isac-systems-and-networks

**筛选备注：** 式中有一步状态先验，也有当步感知更新。图中速率不能据此视为无新观测的提前 0.25 s 复信道预测。仿真沿环岛模板生成，跨路段结论限于该设置。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。原文与来源页未给实现链接。GitHub 精确题名未命中作者实现。https://github.com/search?q=%22Learning-Aided+IMM+Filtering+for+Robust+Predictive+Beamforming+in+ISAC-Enabled+V2X+Networks%22+in%3Areadme&type=repositories

**反馈匹配：** 运动切换与噪声失配

**反馈权重说明：** 可作失配诊断基线。相较固定状态转移，用相同历史创新量驱动模型切换，分别记录更新前、更新后误差，并分直行段与转弯段统计速率尾部。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/mwn-5-isac-systems-and-networks#:~:text=Learning-Aided%20IMM%20Filtering%20for%20Robust%20Predictive%20Beamforming%20)

[来源 2](https://globecom2026.ieee-globecom.org/events/mwn-5-isac-systems-and-networks)

[来源 3](https://github.com/search?q=%22Learning-Aided+IMM+Filtering+for+Robust+Predictive+Beamforming+in+ISAC-Enabled+V2X+Networks%22+in%3Areadme&type=repositories)
{% endraw %}
