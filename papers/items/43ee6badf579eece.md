---
layout: page
title: "Pilot Decontamination via Data-aided Channel Tracking in Cell-free Massive MIMO"
permalink: /papers/items/43ee6badf579eece/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=43ee6badf579eece)

[本篇日报说明](/papers/items/43ee6badf579eece/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-24-2902f0240b148245d3de47bc/)

**推荐日期：** 2026-12-24 · **发表状态：** 预印本/状态未确认

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 3. Pilot Decontamination via Data-aided Channel Tracking in Cell-free Massive MIMO

Varad Deshpande, Ribhu Chopra, Kumar Appaiah。arXiv，2026 年。所读版本 2026-10-31。借判决数据消除导频污染时，怎样计入符号不确定性？

接入点从复用导频初始化信道，用上行数据的符号估计作虚拟导频更新当前信道。卡尔曼更新把符号误差与信道误差的耦合计入新息协方差。Level II 集中判决符号、各接入点本地跟踪。

图 3 中 16 用户、相邻相关系数 0.999 时，Level II 经过 50 次更新后，导频长度 1 和 4 的信道 MSE 都接近 0.4，接近长度 16 的无污染情形。

**适用条件** 每步引入新接收数据，横轴为更新次数。高时间相关性和判决可靠度限制适用范围，不能把 50 次更新视为无观测外推 50 步。

**迁移对照** 可作反馈跟踪基线。相较纯历史导频预测，单列可用判决数据的因果分支，固定译码延时并记录错误判决传播。只在同一分支内比较是否建模符号不确定性。

**发表核验** 预印本/状态未确认。预印本 arXiv 2610.29883v2。[arXiv 版本记录](https://arxiv.org/abs/2610.29883)。[相关预印本 PDF](https://arxiv.org/pdf/2610.29883)。

**代码** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22Pilot+Decontamination+via+Data-aided+Channel+Tracking+in+Cell-free+Massive+MIMO%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-24

**标题：** Pilot Decontamination via Data-aided Channel Tracking in Cell-free Massive MIMO

**内容：** Varad Deshpande, Ribhu Chopra, Kumar Appaiah。接入点从复用导频初始化信道，用上行数据的符号估计作虚拟导频更新当前信道。卡尔曼更新把符号误差与信道误差的耦合计入新息协方差。Level II 集中判决符号、各接入点本地跟踪。 图 3 中 16 用户、相邻相关系数 0.999 时，Level II 经过 50 次更新后，导频长度 1 和 4 的信道 MSE 都接近 0.4，接近长度 16 的无污染情形。

**契合方向：** 借判决数据消除导频污染时，怎样计入符号不确定性？

**推荐理由：** 可作反馈跟踪基线。相较纯历史导频预测，单列可用判决数据的因果分支，固定译码延时并记录错误判决传播。只在同一分支内比较是否建模符号不确定性。

**顶刊顶会/机构依据：** arXiv，2026 年。所读版本 2026-10-31。预印本/状态未确认。预印本 arXiv 2610.29883v2。arXiv 版本记录见检索来源。

**发表年份：** 2026

**论文下载链接：** https://arxiv.org/pdf/2610.29883

**检索来源：** https://arxiv.org/abs/2610.29883

**筛选备注：** 每步引入新接收数据，横轴为更新次数。高时间相关性和判决可靠度限制适用范围，不能把 50 次更新视为无观测外推 50 步。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22Pilot+Decontamination+via+Data-aided+Channel+Tracking+in+Cell-free+Massive+MIMO%22+in%3Areadme&type=repositories

**反馈匹配：** 借判决数据消除导频污染时，怎样计入符号不确定性？

**反馈权重说明：** 可作反馈跟踪基线。相较纯历史导频预测，单列可用判决数据的因果分支，固定译码延时并记录错误判决传播。只在同一分支内比较是否建模符号不确定性。

## 原文与代码入口

[来源 1](https://arxiv.org/pdf/2610.29883)

[来源 2](https://arxiv.org/abs/2610.29883)

[来源 3](https://github.com/search?q=%22Pilot+Decontamination+via+Data-aided+Channel+Tracking+in+Cell-free+Massive+MIMO%22+in%3Areadme&type=repositories)
{% endraw %}
