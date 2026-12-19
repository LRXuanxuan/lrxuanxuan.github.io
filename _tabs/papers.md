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

  <section id="pl-pinned" aria-label="置顶：Token Communication 精选译文（6 篇）" style="border:1px solid rgba(180,140,60,.45);background:linear-gradient(180deg,rgba(255,246,224,.92),rgba(255,255,255,.94));border-radius:12px;padding:14px 16px;margin:14px 0 6px;">
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;">置顶 · Token Communication 精选</p>
    <h3 style="margin:0 0 8px;font-size:18px;">Token Communication 精选译文（6 篇）</h3>
    <ul style="margin:0;padding-left:18px;line-height:1.75;">
      <li><a href="/papers/translations/2026-12-17-7b75db2afb649b3bf74392c2/">TokenCom-UEP：面向鲁棒图像传输的语义重要性匹配不等差错保护</a> <small>IEEE LWC · 5 页 · TokenCom-UEP: Semantic Importance-Matched Unequal Error Protection for</small></li>
      <li><a href="/papers/translations/2026-12-17-21787fb4234390c86584bd38/">语义感知的层次化词元通信：聚类、比特映射与功率分配</a> <small>arXiv · 6 页 · Semantics-Aware Hierarchical Token Communication: Clustering, Bit Mapp</small></li>
      <li><a href="/papers/translations/2026-12-17-85653adcf83e8cf3d7957694/">以词元思考，以比特通信：一种实用的词元通信接口</a> <small>arXiv · 7 页 · Thinking in Tokens, Talking in Bits: A Practical Interface for Token C</small></li>
      <li><a href="/papers/translations/2026-12-17-d2e6318182a06f268ea9fef0/">面向词元通信的联合语义信道编码与调制</a> <small>IEEE TWC · 15 页 · Joint Semantic-Channel Coding and Modulation for Token Communications</small></li>
      <li><a href="/papers/translations/2026-12-17-e170c2b803d0612d26e04d58/">无线 TokenCom：面向多用户无线词元通信的强化学习词元化器协商</a> <small>arXiv · 6 页 · Wireless TokenCom: RL-Based Tokenizer Agreement for Multi-User Wireles</small></li>
      <li><a href="/papers/translations/2026-12-17-a91ca578e4a4c049078581fd/">词元域多址：利用语义正交性缓解碰撞</a> <small>arXiv · 6 页 · Token-Domain Multiple Access: Exploiting Semantic Orthogonality for Co</small></li>
    </ul>
    <p style="margin:8px 0 0;font-size:13px;opacity:.85;"><a href="/papers/tokencom/">查看 Token Communication 专题全部 30 篇</a> · 原文版权归原作者/出版方所有，译稿仅供个人学习，权利人可要求移除。</p>
  </section>


  <div id="pl-stats" class="pl-stats" aria-live="polite">正在加载论文记录…</div>

  <nav class="pl-nav" aria-label="论文库视图"><button type="button" data-view="papers" class="active">论文</button><button type="button" data-view="reports">每日报告</button><button type="button" data-view="translations">中英文译文</button><a href="{{ '/papers/table/' | relative_url }}">推荐表格</a><a href="{{ '/papers/catalog/' | relative_url }}">全部目录</a><a href="{{ '/papers/tokencom/' | relative_url }}">Token 专题</a></nav>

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
    <p>论文正文的划线与批注另有独立共享：打开任一论文译文或详情页，在「〰 摘录」面板中展开「☁ 共享论文划线与批注（GitHub 公开）」。也可直接查看 <a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/assets/data/paper-highlights-shared.json" target="_blank" rel="noopener noreferrer">公开论文划线 JSON</a> · <a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/docs/paper-highlights-github-sync.md" target="_blank" rel="noopener noreferrer">说明</a>。个人译文/阅读页面（<code>/translations/</code>、<code>/posts/</code>）的划线另有独立文件：<a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/assets/data/translation-highlights-shared.json" target="_blank" rel="noopener noreferrer">公开个人译文划线 JSON</a> · <a href="https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/docs/translation-highlights-github-sync.md" target="_blank" rel="noopener noreferrer">说明</a>。</p>
  </details>

  <p id="pl-count" aria-live="polite"></p><div id="pl-results"></div>

  <button id="pl-more" type="button" hidden>显示更多</button>

  <noscript>请启用 JavaScript 搜索与筛选，或查看<a href="{{ '/papers/catalog/' | relative_url }}">全部推荐目录</a>。</noscript>

</div>

<script src="{{ '/assets/papers/library.js' | relative_url }}" defer></script>

