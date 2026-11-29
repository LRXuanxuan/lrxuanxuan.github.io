(() => {
  'use strict';

  const pageSize = 12;
  const number = new Intl.NumberFormat('zh-CN');
  const { read, normalize } = window.LOCAL_STORY_CORPUS;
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
        <p id="local-text-context">读取《憎恶之影》社区汉化的词典和场景文本。内容可能剧透，包括对话、叙述、物品和界面文字。</p>
        <p class="local-text-path">在游戏安装目录中选择 <code>BepInEx/plugins/Localization/ch</code> 文件夹，也可以一次多选其中的四个 JSON 文件。文件只在当前标签页内读取。</p>
        <div class="local-text-controls">
          <input data-folder type="file" webkitdirectory multiple hidden>
          <input data-file type="file" accept=".json,application/json" multiple hidden>
          <button data-choose-folder class="local-text-action local-text-primary" type="button">选择汉化目录</button>
          <button data-choose-files class="local-text-action" type="button">选择 JSON 文件</button>
          <button data-clear class="local-text-action" type="button" hidden>卸载文本</button>
        </div>
        <p data-error class="local-text-error" role="alert" hidden></p>
        <details data-inventory class="local-text-inventory" hidden>
          <summary data-summary></summary>
          <ul data-file-list></ul>
          <p data-missing></p>
        </details>
        <div class="local-text-search">
          <label for="local-text-query">查找文本</label>
          <input id="local-text-query" data-search type="search" placeholder="输入中文、英文或场景编号" autocomplete="off" spellcheck="false">
          <label for="local-text-source" data-source-label hidden>来源</label>
          <select id="local-text-source" data-source hidden></select>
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
          <form data-go-form class="local-text-go">
            <label class="sr-only" for="local-text-page">页码</label>
            <input id="local-text-page" data-go type="number" min="1" step="1" required inputmode="numeric">
            <button class="local-text-action" type="submit">跳转</button>
          </form>
        </nav>
      </div>`;
    document.body.append(dialog);

    const find = (selector) => dialog.querySelector(selector);
    const folder = find('[data-folder]');
    const files = find('[data-file]');
    const chooseFolder = find('[data-choose-folder]');
    const chooseFiles = find('[data-choose-files]');
    const clear = find('[data-clear]');
    const search = find('[data-search]');
    const sourceFilter = find('[data-source]');
    const status = find('[data-status]');
    const error = find('[data-error]');
    const pairs = find('[data-pairs]');
    const results = find('[data-results]');
    const pagination = find('[data-pagination]');
    const previous = find('[data-prev]');
    const next = find('[data-next]');
    const pageLabel = find('[data-page]');
    const goForm = find('[data-go-form]');
    const goInput = find('[data-go]');
    let corpus = null;
    let matches = [];
    let page = 0;
    let loadTicket = 0;
    let loading = false;
    let labels = new Map();

    function makeColumn(content, lang, label) {
      const column = document.createElement('div');
      const caption = document.createElement('span');
      const paragraph = document.createElement('p');
      caption.className = 'local-text-mobile-label';
      caption.textContent = label;
      paragraph.lang = content === null ? 'zh-CN' : lang;
      paragraph.textContent = content === null ? '该文件仅提供中文' : (content || '—');
      if (content === null) paragraph.className = 'local-text-unpaired';
      column.append(caption, paragraph);
      return column;
    }

    function makeRow(record) {
      const item = document.createElement('li');
      item.className = 'local-text-pair';
      item.append(
        makeColumn(record.chinese, 'zh-CN', '中文译文'),
        makeColumn(record.english, 'en', 'English original'),
      );
      const provenance = document.createElement('div');
      provenance.className = 'local-text-provenance';
      provenance.textContent = record.sources.map((name) => labels.get(name)).join(' · ');
      if (record.contexts.length) {
        const context = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = number.format(record.contexts.length) + ' 处字段';
        const keys = document.createElement('ul');
        for (const key of record.contexts) {
          const row = document.createElement('li');
          row.textContent = key;
          keys.append(row);
        }
        context.append(summary, keys);
        provenance.append(context);
      }
      item.append(provenance);
      return item;
    }

    function render() {
      chooseFolder.disabled = loading;
      chooseFiles.disabled = loading;
      clear.hidden = !loading && !corpus;
      results.hidden = loading || !matches.length;
      pagination.hidden = loading || matches.length <= pageSize;
      pairs.replaceChildren();
      if (loading) {
        status.textContent = '正在读取并建立本机索引…';
        return;
      }
      if (!corpus) {
        status.textContent = '选择汉化目录后，留空可以分页浏览全部已导入文本。';
        return;
      }
      if (!matches.length) {
        status.textContent = '没有匹配的文本。可以缩短关键词或切换文件来源。';
        return;
      }

      const start = page * pageSize;
      const end = Math.min(start + pageSize, matches.length);
      const pageCount = Math.ceil(matches.length / pageSize);
      pairs.start = start + 1;
      const rows = document.createDocumentFragment();
      for (const record of matches.slice(start, end)) rows.append(makeRow(record));
      pairs.append(rows);
      status.textContent = number.format(matches.length) + ' 条结果 · 显示 ' + number.format(start + 1) + '–' + number.format(end);
      previous.disabled = page === 0;
      next.disabled = page >= pageCount - 1;
      pageLabel.textContent = '第 ' + number.format(page + 1) + ' / ' + number.format(pageCount) + ' 页';
      goInput.max = String(pageCount);
      goInput.value = String(page + 1);
    }

    function updateSearch() {
      const terms = normalize(search.value).trim().split(/\s+/u).filter(Boolean);
      const source = sourceFilter.value;
      matches = (corpus?.records || []).filter((record) => (
        (!source || record.sources.includes(source)) && terms.every((term) => record.indexed.includes(term))
      ));
      page = 0;
      render();
    }

    function updateInventory() {
      const inventory = find('[data-inventory]');
      const summary = find('[data-summary]');
      const fileList = find('[data-file-list]');
      const missing = find('[data-missing]');
      inventory.hidden = !corpus;
      sourceFilter.hidden = !corpus;
      find('[data-source-label]').hidden = !corpus;
      sourceFilter.replaceChildren(new Option('全部来源', ''));
      fileList.replaceChildren();
      labels = new Map(corpus?.files.map(({ name, label }) => [name, label]) || []);
      if (!corpus) {
        inventory.open = false;
        return;
      }

      const summaryParts = [
        '已读 ' + number.format(corpus.files.length) + ' 个文件',
        number.format(corpus.originalCount) + ' 个英文键',
      ];
      if (corpus.overlayCount) summaryParts.push(number.format(corpus.overlayCount) + ' 条仅中文的场景文本');
      summary.textContent = summaryParts.join(' · ');
      for (const { name, label } of corpus.files) {
        sourceFilter.add(new Option(label, name));
        const item = document.createElement('li');
        item.textContent = label === name ? name : label + ' · ' + name;
        fileList.append(item);
      }
      if (corpus.variantCount) {
        const item = document.createElement('li');
        item.textContent = '保留 ' + number.format(corpus.variantCount) + ' 组同一英文键的不同译文。';
        fileList.append(item);
      }
      missing.hidden = !corpus.missing.length;
      missing.textContent = '未加载 ' + corpus.missing.join('、');
    }

    function showError(message = '') {
      error.textContent = message;
      error.hidden = !message;
    }

    async function load(input, fromFolder) {
      if (!input.files.length) return;
      const ticket = ++loadTicket;
      loading = true;
      showError();
      render();
      try {
        const parsed = await read(input.files, { folder: fromFolder });
        if (ticket !== loadTicket) return;
        corpus = parsed;
        updateInventory();
      } catch (exception) {
        if (ticket !== loadTicket) return;
        showError(exception.message);
      } finally {
        if (ticket === loadTicket) {
          input.value = '';
          loading = false;
          updateSearch();
          if (dialog.open && !error.hidden) chooseFiles.focus();
          else if (dialog.open) search.focus();
        }
      }
    }

    find('.local-text-close').addEventListener('click', () => dialog.close());
    chooseFolder.hidden = !('webkitdirectory' in folder);
    chooseFolder.addEventListener('click', () => folder.click());
    chooseFiles.addEventListener('click', () => files.click());
    folder.addEventListener('change', () => load(folder, true));
    files.addEventListener('change', () => load(files, false));
    clear.addEventListener('click', () => {
      loadTicket += 1;
      corpus = null;
      folder.value = '';
      files.value = '';
      loading = false;
      showError();
      updateInventory();
      updateSearch();
      (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
    });
    search.addEventListener('input', updateSearch);
    sourceFilter.addEventListener('change', updateSearch);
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
    goForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (loading || !goInput.checkValidity()) return;
      page = goInput.valueAsNumber - 1;
      render();
    });

    return {
      open(term) {
        search.value = typeof term === 'string' ? term : '';
        sourceFilter.value = '';
        updateSearch();
        if (!dialog.open) dialog.showModal();
        if (corpus) search.focus();
        else (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
      },
    };
  }

  window.openLocalText = (searchTerm = '') => {
    reader ??= createReader();
    reader.open(searchTerm);
  };
})();
