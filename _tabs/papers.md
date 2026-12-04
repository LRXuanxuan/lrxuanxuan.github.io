---

layout: page

title: 论文库

icon: fas fa-book-open

order: 1

permalink: /papers/

toc: false

---



<!-- Stable library shell: add translations via assets/papers/external-translations.json, never prepend batches here. -->

<link rel="stylesheet" href="{{ '/assets/papers/library.css' | relative_url }}">
<link rel="stylesheet" href="{{ '/assets/css/paper-marks.css' | relative_url }}">
<script src="{{ '/assets/js/paper-marks.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/paper-marks-sync.js' | relative_url }}" defer></script>

<div id="paper-library" data-source="{{ '/assets/papers/library.json' | relative_url }}">

  <div class="pl-intro"><span class="pl-eyebrow">DAILY RESEARCH READING</span><h2>每天一点，积累一条研究线索。</h2><p>无线通信、信号处理与生成模型。点击论文标题查看本篇推荐、证据、原文与代码，直接进入对应日报条目及译文。</p></div>

  <section id="pl-pinned" aria-label="置顶：GLOBECOM 2026 已录用论文" style="border:1px solid rgba(180,140,60,.45);background:linear-gradient(180deg,rgba(255,246,224,.92),rgba(255,255,255,.94));border-radius:12px;padding:14px 16px;margin:14px 0 6px;">
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;">置顶 · 临时</p>
    <h3 style="margin:0 0 8px;font-size:18px;">GLOBECOM 2026 已录用（5 篇）</h3>
    <ul style="margin:0;padding-left:18px;line-height:1.75;">
      <li><a href="/papers/items/561d9277fd19604f/">Latency Minimization for Federated Learning in User-Centric Cell-Free MIMO Networks with Adaptive Model Splitting and User Association</a></li>
      <li><a href="/papers/items/f178549011694dc5/">Deep-Unfolded Accelerated Projected Gradient for Energy-Efficient Cell-Free Massive MIMO</a></li>
      <li><a href="/papers/items/0120cf82f11c111a/">Message Passing Enhanced Diffusion Models for Joint Channel Estimation and Data Detection in Massive MIMO Systems</a></li>
      <li><a href="/papers/items/60289e2636b430b4/">Cross-Modal Attention for Environment-Aided Channel Estimation in MIMO-OFDM Systems</a></li>
      <li><a href="/papers/items/bdd7ab7902a8bb91/">SRF: Pilot-Aware Surrogate Refinement for Flow-Based MIMO Channel Estimation</a></li>
    </ul>
    <p style="margin:8px 0 0;font-size:13px;opacity:.85;"><a href="/papers/reports/2026-12-05/">查看本期专题日报（10 篇，均附全文中文译稿）</a> · 正式出版后移除置顶。</p>
  </section>

  <div id="pl-stats" class="pl-stats" aria-live="polite">正在加载论文记录…</div>

  <nav class="pl-nav" aria-label="论文库视图"><button type="button" data-view="papers" class="active">论文</button><button type="button" data-view="reports">每日报告</button><button type="button" data-view="translations">中英文译文</button><a href="{{ '/papers/table/' | relative_url }}">推荐表格</a><a href="{{ '/papers/catalog/' | relative_url }}">全部目录</a></nav>

  <form id="pl-filters" class="pl-filters" role="search"><label>标题搜索<input id="pl-query" type="search" placeholder="仅搜索论文标题" autocomplete="off"></label><label>推荐日期<select id="pl-date"><option value="">全部日期</option></select></label><label>发表状态<select id="pl-status"><option value="">全部状态</option></select></label><label>阅读标记<select id="pl-reading"><option value="">全部标记</option><option value="1">已略读</option><option value="2">已精读</option><option value="4">已参考</option><option value="8">收藏</option><option value="none">未标记</option></select></label><label class="pl-check"><input id="pl-code" type="checkbox">有 GitHub 链接</label><button type="reset">重置</button></form>

  <details id="pm-sync-panel" class="pm-sync">
    <summary>☁ 与 GPT 共享阅读标记（GitHub 同步）</summary>
    <p>四项勾选仍保存在本机。需要共享或跨设备使用时，可手动合并。共享记录会公开显示论文阅读与收藏状态，不包含账号令牌。</p>
    <div class="pm-sync-actions">
      <button id="pm-sync-pull" type="button">↓ 从 GitHub 合并到本机</button>
      <label>临时 GitHub 令牌<input id="pm-sync-token" type="password" autocomplete="off" spellcheck="false" placeholder="Fine-grained token（仅本仓库 Contents 读写）"></label>
      <button id="pm-sync-push" type="button">↑ 合并并共享到 GitHub</button>
    </div>
    <p id="pm-sync-status" class="pm-sync-status" role="status" aria-live="polite"></p>
    <p><a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/assets/data/paper-marks-shared.json" target="_blank" rel="noopener noreferrer">查看已共享的标记</a> · <a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/docs/paper-marks-github-sync.md" target="_blank" rel="noopener noreferrer">同步说明及授权方法</a></p>
  </details>

  <p id="pl-count" aria-live="polite"></p><div id="pl-results"></div>

  <button id="pl-more" type="button" hidden>显示更多</button>

  <noscript>请启用 JavaScript 搜索与筛选，或查看<a href="{{ '/papers/catalog/' | relative_url }}">全部推荐目录</a>。</noscript>

</div>

<script src="{{ '/assets/papers/library.js' | relative_url }}" defer></script>

