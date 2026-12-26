---
layout: page
title: "CSI-4CAST: A Hybrid Deep Learning Model for CSI Prediction with Comprehensive Robustness and Generalization Testing"
permalink: /papers/items/33c8d5ec835bdeed/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=33c8d5ec835bdeed)

[本篇日报说明](/papers/items/33c8d5ec835bdeed/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-27-73b9a308c9b55533455850fb/)

**推荐日期：** 2026-12-27 · **发表状态：** 正式发表

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 2. CSI-4CAST: A Hybrid Deep Learning Model for CSI Prediction with Comprehensive Robustness and Generalization Testing

Sikai Cheng, Reza Zandehshahvar, Haoruo Zhao, Daniel A. Garcia-Ulloa, Alejandro Villena-Rodriguez, Carles Navarro Manchón, Pascal Van Hentenryck。IEEE Transactions on Machine Learning in Communications and Networking 4, 882–912，2026 年。所读版本 2026-03-23。多步预测与噪声泛化

历史观测失真后模型排名是否稳定？CSI-4CAST 用 16 次含噪上行 CSI 报告预测随后 4 次干净下行 CSI。报告间隔 2.5 ms，按末次报告计为 2.5、5、7.5、10 ms。网络融合残差卷积、校正、通道混洗和 Transformer，分别处理同频和跨频。

第 7–10 页、图 5–6 将常规、噪声扰动和未见配置分开。常规测试按 NMSE 排第一的场景比例为 TDD 81.5%、FDD 44.4%，噪声扰动下变为 53.7%、38.7%。样本为独立生成的定长序列。

**适用条件** 作者给历史 CSI 加噪，不含原始导频到 CSI 的全部前端。报告时距不含额外处理延迟，FDD 还需跨频映射。排名比例不表征平均降幅或真实跨站收益。

**迁移对照** 可用公开代码复跑评测。相较只扫高斯噪声，固定轨迹和末次导频相位参考，在相同噪声能量下替换为突发噪声，逐时距比较 NMSE 与速率。

**发表核验** 正式发表。预印本 arXiv 2510.12996v2。作者仓库列明期刊，卷页见 IEEE 登记。DOI 10.1109/TMLCN.2026.3694830。[arXiv 版本记录](https://arxiv.org/abs/2510.12996)。[期刊 DOI](https://doi.org/10.1109/TMLCN.2026.3694830) · [发表依据](https://github.com/AI4OPT/CSI-4CAST)。[所读版本 PDF](https://arxiv.org/pdf/2510.12996v2)。

**代码** 完整开源实现。作者仓库含数据生成、双工模型、训练、Wiener 基线及测试入口，Apache 2.0，静态核验，未运行。[源码仓库](https://github.com/AI4OPT/CSI-4CAST)。[精确题名检索](https://github.com/search?q=%22CSI-4CAST%3A+A+Hybrid+Deep+Learning+Model+for+CSI+Prediction+with+Comprehensive+Robustness+and+Generalization+Testing%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-27

**标题：** CSI-4CAST: A Hybrid Deep Learning Model for CSI Prediction with Comprehensive Robustness and Generalization Testing

**内容：** Sikai Cheng, Reza Zandehshahvar, Haoruo Zhao, Daniel A. Garcia-Ulloa, Alejandro Villena-Rodriguez, Carles Navarro Manchón, Pascal Van Hentenryck。历史观测失真后模型排名是否稳定？CSI-4CAST 用 16 次含噪上行 CSI 报告预测随后 4 次干净下行 CSI。报告间隔 2.5 ms，按末次报告计为 2.5、5、7.5、10 ms。网络融合残差卷积、校正、通道混洗和 Transformer，分别处理同频和跨频。 第 7–10 页、图 5–6 将常规、噪声扰动和未见配置分开。常规测试按 NMSE 排第一的场景比例为 TDD 81.5%、FDD 44.4%，噪声扰动下变为 53.7%、38.7%。样本为独立生成的定长序列。

**契合方向：** 多步预测与噪声泛化

**推荐理由：** 可用公开代码复跑评测。相较只扫高斯噪声，固定轨迹和末次导频相位参考，在相同噪声能量下替换为突发噪声，逐时距比较 NMSE 与速率。

**顶刊顶会/机构依据：** IEEE Transactions on Machine Learning in Communications and Networking 4, 882–912，2026 年。所读版本 2026-03-23。正式发表。预印本 arXiv 2510.12996v2。作者仓库列明期刊，卷页见 IEEE 登记。DOI 10.1109/TMLCN.2026.3694830。发表依据 https://github.com/AI4OPT/CSI-4CAST

**发表年份：** 2026

**论文下载链接：** https://arxiv.org/pdf/2510.12996v2

**检索来源：** https://arxiv.org/abs/2510.12996

**筛选备注：** 作者给历史 CSI 加噪，不含原始导频到 CSI 的全部前端。报告时距不含额外处理延迟，FDD 还需跨频映射。排名比例不表征平均降幅或真实跨站收益。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** https://github.com/AI4OPT/CSI-4CAST

**代码/数据状态：** 完整开源实现。作者仓库含数据生成、双工模型、训练、Wiener 基线及测试入口，Apache 2.0，静态核验，未运行。https://github.com/AI4OPT/CSI-4CAST

**反馈匹配：** 多步预测与噪声泛化

**反馈权重说明：** 可用公开代码复跑评测。相较只扫高斯噪声，固定轨迹和末次导频相位参考，在相同噪声能量下替换为突发噪声，逐时距比较 NMSE 与速率。

## 原文与代码入口

[来源 1](https://github.com/AI4OPT/CSI-4CAST)

[来源 2](https://arxiv.org/pdf/2510.12996v2)

[来源 3](https://arxiv.org/abs/2510.12996)

[来源 4](https://doi.org/10.1109/TMLCN.2026.3694830)

[来源 5](https://github.com/search?q=%22CSI-4CAST%3A+A+Hybrid+Deep+Learning+Model+for+CSI+Prediction+with+Comprehensive+Robustness+and+Generalization+Testing%22+in%3Areadme&type=repositories)
{% endraw %}
