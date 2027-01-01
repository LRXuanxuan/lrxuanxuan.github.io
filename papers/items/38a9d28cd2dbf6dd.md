---
layout: page
title: "Projection inference for high-dimensional covariance matrices with structured shrinkage targets"
permalink: /papers/items/38a9d28cd2dbf6dd/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=38a9d28cd2dbf6dd)

[本篇日报说明](/papers/items/38a9d28cd2dbf6dd/#paper-report) · [阅读全文翻译](/papers/translations/2027-01-02-17f25d6372d37b9c59bc1b7f/)

**推荐日期：** 2027-01-02 · **发表状态：** 正式发表

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 8. Projection inference for high-dimensional covariance matrices with structured shrinkage targets

Fabian Mies, Ansgar Steland。Electronic Journal of Statistics 18(1), 1643–1676，2024 年。所读版本 2022-11-04。协方差变点与刷新触发

用于降低矩阵估计误差的收缩权重，也适合发现统计变化吗？Mies 与 Steland 对有时间依赖的向量序列混合样本协方差、渐消加权和 Toeplitz 估计，沿给定方向构造累积和变点统计量，用分块自助法校准。

作者稿表 1 的模型 B 在 n=500、d=4 时，纯样本、固定混合、数据驱动权重的检验功效分别为 0.277、0.438、0.302，经验第一类错误率均为 0.08。固定混合的权重为 (0.3, 0.3, 0.4)。

**适用条件** 这是一次样本区间内的变点检验。第 6 节指出，文中的高斯近似没有覆盖该数据驱动权重。未测方向单独漂移时，已测投影可能没有变化。

**迁移对照** 适合改造成地图刷新触发器。在验证路线上锁定投影和同一误报水平，用判决时刻之前的连续导频窗比较检出延迟。另用配对帧检验刷新是否确实降低未测方向误差。

**发表核验** 正式发表。所读作者稿 arXiv 2211.02368v1。DOI 10.1214/24-ejs2225。[arXiv 版本记录](https://arxiv.org/abs/2211.02368)。[出版 DOI](https://doi.org/10.1214/24-ejs2225)、[发表依据](https://publications.rwth-aachen.de/record/999917)。[所读版本 PDF](https://arxiv.org/pdf/2211.02368v1)。

**代码** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。[精确题名检索](https://github.com/search?q=%22Projection+inference+for+high-dimensional+covariance+matrices+with+structured+shrinkage+targets%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2027-01-02

**标题：** Projection inference for high-dimensional covariance matrices with structured shrinkage targets

**内容：** Fabian Mies, Ansgar Steland。用于降低矩阵估计误差的收缩权重，也适合发现统计变化吗？Mies 与 Steland 对有时间依赖的向量序列混合样本协方差、渐消加权和 Toeplitz 估计，沿给定方向构造累积和变点统计量，用分块自助法校准。 作者稿表 1 的模型 B 在 n=500、d=4 时，纯样本、固定混合、数据驱动权重的检验功效分别为 0.277、0.438、0.302，经验第一类错误率均为 0.08。固定混合的权重为 (0.3, 0.3, 0.4)。

**契合方向：** 协方差变点与刷新触发

**推荐理由：** 适合改造成地图刷新触发器。在验证路线上锁定投影和同一误报水平，用判决时刻之前的连续导频窗比较检出延迟。另用配对帧检验刷新是否确实降低未测方向误差。

**顶刊顶会/机构依据：** Electronic Journal of Statistics 18(1), 1643–1676，2024 年。所读版本 2022-11-04。正式发表。所读作者稿 arXiv 2211.02368v1。DOI 10.1214/24-ejs2225。发表依据 https://publications.rwth-aachen.de/record/999917

**发表年份：** 2024

**论文下载链接：** https://arxiv.org/pdf/2211.02368v1

**检索来源：** https://arxiv.org/abs/2211.02368

**筛选备注：** 这是一次样本区间内的变点检验。第 6 节指出，文中的高斯近似没有覆盖该数据驱动权重。未测方向单独漂移时，已测投影可能没有变化。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。https://github.com/search?q=%22Projection+inference+for+high-dimensional+covariance+matrices+with+structured+shrinkage+targets%22+in%3Areadme&type=repositories

**反馈匹配：** 协方差变点与刷新触发

**反馈权重说明：** 适合改造成地图刷新触发器。在验证路线上锁定投影和同一误报水平，用判决时刻之前的连续导频窗比较检出延迟。另用配对帧检验刷新是否确实降低未测方向误差。

## 原文与代码入口

[来源 1](https://publications.rwth-aachen.de/record/999917)

[来源 2](https://arxiv.org/pdf/2211.02368v1)

[来源 3](https://arxiv.org/abs/2211.02368)

[来源 4](https://github.com/search?q=%22Projection+inference+for+high-dimensional+covariance+matrices+with+structured+shrinkage+targets%22+in%3Areadme&type=repositories)

[来源 5](https://doi.org/10.1214/24-ejs2225)、)
{% endraw %}
