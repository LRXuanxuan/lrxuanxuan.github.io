---
layout: page
title: "Map2APS: A Physically Grounded Benchmark for Direct Angle Power Spectrum Prediction from Urban Geometry"
permalink: /papers/items/bbe0d0a427ee1ef7/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=bbe0d0a427ee1ef7)

[本篇日报说明](/papers/items/bbe0d0a427ee1ef7/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-25-71c91cdbd936abca6416ff70/)

**推荐日期：** 2026-12-25 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 7. Map2APS: A Physically Grounded Benchmark for Direct Angle Power Spectrum Prediction from Urban Geometry

Junxi Huang, Xiucheng Wang, Nan Cheng, Kailong Wang, Ruijin Sun, Zhisheng Yin。IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。跨地图角功率谱预测准确，是否就能选对最强波束？

Map2APS 以城市场景几何和收发位置预测角功率谱。MS-AReg 联合多尺度特征与正则化，使用射线追踪路径生成标签。51 张地图中 46 张训练，5 张留出。

表 I–II 覆盖 249,993 个留出样本。MS-AReg 的谱余弦相似度为 0.948，峰位误差为 1.20°。4° 容差下，它的多峰召回率为 0.951，高于 RadioUNet 的 0.893，但单峰命中率 0.541 低于后者的 0.558。

**适用条件** 功率谱不含瞬时复相位。公开训练代码按验证误差保存最佳权重，默认验证和评估均取地图 46–50。原文选用哪个检查点尚未确认。

**迁移对照** 可改造公开基准。与仅比较地图像素误差不同，单独留验证地图选权重，再把角谱变成空间协方差，固定当前导频比较未测方向误差、首选波束和候选覆盖率。

**发表核验** 已接受待刊。会议论文集 2026007367.pdf。议程确认录用，尚未核实 Xplore 出版。预印本 arXiv 2605.14989。[会议议程](https://globecom2026.ieee-globecom.org/events/sac-bd-5-distributed-learning-and-network-intelligence#:~:text=Map2APS%3A%20A%20Physically%20Grounded%20Benchmark%20for%20Direct%20Angle%20Power%20Spectrum%20Prediction%20from%20Urban%20Geometry)。[相关预印本 PDF](https://arxiv.org/pdf/2605.14989)。

**代码** 完整开源实现。论文指向的仓库含数据预处理、七种模型训练和评估，数据另链，未下载。默认验证图与最终评估图相同。未见明确开源许可证，未运行。[源码仓库](https://github.com/UNIC-Lab/aps-data)。[精确题名检索](https://github.com/search?q=%22Map2APS%3A+A+Physically+Grounded+Benchmark+for+Direct+Angle+Power+Spectrum+Prediction+from+Urban+Geometry%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-25

**标题：** Map2APS: A Physically Grounded Benchmark for Direct Angle Power Spectrum Prediction from Urban Geometry

**内容：** Junxi Huang, Xiucheng Wang, Nan Cheng, Kailong Wang, Ruijin Sun, Zhisheng Yin。Map2APS 以城市场景几何和收发位置预测角功率谱。MS-AReg 联合多尺度特征与正则化，使用射线追踪路径生成标签。51 张地图中 46 张训练，5 张留出。 表 I–II 覆盖 249,993 个留出样本。MS-AReg 的谱余弦相似度为 0.948，峰位误差为 1.20°。4° 容差下，它的多峰召回率为 0.951，高于 RadioUNet 的 0.893，但单峰命中率 0.541 低于后者的 0.558。

**契合方向：** 跨地图角功率谱预测准确，是否就能选对最强波束？

**推荐理由：** 可改造公开基准。与仅比较地图像素误差不同，单独留验证地图选权重，再把角谱变成空间协方差，固定当前导频比较未测方向误差、首选波束和候选覆盖率。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。已接受待刊。会议论文集 2026007367.pdf。议程确认录用，尚未核实 Xplore 出版。预印本 arXiv 2605.14989。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://arxiv.org/pdf/2605.14989

**检索来源：** https://globecom2026.ieee-globecom.org/events/sac-bd-5-distributed-learning-and-network-intelligence

**筛选备注：** 功率谱不含瞬时复相位。公开训练代码按验证误差保存最佳权重，默认验证和评估均取地图 46–50。原文选用哪个检查点尚未确认。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** https://github.com/UNIC-Lab/aps-data

**代码/数据状态：** 完整开源实现。论文指向的仓库含数据预处理、七种模型训练和评估，数据另链，未下载。默认验证图与最终评估图相同。未见明确开源许可证，未运行。https://github.com/UNIC-Lab/aps-data

**反馈匹配：** 跨地图角功率谱预测准确，是否就能选对最强波束？

**反馈权重说明：** 可改造公开基准。与仅比较地图像素误差不同，单独留验证地图选权重，再把角谱变成空间协方差，固定当前导频比较未测方向误差、首选波束和候选覆盖率。

## 原文与代码入口

[来源 1](https://arxiv.org/pdf/2605.14989)

[来源 2](https://globecom2026.ieee-globecom.org/events/sac-bd-5-distributed-learning-and-network-intelligence)

[来源 3](https://github.com/UNIC-Lab/aps-data)

[来源 4](https://globecom2026.ieee-globecom.org/events/sac-bd-5-distributed-learning-and-network-intelligence#:~:text=Map2APS%3A%20A%20Physically%20Grounded%20Benchmark%20for%20Direct%20Angle%20Power%20Spectrum%20Prediction%20from%20Urban%20Geometry)

[来源 5](https://github.com/search?q=%22Map2APS%3A+A+Physically+Grounded+Benchmark+for+Direct+Angle+Power+Spectrum+Prediction+from+Urban+Geometry%22+in%3Areadme&type=repositories)
{% endraw %}
