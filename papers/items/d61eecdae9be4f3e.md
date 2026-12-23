---
layout: page
title: "Message-Space Delay-Domain Denoising for Joint Channel and CFO Estimation in MU-MIMO-OFDM"
permalink: /papers/items/d61eecdae9be4f3e/
math: true
toc: true
---

{% raw %}
[← 返回论文库](/papers/?paper=d61eecdae9be4f3e)

[本篇日报说明](/papers/items/d61eecdae9be4f3e/#paper-report) · [阅读全文翻译](/papers/translations/2026-12-24-98b9d0ef9e5828ac2e4cf2ef/)

**推荐日期：** 2026-12-24 · **发表状态：** 已接受待刊

<span id="paper-translation"></span>

## 本篇全文翻译

本篇已列入全文翻译清单，尚未完成。完成并允许公开后，此入口将直达本篇全文译稿。

<span id="paper-report"></span>

## 本篇推荐与证据

## 5. Message-Space Delay-Domain Denoising for Joint Channel and CFO Estimation in MU-MIMO-OFDM

Takuto Ikebayashi, Shoma Hara, Takumi Takahashi, Kenta Ito, Koji Ishibashi, Hideki Ochiai。IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。频偏破坏导频正交性时，先验应作用在哪一步？

上行多用户 OFDM 中，作者只把导频子载波上的高斯信道消息变到等效时延域，压掉循环前缀外抽头，在前缀内用伯努利–高斯模型与 EM 去噪，再回到频域联合更新信道和载波频偏。

图 3 中频域 FD-GD 的频偏均方根误差在高信噪比区反升，两种时延域方案继续下降。图 4 的 DD-BGD 误码率优于仅做支撑投影的 DD-SD。

**适用条件** 依赖有效时延支撑和稀疏性。图中误码率体现联合接收机表现，无法单独证明地图能改善未测方向。

**迁移对照** 可作同帧基线。与整个信道统一去噪相比，固定频偏估计和支撑投影，只切换支撑内收缩，分开看已测与未测方向误差及 BER。

**发表核验** 已接受待刊。会议论文集 2026006754.pdf。议程确认录用，尚未核实 Xplore 出版。[会议议程](https://globecom2026.ieee-globecom.org/events/spc-p2-topics-spc-interactive#:~:text=Message-Space%20Delay-Domain%20Denoising%20for%20Joint%20Channel%20and%20CFO%20Estimation%20in%20MU-MIMO-OFDM)。

**代码** 未发现公开代码。[精确题名检索](https://github.com/search?q=%22Message-Space+Delay-Domain+Denoising+for+Joint+Channel+and+CFO+Estimation+in+MU-MIMO-OFDM%22+in%3Areadme&type=repositories)。

## 原推荐表字段

**日期：** 2026-12-24

**标题：** Message-Space Delay-Domain Denoising for Joint Channel and CFO Estimation in MU-MIMO-OFDM

**内容：** Takuto Ikebayashi, Shoma Hara, Takumi Takahashi, Kenta Ito, Koji Ishibashi, Hideki Ochiai。上行多用户 OFDM 中，作者只把导频子载波上的高斯信道消息变到等效时延域，压掉循环前缀外抽头，在前缀内用伯努利–高斯模型与 EM 去噪，再回到频域联合更新信道和载波频偏。 图 3 中频域 FD-GD 的频偏均方根误差在高信噪比区反升，两种时延域方案继续下降。图 4 的 DD-BGD 误码率优于仅做支撑投影的 DD-SD。

**契合方向：** 频偏破坏导频正交性时，先验应作用在哪一步？

**推荐理由：** 可作同帧基线。与整个信道统一去噪相比，固定频偏估计和支撑投影，只切换支撑内收缩，分开看已测与未测方向误差及 BER。

**顶刊顶会/机构依据：** IEEE GLOBECOM 2026 主会，2026 年。场次日期 2026-12-10。已接受待刊。会议论文集 2026006754.pdf。议程确认录用，尚未核实 Xplore 出版。会议议程见检索来源。

**发表年份：** 2026

**论文下载链接：** https://globecom2026.ieee-globecom.org/events/spc-p2-topics-spc-interactive#:~:text=Message-Space%20Delay-Domain%20Denoising%20for%20Joint%20Channel%20and%20CFO%20Estimation%20in%20MU-MIMO-OFDM
主办方议程。原文见会议论文集 2026006754.pdf。

**检索来源：** https://globecom2026.ieee-globecom.org/events/spc-p2-topics-spc-interactive

**筛选备注：** 依赖有效时延支撑和稀疏性。图中误码率体现联合接收机表现，无法单独证明地图能改善未测方向。

**是否略读：** ☐

**是否精读：** ☐

**备注：** —

**代码链接：** —

**代码/数据状态：** 未发现公开代码。https://github.com/search?q=%22Message-Space+Delay-Domain+Denoising+for+Joint+Channel+and+CFO+Estimation+in+MU-MIMO-OFDM%22+in%3Areadme&type=repositories

**反馈匹配：** 频偏破坏导频正交性时，先验应作用在哪一步？

**反馈权重说明：** 可作同帧基线。与整个信道统一去噪相比，固定频偏估计和支撑投影，只切换支撑内收缩，分开看已测与未测方向误差及 BER。

## 原文与代码入口

[来源 1](https://globecom2026.ieee-globecom.org/events/spc-p2-topics-spc-interactive#:~:text=Message-Space%20Delay-Domain%20Denoising%20for%20Joint%20Channel%20and%20CFO%20Estimation%20in%20MU-MIMO-OFDM)

[来源 2](https://globecom2026.ieee-globecom.org/events/spc-p2-topics-spc-interactive)

[来源 3](https://github.com/search?q=%22Message-Space+Delay-Domain+Denoising+for+Joint+Channel+and+CFO+Estimation+in+MU-MIMO-OFDM%22+in%3Areadme&type=repositories)
{% endraw %}
