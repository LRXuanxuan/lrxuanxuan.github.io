(() => {
  'use strict';
  if (window.ARCHIVE_STORY_ACTIVE) return;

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
  const roles = { enemy: '敌人', ally: '队友', npc: '非玩家角色', other: '其他角色' };
  const kinds = { quest: '任务与分支', dialogue: '对话', narration: '旁白与结果', description: '角色描写', other: '其他字段' };
  const routeNames = { origin: '开局职业或出身', dedication: '皈依', path: '后续路线' };
  const endingGames = new Set(['west', 'cultist', 'hours']);
  const metadata = new Map();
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
    endings: new Map(), ending: '', revealEndings: false, endingSection: '', endingRoutes: {},
    aspect: '', aspects: null,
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
      if (id !== 'sea') return;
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

  function activate(id, fromUrl = false) {
    if (!gameState.has(id)) return;
    active = id;
    const state = gameState.get(id);
    if (fromUrl) {
      const view = new URLSearchParams(location.search).get('view');
      if (view === 'endings' && endingGames.has(id)) state.view = 'endings';
      if (view === 'characters') state.view = 'characters';
    }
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
    renderAspects(state);
    renderCharacters();
    filter();
    if (!state.endings.size && endingGames.has(id)) loadEndingMenu(id);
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

  function aspectLabel(state, id) {
    const label = state.aspects?.labels?.[id];
    return label?.zh || label?.en || '';
  }

  function renderAspects(state) {
    const control = $('aspect-filter');
    const ids = new Set();
    for (const values of Object.values(state.aspects?.records || {})) {
      for (const [id] of values) ids.add(id);
    }
    const options = [...ids].map((id) => [id, aspectLabel(state, id)])
      .sort(([, labelA], [, labelB]) => characterOrder.compare(labelA, labelB));
    const all = element('option', '全部性相');
    all.value = '';
    control.replaceChildren(all, ...options.map(([id, label]) => {
      const option = element('option', window.ARCHIVE_LABELS.text(label,state.aspects.labels[id]?.en));
      option.value = id;
      return option;
    }));
    if (!ids.has(state.aspect)) state.aspect = '';
    control.value = state.aspect;
    $('aspect-filter-wrap').hidden = !options.length;
  }

  function showAspectValues(target, state, values, offerStates = false) {
    const badges = (values || []).map(([id, value]) => {
      const badge = element('li');
      badge.append(element('span', aspectLabel(state, id)), element('strong', String(value)));
      const translated = state.aspects?.labels?.[id]?.en;
      if (translated) badge.title = translated;
      window.ARCHIVE_LABELS.original(badge,aspectLabel(state,id),translated);
      window.ARCHIVE_LABELS.credit(badge,state.aspects?.labels?.[id]?.source);
      return badge;
    });
    if (offerStates) badges.push(element('li', '选择角色状态查看性相'));
    target.replaceChildren(...badges);
    target.hidden = !badges.length;
  }

  function renderCharacters() {
    const state = gameState.get(active);
    const inCharacters = state.view === 'characters';
    const inEndings = state.view === 'endings';
    const character = inCharacters && state.characters.get(state.character);
    const showRecords = (!inCharacters || character) && (!inEndings || state.ending);
    $('all-texts').setAttribute('aria-pressed', String(!inCharacters));
    $('by-character').setAttribute('aria-pressed', String(inCharacters));
    $('by-ending').hidden = !endingGames.has(active);
    $('by-ending').setAttribute('aria-pressed', String(inEndings));
    $('endings').hidden = !inEndings;
    $('characters').hidden = !inCharacters;
    $('character-picker').hidden = Boolean(character);
    $('character-detail').hidden = !character;
    $('search-form').hidden = !showRecords;
    $('aspect-filter-wrap').hidden = inEndings || $('aspect-filter').options.length < 2;
    $('result-status').hidden = !showRecords;
    list.hidden = !showRecords;
    if (inEndings) renderEndings(state);
    if (!inCharacters) return;
    if (character) {
      const name = $('character-name');
      name.replaceChildren(element('span', character.label));
      window.ARCHIVE_LABELS.original(name,character.label,character.en);
      window.ARCHIVE_LABELS.credit(name,character.labelSource);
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
      const characterAspects = state.aspects?.characters || {};
      const showStateAspects = !state.characterStatus && !characterAspects[scope.id]?.length &&
        [...character.states.keys()].some((id) => characterAspects[id]?.length);
      showAspectValues($('character-aspects'), state, characterAspects[scope.id], showStateAspects);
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
        english.className='archive-tag-en';
        names.append(english);
      }
      const role = state.role || character.role;
      window.ARCHIVE_LABELS.credit(names,character.labelSource);
      control.append(names, element('small', roles[role], 'character-role-label'));
      item.append(control);
      return item;
    }));
    $('more-characters').hidden = characters.length <= state.characterLimit;
  }

  function renderEndings(state) {
    const entry = state.revealEndings && state.endings.get(state.ending);
    $('ending-picker').hidden = Boolean(entry);
    $('ending-detail').hidden = !entry;
    if (entry) {
      const heading = $('ending-name');
      const label = entry.zh || entry.en;
      heading.replaceChildren(element('span', label));
      if (entry.en && entry.en !== label) {
        const subtitle = element('small', entry.en);
        subtitle.lang = 'en';
        subtitle.className='archive-tag-en';
        heading.append(subtitle);
      }
      const routes = $('ending-routes');
      routes.hidden = !entry.routes?.length;
      routes.replaceChildren(...(entry.routes || []).map((route) => {
        const item = element('li');
        const qualification = route.relation === 'required' ? ' · 必要' : route.relation === 'available' ? ' · 可进入' : '';
        const tag=element('strong',route.label);
        window.ARCHIVE_LABELS.original(tag,route.label,route.en);
        item.append(tag, ' · ' + (routeNames[route.type] || '路线') + qualification);
        return item;
      }));
      return;
    }

    const status = $('ending-status');
    const reveal = $('ending-reveal');
    const options = $('ending-filters');
    const endings = [...state.endings.values()];
    reveal.hidden = !endings.length;
    reveal.textContent = state.revealEndings ? '隐藏结局' : '展开结局（含剧透）';
    reveal.setAttribute('aria-expanded', String(state.revealEndings));
    status.textContent = endings.length ? count.format(endings.length) + ' 个结局与后日谈'
      : state.loading ? '正在载入结局索引…' : '暂时无法读取这个游戏的结局索引。';
    options.hidden = !state.revealEndings;
    const endingList = $('ending-list');
    endingList.hidden = !state.revealEndings;
    if (!state.revealEndings) {
      options.replaceChildren();
      endingList.replaceChildren();
      return;
    }

    function select(label, values, current, update) {
      const control = element('select');
      control.append(element('option', '全部'));
      control.firstElementChild.value = '';
      for (const [id, text] of values) {
        const option = element('option', text);
        option.value = id;
        control.append(option);
      }
      control.value = current;
      control.addEventListener('change', () => {
        update(control.value);
        renderEndings(state);
        options.querySelector('[data-filter="' + label + '"]')?.focus();
      });
      control.dataset.filter = label;
      const field = element('label', label);
      field.append(control);
      return field;
    }

    const sections = [...new Set(endings.map(({ section }) => section).filter(Boolean))];
    options.replaceChildren();
    if (sections.length > 1) {
      options.append(select('结局类型', sections.map((section) => [section, section]), state.endingSection,
        (value) => { state.endingSection = value; }));
    }
    for (const [type, label] of Object.entries(routeNames)) {
      const labels = new Map();
      for (const entry of endings) for (const route of entry.routes || []) {
        if (route.type === type) labels.set(route.id, window.ARCHIVE_LABELS.text(route.label,route.en));
      }
      if (labels.size) options.append(select(label, labels, state.endingRoutes[type] || '',
        (value) => { state.endingRoutes[type] = value; }));
    }

    const visible = endings.filter((entry) =>
      (!state.endingSection || entry.section === state.endingSection) &&
      Object.entries(state.endingRoutes).every(([type, id]) =>
        !id || entry.routes?.some((route) => route.type === type && route.id === id)));
    status.textContent = count.format(visible.length) + ' / ' + count.format(endings.length) + ' 个结局与后日谈';
    const rows = visible.map((ending) => {
      const listItem = element('li');
      const control = button(undefined, () => {
        state.ending = ending.id;
        state.query = '';
        query.value = '';
        renderCharacters();
        filter();
        $('back-to-endings').focus({ preventScroll: true });
      }, 'character-button');
      const title = element('span', ending.zh || ending.en);
      if (ending.en && ending.zh && ending.en !== ending.zh) {
        const english = element('small', ending.en);
        english.lang = 'en';
        english.className='archive-tag-en';
        title.append(english);
      }
      control.append(title);
      if (ending.section) control.append(element('small', ending.section, 'ending-section'));
      listItem.append(control);
      return listItem;
    });
    if (!rows.length) rows.push(element('li', '当前筛选没有结局。', 'empty-list'));
    endingList.replaceChildren(...rows);
  }

  function filter() {
    const state = gameState.get(active);
    const terms = normalize(state.query).trim().split(/\s+/u).filter(Boolean);
    const inCharacters = state.view === 'characters';
    const character = inCharacters && state.characters.get(state.character);
    let candidates;
    if (state.view === 'endings') {
      const ending = state.revealEndings && state.endings.get(state.ending);
      candidates = ending ? state.rows.filter(({ record }) => ending.records.has(record.id)) : [];
    } else if (character) {
      const scope = character.states.get(state.characterStatus) || character;
      candidates = state.rows.filter(({ record, nameText }) => state.relation === 'official'
        ? scope.related.has(record.id) && (!state.kind || scope.related.get(record.id).has(state.kind))
        : !character.related.has(record.id) && scope.names.some((name) => containsName(nameText, name)));
    } else {
      candidates = inCharacters ? [] : state.rows.filter(({ record }) =>
        !state.category || (record.category || 'other') === state.category);
    }
    const aspect = state.view === 'endings' ? '' : state.aspect;
    results = terms.length || aspect ? candidates.filter(({ record, indexText }) =>
      (!aspect || state.aspects?.records?.[record.id]?.some(([id]) => id === aspect)) &&
      terms.every((term) => indexText.includes(term))) : candidates;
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
    const isEnding = state.view === 'endings' && state.ending;
    const scope = isEnding ? '结局原文 · ' : isCharacter
      ? (state.relation === 'mentions' ? '名字提及' : '来源关联') + ' · '
      : state.category ? activeCategoryLabel(state, state.category) + ' · ' : '';
    if (!results.length) {
      status.textContent = state.corpus ? scope + '0 条' : '本机文字';
      const empty = isEnding && !state.query ? '当前文字来源暂未匹配到这个结局的正文。'
        : isCharacter && state.relation === 'official' && !state.query && !state.kind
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
        const tag=element('span', record.label, 'field-label');
        window.ARCHIVE_LABELS.original(tag,record.label,record.labelEn);
        window.ARCHIVE_LABELS.credit(tag,record.labelSource);
        control.append(tag);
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
      const aspects = state.aspects?.records?.[record.id];
      if (aspects?.length) {
        const preferred = state.aspect ? [
          ...aspects.filter(([id]) => id === state.aspect), ...aspects.filter(([id]) => id !== state.aspect),
        ] : aspects;
        const preview = preferred.slice(0, 3).map(([id, value]) => aspectLabel(state, id) + ' ' + value);
        if (aspects.length > 3) preview.push('另有 ' + count.format(aspects.length - 3) + ' 项');
        control.append(element('span', preview.join(' · '), 'aspect-preview'));
      }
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
      (state.view === 'characters' && !state.character) || (state.view === 'endings' && !state.ending);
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
      state.view === 'endings' ? state.endings.get(state.ending)?.section : undefined,
      ...(kindsForLine ? [...kindsForLine].map((kind) => kinds[kind]) : []),
      activeCategoryLabel(state, record.category || 'other'),
      origin,
    ].filter(Boolean).join(' · ');
    const label = $('record-label');
    label.hidden = !record.label || record.label === record.zh || record.label === record.en;
    label.textContent = record.label || '';
    window.ARCHIVE_LABELS.original(label,record.label,record.labelEn);
    window.ARCHIVE_LABELS.credit(label,record.labelSource);
    showAspectValues($('record-aspects'), state, state.aspects?.records?.[record.id]);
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
      const endings = await endingMetadata(game);
      if (!await prepareCorpus(game, state, ticket, corpus, corpus.characters || [], endings, corpus.aspects)) return;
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
          renderAspects(state);
          renderCharacters();
          filter();
        }
      }
    }
  }

  function localizeWeatherRows(corpus) {
    const fields = new Map(corpus.records.map(row => [row.id,row]));
    const names = new Map();
    const hasChinese = value => /\p{Script=Han}/u.test(value || '');
    for (const row of corpus.records) {
      if (!/#(?:label|name):1$/u.test(row.id) || !row.en || !hasChinese(row.zh)) continue;
      const key = row.id.split('.')[0]+'|'+row.en;
      if (!names.has(key)) names.set(key,row.zh);
      else if (names.get(key)!==row.zh) names.set(key,null);
    }
    return row => {
      const subject = row.id.split('#')[0], group = subject.split('.')[0];
      if (group==='cultures' && row.label==='zh-hans') return {label:'简体中文',labelEn:'Simplified Chinese'};
      const native = fields.get(subject+'#label:1') || fields.get(subject+'#name:1');
      if (hasChinese(row.label)) return {label:row.label,labelEn:row.label===native?.zh ? native.en : null};
      if (hasChinese(native?.zh)) return {label:native.zh,labelEn:native.en};
      if (group==='settings') {
        const hint = fields.get(subject+'#hint:1')?.en?.replace(/^#|#$/gu,'').toLowerCase();
        const ui = hint && fields.get('cultures.ui#uilabels/'+hint+':1');
        if (hasChinese(ui?.zh)) return {label:ui.zh,labelEn:ui.en};
      }
      const fromName = names.get(group+'|'+row.label);
      if (fromName) return {label:fromName,labelEn:row.label};
      // Unnamed entities often expose only their programming key. The group already has a translated caption.
      const keyOnly = row.label && (subject.endsWith('.'+row.label.toLowerCase()) || /^(?:[-._]+|[\w.-]+_[\w.-]+)$/u.test(row.label));
      if (/^-{2,}$/u.test(row.label || '') || (keyOnly && !native?.en)) return {label:corpus.categories?.[row.category] || '',labelEn:null};
      return {label:row.label,labelEn:native?.en};
    };
  }

  function seaTitle(record, meta, editorial) {
    const label=record.label || '';
    const separator=label.lastIndexOf(' · ');
    const name=(separator<0?label:label.slice(0,separator)).trim();
    const suffix=separator<0?'':label.slice(separator);
    const zh=meta.perRecord?.[record.id] || meta.titles?.[name];
    const shipOrPort = [' · 船名',' · 始发港',' · 目的港'].includes(suffix) && meta.names?.[record.en?.trim()];
    if (shipOrPort) return {label:(zh || name)+suffix+' · '+shipOrPort,labelEn:record.en};
    return zh ? {label:zh+suffix,labelEn:name,labelSource:editorial.has(name)?'editorial':null} : {label};
  }

  function visibleAspects(aspects, overrides) {
    if (!aspects) return null;
    const labels = window.ARCHIVE_LABELS.aspectLabels(aspects,overrides);
    const visible = index => Object.fromEntries(Object.entries(index || {}).map(([id,values]) =>
      [id,values.filter(([key]) => !labels[key]?.hidden && (labels[key]?.zh || labels[key]?.en))]));
    return {...aspects,labels,records:visible(aspects.records),characters:visible(aspects.characters)};
  }

  async function prepareCorpus(game, state, ticket, corpus, characterIndex, endings, aspects) {
    const meta = await window.ARCHIVE_LABELS.metadata(game);
    if (state.ticket !== ticket) return false;
    const weather = game === 'hours' || game === 'cultist';
    const editorial = new Set(meta.editorial);
    const weatherTitle = weather ? localizeWeatherRows(corpus) : null;
    const rows = corpus.records.map((original) => {
      const title = weather ? weatherTitle(original) : game === 'sea' ? seaTitle(original,meta,editorial) : null;
      const record = title ? {...original,...title} : original;
      const nameText = normalize([record.en, record.zh].join('\n'));
      return {
        record, nameText,
        indexText: [nameText, normalize([record.label,record.labelEn,original.label, record.source, record.context].join('\n'))].join('\n'),
      };
    });
    const records = new Set(rows.map(({ record }) => record.id));
    const onlyPresent = ({ states, ...entry }) => ({
      // The bundle and the local importer share the same native role ID.
      ...entry,
      ...(game==='sea' && !entry.zh && meta.characters?.[entry.id] ? {zh:meta.characters[entry.id],labelSource:'editorial'} : {}),
      records: (entry.records || []).filter(({ id }) => records.has(id)),
      states: (states || []).map(onlyPresent),
    });
    let characters = characterIndex.map(onlyPresent);
    let endingMatches;
    if (game === 'west') {
      const westCharacters = window.WEST_CHARACTER_INDEX || [];
      const { verifiedKinds, verifiedRecords } = await window.LOCAL_STORY_CORPUS.matchReferences(corpus.records,
        [...westCharacters, ...endings], (record) => record.en);
      endingMatches = verifiedRecords;
      const addRecords = ({ refs, ...entry }) => ({
        ...entry,
        records: [...verifiedKinds.get(entry.id) || []].flatMap(([record, types]) =>
          (types.size ? [...types] : ['other']).map((kind) => ({ id: record.id, kind }))),
      });
      characters = westCharacters.map(({ states, ...character }) => ({
        ...window.ARCHIVE_LABELS.rename(addRecords(character),meta.names),
        states: (states || []).map(state=>window.ARCHIVE_LABELS.rename(addRecords(state),meta.names)),
      }));
    }
    if (state.ticket !== ticket) return false;
    state.corpus = corpus;
    state.rows = rows;
    state.aspects = visibleAspects(aspects,meta.aspects);
    state.characters = indexCharacters(characters);
    state.endings = indexEndings(localizeEndings(game,endings,corpus.records,meta.names), records, endingMatches);
    if (!state.endings.has(state.ending)) state.ending = '';
    if (!state.characters.has(state.character)) state.character = '';
    if (!state.characters.get(state.character)?.states.has(state.characterStatus)) state.characterStatus = '';
    return true;
  }

  function readMetadata(path, version) {
    if (!metadata.has(path)) metadata.set(path, (async () => {
      try {
        const response = await fetch('../hosted/' + path + '.json?v=' + version);
        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    })());
    return metadata.get(path);
  }

  async function hostedCharacters(game) {
    if (game === 'west') return null;
    const data = await readMetadata('characters/' + game, 7);
    return Array.isArray(data) ? data : null;
  }

  async function hostedAspects(game) {
    if (game !== 'cultist' && game !== 'hours') return null;
    const data = await readMetadata('aspects/' + game, 8);
    return data?.labels && data?.records ? data : null;
  }

  async function endingMetadata(game) {
    if (game === 'west') return window.WEST_ENDINGS_INDEX || [];
    if (!endingGames.has(game)) return [];
    const data = await readMetadata('endings/' + game, 8);
    return Array.isArray(data) ? data : [];
  }

  function localizeEndings(game,endings,rows,names) {
    const indexed=new Map(rows.map(row=>[row.id,row]));
    const title=id=>indexed.get(id+'#label:1');
    return endings.map(entry=>({
      ...window.ARCHIVE_LABELS.rename(entry,names),
      routes:(entry.routes || []).map(route=>{
        if (game==='hours' && route.id.startsWith('journal.')) {
          const origin=title('elements.memories.'+route.id.slice(8));
          const journal=title('elements.'+route.id);
          if (origin?.zh && journal?.zh) return {...route,label:origin.zh.replace(/^记忆[：:]\s*/u,'')+' · '+journal.zh,
            en:origin.en && journal.en ? origin.en.replace(/^Memories:\s*(?:the\s+)?/iu,'')+' · '+journal.en : ''};
        }
        const legacy = game==='cultist' && route.id.startsWith('cultist.origin.') ? title('legacies.'+route.id.slice(14)) : null;
        return legacy?.zh ? {...route,label:legacy.zh,en:legacy.en} : route;
      })
    }));
  }

  function indexEndings(entries, ids, matches) {
    return new Map(entries.map((entry) => [entry.id, {
      ...entry,
      records: new Set(matches
        ? (matches.get(entry.id) || []).map(({ id }) => id)
        : (entry.records || []).filter((id) => ids.has(id))),
    }]));
  }

  async function loadEndingMenu(game) {
    const state = gameState.get(game);
    const entries = await endingMetadata(game);
    if (!state.corpus && entries.length && !state.endings.size) {
      state.endings = indexEndings(entries, new Set());
      if (game === active && state.view === 'endings') renderCharacters();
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
      const [corpus, characters, endings, aspects] = await Promise.all([
        hosted.get(game), hostedCharacters(game), endingMetadata(game), hostedAspects(game),
      ]);
      if (state.ticket !== ticket) return;
      if (!await prepareCorpus(game, state, ticket, corpus, characters || corpus.characters || [], endings, aspects)) return;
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
          renderAspects(state);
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
    state.ending = '';
    state.revealEndings = false;
    state.endingSection = '';
    state.endingRoutes = {};
    state.aspect = '';
    state.aspects = null;
    state.endings = new Map();
    state.fromHosted = false;
    state.skipHosted = true;
    state.loading = false;
    state.feedback = '';
    activate(active);
    (chooseFolder.hidden ? chooseFiles : chooseFolder).focus();
  });

  for (const [id, view] of [['all-texts', 'texts'], ['by-character', 'characters'], ['by-ending', 'endings']]) {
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
  $('ending-reveal').addEventListener('click', () => {
    const state = gameState.get(active);
    state.revealEndings = !state.revealEndings;
    renderCharacters();
    filter();
  });
  for (const [id, hide] of [['back-to-endings', false], ['ending-hide', true]]) {
    $(id).addEventListener('click', () => {
      const state = gameState.get(active);
      state.ending = '';
      if (hide) state.revealEndings = false;
      state.query = '';
      query.value = '';
      renderCharacters();
      filter();
      $('ending-reveal').focus({ preventScroll: true });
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

  $('aspect-filter').addEventListener('change', (event) => {
    gameState.get(active).aspect = event.target.value;
    filter();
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
  window.addEventListener('popstate', () => activate(fromLocation(), true));
  window.addEventListener('archive-tag-change',()=>{
    const state=gameState.get(active);
    renderAspects(state);
    if (state.view==='endings') renderEndings(state);
  });
  activate(fromLocation(), true);
})();
