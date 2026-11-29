(() => {
  'use strict';

  const profiles = {
    west: { zh: '憎恶之西', en: 'West of Loathing',
      hint: '选择社区汉化的 ch 目录，可一起读入词典、分组、修订和密码文件。',
      path: 'West of Loathing/BepInEx/plugins/Localization/ch' },
    sea: { zh: '无光之海', en: 'Sunless Sea',
      hint: '选择本机游戏数据目录。若补充正式安装里的 resources.assets，可以按原字段编号匹配英文。',
      path: 'AppData/LocalLow/Failbetter Games/Sunless Sea\nSunlessSea/Sunless Sea_Data/resources.assets' },
    cultist: { zh: '密教模拟器', en: 'Cultist Simulator',
      hint: '选择正式安装目录中的 StreamingAssets，读取核心内容与简中本地化。',
      path: 'Cultist Simulator/cultistsimulator_Data/StreamingAssets' },
    hours: { zh: '司辰之书', en: 'Book of Hours',
      hint: '选择正式安装目录中的 StreamingAssets，包含核心、本地化和独立长篇文本。',
      path: 'Book of Hours/bh_Data/StreamingAssets' },
  };
  const adapters = window.GAME_CORPUS_ADAPTERS;
  const keys = Object.keys(profiles).filter((key) => adapters?.[key]);
  const categoryFallbacks = {
    places: '地点', people: '角色', paths: '职业与路线', chapters: '章节',
    encounters: '随机事件', endings: '结局', aspects: '性相与属性', other: '其他正文',
  };
  const $ = (id) => document.getElementById(id);
  const query = $('query');
  const list = $('record-list');
  const pageInput = $('page-number');
  const folderInput = $('folder-input');
  const fileInput = $('file-input');
  const chooseFolder = $('choose-folder');
  const chooseFiles = $('choose-files');
  const groups = $('groups');
  const hosted = window.HOSTED_CORPUS;
  const chooseHosted = $('choose-hosted');
  const count = new Intl.NumberFormat('zh-CN');
  const pageSize = 16;
  const normalize = (text) => String(text ?? '').normalize('NFKC').toLowerCase();
  const filePattern = /\.(json5?|txt|csv|tsv|assets)$/iu;

  const gameState = new Map(keys.map((id) => [id, {
    files: new Map(), corpus: null, category: '', query: '', mode: 'parallel',
    rows: [], ticket: 0, loading: false, feedback: '', hosted: false, hostedSkipped: false,
  }]));
  const gameLinks = new Map();
  let active;
  let results = [];
  let selected = -1;

  function element(tag, text, cssClass) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cssClass) node.className = cssClass;
    return node;
  }

  function button(label, action, cssClass) {
    const control = element('button', label, cssClass);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  for (const id of keys) {
    const link = element('a', profiles[id].zh);
    link.href = '?game=' + encodeURIComponent(id);
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (id !== active) history.pushState(null, '', link.href);
      activate(id);
    });
    $('game-nav').append(link);
    gameLinks.set(id, link);
  }

  function fromLocation() {
    const requested = new URLSearchParams(location.search).get('game');
    return gameState.has(requested) ? requested : keys[0];
  }

  function activeCategoryLabel(state, id) {
    return state.corpus?.categories?.[id] || categoryFallbacks[id] || id;
  }

  function renderGroups() {
    const state = gameState.get(active);
    const grouped = new Map();
    for (const entry of state.rows) {
      const category = entry.record.category || 'other';
      grouped.set(category, (grouped.get(category) || 0) + 1);
    }
    const order = Object.keys(state.corpus?.categories || {});
    const ordered = [...new Set([...order, ...grouped.keys()])];
    const options = [['', state.rows.length], ...ordered
      .filter((key) => grouped.get(key))
      .map((key) => [key, grouped.get(key)])];
    groups.replaceChildren(...options.map(([id, total]) => {
      const control = button(undefined, () => {
        state.category = id;
        renderGroups();
        filter();
      });
      control.setAttribute('aria-current', String(state.category === id));
      control.append(
        element('span', id ? activeCategoryLabel(state, id) : '全部正文'),
        element('span', state.corpus ? count.format(total) : ''),
      );
      return control;
    }));
  }

  function renderSources() {
    const state = gameState.get(active);
    chooseFolder.disabled = state.loading;
    chooseFiles.disabled = state.loading;
    chooseHosted.hidden = !hosted?.isUnlocked() || Boolean(state.corpus);
    chooseHosted.disabled = state.loading;
    $('unload').hidden = !state.loading && !state.corpus;
    $('feedback').hidden = !state.feedback;
    $('feedback').textContent = state.feedback;
    $('inventory').hidden = !state.corpus;
    $('reader-intro').hidden = Boolean(state.corpus);
    $('import-hint').textContent = (hosted?.isUnlocked() ? '托管全文已解锁。' : '解锁上方托管全文可直接阅读；也可以') + profiles[active].hint;
    $('source-details').hidden = !state.corpus;
    if (!state.corpus) return;

    const files = state.corpus.files;
    const pairs = state.rows.filter(({ record }) => record.en !== null && record.en !== undefined &&
      record.zh !== null && record.zh !== undefined).length;
    $('inventory').textContent = count.format(state.rows.length) + ' 条文字 · ' +
      count.format(pairs) + ' 条中英配对 · ' + count.format(files.length) + ' 份文件';
    $('source-notices').replaceChildren(...(state.corpus.notices || []).map((note) => element('li', note)));
    const shownFiles = files.slice(0, 60);
    const fileNodes = shownFiles.map((name) => element('li', name));
    if (files.length > shownFiles.length) {
      fileNodes.push(element('li', '另有 ' + count.format(files.length - shownFiles.length) + ' 份文件未逐条列出。'));
    }
    $('source-files').replaceChildren(...fileNodes);
  }

  function activate(id) {
    if (!gameState.has(id)) return;
    active = id;
    const state = gameState.get(id);
    const profile = profiles[id];
    for (const [key, link] of gameLinks) {
      if (key === id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    document.title = profile.zh + ' · 异闻档案馆';
    $('game-title').textContent = profile.zh;
    $('game-title-en').textContent = profile.en;
    $('import-hint').textContent = profile.hint;
    $('import-path').textContent = profile.path;
    $('source-details').open = false;
    query.value = state.query;
    setMode(state.mode);
    renderGroups();
    renderSources();
    filter();
    loadHosted();
  }

  function filter() {
    const state = gameState.get(active);
    const terms = normalize(state.query).trim().split(/\s+/u).filter(Boolean);
    results = state.rows.filter(({ record, indexText }) =>
      (!state.category || (record.category || 'other') === state.category) &&
      terms.every((term) => indexText.includes(term)));
    selected = results.length ? 0 : -1;
    renderList();
    list.scrollTop = 0;
    renderReader();
  }

  function renderList() {
    const state = gameState.get(active);
    const hadFocus = list.contains(document.activeElement);
    const status = $('result-status');
    list.replaceChildren();
    $('pagination').hidden = results.length <= pageSize;
    if (!results.length) {
      status.textContent = state.corpus ? '0 条' : '本机文字';
      list.append(element('li', state.corpus ? '没有匹配的文本。' :
        '选择本机目录或文字文件后显示。', 'empty-list'));
      return;
    }

    const page = Math.floor(selected / pageSize);
    const start = page * pageSize;
    const pages = Math.ceil(results.length / pageSize);
    list.start = start + 1;
    status.textContent = (state.category ? activeCategoryLabel(state, state.category) + ' · ' : '') +
      count.format(results.length) + ' 条';
    const batch = document.createDocumentFragment();
    results.slice(start, start + pageSize).forEach(({ record }, offset) => {
      const position = start + offset;
      const item = element('li');
      const control = button(undefined, () => selectResult(position, true), 'record-button');
      if (position === selected) control.setAttribute('aria-current', 'true');
      if (record.label && record.label !== record.zh && record.label !== record.en) {
        control.append(element('span', record.label, 'field-label'));
      }
      if (record.zh !== null && record.zh !== undefined && record.zh !== '') {
        control.append(element('span', record.zh));
      }
      if (record.en !== null && record.en !== undefined && record.en !== '') {
        const english = element('span', record.en);
        english.lang = 'en';
        control.append(english);
      }
      if (!control.childNodes.length) control.append(element('span', record.source || '空白字段'));
      item.append(control);
      batch.append(item);
    });
    list.append(batch);
    pageInput.max = String(pages);
    pageInput.value = String(page + 1);
    $('page-total').textContent = '/ ' + count.format(pages);
    $('page-prev').disabled = page === 0;
    $('page-next').disabled = page >= pages - 1;
    if (hadFocus) list.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
  }

  function displayText(id, text, lang) {
    const node = $(id);
    const absent = text === null || text === undefined;
    node.textContent = absent ? '当前来源未提供对应文字' : text;
    node.lang = absent ? 'zh-CN' : lang;
    node.classList.toggle('is-missing', absent);
  }

  function renderReader() {
    const state = gameState.get(active);
    const record = results[selected]?.record;
    $('reader-empty').hidden = !state.corpus || Boolean(record);
    $('reading').hidden = !record;
    if (!record) return;

    const origin = record.source || '';
    $('line-source').textContent = [
      '第 ' + count.format(selected + 1) + ' 条',
      activeCategoryLabel(state, record.category || 'other'),
      origin,
    ].filter(Boolean).join(' · ');
    const label = $('record-label');
    label.hidden = !record.label || record.label === record.zh || record.label === record.en;
    label.textContent = record.label || '';
    displayText('zh-text', record.zh, 'zh-CN');
    displayText('en-text', record.en, 'en');
    $('line-prev').disabled = selected === 0;
    $('line-next').disabled = selected === results.length - 1;
    $('contexts').hidden = !record.context;
    $('contexts').open = false;
    $('context-text').textContent = record.context || '';
  }

  function selectResult(position, reveal = false) {
    if (!Number.isInteger(position) || position < 0 || position >= results.length) return;
    const changedPage = Math.floor(selected / pageSize) !== Math.floor(position / pageSize);
    selected = position;
    renderList();
    if (changedPage) list.scrollTop = 0;
    renderReader();
    if (reveal && matchMedia('(max-width: 1070px)').matches) {
      $('reader').focus({ preventScroll: true });
      $('reader').scrollIntoView({ block: 'start' });
    }
  }

  function setMode(mode) {
    $('parallel').dataset.readingMode = mode;
    for (const control of document.querySelectorAll('[data-mode]')) {
      control.setAttribute('aria-pressed', String(control.dataset.mode === mode));
    }
  }

  async function readSelection(input) {
    if (!input.files.length) return;
    const game = active;
    const state = gameState.get(game);
    const replacement = new Map(state.files);
    let added = 0;
    for (const file of input.files) {
      if (!filePattern.test(file.name)) continue;
      const key = file.webkitRelativePath || [file.name, file.size, file.lastModified].join(':');
      replacement.set(key, file);
      added += 1;
    }
    input.value = '';
    if (!added) {
      state.feedback = '所选位置没有可读的游戏文字文件。';
      renderSources();
      return;
    }
    const ticket = ++state.ticket;
    state.loading = true;
    state.feedback = '正在读取本机文件…';
    renderSources();

    try {
      const corpus = await adapters[game].read(replacement.values());
      if (state.ticket !== ticket) return;
      if (!corpus.records.length) throw new Error((corpus.notices || []).join(' ') || '所选文件没有可读的文字。');
      const rows = corpus.records.map((record) => ({
        record,
        indexText: normalize([record.label, record.en, record.zh, record.source, record.context].join('\n')),
      }));
      state.files = replacement;
      state.corpus = corpus;
      state.rows = rows;
      state.feedback = '';
      state.hosted = false;
      state.hostedSkipped = true;
    } catch (error) {
      if (state.ticket === ticket) {
        state.feedback = error?.message || '读取未完成。请检查文件和游戏是否一致。';
      }
    } finally {
      if (state.ticket === ticket) {
        state.loading = false;
        if (game === active) {
          renderGroups();
          renderSources();
          filter();
        }
      }
    }
  }

  async function loadHosted() {
    if (!hosted) return;
    const state = gameState.get(active);
    if (!hosted.isUnlocked() || state.corpus || state.loading || state.hostedSkipped) return;
    const game = active;
    const ticket = ++state.ticket;
    state.loading = true;
    state.feedback = '正在从博客载入托管正文…';
    renderSources();
    try {
      const corpus = await hosted.get(game);
      if (state.ticket !== ticket) return;
      state.corpus = corpus;
      state.rows = corpus.records.map((record) => ({
        record,
        indexText: normalize([record.label, record.en, record.zh, record.source, record.context].join('\n')),
      }));
      state.hosted = true;
      state.feedback = '';
    } catch (error) {
      if (state.ticket === ticket) {
        state.feedback = '托管正文载入失败：' + (error?.message || error);
      }
    } finally {
      if (state.ticket === ticket) {
        state.loading = false;
        if (game === active) {
          renderGroups();
          renderSources();
          filter();
        }
      }
    }
  }

  if (!keys.length) return;
  chooseFolder.hidden = !('webkitdirectory' in folderInput);
  chooseFolder.addEventListener('click', () => folderInput.click());
  chooseFiles.addEventListener('click', () => fileInput.click());
  folderInput.addEventListener('change', () => readSelection(folderInput));
  fileInput.addEventListener('change', () => readSelection(fileInput));
  $('unload').addEventListener('click', () => {
    const state = gameState.get(active);
    state.ticket += 1;
    state.files = new Map();
    state.corpus = null;
    state.rows = [];
    state.category = '';
    state.query = '';
    state.loading = false;
    state.feedback = '';
    state.hosted = false;
    state.hostedSkipped = true;
    activate(active);
    (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
  });

  query.addEventListener('input', () => {
    gameState.get(active).query = query.value;
    filter();
  });
  $('search-form').addEventListener('submit', (event) => event.preventDefault());
  $('page-prev').addEventListener('click', () => selectResult((Math.floor(selected / pageSize) - 1) * pageSize));
  $('page-next').addEventListener('click', () => selectResult((Math.floor(selected / pageSize) + 1) * pageSize));
  $('page-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (pageInput.checkValidity()) selectResult((pageInput.valueAsNumber - 1) * pageSize);
  });
  $('line-prev').addEventListener('click', () => selectResult(selected - 1));
  $('line-next').addEventListener('click', () => selectResult(selected + 1));

  for (const control of document.querySelectorAll('[data-mode]')) {
    control.addEventListener('click', () => {
      const mode = control.dataset.mode;
      gameState.get(active).mode = mode;
      setMode(mode);
    });
  }

  const mobile = matchMedia('(max-width: 650px)');
  $('shelf-nav').open = !mobile.matches;
  mobile.addEventListener('change', ({ matches }) => { $('shelf-nav').open = !matches; });
  if (hosted) {
    chooseHosted.addEventListener('click', () => {
      const state = gameState.get(active);
      state.hostedSkipped = false;
      loadHosted();
    });
    hosted.ready().then(() => {
      renderSources();
      loadHosted();
    });
    window.addEventListener('hosted-unlocked', () => {
      for (const state of gameState.values()) state.hostedSkipped = false;
      renderSources();
      loadHosted();
    });
    window.addEventListener('hosted-locked', () => {
      let changed = false;
      for (const state of gameState.values()) {
        if (!state.hosted) continue;
        state.ticket += 1;
        state.corpus = null;
        state.rows = [];
        state.loading = false;
        state.hosted = false;
        state.feedback = '';
        changed = true;
      }
      if (changed) {
        renderGroups();
        renderSources();
        filter();
      } else {
        renderSources();
      }
    });
  }

  window.addEventListener('popstate', () => activate(fromLocation()));
  activate(fromLocation());
})();
