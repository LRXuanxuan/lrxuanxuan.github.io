(() => {
  'use strict';
  if (window.ARCHIVE_STORY_ACTIVE) return;

  const byId = new Map([
    ...(window.GAME_LIBRARY_INDEX || []),
    ...(window.SHADOWS_COMBAT_INDEX || []),
    ...(window.SHADOWS_ENDINGS_INDEX || []),
  ].map((entry) => [entry.id, entry]));
  const index = Array.from(byId.values());
  const { read, normalize, matchReferences } = window.LOCAL_STORY_CORPUS;
  const hosted = window.HOSTED_CORPUS;
  const categoryNames = {
    places: '地点',
    enemies: '敌方角色',
    allies: '友方角色',
    people: '非玩家角色',
    'other-characters': '其他角色',
    paths: '职业与路线',
    chapters: '章节',
    encounters: '随机事件',
    endings: '结局',
  };
  const roleCategories = { enemy: 'enemies', ally: 'allies', npc: 'people', other: 'other-characters' };
  const characterCategories = new Set(Object.values(roleCategories));
  const characterRoles = new Map(index.filter((entry) => characterCategories.has(entry.category)).map((entry) => [
    entry,
    new Set([entry.category, ...(entry.states || []).map(({ role }) => roleCategories[role]).filter(Boolean)]),
  ]));
  const characterKinds = {
    quest: '任务',
    dialogue: '对话',
    narration: '旁白',
    description: '描写',
    other: '其他字段',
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
  const kindFilter = $('kind-filter');
  const stateFilter = $('character-state');
  const exactButton = $('character-exact');
  const mentionsButton = $('character-mentions');
  const recordList = $('record-list');
  const spoilers = $('show-spoilers');
  const folderInput = $('folder-input');
  const fileInput = $('file-input');
  const chooseFolder = $('choose-folder');
  const chooseFiles = $('choose-files');
  const chooseHosted = $('choose-hosted');
  const unload = $('unload');
  const pageNumber = $('page-number');

  let sceneTitles = {};
  let corpus = null;
  let importedFiles = [];
  let results = [];
  let selected = -1;
  let sourceLabels = new Map();
  let scenesByRecord = new Map();
  let indexEntry = null;
  let indexCategory = null;
  let activeCategory = null;
  let indexMode = 'exact';
  let focusIndexAfterNavigation = false;
  let endingsRevealed = false;
  let loadTicket = 0;
  let loading = false;
  let loadingHosted = false;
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

  function navigateIndexOnClick(link, { focusIndex = false } = {}) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (focusIndex && matchMedia('(max-width: 650px)').matches) focusIndexAfterNavigation = true;
      if (location.hash === link.hash) {
        event.preventDefault();
        readIndexLocation();
      }
    });
  }

  const categoryGroups = Object.entries(categoryNames).map(([key, label]) => {
    const details = element('details', 'catalog');
    const summary = element('summary', '', label);
    const total = element('span');
    const list = element('ul');
    summary.append(total);
    details.append(summary);
    const action = key === 'endings' ? button('', () => toggleEndings()) : null;
    if (action) {
      action.className = 'quiet catalog-action';
      details.append(action);
    }
    details.append(list);
    $('categories').append(details);
    const entries = index.filter((entry) => entry.category === key || characterRoles.get(entry)?.has(key));
    return { key, details, total, list, action, entries };
  });
  const categoriesById = new Map(categoryGroups.map((group) => [group.key, group]));
  const shortcuts = document.querySelectorAll('.shelf-shortcuts a');
  for (const link of shortcuts) {
    link.hash = 'category=' + link.dataset.category;
    navigateIndexOnClick(link);
  }

  function visibleIndex(entry) {
    if (entry.category === 'endings') return spoilers.checked || endingsRevealed;
    return !entry.spoiler || spoilers.checked;
  }

  function isEndingLocked() {
    return (indexCategory === 'endings' || indexEntry?.category === 'endings') && !spoilers.checked && !endingsRevealed;
  }

  function verifiedRecords(entry, state = null) {
    return corpus?.verifiedRecords?.get(state?.id || entry.id) || [];
  }

  function isCharacterEntry() {
    return characterCategories.has(indexEntry?.category);
  }

  function allowsEntryLookup(entry) {
    return !(entry.refs?.length && entry.localQuery === '');
  }

  function stateName(state) {
    return window.ARCHIVE_LABELS.text(state.zh,state.en);
  }

  function selectedCharacterState() {
    if (isCharacterEntry() && indexMode === 'exact' && stateFilter.value) {
      return indexEntry.states?.find(({ id }) => id === stateFilter.value);
    }
    return null;
  }

  function applyCharacterEvidence() {
    const character = isCharacterEntry() && visibleIndex(indexEntry);
    $('character-modes').hidden = !character;
    exactButton.setAttribute('aria-pressed', String(indexMode === 'exact'));
    mentionsButton.setAttribute('aria-pressed', String(indexMode === 'mentions'));

    const roles = $('character-roles');
    const roleLabels = character ? Array.from(characterRoles.get(indexEntry), (key) => categoryNames[key]) : [];
    roles.hidden = roleLabels.length < 2;
    roles.textContent = roleLabels.length > 1 ? '角色身份 · ' + roleLabels.join('、') : '';

    const previousState = stateFilter.value;
    const states = character ? (indexEntry.states || []) : [];
    stateFilter.replaceChildren(new Option('全部状态', ''), ...states.map((state) => {
      const role = categoryNames[roleCategories[state.role]];
      return new Option([stateName(state), role].filter(Boolean).join(' · '), state.id);
    }));
    stateFilter.value = states.some(({ id }) => id === previousState) ? previousState : '';
    $('character-state-wrap').hidden = !states.length || indexMode !== 'exact';

    const previousKind = kindFilter.value;
    const available = new Set();
    if (character && indexMode === 'exact') {
      const evidenceId = selectedCharacterState()?.id || indexEntry.id;
      for (const kinds of corpus?.verifiedKinds?.get(evidenceId)?.values() || []) {
        for (const kind of kinds) available.add(kind);
      }
    }
    kindFilter.replaceChildren(new Option('全部类型', ''), ...Object.entries(characterKinds)
      .filter(([kind]) => available.has(kind))
      .map(([kind, label]) => new Option(label, kind)));
    kindFilter.value = available.has(previousKind) ? previousKind : '';
    $('kind-filter-wrap').hidden = !available.size;
  }

  function setIndexQuery() {
    query.value = indexEntry && !isCharacterEntry() && visibleIndex(indexEntry)
      && allowsEntryLookup(indexEntry) && !verifiedRecords(indexEntry).length
      ? (indexEntry.localQuery || indexEntry.en)
      : '';
  }

  function toggleEndings() {
    const focusIsInResults = recordList.contains(document.activeElement);
    endingsRevealed = !endingsRevealed;
    if (indexEntry?.category === 'endings' && !verifiedRecords(indexEntry).length) setIndexQuery();
    renderCatalog();
    findResults();
    if (focusIsInResults) {
      const focus = recordList.querySelector('button') || categoriesById.get('endings').action;
      focus.focus({ preventScroll: true });
    }
  }

  function renderCatalog() {
    $('all-text').setAttribute('aria-current', String(!indexEntry && !indexCategory));
    for (const link of shortcuts) {
      link.setAttribute('aria-current', String(link.hash === '#category=' + activeCategory));
    }
    for (const group of categoryGroups) {
      const entries = group.entries.filter(visibleIndex);
      group.total.textContent = count.format(group.key === 'endings' ? group.entries.length : entries.length);
      if (group.action) {
        group.action.hidden = spoilers.checked || !group.entries.length;
        group.action.textContent = endingsRevealed ? '隐藏结局' : '展开结局（含剧透）';
      }
      group.list.replaceChildren(...entries.map((entry) => {
        const link = element('a', '', entry.zh || entry.en);
        window.ARCHIVE_LABELS.original(link,entry.zh,entry.en);
        link.href = '#entry=' + encodeURIComponent(entry.id) +
          (group.key === entry.category ? '' : '&category=' + encodeURIComponent(group.key));
        link.title = [entry.en, entry.scope].filter(Boolean).join(' · ');
        navigateIndexOnClick(link, { focusIndex: true });
        if (indexEntry === entry && activeCategory === group.key) link.setAttribute('aria-current', 'true');
        const item = element('li');
        item.append(link);
        return item;
      }));
    }
  }

  function readIndexLocation({ clearSearch = false } = {}) {
    const params = new URLSearchParams(location.hash.slice(1));
    const previousSelection = indexEntry || indexCategory;
    indexEntry = byId.get(params.get('entry')) || null;
    const requestedCategory = categoriesById.get(params.get('category'));
    indexCategory = indexEntry ? null : requestedCategory?.key || null;
    const belongsToRequested = indexEntry && requestedCategory?.entries.includes(indexEntry);
    activeCategory = belongsToRequested ? requestedCategory.key : (indexEntry?.category || indexCategory);
    indexMode = isCharacterEntry() && params.get('view') === 'mentions' ? 'mentions' : 'exact';
    const group = categoriesById.get(activeCategory);
    if (group) {
      $('shelf-nav').open = true;
      if (matchMedia('(max-width: 650px)').matches) {
        for (const other of categoryGroups) other.details.open = false;
      }
      group.details.open = true;
    }
    if (indexEntry || indexCategory || previousSelection || clearSearch) {
      setIndexQuery();
      sourceFilter.value = '';
      sceneFilter.value = '';
      kindFilter.value = '';
      stateFilter.value = '';
    }
    renderCatalog();
    applyCharacterEvidence();
    findResults();
    if (focusIndexAfterNavigation) {
      focusIndexAfterNavigation = false;
      $('index-title').focus({ preventScroll: true });
      $('index-title').scrollIntoView({ block: 'start' });
    }
  }

  function selectCharacterMode(mode) {
    if (!isCharacterEntry() || mode === indexMode) return;
    const params = new URLSearchParams(location.hash.slice(1));
    if (mode === 'mentions') params.set('view', mode);
    else params.delete('view');
    history.pushState(null, '', '#' + params);
    indexMode = mode;
    applyCharacterEvidence();
    findResults();
  }

  function clearIndexHash() {
    const url = new URL(location.href);
    const params = new URLSearchParams(url.hash.slice(1));
    if (params.has('entry') || params.has('category')) {
      url.hash = '';
      history.replaceState(null, '', url);
    }
  }

  function findResults() {
    const isLocked = isEndingLocked() || (indexEntry && !visibleIndex(indexEntry));
    const state = selectedCharacterState();
    const matched = indexEntry ? verifiedRecords(indexEntry, state) : [];
    const onlyLinked = indexEntry && !allowsEntryLookup(indexEntry);
    let candidates = matched.length || onlyLinked ? matched : corpus?.records;
    const kinds = isCharacterEntry() && corpus?.verifiedKinds?.get(state?.id || indexEntry.id);
    if (isCharacterEntry()) {
      candidates = matched;
      if (indexMode === 'mentions') {
        const linked = new Set(matched);
        const lookups = [indexEntry.zh, indexEntry.en, indexEntry.localQuery]
          .filter(Boolean).map((name) => normalize(name).trim()).filter(Boolean);
        candidates = corpus?.records.filter((record) =>
          !linked.has(record) && lookups.some((lookup) => record.indexed.includes(lookup)),
        );
      }
    }
    if (indexCategory) {
      const entries = categoriesById.get(indexCategory).entries.filter(visibleIndex);
      candidates = Array.from(new Set(entries.flatMap(verifiedRecords)));
    }
    const terms = normalize(query.value).trim().split(/\s+/u).filter(Boolean);
    const source = sourceFilter.value;
    const scene = sceneFilter.value;
    const kind = kindFilter.value;
    results = !candidates || isLocked ? [] : candidates.filter((record) =>
      (!source || record.sources.includes(source)) &&
      (!scene || scenesByRecord.get(record)?.includes(scene)) &&
      (!kind || kinds?.get(record)?.has(kind)) &&
      terms.every((term) => record.indexed.includes(term)),
    );
    selected = results.length ? 0 : -1;
    renderResults();
    recordList.scrollTop = 0;
    renderReader();
  }

  function renderResults() {
    const focused = recordList.contains(document.activeElement);
    const lockedEnding = isEndingLocked();
    const isLocked = lockedEnding || (indexEntry && !visibleIndex(indexEntry));
    const state = selectedCharacterState();
    const label = state ? indexEntry.zh + ' · ' + stateName(state) : (indexEntry?.zh || categoryNames[indexCategory]);
    let matchKind = indexEntry && allowsEntryLookup(indexEntry) && !verifiedRecords(indexEntry).length
      ? '关联词命中' : '本机正文字段';
    if (isCharacterEntry()) matchKind = indexMode === 'mentions' ? '关键词提及' : '关联原文';
    const matchPrefix = label && !isLocked ? label + ' · ' + matchKind + ' ' : '';
    const status = $('index-status');
    recordList.replaceChildren();
    $('pagination').hidden = results.length <= pageSize;
    if (!results.length) {
      status.textContent = lockedEnding ? '结局 · ' + count.format(categoriesById.get('endings').entries.length) + ' 项'
        : (isLocked ? '剧透索引' : (matchPrefix ? matchPrefix.trim() : '全部正文'));
      const message = element('li', 'empty-list');
      if (lockedEnding) {
        const reveal = button('展开结局（含剧透）', toggleEndings);
        reveal.className = 'quiet';
        message.append(reveal);
      } else if (isLocked) {
        message.textContent = '启用「显示剧透条目」后可继续。';
      } else if (!corpus) {
        message.textContent = loadingHosted ? '正在载入托管正文…' : '载入托管正文或导入本机文本后即可阅读。';
      } else if (indexEntry && !verifiedRecords(indexEntry, state).length
        && ((isCharacterEntry() && indexMode === 'exact') || !allowsEntryLookup(indexEntry))) {
        message.textContent = '当前文件未匹配到该条目已核对的正文字段。';
      } else if (characterCategories.has(indexCategory)) {
        message.textContent = '可从目录选择单个角色，查看关联原文与关键词提及。';
      } else {
        message.textContent = '没有匹配的文本。';
      }
      recordList.append(message);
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
      if (isCharacterEntry() && indexMode === 'exact') {
        const evidenceId = state?.id || indexEntry.id;
        const kindLabels = Array.from(corpus.verifiedKinds?.get(evidenceId)?.get(record) || [], (kind) => characterKinds[kind]).filter(Boolean);
        if (kindLabels.length) control.append(element('small', 'record-kinds', kindLabels.join(' · ')));
      }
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
    empty.textContent = isEndingLocked() ? '从正文索引展开结局后可继续。'
      : (indexEntry && !visibleIndex(indexEntry)
        ? '这个索引含有剧透。启用「显示剧透条目」后继续。'
        : '没有与当前条件匹配的正文。');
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
      count.format(corpus.files.length) + (hostedLoaded ? ' 个托管来源文件' : ' 个本机文件'),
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
      group.label = '场景';
      const options = Array.from(scenes, id => {
        const label = sceneTitles[id];
        const option = new Option(label ? window.ARCHIVE_LABELS.text(label.zh,label.en) : id,'scene:'+id);
        option.title = [label?.en || id, label?.source==='editorial' ? '编目译名' : ''].filter(Boolean).join(' · ');
        return option;
      }).sort((a,b)=>a.text.localeCompare(b.text,'zh-CN'));
      group.append(...options);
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
      $('about-files').textContent = (hostedLoaded ? '托管来源：' : '本机文件：') + corpus.files.map(({ name }) => name).join('、') + '。';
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

  function applyCorpus(next, fromHosted = false) {
    const wasVerified = Boolean(indexEntry && verifiedRecords(indexEntry).length);
    corpus = next;
    hostedLoaded = fromHosted;
    if (indexEntry && !isCharacterEntry() && wasVerified !== Boolean(verifiedRecords(indexEntry).length)) setIndexQuery();
    populateFilters();
    applyCharacterEvidence();
    findResults();
  }

  async function loadHosted() {
    if (!hosted?.isUnlocked() || corpus || loading || hostedSkipped) return;
    const ticket = ++loadTicket;
    loading = true;
    loadingHosted = true;
    feedback('正在从博客载入托管正文…');
    refreshImports();
    findResults();
    try {
      const data = await hosted.get('loathing');
      if (ticket !== loadTicket) return;
      const records = data.records.map(({ en, zh, sources = [], contexts = [] }) => ({
        english: en,
        chinese: zh,
        sources,
        contexts,
        indexed: normalize([en || '', zh || '', ...contexts].join('\n')),
      }));
      const evidence = await matchReferences(records, index);
      if (ticket !== loadTicket) return;
      applyCorpus({ ...data, records, ...evidence }, true);
      feedback();
    } catch (error) {
      if (ticket === loadTicket) feedback('托管正文载入失败：' + (error?.message || error));
    } finally {
      if (ticket === loadTicket) {
        loading = false;
        loadingHosted = false;
        refreshImports();
        if (!corpus) findResults();
      }
    }
  }

  async function importFiles(input, folder) {
    if (!input.files.length) return;
    const ticket = ++loadTicket;
    loading = true;
    loadingHosted = false;
    feedback('正在读取本机文件…');
    refreshImports();
    try {
      const selection = Array.from(input.files);
      const names = new Set(selection.map((file) => file.name.toLowerCase()));
      const candidates = importedFiles.filter((file) => !names.has(file.name.toLowerCase())).concat(selection);
      const imported = await read(candidates, { folder, indexEntries: index });
      if (ticket !== loadTicket) return;
      const accepted = new Set(imported.files.map(({ name }) => name.toLowerCase()));
      if (!selection.some((file) => accepted.has(file.name.toLowerCase()))) {
        throw new Error('这次没有选中可识别的《憎恶之影》汉化文件。');
      }
      if (importedFiles.some((file) => !accepted.has(file.name.toLowerCase()))) {
        throw new Error('这组文件不能与此前导入的文件一并读取。');
      }
      importedFiles = candidates.filter((file) => accepted.has(file.name.toLowerCase()));
      hostedSkipped = true;
      applyCorpus(imported);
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

  chooseFolder.hidden = !('webkitdirectory' in folderInput);
  chooseFolder.addEventListener('click', () => folderInput.click());
  chooseFiles.addEventListener('click', () => fileInput.click());
  folderInput.addEventListener('change', () => importFiles(folderInput, true));
  fileInput.addEventListener('change', () => importFiles(fileInput, false));
  unload.addEventListener('click', () => {
    loadTicket += 1;
    importedFiles = [];
    folderInput.value = '';
    fileInput.value = '';
    loading = false;
    loadingHosted = false;
    hostedSkipped = true;
    feedback();
    applyCorpus(null);
    refreshImports();
    (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
  });

  $('all-text').addEventListener('click', () => {
    clearIndexHash();
    sourceFilter.value = '';
    sceneFilter.value = '';
    readIndexLocation({ clearSearch: true });
  });
  query.addEventListener('input', () => {
    if (indexEntry && !isCharacterEntry() && allowsEntryLookup(indexEntry)
      && !verifiedRecords(indexEntry).length && visibleIndex(indexEntry)) {
      indexEntry = null;
      activeCategory = null;
      clearIndexHash();
      renderCatalog();
    }
    findResults();
  });
  $('search-form').addEventListener('submit', (event) => event.preventDefault());
  sourceFilter.addEventListener('change', findResults);
  sceneFilter.addEventListener('change', findResults);
  kindFilter.addEventListener('change', findResults);
  stateFilter.addEventListener('change', () => {
    applyCharacterEvidence();
    findResults();
  });
  exactButton.addEventListener('click', () => selectCharacterMode('exact'));
  mentionsButton.addEventListener('click', () => selectCharacterMode('mentions'));
  spoilers.checked = false;
  spoilers.addEventListener('change', () => {
    if (!spoilers.checked) endingsRevealed = false;
    if (indexEntry && !isCharacterEntry() && !verifiedRecords(indexEntry).length) setIndexQuery();
    renderCatalog();
    applyCharacterEvidence();
    findResults();
  });
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#reader') readIndexLocation();
  });
  $('return-to-categories').addEventListener('click', (event) => {
    event.preventDefault();
    $('game-categories').focus({ preventScroll: true });
    $('game-categories').scrollIntoView({ block: 'start' });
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
      if (loadingHosted) {
        loadTicket += 1;
        loading = false;
        loadingHosted = false;
      } else if (!hostedLoaded) {
        refreshImports();
        return;
      }
      feedback();
      applyCorpus(null);
      refreshImports();
    });
  }

  window.ARCHIVE_LABELS.metadata('shadows').then(meta => {
    sceneTitles = meta.scenes || {};
    for (const entry of index) {
      Object.assign(entry,window.ARCHIVE_LABELS.rename(entry,meta.names));
      for (const state of entry.states || []) Object.assign(state,window.ARCHIVE_LABELS.rename(state,meta.names));
    }
    populateFilters();
    renderCatalog();
    applyCharacterEvidence();
  });
  window.addEventListener('archive-tag-change', () => { populateFilters(); applyCharacterEvidence(); });
  const mobile = matchMedia('(max-width: 650px)');
  $('shelf-nav').open = !mobile.matches;
  mobile.addEventListener('change', ({ matches }) => { $('shelf-nav').open = !matches || Boolean(indexEntry || indexCategory); });
  readIndexLocation();
})();
