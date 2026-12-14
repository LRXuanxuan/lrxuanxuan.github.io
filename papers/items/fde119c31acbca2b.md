---
layout: page
title: "Reference-Aided Partial-Port CSI Reconstruction for AI/Non-AI Coexistence in X-MIMO Systems"
permalink: /papers/items/fde119c31acbca2b/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=fde119c31acbca2b)

[本篇日报说明](/papers/items/fde119c31acbca2b/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-15-6e274b885cde01ad23e6cd7f/)

**推荐日期：** 2026-12-15 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 1. Reference-Aided Partial-Port CSI Reconstruction for AI/Non-AI Coexistence in X-MIMO Systems

Ameha T. Abebe, Jaewon Lee, Wonjun Kim, Hyoungju Ji, Younsun Kim · IEEE GLOBECOM 2026 主会 · 2026-12-08 · 部分端口重建与参考老化

怎样判断全端口参考是否仍能用于当前帧？终端偶尔测全端口协方差，预先算好线性重建矩阵，平时仅从含噪的部分端口 CSI-RS 估计全端口 CSI。式 (18) 用当前与参考的已测端口协方差之差的 Frobenius 范数平方除以参考块能量。

仿真从 128 端口中测 32 个，将节约的资源用于数据。高 SNR 下归一化频谱效率比全测和只用子集传输分别高约 15% 和 42%。参考变旧或 SNR 低时，子集方案可有竞争力。

**适用条件。** 节省导频带来的速率收益与估计精度须分开。式 (18) 仅比较已测块，单凭它不能识别已测与未测端口间的相位翻转。

**迁移对照。** 可复现为线性基线。沿用同一稀疏观测，对照已测协方差偏差与独立探测束误差，检验二者能否预告未测方向的负增益。

**发表核验。** 已接受待刊。会议论文集 2026008587v2.pdf。[主办方议程](https://globecom2026.ieee-globecom.org/events/wc-4-channel-estimation-and-csi-acquisition-advanced-wireless-systems#:~:text=Reference-Aided%20Partial-Port%20CSI%20Reconstruction%20for%20AI%2FNon-AI%20Coexistence%20in%20X-MIMO%20Systems)。

**代码。** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22Reference-Aided+Partial-Port+CSI+Reconstruction+for+AI%2FNon-AI+Coexistence+in+X-MIMO+Systems%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-15

**标题：** Reference-Aided Partial-Port CSI Reconstruction for AI/Non-AI Coexistence in X-MIMO Systems

**内容：** Ameha T. Abebe, Jaewon Lee, Wonjun Kim, Hyoungju Ji, Younsun Kim。怎样判断全端口参考是否仍能用于当前帧？终端偶尔测全端口协方差，预先算好线性重建矩阵，平时仅从含噪的部分端口 CSI-RS 估计全端口 CSI。式 (18) 用当前与参考的已测端口协方差之差的 Frobenius 范数平方除以参考块能量。 仿真从 128 端口中测 32 个，将节约的资源用于数据。高 SNR 下归一化频谱效率比全测和只用子集传输分别高约 15% 和 42%。参考变旧或 SNR 低时，子集方案可有竞争力。

**契合方向：** 部分端口重建与参考老化

**推荐理由：** 可复现为线性基线。沿用同一稀疏观测，对照已测协方差偏差与独立探测束误差，检验二者能否预告未测方向的负增益。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026-12-08。已接受待刊。会议论文集 2026008587v2.pdf，官方议程核对题名与作者。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/wc-4-channel-estimation-and-csi-acquisition-advanced-wireless-systems#:~:text=Reference-Aided%20Partial-Port%20CSI%20Reconstruction%20for%20AI%2FNon-AI%20Coexistence%20in%20X-MIMO%20Systems
会议议程定位。原文见会议论文集 2026008587v2.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/wc-4-channel-estimation-and-csi-acquisition-advanced-wireless-systems

**筛选备注：** 节省导频带来的速率收益与估计精度须分开。式 (18) 仅比较已测块，单凭它不能识别已测与未测端口间的相位翻转。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22Reference-Aided+Partial-Port+CSI+Reconstruction+for+AI%2FNon-AI+Coexistence+in+X-MIMO+Systems%22+in%3Areadme&type=repositories

**反馈匹配：** 部分端口重建与参考老化

**反馈权重说明：** 可复现为线性基线。沿用同一稀疏观测，对照已测协方差偏差与独立探测束误差，检验二者能否预告未测方向的负增益。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/wc-4-channel-estimation-and-csi-acquisition-advanced-wireless-systems#:~:text=Reference-Aided%20Partial-Port%20CSI%20Reconstruction%20for%20AI%2FNon-AI%20Coexistence%20in%20X-MIMO%20Systems)

[来源 2](https://globecom2026.ieee-globecom.org/events/wc-4-channel-estimation-and-csi-acquisition-advanced-wireless-systems)

[来源 3](https://github.com/search?q=%22Reference-Aided+Partial-Port+CSI+Reconstruction+for+AI%2FNon-AI+Coexistence+in+X-MIMO+Systems%22+in%3Areadme&type=repositories)
{% endraw %}
