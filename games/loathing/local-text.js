(() => {
  'use strict';

  const pageSize = 12;
  const number = new Intl.NumberFormat('zh-CN');
  const normalize = (value) => value.normalize('NFKC').toLowerCase();
  let reader;

  function createReader() {
    const dialog = document.createElement('dialog');
    dialog.id = 'local-text-dialog';
    dialog.className = 'local-text-dialog';
    dialog.setAttribute('aria-labelledby', 'local-text-title');
    dialog.setAttribute('aria-describedby', 'local-text-context');
    dialog.innerHTML = `
      <div class="local-text-header">
        <div>
          <h2 id="local-text-title">本机原文对照</h2>
          <p lang="en">Local Bilingual Text</p>
        </div>
        <button class="local-text-close" type="button" aria-label="关闭本机原文">×</button>
      </div>
      <div class="local-text-content">
        <p id="local-text-context">从《憎恶之影》的民间汉化文件查找英文原文和中文译文。原文可能剧透，词条关键词仅用于检索，命中内容可能来自不同章节。</p>
        <p class="local-text-path">在游戏安装目录中选择 <code>BepInEx/plugins/Localization/ch/data.json</code>。文件仅在当前标签页内读取。</p>
        <div class="local-text-controls">
          <input data-file type="file" accept=".json,application/json" hidden>
          <button data-choose class="local-text-action local-text-primary" type="button">选择本机文件</button>
          <button data-clear class="local-text-action" type="button" hidden>卸载文件</button>
        </div>
        <p data-error class="local-text-error" role="alert" hidden></p>
        <div class="local-text-search">
          <label for="local-text-query">查找原文</label>
          <input id="local-text-query" data-search type="search" placeholder="输入中文或英文关键词" autocomplete="off" spellcheck="false">
        </div>
        <p data-status class="local-text-status" role="status" aria-live="polite"></p>
        <section data-results class="local-text-results" aria-label="中英对照检索结果" hidden>
          <div class="local-text-columns" aria-hidden="true">
            <span>中文译文</span><span lang="en">English original</span>
          </div>
          <ol data-pairs class="local-text-pairs"></ol>
        </section>
        <nav data-pagination class="local-text-pagination" aria-label="本机原文结果分页" hidden>
          <button data-prev class="local-text-action" type="button">上一页</button>
          <span data-page></span>
          <button data-next class="local-text-action" type="button">下一页</button>
        </nav>
      </div>`;
    document.body.append(dialog);

    const find = (selector) => dialog.querySelector(selector);
    const choose = find('[data-choose]');
    const clear = find('[data-clear]');
    const file = find('[data-file]');
    const search = find('[data-search]');
    const status = find('[data-status]');
    const error = find('[data-error]');
    const pairs = find('[data-pairs]');
    const results = find('[data-results]');
    const pagination = find('[data-pagination]');
    const previous = find('[data-prev]');
    const next = find('[data-next]');
    const pageLabel = find('[data-page]');
    let records = [];
    let matches = [];
    let filename = '';
    let page = 0;
    let loadTicket = 0;
    let loading = false;

    function makeColumn(content, lang, label) {
      const column = document.createElement('div');
      const caption = document.createElement('span');
      const paragraph = document.createElement('p');
      caption.className = 'local-text-mobile-label';
      caption.textContent = label;
      paragraph.lang = lang;
      paragraph.textContent = content || '—';
      column.append(caption, paragraph);
      return column;
    }

    function render() {
      choose.disabled = loading;
      clear.hidden = !loading && !records.length;
      choose.textContent = records.length ? '更换本机文件' : '选择本机文件';
      results.hidden = loading || !matches.length;
      pagination.hidden = loading || matches.length <= pageSize;
      pairs.replaceChildren();
      if (loading) {
        status.textContent = '正在读取本机文件…';
        return;
      }
      if (!records.length) {
        status.textContent = '选择文件后即可检索。';
        return;
      }
      if (!matches.length) {
        status.textContent = '没有匹配的文本。可以缩短关键词，或换一种语言检索。';
        return;
      }

      const start = page * pageSize;
      const end = Math.min(start + pageSize, matches.length);
      const pageCount = Math.ceil(matches.length / pageSize);
      pairs.start = start + 1;
      const rows = document.createDocumentFragment();
      for (const { english, chinese } of matches.slice(start, end)) {
        const item = document.createElement('li');
        item.className = 'local-text-pair';
        item.append(makeColumn(chinese, 'zh-CN', '中文译文'), makeColumn(english, 'en', 'English original'));
        rows.append(item);
      }
      pairs.append(rows);
      status.textContent = `${filename} · ${number.format(matches.length)} 条结果 · 显示 ${number.format(start + 1)}–${number.format(end)}`;
      previous.disabled = page === 0;
      next.disabled = page >= pageCount - 1;
      pageLabel.textContent = `第 ${number.format(page + 1)} / ${number.format(pageCount)} 页`;
    }

    function updateSearch() {
      const terms = normalize(search.value).trim().split(/\s+/u).filter(Boolean);
      matches = terms.length ? records.filter(({ indexed }) => terms.every((term) => indexed.includes(term))) : records;
      page = 0;
      render();
    }

    function showError(message = '') {
      error.textContent = message;
      error.hidden = !message;
    }

    find('.local-text-close').addEventListener('click', () => dialog.close());
    choose.addEventListener('click', () => file.click());
    clear.addEventListener('click', () => {
      loadTicket += 1;
      records = [];
      filename = '';
      file.value = '';
      loading = false;
      showError();
      updateSearch();
      choose.focus();
    });
    search.addEventListener('input', updateSearch);
    previous.addEventListener('click', () => {
      if (page === 0) return;
      page -= 1;
      render();
      if (previous.disabled) next.focus();
    });
    next.addEventListener('click', () => {
      if ((page + 1) * pageSize >= matches.length) return;
      page += 1;
      render();
      if (next.disabled) previous.focus();
    });
    file.addEventListener('change', async () => {
      const selected = file.files[0];
      if (!selected) return;

      const ticket = ++loadTicket;
      loading = true;
      showError();
      render();
      let parsed;
      try {
        const contents = await selected.text();
        if (ticket !== loadTicket) return;
        parsed = JSON.parse(contents.replace(/^\uFEFF/u, ''));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new TypeError();
        const entries = Object.entries(parsed);
        if (!entries.length || entries.some(([english, chinese]) => !english.trim() || typeof chinese !== 'string')) {
          throw new TypeError();
        }
        records = entries.map(([english, chinese]) => ({
          english,
          chinese,
          indexed: normalize(`${english}\n${chinese}`),
        }));
        filename = selected.name;
      } catch {
        if (ticket !== loadTicket) return;
        showError('无法读取中英文本。请选择汉化目录内的 data.json，文件应由英文键和对应的中文字符串组成。');
      } finally {
        if (ticket === loadTicket) {
          file.value = '';
          loading = false;
          updateSearch();
          if (dialog.open && !error.hidden) choose.focus();
          else if (dialog.open) search.focus();
        }
      }
    });

    return {
      open(term) {
        search.value = typeof term === 'string' ? term : '';
        updateSearch();
        if (!dialog.open) dialog.showModal();
        if (records.length || search.value) search.focus();
        else choose.focus();
      },
    };
  }

  window.openLocalText = (searchTerm = '') => {
    reader ??= createReader();
    reader.open(searchTerm);
  };
})();
