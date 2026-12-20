---
layout: page
title: "Delay-Aware Site-Specific Beam Management for AI-Native RANs"
permalink: /papers/items/4d6dc36dbdde2e7b/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=4d6dc36dbdde2e7b)

[本篇日报说明](/papers/items/4d6dc36dbdde2e7b/#paper-report) · [全文翻译（进行中）](/papers/items/4d6dc36dbdde2e7b/#paper-translation)

**推荐日期：** 2026-12-21 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇全文翻译正在补齐或核验，尚未计为完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 1. Delay-Aware Site-Specific Beam Management for AI-Native RANs

Yifei Li, Zhaolin Wang, Yuanwei Liu。IEEE GLOBECOM 2026 Workshop，2026 年。会议日期 2026-12-07。波束生效时延与有效速率

探测结束后，哪个波束在真正启用时最合适？DFT-MLP 与 DFT-Transformer 将探测功率和当前用户位置拼接，以启用块的最优码字为训练标签。推理只用当前信息，速率核算扣除探测停发时间，并按推理时延推迟切换。

表 II 的 5 ms 相干块实验中，O1B 的 DFT-Transformer、DFT-MLP 和 Few-step CFM 平均有效速率分别为 350.4、346.1、168.9 Mbps。前两者的中断率分别为 1.91% 和 0.31%，平均速率排序与可靠性排序不同。

**适用条件** 式中探测量为波束投影模平方。时延来自 A100 单样本推理，场景来自 DeepMIMO。不同探测和推理代价共同影响排名，不能据此判定生成模型的复信道误差。

**迁移对照** 可直接借用计时方法。把以末次导频为原点的预测曲线标上可用截止时间，先在相同时距比较复 NMSE，再检查低步数推断节省的时间能否换来净速率。

**发表核验** 已接受待刊。会议论文集 2026009017.pdf。议程确认录用，尚未核实 Xplore 出版。[会议议程](https://globecom2026.ieee-globecom.org/events/ws-35-edge-intelligence-meets-ai-native-ran-theory-algorithm-and-implementation-0#:~:text=Delay-Aware%20Site-Specific%20Beam%20Management%20for%20AI-Native%20RANs)。

**代码** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22Delay-Aware+Site-Specific+Beam+Management+for+AI-Native+RANs%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-21

**标题：** Delay-Aware Site-Specific Beam Management for AI-Native RANs

**内容：** Yifei Li, Zhaolin Wang, Yuanwei Liu。探测结束后，哪个波束在真正启用时最合适？DFT-MLP 与 DFT-Transformer 将探测功率和当前用户位置拼接，以启用块的最优码字为训练标签。推理只用当前信息，速率核算扣除探测停发时间，并按推理时延推迟切换。 表 II 的 5 ms 相干块实验中，O1B 的 DFT-Transformer、DFT-MLP 和 Few-step CFM 平均有效速率分别为 350.4、346.1、168.9 Mbps。前两者的中断率分别为 1.91% 和 0.31%，平均速率排序与可靠性排序不同。

**契合方向：** 波束生效时延与有效速率

**推荐理由：** 可直接借用计时方法。把以末次导频为原点的预测曲线标上可用截止时间，先在相同时距比较复 NMSE，再检查低步数推断节省的时间能否换来净速率。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 Workshop，2026 年。会议日期 2026-12-07。已接受待刊。会议论文集 2026009017.pdf。议程确认录用，尚未核实 Xplore 出版。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/ws-35-edge-intelligence-meets-ai-native-ran-theory-algorithm-and-implementation-0#:~:text=Delay-Aware%20Site-Specific%20Beam%20Management%20for%20AI-Native%20RANs
主办方议程。原文见会议论文集 2026009017.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/ws-35-edge-intelligence-meets-ai-native-ran-theory-algorithm-and-implementation-0

**筛选备注：** 式中探测量为波束投影模平方。时延来自 A100 单样本推理，场景来自 DeepMIMO。不同探测和推理代价共同影响排名，不能据此判定生成模型的复信道误差。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22Delay-Aware+Site-Specific+Beam+Management+for+AI-Native+RANs%22+in%3Areadme&type=repositories

**反馈匹配：** 波束生效时延与有效速率

**反馈权重说明：** 可直接借用计时方法。把以末次导频为原点的预测曲线标上可用截止时间，先在相同时距比较复 NMSE，再检查低步数推断节省的时间能否换来净速率。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/ws-35-edge-intelligence-meets-ai-native-ran-theory-algorithm-and-implementation-0#:~:text=Delay-Aware%20Site-Specific%20Beam%20Management%20for%20AI-Native%20RANs)

[来源 2](https://globecom2026.ieee-globecom.org/events/ws-35-edge-intelligence-meets-ai-native-ran-theory-algorithm-and-implementation-0)

[来源 3](https://github.com/search?q=%22Delay-Aware+Site-Specific+Beam+Management+for+AI-Native+RANs%22+in%3Areadme&type=repositories)
{% endraw %}
