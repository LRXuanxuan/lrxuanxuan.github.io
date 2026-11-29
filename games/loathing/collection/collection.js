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
  const roles = { enemy: '敌人', ally: '队友', npc: 'NPC', other: '其他角色' };
  const kinds = { quest: '任务与分支', dialogue: '对话', narration: '旁白与结果', description: '角色描写', other: '其他字段' };
  const characterOrder = new Intl.Collator('zh-CN');
  const $ = (id) => document.getElementById(id);
  const query = $('query');
  const list = $('record-list');
  const pageInput = $('page-number');
  const folderInput = $('folder-input');
  const fileInput = $('file-input');
  const chooseFolder = $('choose-folder');
  const chooseFiles = $('choose-files');
  const chooseHosted = $('choose-hosted');
  const hosted = window.HOSTED_CORPUS;
  const groups = $('groups');
  const count = new Intl.NumberFormat('zh-CN');
  const pageSize = 16;
  const normalize = (text) => String(text ?? '').normalize('NFKC').toLowerCase();
  const filePattern = /\.(json5?|txt|csv|tsv|assets)$/iu;

  const gameState = new Map(keys.map((id) => [id, {
    files: new Map(), corpus: null, category: '', query: '', mode: 'parallel',
    rows: [], characters: new Map(), view: 'texts', role: '', characterQuery: '',
    characterLimit: pageSize, character: '', characterStatus: '', relation: 'official', kind: '',
    ticket: 0, loading: false, fromHosted: false, skipHosted: false, feedback: '',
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
        state.view = 'texts';
        renderGroups();
        renderCharacters();
        filter();
        if (matchMedia('(max-width: 650px)').matches) $('shelf-nav').open = false;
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
    chooseHosted.hidden = !hosted || Boolean(state.corpus);
    chooseHosted.disabled = state.loading;
    $('unload').hidden = !state.loading && !state.corpus;
    $('feedback').hidden = !state.feedback;
    $('feedback').textContent = state.feedback;
    $('inventory').hidden = !state.corpus;
    $('mobile-import').textContent = state.corpus ? '管理文件' : '导入本机文件';
    $('reader-intro').hidden = Boolean(state.corpus);
    $('source-details').hidden = !state.corpus;
    if (!state.corpus) return;

    const files = state.corpus.files || [];
    const pairs = state.rows.filter(({ record }) => record.en !== null && record.en !== undefined &&
      record.zh !== null && record.zh !== undefined).length;
    $('inventory').textContent = (state.fromHosted ? '在线馆藏 · ' : '') + count.format(state.rows.length) + ' 条文字 · ' +
      count.format(pairs) + ' 条中英配对 · ' + count.format(files.length) + ' 份来源';
    $('unload').textContent = state.fromHosted ? '关闭在线正文' : '卸载本机正文';
    $('source-notices').replaceChildren(...(state.corpus.notices || []).map((note) => element('li', note)));
    const shownFiles = files.slice(0, 60);
    const fileNodes = shownFiles.map((name) => element('li', name));
    if (files.length > shownFiles.length) {
      fileNodes.push(element('li', '另有 ' + count.format(files.length - shownFiles.length) + ' 份来源文件。'));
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
    $('import-hint').textContent = (hosted ? '在线正文免登录。使用本机正文时，' : '') + profile.hint;
    $('import-path').textContent = profile.path;
    $('source-details').open = false;
    query.value = state.query;
    setMode(state.mode);
    renderGroups();
    renderSources();
    renderCharacters();
    filter();
    loadHosted(id);
  }

  function characterScope({ label, zh, en, aliases = [], records = [] }) {
    const names = [...new Set([zh, label, en, ...aliases].filter(Boolean).map(normalize)
      .filter((name) => name.trim().length > 1))];
    const related = new Map();
    for (const { id, kind } of records) {
      if (!related.has(id)) related.set(id, new Set());
      related.get(id).add(Object.hasOwn(kinds, kind) ? kind : 'other');
    }
    return { names, related };
  }

  function indexCharacters(input) {
    const characters = new Map();
    for (const character of input) {
      if (!character.id || !Object.hasOwn(roles, character.role)) continue;
      const label = character.zh || character.label || character.en;
      if (!label) continue;
      const states = new Map();
      const allRoles = new Set([character.role]);
      for (const state of character.states || []) {
        const name = state.zh || state.label || state.en;
        if (!state.id || !name) continue;
        if (Object.hasOwn(roles, state.role)) allRoles.add(state.role);
        states.set(state.id, { ...state, label: name, ...characterScope(state) });
      }
      const records = [...character.records || [], ...[...states.values()].flatMap((state) => state.records || [])];
      const aliases = [...character.aliases || [], ...[...states.values()].flatMap(({ zh, label, en }) => [zh, label, en])];
      characters.set(character.id, { ...character, label, states, allRoles,
        ...characterScope({ ...character, label, records, aliases }) });
    }
    return new Map([...characters].sort(([, a], [, b]) => characterOrder.compare(a.label, b.label)));
  }

  function containsName(text, name) {
    if (/\p{Script=Han}/u.test(name)) return text.includes(name);
    let offset = text.indexOf(name);
    while (offset !== -1) {
      const word = /[\p{L}\p{N}_]/u;
      if (!word.test(text[offset - 1] || '') && !word.test(text[offset + name.length] || '')) return true;
      offset = text.indexOf(name, offset + name.length);
    }
    return false;
  }

  function renderCharacters() {
    const state = gameState.get(active);
    const inCharacters = state.view === 'characters';
    const character = inCharacters && state.characters.get(state.character);
    $('all-texts').setAttribute('aria-pressed', String(!inCharacters));
    $('by-character').setAttribute('aria-pressed', String(inCharacters));
    $('characters').hidden = !inCharacters;
    $('character-picker').hidden = Boolean(character);
    $('character-detail').hidden = !character;
    $('search-form').hidden = inCharacters && !character;
    $('result-status').hidden = inCharacters && !character;
    list.hidden = inCharacters && !character;
    if (!inCharacters) return;
    if (character) {
      const name = $('character-name');
      name.replaceChildren(element('span', character.label));
      if (character.en && character.en !== character.label) name.append(element('small', character.en));
      name.append(element('small', [...character.allRoles].map((role) => roles[role]).join(' / '), 'character-role-label'));
      const statusControls = $('character-statuses');
      statusControls.hidden = !character.states.size;
      statusControls.replaceChildren(...[['', '全部状态'], ...[...character.states]
        .map(([id, state]) => [id, state.label + (state.role && state.role !== character.role ? ' · ' + roles[state.role] : '')])]
        .map(([id, label]) => {
          const control = button(label, () => {
            state.characterStatus = id;
            state.kind = '';
            renderCharacters();
            filter();
            statusControls.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
          }, 'quiet');
          control.setAttribute('aria-pressed', String(id === state.characterStatus));
          return control;
        }));
      for (const control of $('character-relations').querySelectorAll('button')) {
        control.setAttribute('aria-pressed', String(control.dataset.relation === state.relation));
      }
      const possible = new Set();
      const scope = character.states.get(state.characterStatus) || character;
      for (const group of scope.related.values()) for (const kind of group) possible.add(kind);
      const typeControls = $('character-kinds');
      typeControls.hidden = state.relation !== 'official' || possible.size < 2;
      typeControls.replaceChildren(...[['', '全部类型'], ...Object.entries(kinds).filter(([id]) => possible.has(id))]
        .map(([id, label]) => {
          const control = button(label, () => {
            state.kind = id;
            for (const entry of typeControls.querySelectorAll('button')) {
              entry.setAttribute('aria-pressed', String(entry === control));
            }
            filter();
          }, 'quiet');
          control.setAttribute('aria-pressed', String(id === state.kind));
          return control;
        }));
      return;
    }

    const roleCounts = new Map();
    for (const { allRoles } of state.characters.values()) {
      for (const role of allRoles) roleCounts.set(role, (roleCounts.get(role) || 0) + 1);
    }
    const roleBox = $('character-roles');
    roleBox.replaceChildren(...[['', '全部'], ...Object.entries(roles)].map(([id, label]) => {
      const total = id ? roleCounts.get(id) || 0 : state.characters.size;
      const control = button(undefined, () => {
        state.role = id;
        state.characterLimit = pageSize;
        renderCharacters();
        $('character-roles').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      }, 'quiet');
      control.setAttribute('aria-pressed', String(id === state.role));
      control.append(element('span', label));
      if (state.corpus) control.append(element('small', count.format(total)));
      return control;
    }));
    const nameQuery = $('character-query');
    nameQuery.value = state.characterQuery;
    nameQuery.disabled = !state.corpus;
    const terms = normalize(state.characterQuery).trim().split(/\s+/u).filter(Boolean);
    const characters = [...state.characters.values()].filter(({ allRoles, names }) =>
      (!state.role || allRoles.has(state.role)) && terms.every((term) => names.some((name) => name.includes(term))));
    $('character-status').textContent = state.corpus
      ? characters.length ? count.format(characters.length) + ' 位角色' : '当前文件中没有符合条件的角色。'
      : state.loading ? '正在载入文字与角色…' : '载入在线正文或导入本机文件后可查看角色。';
    $('character-list').replaceChildren(...characters.slice(0, state.characterLimit).map((character) => {
      const item = element('li');
      const control = button(undefined, () => {
        state.character = character.id;
        state.characterStatus = '';
        state.relation = 'official';
        state.kind = '';
        state.query = '';
        query.value = '';
        renderCharacters();
        filter();
        $('back-to-characters').focus({ preventScroll: true });
      }, 'character-button');
      const names = element('span', character.label);
      if (character.en && character.en !== character.label) {
        const english = element('small', character.en);
        english.lang = 'en';
        names.append(english);
      }
      const role = state.role || character.role;
      control.append(names, element('small', roles[role], 'character-role-label'));
      item.append(control);
      return item;
    }));
    $('more-characters').hidden = characters.length <= state.characterLimit;
  }

  function filter() {
    const state = gameState.get(active);
    const terms = normalize(state.query).trim().split(/\s+/u).filter(Boolean);
    const inCharacters = state.view === 'characters';
    const character = inCharacters && state.characters.get(state.character);
    let candidates;
    if (character) {
      const scope = character.states.get(state.characterStatus) || character;
      candidates = state.rows.filter(({ record, nameText }) => state.relation === 'official'
        ? scope.related.has(record.id) && (!state.kind || scope.related.get(record.id).has(state.kind))
        : !character.related.has(record.id) && scope.names.some((name) => containsName(nameText, name)));
    } else {
      candidates = inCharacters ? [] : state.rows.filter(({ record }) =>
        !state.category || (record.category || 'other') === state.category);
    }
    results = terms.length ? candidates.filter(({ indexText }) => terms.every((term) => indexText.includes(term))) : candidates;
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
    const isCharacter = state.view === 'characters' && state.character;
    const scope = isCharacter
      ? (state.relation === 'mentions' ? '名字提及' : '来源关联') + ' · '
      : state.category ? activeCategoryLabel(state, state.category) + ' · ' : '';
    if (!results.length) {
      status.textContent = state.corpus ? scope + '0 条' : '本机文字';
      const empty = isCharacter && state.relation === 'official' && !state.query && !state.kind
        ? '当前文件没有可关联的正文字段。可以查看名字提及。' : '没有匹配的文本。';
      list.append(element('li', state.corpus ? empty :
        '选择本机目录或文字文件后显示。', 'empty-list'));
      return;
    }

    const page = Math.floor(selected / pageSize);
    const start = page * pageSize;
    const pages = Math.ceil(results.length / pageSize);
    list.start = start + 1;
    status.textContent = scope + count.format(results.length) + ' 条';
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
    $('reader-empty').hidden = !state.corpus || Boolean(record) ||
      (state.view === 'characters' && !state.character);
    $('back-to-index').hidden = !record;
    $('reading').hidden = !record;
    if (!record) return;

    const origin = record.source || '';
    const character = state.view === 'characters' ? state.characters.get(state.character) : undefined;
    const characterStatus = character?.states.get(state.characterStatus);
    const kindsForLine = state.relation === 'official' ? (characterStatus || character)?.related.get(record.id) : undefined;
    $('line-source').textContent = [
      '第 ' + count.format(selected + 1) + ' 条',
      character?.label,
      characterStatus?.label,
      ...(kindsForLine ? [...kindsForLine].map((kind) => kinds[kind]) : []),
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
    renderCharacters();

    try {
      const corpus = await adapters[game].read(replacement.values());
      if (state.ticket !== ticket) return;
      if (!corpus.records.length) throw new Error((corpus.notices || []).join(' ') || '所选文件没有可读的文字。');
      if (!await prepareCorpus(game, state, ticket, corpus)) return;
      state.files = replacement;
      state.fromHosted = false;
      state.skipHosted = true;
      state.feedback = '';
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
          renderCharacters();
          filter();
        }
      }
    }
  }

  async function prepareCorpus(game, state, ticket, corpus, characterIndex = corpus.characters || []) {
    const rows = corpus.records.map((record) => {
      const nameText = normalize([record.en, record.zh].join('\n'));
      return {
        record, nameText,
        indexText: [nameText, normalize([record.label, record.source, record.context].join('\n'))].join('\n'),
      };
    });
    const records = new Set(rows.map(({ record }) => record.id));
    const onlyPresent = ({ states, ...entry }) => ({
      ...entry,
      records: (entry.records || []).filter(({ id }) => records.has(id)),
      states: (states || []).map(onlyPresent),
    });
    let characters = characterIndex.map(onlyPresent);
    if (game === 'west' && window.WEST_CHARACTER_INDEX?.length) {
      const { verifiedKinds } = await window.LOCAL_STORY_CORPUS.matchReferences(corpus.records,
        window.WEST_CHARACTER_INDEX, (record) => record.en);
      const addRecords = ({ refs, ...entry }) => ({
        ...entry,
        records: [...verifiedKinds.get(entry.id) || []].flatMap(([record, types]) =>
          (types.size ? [...types] : ['other']).map((kind) => ({ id: record.id, kind }))),
      });
      characters = window.WEST_CHARACTER_INDEX.map(({ states, ...character }) => ({
        ...addRecords(character),
        states: (states || []).map(addRecords),
      }));
    }
    if (state.ticket !== ticket) return false;
    state.corpus = corpus;
    state.rows = rows;
    state.characters = indexCharacters(characters);
    if (!state.characters.has(state.character)) state.character = '';
    if (!state.characters.get(state.character)?.states.has(state.characterStatus)) state.characterStatus = '';
    return true;
  }

  async function hostedCharacters(game) {
    if (game === 'west') return null;
    try {
      const response = await fetch('../hosted/characters/' + game + '.json?v=7');
      if (!response.ok) return null;
      const index = await response.json();
      return Array.isArray(index) ? index : null;
    } catch {
      return null;
    }
  }

  async function loadHosted(game) {
    if (!hosted) return;
    const state = gameState.get(game);
    if (state.corpus || state.loading || state.skipHosted) return;
    const ticket = ++state.ticket;
    state.loading = true;
    state.feedback = '正在载入在线正文…';
    renderSources();
    renderCharacters();
    try {
      const [corpus, characters] = await Promise.all([hosted.get(game), hostedCharacters(game)]);
      if (state.ticket !== ticket) return;
      if (!await prepareCorpus(game, state, ticket, corpus, characters || corpus.characters || [])) return;
      state.fromHosted = true;
      state.feedback = '';
    } catch {
      if (state.ticket === ticket) state.feedback = '在线正文暂时无法读取。可以重试或选择本机文件。';
    } finally {
      if (state.ticket === ticket) {
        state.loading = false;
        if (game === active) {
          renderGroups();
          renderSources();
          renderCharacters();
          filter();
        }
      }
    }
  }

  if (!keys.length) return;
  chooseFolder.hidden = !('webkitdirectory' in folderInput);
  chooseFolder.addEventListener('click', () => folderInput.click());
  chooseFiles.addEventListener('click', () => fileInput.click());
  chooseHosted.addEventListener('click', () => {
    gameState.get(active).skipHosted = false;
    loadHosted(active);
  });
  folderInput.addEventListener('change', () => readSelection(folderInput));
  fileInput.addEventListener('change', () => readSelection(fileInput));
  $('unload').addEventListener('click', () => {
    const state = gameState.get(active);
    state.ticket += 1;
    state.files = new Map();
    state.corpus = null;
    state.rows = [];
    state.characters.clear();
    state.category = '';
    state.query = '';
    state.character = '';
    state.characterStatus = '';
    state.role = '';
    state.characterQuery = '';
    state.characterLimit = pageSize;
    state.fromHosted = false;
    state.skipHosted = true;
    state.loading = false;
    state.feedback = '';
    activate(active);
    (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
  });

  for (const [id, view] of [['all-texts', 'texts'], ['by-character', 'characters']]) {
    $(id).addEventListener('click', () => {
      const state = gameState.get(active);
      if (state.view === view && (view !== 'texts' || !state.category)) return;
      state.view = view;
      state.query = '';
      if (view === 'texts') state.category = '';
      query.value = '';
      renderGroups();
      renderCharacters();
      filter();
    });
  }
  $('character-query').addEventListener('input', (event) => {
    const state = gameState.get(active);
    state.characterQuery = event.target.value;
    state.characterLimit = pageSize;
    renderCharacters();
  });
  $('more-characters').addEventListener('click', () => {
    const state = gameState.get(active);
    const previousLimit = state.characterLimit;
    state.characterLimit += pageSize;
    renderCharacters();
    $('character-list').querySelectorAll('button')[previousLimit]?.focus();
  });
  $('back-to-characters').addEventListener('click', () => {
    const state = gameState.get(active);
    state.character = '';
    state.query = '';
    query.value = '';
    renderCharacters();
    filter();
    $('character-query').focus({ preventScroll: true });
  });
  for (const control of $('character-relations').querySelectorAll('button')) {
    control.addEventListener('click', () => {
      const state = gameState.get(active);
      state.relation = control.dataset.relation;
      state.kind = '';
      renderCharacters();
      filter();
    });
  }
  $('back-to-index').addEventListener('click', (event) => {
    event.preventDefault();
    const target = list.querySelector('[aria-current="true"]') || $('text-index');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  });
  $('mobile-import').addEventListener('click', (event) => {
    event.preventDefault();
    const target = $('reader');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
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
  window.addEventListener('popstate', () => activate(fromLocation()));
  activate(fromLocation());
})();
