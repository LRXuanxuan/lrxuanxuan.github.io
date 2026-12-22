---
layout: page
title: "Sequential Transmit Covariance Optimization for Wireless Tracking Exploiting Observation History"
permalink: /papers/items/acba4dc8bff4436f/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=acba4dc8bff4436f)

[本篇日报说明](/papers/items/acba4dc8bff4436f/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-22-3601e6254d4048b2ee3482c4/)

**推荐日期：** 2026-12-22 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 5. Sequential Transmit Covariance Optimization for Wireless Tracking Exploiting Observation History

Kaiyue Hou, Shuowen Zhang。IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。历史观测对下一次探测设计的增量

基站根据过去回波和运动模型更新目标状态的预测分布，在新回波到达前设计发射协方差。以高斯近似下的条件后验克拉美罗界为目标，用 Schur 补转成半定规划。

图 2 中，首时隙与只递推初始先验的优化方案同界，积累回波后利用历史的方案界更低。图 3、4 另展示位置跟踪与后验演化。

**适用条件** 优化对象是雷达发射协方差，目标为水平位置。条件下界不等于实测信道误差，也不给出地图刷新收益。

**迁移对照** 借用第二个基线的设计。在固定接收机和总功率下，仅允许一组用已到达的观测更新下一轮探测方向。与不读回波的递推组逐时隙比较，首时隙应一致。

**发表核验** 已接受待刊。会议论文集 2026008694.pdf。议程确认录用，尚未核实 Xplore 出版。相关预印本 arXiv 2609.10124。[会议议程](https://globecom2026.ieee-globecom.org/events/spc-8-localization-radio-mapping-and-positioning#:~:text=Sequential%20Transmit%20Covariance%20Optimization%20for%20Wireless%20Tracking%20Exploiting%20Observation%20History)。[相关预印本 PDF](https://arxiv.org/pdf/2609.10124)。

**代码** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22Sequential+Transmit+Covariance+Optimization+for+Wireless+Tracking+Exploiting+Observation+History%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-22

**标题：** Sequential Transmit Covariance Optimization for Wireless Tracking Exploiting Observation History

**内容：** Kaiyue Hou, Shuowen Zhang。基站根据过去回波和运动模型更新目标状态的预测分布，在新回波到达前设计发射协方差。以高斯近似下的条件后验克拉美罗界为目标，用 Schur 补转成半定规划。 图 2 中，首时隙与只递推初始先验的优化方案同界，积累回波后利用历史的方案界更低。图 3、4 另展示位置跟踪与后验演化。

**契合方向：** 历史观测对下一次探测设计的增量

**推荐理由：** 借用第二个基线的设计。在固定接收机和总功率下，仅允许一组用已到达的观测更新下一轮探测方向。与不读回波的递推组逐时隙比较，首时隙应一致。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。已接受待刊。会议论文集 2026008694.pdf。议程确认录用，尚未核实 Xplore 出版。相关预印本 arXiv 2609.10124。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://arxiv.org/pdf/2609.10124

**检索来源：** https://globecom2026.ieee-globecom.org/events/spc-8-localization-radio-mapping-and-positioning

**筛选备注：** 优化对象是雷达发射协方差，目标为水平位置。条件下界不等于实测信道误差，也不给出地图刷新收益。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22Sequential+Transmit+Covariance+Optimization+for+Wireless+Tracking+Exploiting+Observation+History%22+in%3Areadme&type=repositories

**反馈匹配：** 历史观测对下一次探测设计的增量

**反馈权重说明：** 借用第二个基线的设计。在固定接收机和总功率下，仅允许一组用已到达的观测更新下一轮探测方向。与不读回波的递推组逐时隙比较，首时隙应一致。

## 原文与代码入口

[来源 1](https://arxiv.org/pdf/2609.10124)

[来源 2](https://globecom2026.ieee-globecom.org/events/spc-8-localization-radio-mapping-and-positioning)

[来源 3](https://github.com/search?q=%22Sequential+Transmit+Covariance+Optimization+for+Wireless+Tracking+Exploiting+Observation+History%22+in%3Areadme&type=repositories)

[来源 4](https://globecom2026.ieee-globecom.org/events/spc-8-localization-radio-mapping-and-positioning#:~:text=Sequential%20Transmit%20Covariance%20Optimization%20for%20Wireless%20Tracking%20Exploiting%20Observation%20History)
{% endraw %}
