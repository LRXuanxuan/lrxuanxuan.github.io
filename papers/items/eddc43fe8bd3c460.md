---
layout: page
title: "SAFAN: A Spatial-Attentive Channel Extrapolation Network for 2D Fluid Antenna System"
permalink: /papers/items/eddc43fe8bd3c460/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=eddc43fe8bd3c460)

[本篇日报说明](/papers/items/eddc43fe8bd3c460/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-17-c3a1ec02e7a2c4f27f828023/)

**推荐日期：** 2026-12-17 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 2. SAFAN: A Spatial-Attentive Channel Extrapolation Network for 2D Fluid Antenna System

Rui Liu, Lei Xiong, Dan Fei, Zhilong Liu, Bo Ai · IEEE GLOBECOM 2026 主会 · 2026-12-09 · 仅凭当前稀疏空间采样能恢复多少？

SAFAN 用选择矩阵从二维孔径抽取加噪复端口值，再以 U 形编解码器、密集注意力和物理特征融合恢复整片孔径。每种掩码内同一端口最多测一次。

作者在仿真配置扫描中观察到端口间距过大或过小都可能降低精度。增加端口数的边际收益趋缓，基准比较中报告的余弦相似度超过 0.99。

**适用条件。** 端口总数、物理孔径和实际测量次数是三个变量。相似度对整体增益偏差不敏感，不能单独证明复幅度恢复准确。

**迁移对照。** 空间基线需重训。和第 1 篇配对时固定孔径、测点和噪声，分别计未测复数 NMSE 与最优端口选择损失，量化当前观测本身可解释多少。

**发表核验。** 已接受待刊。会议论文集 2026006796.pdf。[主办方议程](https://globecom2026.ieee-globecom.org/events/wc-11-movable-antenna-systems#:~:text=SAFAN%3A%20A%20Spatial-Attentive%20Channel%20Extrapolation%20Network%20for%202D%20Fluid%20Antenna%20System)。

**代码。** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22SAFAN%3A+A+Spatial-Attentive+Channel+Extrapolation+Network+for+2D+Fluid+Antenna+System%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-17

**标题：** SAFAN: A Spatial-Attentive Channel Extrapolation Network for 2D Fluid Antenna System

**内容：** Rui Liu, Lei Xiong, Dan Fei, Zhilong Liu, Bo Ai。SAFAN 用选择矩阵从二维孔径抽取加噪复端口值，再以 U 形编解码器、密集注意力和物理特征融合恢复整片孔径。每种掩码内同一端口最多测一次。 作者在仿真配置扫描中观察到端口间距过大或过小都可能降低精度。增加端口数的边际收益趋缓，基准比较中报告的余弦相似度超过 0.99。

**契合方向：** 仅凭当前稀疏空间采样能恢复多少？

**推荐理由：** 空间基线需重训。和第 1 篇配对时固定孔径、测点和噪声，分别计未测复数 NMSE 与最优端口选择损失，量化当前观测本身可解释多少。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026-12-09。已接受待刊。会议论文集 2026006796.pdf，会议议程确认录用，未核实 Xplore 正式出版。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/wc-11-movable-antenna-systems#:~:text=SAFAN%3A%20A%20Spatial-Attentive%20Channel%20Extrapolation%20Network%20for%202D%20Fluid%20Antenna%20System
会议议程定位。原文见会议论文集 2026006796.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/wc-11-movable-antenna-systems

**筛选备注：** 端口总数、物理孔径和实际测量次数是三个变量。相似度对整体增益偏差不敏感，不能单独证明复幅度恢复准确。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22SAFAN%3A+A+Spatial-Attentive+Channel+Extrapolation+Network+for+2D+Fluid+Antenna+System%22+in%3Areadme&type=repositories

**反馈匹配：** 仅凭当前稀疏空间采样能恢复多少？

**反馈权重说明：** 空间基线需重训。和第 1 篇配对时固定孔径、测点和噪声，分别计未测复数 NMSE 与最优端口选择损失，量化当前观测本身可解释多少。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/wc-11-movable-antenna-systems#:~:text=SAFAN%3A%20A%20Spatial-Attentive%20Channel%20Extrapolation%20Network%20for%202D%20Fluid%20Antenna%20System)

[来源 2](https://globecom2026.ieee-globecom.org/events/wc-11-movable-antenna-systems)

[来源 3](https://github.com/search?q=%22SAFAN%3A+A+Spatial-Attentive+Channel+Extrapolation+Network+for+2D+Fluid+Antenna+System%22+in%3Areadme&type=repositories)
{% endraw %}
