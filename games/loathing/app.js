(() => {
  'use strict';

  const index = window.GAME_LIBRARY_INDEX;
  const { read, normalize } = window.LOCAL_STORY_CORPUS;
  const hosted = window.HOSTED_CORPUS;
  const byId = new Map(index.map((entry) => [entry.id, entry]));
  const categoryNames = {
    places: '地点',
    people: 'NPC 角色',
    paths: '职业与路线',
    chapters: '章节',
    encounters: '随机事件',
    endings: '结局',
  };
  const puzzleFields = {
    uncursing_key_weapon: '解咒谜题 · 武器',
    uncursing_key_motive: '解咒谜题 · 动机',
    uncursing_key_murder: '解咒谜题 · 谋杀',
    uncursing_key_murderer: '解咒谜题 · 凶手',
  };
  const count = new Intl.NumberFormat('zh-CN');
  const pageSize = 16;
  const $ = (id) => document.getElementById(id);

  const query = $('query');
  const sourceFilter = $('source-filter');
  const sceneFilter = $('scene-filter');
  const recordList = $('record-list');
  const spoilers = $('show-spoilers');
  const folderInput = $('folder-input');
  const fileInput = $('file-input');
  const chooseFolder = $('choose-folder');
  const chooseFiles = $('choose-files');
  const unload = $('unload');
  const chooseHosted = $('choose-hosted');
  const pageNumber = $('page-number');

  let corpus = null;
  let importedFiles = [];
  let results = [];
  let selected = -1;
  let sourceLabels = new Map();
  let scenesByRecord = new Map();
  let indexEntry = null;
  let loadTicket = 0;
  let loading = false;
  let hostedLoaded = false;
  let hostedSkipped = false;

  function element(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text !== undefined) result.textContent = text;
    return result;
  }

  function button(text, action) {
    const result = element('button', '', text);
    result.type = 'button';
    result.addEventListener('click', action);
    return result;
  }

  const categoryGroups = Object.entries(categoryNames).map(([key, label]) => {
    const details = element('details', 'catalog');
    const summary = element('summary', '', label);
    const total = element('span');
    const list = element('ul');
    summary.append(total);
    details.append(summary, list);
    $('categories').append(details);
    return { key, details, total, list };
  });

  function visibleIndex(entry) {
    return !entry.spoiler || spoilers.checked;
  }

  function renderCatalog() {
    $('all-text').setAttribute('aria-current', String(!indexEntry));
    for (const group of categoryGroups) {
      const entries = index.filter((entry) => entry.category === group.key && visibleIndex(entry));
      group.total.textContent = count.format(entries.length);
      group.list.replaceChildren(...entries.map((entry) => {
        const link = element('a', '', entry.zh);
        link.href = '#entry=' + encodeURIComponent(entry.id);
        link.title = entry.en + ' · ' + entry.scope;
        link.addEventListener('click', (event) => {
          if (location.hash === link.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            readIndexLocation();
          }
        });
        if (indexEntry === entry) link.setAttribute('aria-current', 'true');
        const item = element('li');
        item.append(link);
        return item;
      }));
    }
  }

  function readIndexLocation({ clearSearch = false } = {}) {
    const id = new URLSearchParams(location.hash.slice(1)).get('entry');
    const previous = indexEntry;
    indexEntry = byId.get(id) || null;
    if (indexEntry && visibleIndex(indexEntry)) {
      query.value = indexEntry.localQuery || indexEntry.en;
      categoryGroups.find(({ key }) => key === indexEntry.category).details.open = true;
      sourceFilter.value = '';
      sceneFilter.value = '';
    } else if (indexEntry || previous || clearSearch) {
      query.value = '';
    }
    renderCatalog();
    findResults();
  }

  function clearIndexHash() {
    const url = new URL(location.href);
    if (new URLSearchParams(url.hash.slice(1)).has('entry')) {
      url.hash = '';
      history.replaceState(null, '', url);
    }
  }

  function findResults() {
    const isLocked = indexEntry && !visibleIndex(indexEntry);
    const terms = normalize(query.value).trim().split(/\s+/u).filter(Boolean);
    const source = sourceFilter.value;
    const scene = sceneFilter.value;
    results = !corpus || isLocked ? [] : corpus.records.filter((record) =>
      (!source || record.sources.includes(source)) &&
      (!scene || scenesByRecord.get(record)?.includes(scene)) &&
      terms.every((term) => record.indexed.includes(term)),
    );
    selected = results.length ? 0 : -1;
    renderResults();
    recordList.scrollTop = 0;
    renderReader();
  }

  function renderResults() {
    const focused = recordList.contains(document.activeElement);
    const isLocked = indexEntry && !visibleIndex(indexEntry);
    const matchPrefix = indexEntry && !isLocked ? indexEntry.zh + ' · 关联词命中 ' : '';
    const status = $('index-status');
    recordList.replaceChildren();
    $('pagination').hidden = results.length <= pageSize;
    if (!results.length) {
      status.textContent = isLocked ? '剧透索引' : (matchPrefix ? matchPrefix.trim() : '全部正文');
      recordList.append(element('li', 'empty-list',
        isLocked ? '启用「显示剧透条目」后可继续。' :
          (!corpus ? '导入本机文本后显示正文。' : '没有匹配的文本。'),
      ));
      return;
    }

    const page = Math.floor(selected / pageSize);
    const first = page * pageSize;
    const pages = Math.ceil(results.length / pageSize);
    recordList.start = first + 1;
    status.textContent = matchPrefix + count.format(results.length) + ' 条';
    for (const [offset, record] of results.slice(first, first + pageSize).entries()) {
      const position = first + offset;
      const item = element('li');
      const control = button(undefined, () => selectResult(position, { reveal: true }));
      control.className = 'record-button';
      if (position === selected) control.setAttribute('aria-current', 'true');
      const zh = element('span', '', record.chinese || '空译文');
      const en = element('span', '', record.english || '场景覆盖文本');
      if (record.english !== null) en.lang = 'en';
      control.append(zh, en);
      item.append(control);
      recordList.append(item);
    }
    pageNumber.max = String(pages);
    pageNumber.value = String(page + 1);
    $('page-total').textContent = '/ ' + count.format(pages);
    $('page-prev').disabled = page === 0;
    $('page-next').disabled = page >= pages - 1;
    if (focused) recordList.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
  }

  function selectResult(position, { reveal = false } = {}) {
    if (!Number.isInteger(position) || position < 0 || position >= results.length) return;
    const previousPage = Math.floor(selected / pageSize);
    selected = position;
    renderResults();
    renderReader();
    if (previousPage !== Math.floor(selected / pageSize)) recordList.scrollTop = 0;

    if (reveal && matchMedia('(max-width: 1070px)').matches) {
      $('reader').focus({ preventScroll: true });
      $('reader').scrollIntoView({ block: 'start' });
    }
  }

  function setReadingText(id, text, fallback, lang) {
    const output = $(id);
    output.textContent = text === null || text === '' ? fallback : text;
    output.lang = text === null || text === '' ? 'zh-CN' : lang;
    output.classList.toggle('is-missing', text === null || text === '');
  }

  function renderReader() {
    const record = results[selected];
    $('reader-cover').hidden = Boolean(corpus);
    $('reader-intro').hidden = Boolean(corpus);
    $('reading').hidden = !record;
    const empty = $('reader-empty');
    empty.hidden = !corpus || Boolean(record);
    empty.textContent = indexEntry && !visibleIndex(indexEntry)
      ? '这个索引含有剧透。启用「显示剧透条目」后继续。'
      : '没有与当前条件匹配的正文。';
    if (!record) return;

    const files = record.sources.map((name) => sourceLabels.get(name)).join('、');
    $('line-source').textContent = '第 ' + count.format(selected + 1) + ' 条 · ' + files;
    setReadingText('zh-text', record.chinese, '该条目的中文字段为空', 'zh-CN');
    setReadingText('en-text', record.english, '该文件未提供对应英文', 'en');
    $('line-prev').disabled = selected === 0;
    $('line-next').disabled = selected >= results.length - 1;
    $('contexts').hidden = !record.contexts.length;
    $('contexts').open = false;
    $('context-count').textContent = '查看场景字段（' + count.format(record.contexts.length) + '）';
    $('context-keys').replaceChildren(...record.contexts.map((key) => element('li', '', key)));
  }

  function refreshImports() {
    chooseFolder.disabled = loading;
    chooseFiles.disabled = loading;
    chooseHosted.hidden = !hosted?.isUnlocked() || Boolean(corpus);
    chooseHosted.disabled = loading;
    unload.hidden = !loading && !corpus;
    $('inventory').hidden = !corpus;
    if (!corpus) return;

    const labels = [
      count.format(corpus.records.length) + ' 条正文',
      count.format(corpus.files.length) + ' 个来源文件',
    ];
    $('inventory').textContent = labels.join(' · ');
  }

  function populateFilters() {
    const previousSource = sourceFilter.value;
    const previousScene = sceneFilter.value;
    sourceLabels = new Map(corpus?.files.map(({ name, label }) => [name, label]) || []);
    const sourceCounts = new Map(Array.from(sourceLabels.keys(), (name) => [name, 0]));
    scenesByRecord = new Map();
    const scenes = new Set();
    const puzzles = new Set();
    for (const record of corpus?.records || []) {
      for (const name of record.sources) sourceCounts.set(name, sourceCounts.get(name) + 1);
      const values = new Set();
      for (const context of record.contexts) {
        const scene = /^waas\.([^.]+)\./u.exec(context)?.[1];
        const field = context.split('.', 1)[0];
        if (scene) {
          scenes.add(scene);
          values.add('scene:' + scene);
        } else if (Object.hasOwn(puzzleFields, field)) {
          puzzles.add(field);
          values.add('puzzle:' + field);
        }
      }
      if (values.size) scenesByRecord.set(record, Array.from(values));
    }
    sourceFilter.replaceChildren(new Option('全部来源', ''), ...Array.from(sourceLabels, ([name, label]) =>
      new Option(label + '（' + count.format(sourceCounts.get(name)) + ' 条）', name)));
    sourceFilter.value = sourceLabels.has(previousSource) ? previousSource : '';
    sceneFilter.replaceChildren(new Option('全部场景', ''));
    if (scenes.size) {
      const group = document.createElement('optgroup');
      group.label = '场景编号';
      group.append(...Array.from(scenes).sort().map((name) => new Option(name, 'scene:' + name)));
      sceneFilter.append(group);
    }
    if (puzzles.size) {
      const group = document.createElement('optgroup');
      group.label = '解咒谜题';
      group.append(...Array.from(puzzles).sort().map((name) => new Option(puzzleFields[name], 'puzzle:' + name)));
      sceneFilter.append(group);
    }
    if (Array.from(sceneFilter.options).some(({ value }) => value === previousScene)) {
      sceneFilter.value = previousScene;
    }
    $('filters').hidden = !corpus;
    $('scene-filter-wrap').hidden = !scenes.size && !puzzles.size;
    $('source-inventory').hidden = !corpus;
    $('about-files').hidden = !corpus;
    $('source-counts').replaceChildren(...Array.from(sourceLabels, ([name, label]) =>
      element('li', '', label + ' · ' + name + ' · ' + count.format(sourceCounts.get(name)) + ' 条')));
    if (corpus) {
      const sizes = [
        count.format(corpus.originalCount) + ' 个不同英文键',
        count.format(corpus.variantCount) + ' 个英文键对应多种中文写法',
        count.format(corpus.overlayCount) + ' 条仅中文的场景文本',
        count.format(scenes.size) + ' 个带编号的场景',
      ];
      $('corpus-scope').textContent = sizes.join(' · ');
      $('about-files').textContent = '已加载 ' + corpus.files.map(({ name }) => name).join('、') + '。';
    } else {
      $('source-inventory').open = false;
      $('corpus-scope').textContent = '';
      $('about-files').textContent = '';
    }
  }

  function feedback(text = '') {
    $('import-feedback').textContent = text;
    $('import-feedback').hidden = !text;
  }

  async function importFiles(input, folder) {
    if (!input.files.length) return;
    const ticket = ++loadTicket;
    loading = true;
    feedback('正在读取本机文件…');
    refreshImports();
    try {
      const selection = Array.from(input.files);
      const names = new Set(selection.map((file) => file.name.toLowerCase()));
      const candidates = importedFiles.filter((file) => !names.has(file.name.toLowerCase())).concat(selection);
      const imported = await read(candidates, { folder });
      if (ticket !== loadTicket) return;
      const accepted = new Set(imported.files.map(({ name }) => name.toLowerCase()));
      if (!selection.some((file) => accepted.has(file.name.toLowerCase()))) {
        throw new Error('这次没有选中可识别的《憎恶之影》汉化文件。');
      }
      if (importedFiles.some((file) => !accepted.has(file.name.toLowerCase()))) {
        throw new Error('这组文件不能与此前导入的文件一并读取。');
      }
      importedFiles = candidates.filter((file) => accepted.has(file.name.toLowerCase()));
      corpus = imported;
      hostedLoaded = false;
      hostedSkipped = true;
      populateFilters();
      findResults();
      feedback(corpus.missing.length ? '还可以添加 ' + corpus.missing.join('、') + '。' : '');
    } catch (error) {
      if (ticket === loadTicket) feedback(error.message + (corpus ? '此前导入的正文仍可阅读。' : ''));
    } finally {
      if (ticket === loadTicket) {
        input.value = '';
        loading = false;
        refreshImports();
      }
    }
  }

  async function loadHosted() {
    if (!hosted || !hosted.isUnlocked() || corpus || loading || hostedSkipped) return;
    const ticket = ++loadTicket;
    loading = true;
    feedback('正在从博客载入托管正文…');
    refreshImports();
    try {
      const data = await hosted.get('loathing');
      if (ticket !== loadTicket) return;
      corpus = {
        files: data.files,
        originalCount: data.originalCount,
        variantCount: data.variantCount,
        overlayCount: data.overlayCount,
        missing: data.missing || [],
        records: data.records.map((record) => ({
          english: record.en,
          chinese: record.zh,
          sources: record.sources || [],
          contexts: record.contexts || [],
          indexed: normalize([record.en || '', record.zh || '', ...(record.contexts || [])].join('\n')),
        })),
      };
      hostedLoaded = true;
      populateFilters();
      findResults();
      feedback('');
    } catch (error) {
      if (ticket === loadTicket) feedback('托管正文载入失败：' + (error?.message || error));
    } finally {
      if (ticket === loadTicket) {
        loading = false;
        refreshImports();
      }
    }
  }

  chooseFolder.hidden = !('webkitdirectory' in folderInput);
  chooseFolder.addEventListener('click', () => folderInput.click());
  chooseFiles.addEventListener('click', () => fileInput.click());
  folderInput.addEventListener('change', () => importFiles(folderInput, true));
  fileInput.addEventListener('change', () => importFiles(fileInput, false));
  unload.addEventListener('click', () => {
    loadTicket += 1;
    corpus = null;
    importedFiles = [];
    folderInput.value = '';
    fileInput.value = '';
    loading = false;
    hostedLoaded = false;
    hostedSkipped = true;
    feedback();
    populateFilters();
    refreshImports();
    findResults();
    (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
  });

  $('all-text').addEventListener('click', () => {
    clearIndexHash();
    sourceFilter.value = '';
    sceneFilter.value = '';
    readIndexLocation({ clearSearch: true });
  });
  query.addEventListener('input', () => {
    if (indexEntry) {
      indexEntry = null;
      clearIndexHash();
      renderCatalog();
    }
    findResults();
  });
  $('search-form').addEventListener('submit', (event) => event.preventDefault());
  sourceFilter.addEventListener('change', findResults);
  sceneFilter.addEventListener('change', findResults);
  spoilers.checked = false;
  spoilers.addEventListener('change', () => readIndexLocation());
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#reader') readIndexLocation();
  });

  $('page-prev').addEventListener('click', () => selectResult((Math.floor(selected / pageSize) - 1) * pageSize));
  $('page-next').addEventListener('click', () => selectResult((Math.floor(selected / pageSize) + 1) * pageSize));
  $('page-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (pageNumber.checkValidity()) selectResult((pageNumber.valueAsNumber - 1) * pageSize);
  });
  $('line-prev').addEventListener('click', () => selectResult(selected - 1));
  $('line-next').addEventListener('click', () => selectResult(selected + 1));

  const modes = document.querySelectorAll('[data-mode]');
  for (const mode of modes) {
    mode.addEventListener('click', () => {
      $('parallel').dataset.readingMode = mode.dataset.mode;
      for (const option of modes) option.setAttribute('aria-pressed', String(option === mode));
    });
  }
  $('about-button').addEventListener('click', () => $('about').showModal());

  if (hosted) {
    chooseHosted.addEventListener('click', () => {
      hostedSkipped = false;
      loadHosted();
    });
    hosted.ready().then(() => {
      refreshImports();
      loadHosted();
    });
    window.addEventListener('hosted-unlocked', () => {
      hostedSkipped = false;
      refreshImports();
      loadHosted();
    });
    window.addEventListener('hosted-locked', () => {
      if (!hostedLoaded) return;
      loadTicket += 1;
      corpus = null;
      importedFiles = [];
      hostedLoaded = false;
      loading = false;
      feedback();
      populateFilters();
      findResults();
      refreshImports();
    });
  }

  const mobile = matchMedia('(max-width: 650px)');
  $('shelf-nav').open = !mobile.matches;
  mobile.addEventListener('change', ({ matches }) => { $('shelf-nav').open = !matches; });
  readIndexLocation();
})();
