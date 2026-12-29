---
layout: page
title: "Sequential Channel Estimation in the Presence of Random Phase Noise in NB-IoT Systems"
permalink: /papers/items/f93ea0c2ede85d6a/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=f93ea0c2ede85d6a)

[本篇日报说明](/papers/items/f93ea0c2ede85d6a/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-30-0fcbec0334ae2a75d3f140d4/)

**推荐日期：** 2026-12-30 · **发表状态：** 正式发表

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 3. Sequential Channel Estimation in the Presence of Random Phase Noise in NB-IoT Systems

Fredrik Rusek, Sha Hu。IEEE PIMRC 2017, 1–5，2018 年。所读版本 2017-09-29。跨重复块的相位参考

慢移动下，多次参考符号能否直接相干叠加？作者从窄带物联网重复块的参考符号顺序更新信道估计，利用跨副本相关估计相对相位，并在 MMSE 更新中计入相位不确定性。

图 2 的加性白高斯噪声实验中，信噪比为 −4 dB 时，计入式 (16) 中修正项后比传统顺序估计约好 1 dB。图 3 在 ETU 3 Hz 下约 10 至 20 次重复后趋于稳定。

**适用条件** 比较的是已接收副本的估计误差。信道在重复期间需足够稳定，图 4 还显示初始化相关矩阵会影响结果。仅用参考信号。

**迁移对照** 可改作预测前端。保持历史长度和预测器不变，以最后导频为参考，仅切换跨块相位修正。冻结未来目标的相位坐标，禁止用目标做后验旋转，再看逐时距 NMSE 和 BER。

**发表核验** 正式发表。预印本 arXiv 1706.04350v3。会议于 2017 年举行，隆德大学记录的出版日为 2018-02-14。DOI 10.1109/PIMRC.2017.8292588。[arXiv 版本记录](https://arxiv.org/abs/1706.04350)。[出版 DOI](https://doi.org/10.1109/PIMRC.2017.8292588) · [发表依据](https://portal.research.lu.se/en/publications/sequential-channel-estimation-in-the-presence-of-random-phase-noi/)。[所读版本 PDF](https://arxiv.org/pdf/1706.04350v3)。

**代码** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。[精确题名检索](https://github.com/search?q=%22Sequential+Channel+Estimation+in+the+Presence+of+Random+Phase+Noise+in+NB-IoT+Systems%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-30

**标题：** Sequential Channel Estimation in the Presence of Random Phase Noise in NB-IoT Systems

**内容：** Fredrik Rusek, Sha Hu。慢移动下，多次参考符号能否直接相干叠加？作者从窄带物联网重复块的参考符号顺序更新信道估计，利用跨副本相关估计相对相位，并在 MMSE 更新中计入相位不确定性。 图 2 的加性白高斯噪声实验中，信噪比为 −4 dB 时，计入式 (16) 中修正项后比传统顺序估计约好 1 dB。图 3 在 ETU 3 Hz 下约 10 至 20 次重复后趋于稳定。

**契合方向：** 跨重复块的相位参考

**推荐理由：** 可改作预测前端。保持历史长度和预测器不变，以最后导频为参考，仅切换跨块相位修正。冻结未来目标的相位坐标，禁止用目标做后验旋转，再看逐时距 NMSE 和 BER。

**顶刊顶会/机构依据：** IEEE PIMRC 2017, 1–5，2018 年。所读版本 2017-09-29。正式发表。预印本 arXiv 1706.04350v3。会议于 2017 年举行，隆德大学记录的出版日为 2018-02-14。DOI 10.1109/PIMRC.2017.8292588。发表依据 https://portal.research.lu.se/en/publications/sequential-channel-estimation-in-the-presence-of-random-phase-noi/

**发表年份：** 2018

**论文下载链接：** https://arxiv.org/pdf/1706.04350v3

**检索来源：** https://arxiv.org/abs/1706.04350

**筛选备注：** 比较的是已接收副本的估计误差。信道在重复期间需足够稳定，图 4 还显示初始化相关矩阵会影响结果。仅用参考信号。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。核对原文、来源页和 GitHub 精确题名及编号，未找到对应的作者实现。https://github.com/search?q=%22Sequential+Channel+Estimation+in+the+Presence+of+Random+Phase+Noise+in+NB-IoT+Systems%22+in%3Areadme&type=repositories

**反馈匹配：** 跨重复块的相位参考

**反馈权重说明：** 可改作预测前端。保持历史长度和预测器不变，以最后导频为参考，仅切换跨块相位修正。冻结未来目标的相位坐标，禁止用目标做后验旋转，再看逐时距 NMSE 和 BER。

## 原文与代码入口

[来源 1](https://portal.research.lu.se/en/publications/sequential-channel-estimation-in-the-presence-of-random-phase-noi/)

[来源 2](https://arxiv.org/pdf/1706.04350v3)

[来源 3](https://arxiv.org/abs/1706.04350)

[来源 4](https://github.com/search?q=%22Sequential+Channel+Estimation+in+the+Presence+of+Random+Phase+Noise+in+NB-IoT+Systems%22+in%3Areadme&type=repositories)

[来源 5](https://doi.org/10.1109/PIMRC.2017.8292588)
{% endraw %}
