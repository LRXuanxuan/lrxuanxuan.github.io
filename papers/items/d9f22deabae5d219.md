---
layout: page
title: "Non-Circular KF-Based RIS Channel Estimation and Localization with Performance Bound Analysis"
permalink: /papers/items/d9f22deabae5d219/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=d9f22deabae5d219)

[本篇日报说明](/papers/items/d9f22deabae5d219/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-26-0e0b37ee7d8cd82a6e9fa643/)

**推荐日期：** 2026-12-26 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 6. Non-Circular KF-Based RIS Channel Estimation and Localization with Performance Bound Analysis

Zhuoxuan Ju, Miloš Doroslovački。IEEE GLOBECOM 2026 主会 RISSE-P，2026 年。场次日期 2026-12-10。非圆复过程与位置相关统计

移动引起的过程噪声能否用圆对称模型描述？在直达链路受阻、基站到反射面信道已知时，作者把用户至反射面的复信道改写为实状态，从上行观测递推 NCNKF，再用离散空间傅里叶变换插值定位。

图 2 中位置相关 NCNKF 的信道均方误差接近文中 MMSE 参考。图 4 中插值定位优于仅作网格搜索的 DSFT。仿真步长为 50 μs。

**适用条件** 固定且已知的反射面至基站链路降低了问题难度。位置变化模型与非圆噪声处理同时参与，曲线无法单独证明伪协方差带来的增益。

**迁移对照** 可改造成同帧统计基线。相较只用普通复协方差的局部线性估计，在同一组邻居、均值与公共相位下，只切换伪协方差块，分别测已测和未测方向误差。

**发表核验** 已接受待刊。会议论文集 2026006797.pdf。议程确认录用，尚未核实 Xplore 出版。[会议议程](https://globecom2026.ieee-globecom.org/events/risse-p-topics-risse-interactive#:~:text=Non-Circular%20KF-Based%20RIS%20Channel%20Estimation%20and%20Localization%20with%20Performance%20Bound%20Analysis)。

**代码** 未发现公开代码。原文与来源页未给实现链接。GitHub 精确题名未命中作者实现。[精确题名检索](https://github.com/search?q=%22Non-Circular+KF-Based+RIS+Channel+Estimation+and+Localization+with+Performance+Bound+Analysis%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-26

**标题：** Non-Circular KF-Based RIS Channel Estimation and Localization with Performance Bound Analysis

**内容：** Zhuoxuan Ju, Miloš Doroslovački。移动引起的过程噪声能否用圆对称模型描述？在直达链路受阻、基站到反射面信道已知时，作者把用户至反射面的复信道改写为实状态，从上行观测递推 NCNKF，再用离散空间傅里叶变换插值定位。 图 2 中位置相关 NCNKF 的信道均方误差接近文中 MMSE 参考。图 4 中插值定位优于仅作网格搜索的 DSFT。仿真步长为 50 μs。

**契合方向：** 非圆复过程与位置相关统计

**推荐理由：** 可改造成同帧统计基线。相较只用普通复协方差的局部线性估计，在同一组邻居、均值与公共相位下，只切换伪协方差块，分别测已测和未测方向误差。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会 RISSE-P，2026 年。场次日期 2026-12-10。已接受待刊。会议论文集 2026006797.pdf。议程确认录用，尚未核实 Xplore 出版。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/risse-p-topics-risse-interactive#:~:text=Non-Circular%20KF-Based%20RIS%20Channel%20Estimation%20and%20Localization%20with%20Performance%20Bound%20Analysis
主办方议程。原文见会议论文集 2026006797.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/risse-p-topics-risse-interactive

**筛选备注：** 固定且已知的反射面至基站链路降低了问题难度。位置变化模型与非圆噪声处理同时参与，曲线无法单独证明伪协方差带来的增益。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。原文与来源页未给实现链接。GitHub 精确题名未命中作者实现。https://github.com/search?q=%22Non-Circular+KF-Based+RIS+Channel+Estimation+and+Localization+with+Performance+Bound+Analysis%22+in%3Areadme&type=repositories

**反馈匹配：** 非圆复过程与位置相关统计

**反馈权重说明：** 可改造成同帧统计基线。相较只用普通复协方差的局部线性估计，在同一组邻居、均值与公共相位下，只切换伪协方差块，分别测已测和未测方向误差。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/risse-p-topics-risse-interactive#:~:text=Non-Circular%20KF-Based%20RIS%20Channel%20Estimation%20and%20Localization%20with%20Performance%20Bound%20Analysis)

[来源 2](https://globecom2026.ieee-globecom.org/events/risse-p-topics-risse-interactive)

[来源 3](https://github.com/search?q=%22Non-Circular+KF-Based+RIS+Channel+Estimation+and+Localization+with+Performance+Bound+Analysis%22+in%3Areadme&type=repositories)
{% endraw %}
