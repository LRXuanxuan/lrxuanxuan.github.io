---
layout: page
title: "DuGDA: From Abstract Feature Matching to Geometric Manifold Alignment for Multimodal Domain Adaptation in Indoor Localization"
permalink: /papers/items/ed851aceed93bb9c/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=ed851aceed93bb9c)

[本篇日报说明](/papers/items/ed851aceed93bb9c/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-21-317a3222fdcce20a6ee660f5/)

**推荐日期：** 2026-12-21 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 7. DuGDA: From Abstract Feature Matching to Geometric Manifold Alignment for Multimodal Domain Adaptation in Indoor Localization

Yu-Tung Yen, Sok-Ian Sou。IEEE GLOBECOM 2026 主会，2026 年。会议日期 2026-12-10。跨月重测与负迁移

重测之后，强制对齐是否反而增加误差？DuGDA 分别对齐 Wi-Fi 接收强度和往返时间特征，用连续坐标几何约束定位。从 1 月 1 日迁移到 2 月 4 日，目标域每个参考点另采 40 份无标签样本。

表 II 中仅用源域的 DNN 平均距离误差为 0.7841 m，单流 DANN 为 0.8425 m，DuGDA 为 0.4654 m。表 III 可对照分支结构和几何条件的消融。

**适用条件** 室内定位引入额外重测数据。完整模型同时改变多个因素，单流适配退化本身无法证明两种特征相互污染是唯一原因。

**迁移对照** 需改造为地图刷新负对照。固定同一批重测样本，比较保留旧图、只校正功率和更新相关结构三组，单列相对旧图变差的轨迹比例。

**发表核验** 已接受待刊。会议论文集 2026007612.pdf。议程确认录用，尚未核实 Xplore 出版。[会议议程](https://globecom2026.ieee-globecom.org/events/mlcn-p2-topics-mlcn-interactive#:~:text=DuGDA%3A%20From%20Abstract%20Feature%20Matching%20to%20Geometric%20Manifold%20Alignment%20for%20Multimodal%20Domain%20Adaptation%20in%20Indoor%20Localization)。

**代码** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22DuGDA%3A+From+Abstract+Feature+Matching+to+Geometric+Manifold+Alignment+for+Multimodal+Domain+Adaptation+in+Indoor+Localization%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-21

**标题：** DuGDA: From Abstract Feature Matching to Geometric Manifold Alignment for Multimodal Domain Adaptation in Indoor Localization

**内容：** Yu-Tung Yen, Sok-Ian Sou。重测之后，强制对齐是否反而增加误差？DuGDA 分别对齐 Wi-Fi 接收强度和往返时间特征，用连续坐标几何约束定位。从 1 月 1 日迁移到 2 月 4 日，目标域每个参考点另采 40 份无标签样本。 表 II 中仅用源域的 DNN 平均距离误差为 0.7841 m，单流 DANN 为 0.8425 m，DuGDA 为 0.4654 m。表 III 可对照分支结构和几何条件的消融。

**契合方向：** 跨月重测与负迁移

**推荐理由：** 需改造为地图刷新负对照。固定同一批重测样本，比较保留旧图、只校正功率和更新相关结构三组，单列相对旧图变差的轨迹比例。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026 年。会议日期 2026-12-10。已接受待刊。会议论文集 2026007612.pdf。议程确认录用，尚未核实 Xplore 出版。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/mlcn-p2-topics-mlcn-interactive#:~:text=DuGDA%3A%20From%20Abstract%20Feature%20Matching%20to%20Geometric%20Manifold%20Alignment%20for%20Multimodal%20Domain%20Adaptation%20in%20Indoor%20Localization
主办方议程。原文见会议论文集 2026007612.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/mlcn-p2-topics-mlcn-interactive

**筛选备注：** 室内定位引入额外重测数据。完整模型同时改变多个因素，单流适配退化本身无法证明两种特征相互污染是唯一原因。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22DuGDA%3A+From+Abstract+Feature+Matching+to+Geometric+Manifold+Alignment+for+Multimodal+Domain+Adaptation+in+Indoor+Localization%22+in%3Areadme&type=repositories

**反馈匹配：** 跨月重测与负迁移

**反馈权重说明：** 需改造为地图刷新负对照。固定同一批重测样本，比较保留旧图、只校正功率和更新相关结构三组，单列相对旧图变差的轨迹比例。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/mlcn-p2-topics-mlcn-interactive#:~:text=DuGDA%3A%20From%20Abstract%20Feature%20Matching%20to%20Geometric%20Manifold%20Alignment%20for%20Multimodal%20Domain%20Adaptation%20in%20Indoor%20Localization)

[来源 2](https://globecom2026.ieee-globecom.org/events/mlcn-p2-topics-mlcn-interactive)

[来源 3](https://github.com/search?q=%22DuGDA%3A+From+Abstract+Feature+Matching+to+Geometric+Manifold+Alignment+for+Multimodal+Domain+Adaptation+in+Indoor+Localization%22+in%3Areadme&type=repositories)
{% endraw %}
