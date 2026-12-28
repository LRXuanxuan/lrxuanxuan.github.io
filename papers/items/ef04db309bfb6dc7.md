---
layout: page
title: "Achievable Rates and Training Overheads for a Measured LOS Massive MIMO Channel"
permalink: /papers/items/ef04db309bfb6dc7/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=ef04db309bfb6dc7)

[本篇日报说明](/papers/items/ef04db309bfb6dc7/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-29-7545f0adeb2157d00f932065/)

**推荐日期：** 2026-12-29 · **发表状态：** 正式发表

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 3. Achievable Rates and Training Overheads for a Measured LOS Massive MIMO Channel

Paul Harris, Wael Boukley Hasan, Liang Liu, Steffen Malkowsky, Mark Beach, Simon Armour, Fredrik Tufvesson, Ove Edfors。IEEE Wireless Communications Letters 7, 594–597，2018 年。所读版本 2018-02-22。阵列规模与信道更新周期

大阵列提高空间复用率后，多久要重估一次信道？Harris 等用 100 天线、8 终端的视距外场测量，从不同阵列子集的旧信道构造上行检测器，计算随后信道上的可达和速率。

图 4 的 4×25 阵列把重探间隔由 5 ms 拉长到 20 ms，迫零检测可达和速率损失约 25%。图 5 的类 LTE 算例则估算 90 m/s 时训练开销可低至约 2%。

**适用条件** 实测车速上限为 29 km/h，高速开销来自相干时间外推。这里复用旧检测矩阵，未训练未来信道预测器。

**迁移对照** 可直接复现旧信道保持基线的计算逻辑。区别于只看预测误差，把保持法、线性预测和学习预测送入同一迫零接收机，用相同 5–20 ms 时距、归一化和用户集合报告速率及扣除训练开销后的吞吐。

**发表核验** 正式发表。预印本 arXiv 1711.03477v2。DOI 10.1109/LWC.2018.2799863。[arXiv 版本记录](https://arxiv.org/abs/1711.03477)。[出版 DOI](https://doi.org/10.1109/LWC.2018.2799863) · [发表依据](https://research-information.bris.ac.uk/en/publications/achievable-rates-and-training-overheads-for-a-measured-los-massiv/)。[所读版本 PDF](https://arxiv.org/pdf/1711.03477v2)。

**代码** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。[精确题名检索](https://github.com/search?q=%22Achievable+Rates+and+Training+Overheads+for+a+Measured+LOS+Massive+MIMO+Channel%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-29

**标题：** Achievable Rates and Training Overheads for a Measured LOS Massive MIMO Channel

**内容：** Paul Harris, Wael Boukley Hasan, Liang Liu, Steffen Malkowsky, Mark Beach, Simon Armour, Fredrik Tufvesson, Ove Edfors。大阵列提高空间复用率后，多久要重估一次信道？Harris 等用 100 天线、8 终端的视距外场测量，从不同阵列子集的旧信道构造上行检测器，计算随后信道上的可达和速率。 图 4 的 4×25 阵列把重探间隔由 5 ms 拉长到 20 ms，迫零检测可达和速率损失约 25%。图 5 的类 LTE 算例则估算 90 m/s 时训练开销可低至约 2%。

**契合方向：** 阵列规模与信道更新周期

**推荐理由：** 可直接复现旧信道保持基线的计算逻辑。区别于只看预测误差，把保持法、线性预测和学习预测送入同一迫零接收机，用相同 5–20 ms 时距、归一化和用户集合报告速率及扣除训练开销后的吞吐。

**顶刊顶会/机构依据：** IEEE Wireless Communications Letters 7, 594–597，2018 年。所读版本 2018-02-22。正式发表。预印本 arXiv 1711.03477v2。DOI 10.1109/LWC.2018.2799863。发表依据 https://research-information.bris.ac.uk/en/publications/achievable-rates-and-training-overheads-for-a-measured-los-massiv/

**发表年份：** 2018

**论文下载链接：** https://arxiv.org/pdf/1711.03477v2

**检索来源：** https://arxiv.org/abs/1711.03477

**筛选备注：** 实测车速上限为 29 km/h，高速开销来自相干时间外推。这里复用旧检测矩阵，未训练未来信道预测器。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。https://github.com/search?q=%22Achievable+Rates+and+Training+Overheads+for+a+Measured+LOS+Massive+MIMO+Channel%22+in%3Areadme&type=repositories

**反馈匹配：** 阵列规模与信道更新周期

**反馈权重说明：** 可直接复现旧信道保持基线的计算逻辑。区别于只看预测误差，把保持法、线性预测和学习预测送入同一迫零接收机，用相同 5–20 ms 时距、归一化和用户集合报告速率及扣除训练开销后的吞吐。

## 原文与代码入口

[来源 1](https://research-information.bris.ac.uk/en/publications/achievable-rates-and-training-overheads-for-a-measured-los-massiv/)

[来源 2](https://arxiv.org/pdf/1711.03477v2)

[来源 3](https://arxiv.org/abs/1711.03477)

[来源 4](https://github.com/search?q=%22Achievable+Rates+and+Training+Overheads+for+a+Measured+LOS+Massive+MIMO+Channel%22+in%3Areadme&type=repositories)

[来源 5](https://doi.org/10.1109/LWC.2018.2799863)
{% endraw %}
