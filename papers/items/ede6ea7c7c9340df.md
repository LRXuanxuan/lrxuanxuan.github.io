---
layout: page
title: "BeamSync: Over-The-Air Synchronization for Distributed Massive MIMO Systems"
permalink: /papers/items/ede6ea7c7c9340df/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=ede6ea7c7c9340df)

[本篇日报说明](/papers/items/ede6ea7c7c9340df/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-31-63e57ecbb1f8f1adad7a3094/)

**推荐日期：** 2026-12-31 · **发表状态：** 正式发表

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 8. BeamSync: Over-The-Air Synchronization for Distributed Massive MIMO Systems

Unnikrishnan Kunnath Ganesan, Rimalapudi Sarvendranath, Erik G. Larsson。IEEE Transactions on Wireless Communications 23, 6824–6837，2024 年。所读版本 2023-11-18。BeamSync 与空口相位参考

没有中央原始测量时，两个站点怎样对齐？BeamSync 在各站已完成内部互易校准的前提下，让站点交换同步信号，沿站间信道主方向发射，分别估计相对相位和载频偏移。

图 2、11–12 展示同步协议及本振漂移下的相干增益。校准可以恢复漂移造成的部分损失。作者在同步性能实验中报告每站天线数翻倍约有 3 dB 收益。

**适用条件** 该数值描述同步估计性能。协议占用额外空口资源，需要站间可通信且各站内部共享本振，不能直接算作用户信道预测收益。

**迁移对照** 与只假设相位已知的上界互补。可作观测成本基线，在总训练符号数固定时分配站间同步与用户导频，比较不同校准间隔的残余相位、净速率和推理时可用信息。

**发表核验** 正式发表。预印本 arXiv 2311.11070v1。DOI 10.1109/TWC.2023.3335089。[arXiv 版本记录](https://arxiv.org/abs/2311.11070)。[出版 DOI](https://doi.org/10.1109/TWC.2023.3335089) · [发表依据](https://staff.gitlab-pages.liu.se/publications/erila39/)。[所读版本 PDF](https://arxiv.org/pdf/2311.11070v1)。

**代码** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。[精确题名检索](https://github.com/search?q=%22BeamSync%3A+Over-The-Air+Synchronization+for+Distributed+Massive+MIMO+Systems%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-31

**标题：** BeamSync: Over-The-Air Synchronization for Distributed Massive MIMO Systems

**内容：** Unnikrishnan Kunnath Ganesan, Rimalapudi Sarvendranath, Erik G. Larsson。没有中央原始测量时，两个站点怎样对齐？BeamSync 在各站已完成内部互易校准的前提下，让站点交换同步信号，沿站间信道主方向发射，分别估计相对相位和载频偏移。 图 2、11–12 展示同步协议及本振漂移下的相干增益。校准可以恢复漂移造成的部分损失。作者在同步性能实验中报告每站天线数翻倍约有 3 dB 收益。

**契合方向：** BeamSync 与空口相位参考

**推荐理由：** 与只假设相位已知的上界互补。可作观测成本基线，在总训练符号数固定时分配站间同步与用户导频，比较不同校准间隔的残余相位、净速率和推理时可用信息。

**顶刊顶会/机构依据：** IEEE Transactions on Wireless Communications 23, 6824–6837，2024 年。所读版本 2023-11-18。正式发表。预印本 arXiv 2311.11070v1。DOI 10.1109/TWC.2023.3335089。发表依据 https://staff.gitlab-pages.liu.se/publications/erila39/

**发表年份：** 2024

**论文下载链接：** https://arxiv.org/pdf/2311.11070v1

**检索来源：** https://arxiv.org/abs/2311.11070

**筛选备注：** 该数值描述同步估计性能。协议占用额外空口资源，需要站间可通信且各站内部共享本振，不能直接算作用户信道预测收益。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。https://github.com/search?q=%22BeamSync%3A+Over-The-Air+Synchronization+for+Distributed+Massive+MIMO+Systems%22+in%3Areadme&type=repositories

**反馈匹配：** BeamSync 与空口相位参考

**反馈权重说明：** 与只假设相位已知的上界互补。可作观测成本基线，在总训练符号数固定时分配站间同步与用户导频，比较不同校准间隔的残余相位、净速率和推理时可用信息。

## 原文与代码入口

[来源 1](https://staff.gitlab-pages.liu.se/publications/erila39/)

[来源 2](https://arxiv.org/pdf/2311.11070v1)

[来源 3](https://arxiv.org/abs/2311.11070)

[来源 4](https://github.com/search?q=%22BeamSync%3A+Over-The-Air+Synchronization+for+Distributed+Massive+MIMO+Systems%22+in%3Areadme&type=repositories)

[来源 5](https://doi.org/10.1109/TWC.2023.3335089)
{% endraw %}
