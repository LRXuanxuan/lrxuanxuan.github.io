(() => {
  'use strict';

  const standardCategories = { places: '地点', people: '人物', objects: '物件', events: '事件', endings: '结局' };
  const standardRoles = { enemy: '敌方角色', ally: '队友', npc: '非玩家角色', other: '其他角色' };
  const kinds = { quest: '任务', dialogue: '对话', choice: '选项', narration: '旁白', description: '描写', mention: '名字提及', other: '其他正文' };
  const pageSize = 16;
  const branchSize = 15;
  const formatter = new Intl.NumberFormat('zh-CN');
  const count = (number) => formatter.format(number);
  const normalize = (value) => String(value ?? '').normalize('NFKC').toLowerCase().trim();

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  }

  function button(label, className, action) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function displayText(value, language, classIndex, records, hiddenConditions, aspectLabels) {
    const term = language === 'en' ? '[game value]' : '〔游戏变量〕';
    const variables = {
      firstname: ['主角名', 'first name'], lastname: ['主角姓氏', 'last name'],
      middlename: ['中间名', 'middle name'], dogname: ['狗的名字', 'dog name'],
      horsename: ['坐骑名', 'horse name'], pardnername: ['同伴名', 'companion name'],
      'me.name': ['行动者名字', 'actor name'], 'target.name': ['目标名字', 'target name'],
      'mytarget.name': ['目标名字', 'target name'],
    };
    const replacements = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    return String(value ?? '')
      .replace(/@(?=#[\w.:-]*\|)([^@]*)@/gu, (_, alternatives) => {
        const branches = [];
        for (const match of alternatives.matchAll(/#([\w.:-]*)\|([\s\S]*?)(?=#[\w.:-]*\||$)/gu)) {
          const [, condition, body] = match;
          if (hiddenConditions?.includes(condition) || !body.trim()) continue;
          const label = aspectLabels?.[condition]?.hidden ? '' :
            aspectLabels?.[condition]?.[language] || records?.get('elements.' + condition + '#label:1')?.[language];
          const defaultLabel = language === 'en' ? 'Otherwise' : '其他情况';
          const name = label || (condition ? '' : defaultLabel);
          const prefix = !name ? '' : language === 'en' ? '[' + name + '] ' : '〔' + name + '〕';
          branches.push(prefix + body.trim());
        }
        return branches.join('\n');
      })
      .replace(/#(PREVIOUSCHARACTERNAME|LAST_FOLLOWER)#/gu, (_, key) => {
        const label = key === 'PREVIOUSCHARACTERNAME' ? ['上一位主角的名字', 'previous protagonist’s name'] : ['上一位追随者的名字', 'last follower’s name'];
        return language === 'en' ? '[' + label[1] + ']' : '〔' + label[0] + '〕';
      })
      .replace(/&(amp|lt|gt|quot|apos|nbsp);/giu, (_, key) => replacements[key.toLowerCase()])
      .replace(/<(?:br\s*\/?|\/?p)>/giu, '\n')
      .replace(/<pct>/giu, '%')
      .replace(/<sprite\s+name\s*=\s*["']?([\w.-]+)["']?\s*\/?>/giu, (_, id) => {
        const label = aspectLabels?.[id]?.hidden ? '' :
          aspectLabels?.[id]?.[language] || records?.get('elements.' + id + '#label:1')?.[language];
        if (!label) return '';
        return language === 'en' ? '[' + label + ']' : '〔' + label + '〕';
      })
      .replace(/<\/?(?:i|b|u|s|color|size|link|sprite|font|alpha|align|voffset|smallcaps|mspace|uppercase)(?:=[^<>]*|\s+[^<>]*)?>/giu, '')
      .replace(/@(class|p)\|([^@\n]{1,250})@/giu, (_, token, alternatives) => {
        const choices = alternatives.split(',');
        if (token.toLowerCase() === 'class' && classIndex != null && choices[classIndex]) return choices[classIndex];
        const variants = [...new Set(choices.filter(Boolean))];
        return variants.length ? variants.join(language === 'en' ? ' / ' : '／') : term;
      })
      .replace(/@([a-z.]+)(?:\/capitalize)?@/giu, (token, id) => {
        const labels = variables[id.toLowerCase()];
        if (!labels) return token;
        return language === 'en' ? '[' + labels[1] + ']' : '〔' + labels[0] + '〕';
      })
      .replace(/%[a-z][a-z0-9_:.@/|,-]*%|@[a-z][a-z0-9_./|,:-]*@|\$[a-z][a-z0-9_.:/-]*\$|\{\d+\}/giu, term)
      .replace(/\\r\\n|\\[nr]/gu, '\n')
      .replace(/\\t/gu, '\t')
      .replace(/\r\n?/gu, '\n').trim();
  }

  function buildModel(input, texts, categories, roles) {
    const nodes = new Map();
    const children = new Map();
    const parents = new Map();
    const records = new Map();
    for (const row of texts || []) {
      const sides = [row.en, row.zh].filter((part) => typeof part === 'string' && part.trim());
      if (!sides.length) continue;
      if (sides.length === 1 && /^(?:[a-z][a-z0-9]*_[a-z0-9_]+|(?:waas|items?|actors?|textscripts|scene|scripts?)[.:/][\w.:/-]+|(?:setflag|additem|goto|addcombatant|setvar)\s*\([^)]*\)|[$%@][\w.:/-]+[$%@])$/iu.test(sides[0].trim())) continue;
      records.set(row.id, row);
    }
    function add(node) {
      nodes.set(node.id, node);
      children.set(node.id, []);
      parents.set(node.id, []);
    }
    function attach(parent, id) {
      if (parent !== id && nodes.has(parent) && !parents.get(id).includes(parent)) {
        children.get(parent).push(id);
        parents.get(id).push(parent);
      }
    }
    for (const [id, zh] of Object.entries(categories)) add({ id, category: id, zh, folder: true });
    for (const [role, zh] of Object.entries(categories.people ? roles : {})) {
      const id = 'role:' + role;
      add({ id, category: 'people', zh, folder: true });
      attach('people', id);
    }
    for (const node of input || []) {
      if (!node.id || nodes.has(node.id) || !Object.hasOwn(categories, node.category)) continue;
      const zh = displayText(node.zh || node.label, 'zh');
      const en = displayText(node.en, 'en');
      if (!zh && !en) continue;
      add({ ...node, zh, en });
    }
    for (const node of nodes.values()) {
      if (node.folder && (Object.hasOwn(categories, node.id) || node.id.startsWith('role:'))) continue;
      if (node.parent && node.parent !== node.id && nodes.has(node.parent)) {
        attach(node.parent, node.id);
      } else if (node.category === 'people') {
        const valid = [...new Set([node.role, ...(node.roles || [])])].filter((role) => Object.hasOwn(roles, role));
        for (const role of valid.length ? valid : ['other']) attach('role:' + role, node.id);
      } else {
        attach(node.category, node.id);
      }
    }
    return { nodes, children, parents, records };
  }

  function mount(container, initial) {
    let settings = { ...initial };
    let categories = settings.categories || standardCategories;
    let roles = settings.roles || standardRoles;
    let model = buildModel(settings.nodes, settings.records, categories, roles);
    let selected = Object.keys(categories)[0];
    let pendingId = settings.initialId || selected;
    let path = [selected];
    let revealed = false;
    let nameQuery = '';
    let textQuery = '';
    let kind = '';
    let page = 0;
    let directoryLimit = branchSize;
    let resultLimit = branchSize;
    let showCategoryText = false;
    let rows = [];
    let blocked = false;
    const expanded = new Set();
    const limits = new Map();
    const small = matchMedia('(max-width: 760px)');
    const shell = element('div', 'lb-browser');
    shell.dataset.game = settings.game || '';
    const sidebar = element('aside', 'lb-sidebar');
    sidebar.setAttribute('aria-label', '游戏目录');
    const navTitle = element('h2', 'lb-nav-heading', '游戏目录');
    const tabs = element('nav', 'lb-categories');
    tabs.setAttribute('aria-label', '目录分类');
    const search = element('input', 'lb-search');
    search.type = 'search';
    search.placeholder = '按名称搜索目录…';
    search.setAttribute('aria-label', '搜索所有目录条目');
    const drawer = element('details', 'lb-drawer');
    const summary = element('summary', 'lb-nav-summary', '展开目录');
    const tree = element('nav', 'lb-tree');
    tree.setAttribute('aria-label', '分类条目');
    drawer.append(summary, tree);
    sidebar.append(navTitle, tabs, search, drawer);

    const article = element('section', 'lb-article');
    article.setAttribute('aria-label', '关联原文');
    const header = element('header', 'lb-header');
    const crumbs = element('nav', 'lb-crumbs');
    crumbs.setAttribute('aria-label', '当前目录位置');
    const heading = element('h2', 'lb-heading');
    heading.tabIndex = -1;
    const subtitle = element('p', 'lb-subtitle');
    subtitle.lang = 'en';
    const back = button('返回目录', 'lb-return', () => {
      drawer.open = true;
      sidebar.scrollIntoView({ block: 'start' });
      search.focus({ preventScroll: true });
    });
    header.append(crumbs, heading, subtitle, back);
    const contents = element('div', 'lb-contents');
    article.append(header, contents);
    shell.append(sidebar, article);
    container.replaceChildren(shell);

    function name(id) {
      const node = model.nodes.get(id);
      return node?.zh || node?.en || '';
    }
    function defaultPath(id) {
      const result = [];
      const visited = new Set();
      while (id && !visited.has(id)) {
        visited.add(id);
        result.unshift(id);
        id = model.parents.get(id)?.[0];
      }
      return result;
    }
    function isSpoiler(id) {
      const node = model.nodes.get(id);
      return node?.category === 'endings' || node?.spoiler;
    }
    function allowed(id) { return revealed || !isSpoiler(id); }
    function breadcrumb(parts) { return parts.map(name).filter(Boolean).join(' › '); }
    function readable(value, language) {
      const trail = path.map((id) => model.nodes.get(id));
      const context = trail.findLast((node) => Number.isInteger(node?.classIndex));
      const classIndex = context?.classIndex ?? (path.some((id) => String(id).startsWith('dark-noel')) ? 2 : undefined);
      const hiddenConditions = trail.flatMap((node) => node?.hiddenConditions || []);
      return displayText(value, language, classIndex, model.records, hiddenConditions, settings.aspectLabels);
    }

    function navigate(id, route, notify = true, scroll = true) {
      if (!model.nodes.has(id)) return;
      pendingId = selected = id;
      path = route || defaultPath(id);
      for (const part of path) expanded.add(part);
      kind = textQuery = nameQuery = '';
      search.value = '';
      page = 0;
      directoryLimit = resultLimit = branchSize;
      showCategoryText = false;
      if (small.matches && scroll) drawer.open = false;
      redraw();
      if (notify) settings.onSelect?.(id);
      if (scroll) {
        heading.focus({ preventScroll: true });
        article.scrollIntoView({ block: 'start' });
      }
    }
    function setDisclosure(open) {
      revealed = open;
      if (!open && path.some(isSpoiler) && selected !== 'endings') {
        const boundary = path.findIndex(isSpoiler);
        const next = path[boundary] === 'endings' ? ['endings'] : path.slice(0, boundary);
        if (next.length) { navigate(next.at(-1), next); return; }
      }
      page = 0;
      redraw();
    }

    function itemButton(id, route, style) {
      const node = model.nodes.get(id);
      const control = button('', style, () => navigate(id, route));
      if (node.stage && style !== 'lb-state-link') control.append(element('small', 'lb-locator', node.stage));
      control.append(element('span', 'lb-item-name', name(id)));
      if (node.en && node.zh && normalize(node.en) !== normalize(node.zh)) {
        const english = element('small', 'lb-item-en', node.en);
        english.lang = 'en';
        control.append(english);
      }
      window.ARCHIVE_LABELS.credit(control,node.source);
      if (id === selected) control.setAttribute('aria-current', 'page');
      return control;
    }

    function branch(parent, parentPath) {
      const ul = element('ul', 'lb-branch');
      const ids = (model.children.get(parent) || []).filter((id) => allowed(id) && !parentPath.includes(id));
      const limit = limits.get(parent) || branchSize;
      const visible = ids.slice(0, limit);
      const nextActive = path[path.indexOf(parent) + 1];
      if (path.includes(parent) && ids.includes(nextActive) && !visible.includes(nextActive)) visible.push(nextActive);
      for (const id of visible) {
        const route = [...parentPath, id];
        const li = element('li');
        const line = element('div', 'lb-branch-line');
        const children = model.children.get(id) || [];
        if (children.some(allowed)) {
          const open = expanded.has(id);
          const toggle = button(open ? '▾' : '▸', 'lb-expand', () => {
            if (open) expanded.delete(id); else expanded.add(id);
            renderTree();
            [...tree.querySelectorAll('[data-toggle]')].find((node) => node.dataset.toggle === id)?.focus({ preventScroll: true });
          });
          toggle.dataset.toggle = id;
          toggle.setAttribute('aria-expanded', String(open));
          toggle.setAttribute('aria-label', (open ? '收起' : '展开') + name(id));
          line.append(toggle);
        } else {
          line.classList.add('lb-leaf');
        }
        line.append(itemButton(id, route, 'lb-branch-link'));
        li.append(line);
        if (expanded.has(id) && children.some(allowed)) li.append(branch(id, route));
        ul.append(li);
      }
      if (ids.length > visible.length) {
        const li = element('li', 'lb-more-li');
        li.append(button('更多条目（' + count(ids.length - visible.length) + '）', 'lb-more', () => {
          limits.set(parent, limit + branchSize);
          renderTree();
        }));
        ul.append(li);
      }
      return ul;
    }

    function renderTree() {
      const active = path[0];
      tabs.replaceChildren(...Object.keys(categories).map((id) => {
        const tab = button(categories[id], 'lb-tab', () => {
          navigate(id, [id], true, false);
          drawer.open = true;
        });
        tab.setAttribute('aria-pressed', String(id === active));
        return tab;
      }));
      tree.replaceChildren();
      if (!nameQuery) {
        summary.textContent = name(active) + '目录';
        tree.append(branch(active, [active]));
        if (active === 'endings' && !revealed) tree.append(button('展开结局（含剧透）', 'lb-disclose', () => setDisclosure(true)));
        return;
      }
      const terms = normalize(nameQuery).split(/\s+/u).filter(Boolean);
      const results = [...model.nodes.values()].filter((node) => {
        if (Object.hasOwn(categories, node.id) || node.id.startsWith('role:') || defaultPath(node.id).some((id) => !allowed(id))) return false;
        const text = normalize([node.zh, node.en, ...(node.aliases || [])].filter(Boolean).join(' '));
        return terms.every((term) => text.includes(term));
      });
      summary.textContent = '搜索结果 · ' + count(results.length);
      const info = element('p', 'lb-small', results.length ? count(results.length) + ' 个条目' : '没有匹配的条目');
      const resultList = element('ul', 'lb-branch lb-search-results');
      for (const node of results.slice(0, resultLimit)) {
        const route = defaultPath(node.id);
        const li = element('li');
        const control = itemButton(node.id, route, 'lb-branch-link');
        control.prepend(element('small', 'lb-locator', breadcrumb(route.slice(0, -1))));
        li.append(control);
        resultList.append(li);
      }
      tree.append(info, resultList);
      if (resultLimit < results.length) tree.append(button('更多搜索结果', 'lb-more', () => {
        resultLimit += branchSize;
        renderTree();
      }));
    }

    function gatherRows() {
      const matched = new Map();
      const seen = new Set();
      function visit(id) {
        if (seen.has(id) || !allowed(id)) return;
        seen.add(id);
        const node = model.nodes.get(id);
        for (const ref of node.records || []) {
          const record = model.records.get(ref.id);
          if (!record) continue;
          const type = Object.hasOwn(kinds, ref.kind) ? ref.kind : 'other';
          const prior = matched.get(ref.id);
          if (prior) { prior.kinds.add(type); continue; }
          matched.set(ref.id, { record, title: model.records.get(ref.titleId), source: id, kinds: new Set([type]) });
        }
        for (const child of model.children.get(id) || []) {
          if (model.nodes.get(child)?.aggregate !== false) visit(child);
        }
      }
      visit(selected);
      return [...matched.values()];
    }

    function renderCards(area) {
      const scope = model.nodes.get(selected);
      const compared = new Set((Array.isArray(scope.compareStates) ? scope.compareStates : []).map((state) => state.id));
      const children = (model.children.get(selected) || []).filter((id) => !compared.has(id) || !allowed(id));
      const ids = children.filter(allowed);
      const concealed = children.length - ids.length;
      if (!ids.length && !concealed) return;
      const group = element('section', 'lb-subentries');
      const label = scope.id === 'places' ? '地图与地点' : scope.category === 'places' ? '下属地点' :
        scope.category === 'people' && !scope.folder ? '角色相关条目' : '目录条目';
      group.append(element('h3', 'lb-section-heading', label + ' · ' + count(ids.length)));
      const grid = element('div', 'lb-cards');
      for (const id of ids.slice(0, directoryLimit)) grid.append(itemButton(id, [...path, id], 'lb-card'));
      group.append(grid);
      if (concealed) group.append(button('展开含剧透的 ' + count(concealed) + ' 项', 'lb-disclose', () => setDisclosure(true)));
      if (directoryLimit < ids.length) group.append(button('更多条目（' + count(ids.length - directoryLimit) + '）', 'lb-more', () => {
        directoryLimit += branchSize;
        const replacement = document.createDocumentFragment();
        renderCards(replacement);
        group.replaceWith(replacement);
      }));
      area.append(group);
    }

    function aspectList(attributes) {
      const list = element('ul', 'lb-aspects');
      list.setAttribute('aria-label', '属性与数值');
      for (const { label, en, value, source } of attributes || []) {
        if (label && (Number.isFinite(value) || (typeof value === 'string' && value.trim()))) {
          const badge = element('li', '', label + ' ' + value);
          if (source === 'editorial' || source === 'related') badge.title = '编目名称';
          window.ARCHIVE_LABELS.original(badge,label,en);
          window.ARCHIVE_LABELS.credit(badge,source);
          list.append(badge);
        }
      }
      return list;
    }

    function renderComparison(area) {
      const states = model.nodes.get(selected).compareStates;
      if (!Array.isArray(states)) return;
      const visible = states.filter((state) => model.nodes.has(state.id) && defaultPath(state.id).every(allowed));
      if (!visible.length) return;
      const section = element('section', 'lb-comparison');
      section.append(element('h3', 'lb-section-heading', '状态对照'));
      const grid = element('div', 'lb-state-grid');
      for (const state of visible) {
        const card = element('article', 'lb-state-card');
        if (state.stage) card.append(element('small', 'lb-stage', state.stage));
        const title = element('h4', 'lb-state-title');
        title.append(itemButton(state.id, defaultPath(state.id), 'lb-state-link'));
        card.append(title);
        const record = model.records.get(state.descriptionId);
        for (const language of ['zh', 'en']) {
          if (!record?.[language]) continue;
          const paragraph = element('p', 'lb-body lb-' + language, readable(record[language], language));
          paragraph.lang = language === 'en' ? 'en' : 'zh-CN';
          card.append(paragraph);
        }
        const stats = aspectList(state.stats || record?.aspects);
        if (stats.childElementCount) card.append(stats);
        grid.append(card);
      }
      section.append(grid);
      area.append(section);
    }

    function textRow(entry) {
      const { record } = entry;
      const li = element('li', 'lb-row');
      const meta = element('div', 'lb-row-meta');
      meta.append(element('span', 'lb-kind', [...entry.kinds].map((id) => kinds[id]).join(' · ')));
      if (!record.en || !record.zh) meta.append(element('span', '', record.en ? '仅有英文记录' : '仅有中文记录'));
      if (entry.source !== selected) {
        meta.append(button(name(entry.source), 'lb-row-source', () => navigate(entry.source)));
      }
      const pair = element('div', 'lb-pair');
      let altered = false;
      const fullTexts = [];
      for (const lang of ['zh', 'en']) {
        const original = record[lang];
        if (!original) continue;
        const text = readable(original, lang);
        altered ||= original !== text;
        const limit = lang === 'en' ? 850 : 450;
        const p = element('p', 'lb-body lb-' + lang, text.length > limit ? text.slice(0, limit) + '…' : text);
        if (text.length > limit) fullTexts.push({ p, text, limit });
        p.lang = lang === 'en' ? 'en' : 'zh-CN';
        pair.append(p);
      }
      li.append(meta);
      if (entry.title && entry.title.id !== record.id) {
        const label = entry.title.zh || entry.title.en;
        if (label) li.append(element('h4', 'lb-line-title', displayText(label, entry.title.zh ? 'zh' : 'en')));
      }
      li.append(pair);
      const stats = aspectList(record.aspects);
      if (stats.childElementCount) li.append(stats);
      if (fullTexts.length) {
        let open = false;
        const more = button('展开全文', 'lb-more', () => {
          open = !open;
          for (const { p, text, limit } of fullTexts) p.textContent = open ? text : text.slice(0, limit) + '…';
          more.textContent = open ? '收起长文' : '展开全文';
          more.setAttribute('aria-expanded', String(open));
        });
        more.setAttribute('aria-expanded', 'false');
        li.append(more);
      }
      if (altered) {
        const details = element('details', 'lb-verbatim');
        details.append(element('summary', '', '查看原始字串'));
        details.addEventListener('toggle', () => {
          if (!details.open || details.childElementCount > 1) return;
          for (const lang of ['zh', 'en']) if (record[lang]) {
            const raw = element('p', '', record[lang]);
            raw.lang = lang === 'en' ? 'en' : 'zh-CN';
            details.append(raw);
          }
        });
        li.append(details);
      }
      return li;
    }

    function renderDocument() {
      contents.replaceChildren();
      const show = document.createDocumentFragment();
      if (blocked) {
        show.append(button('展开结局（含剧透）', 'lb-disclose', () => setDisclosure(true)));
        contents.append(show);
        return;
      }
      if (isSpoiler(selected) && revealed) show.append(button('隐藏剧透', 'lb-more lb-hide-spoilers', () => setDisclosure(false)));
      const node = model.nodes.get(selected);
      if (node.stage || node.stats?.length) {
        const info = element('section', 'lb-stage-info');
        if (node.stage) info.append(element('h3', 'lb-section-heading', node.stage));
        const stats = aspectList(node.stats);
        if (stats.childElementCount) info.append(stats);
        if (info.childElementCount) show.append(info);
      }
      const related = (node.related || []).filter((item) =>
        item.id !== selected && model.nodes.has(item.id) && defaultPath(item.id).every(allowed));
      if (related.length) {
        const links = element('nav', 'lb-related');
        links.setAttribute('aria-label', '相关条目');
        for (const item of related) links.append(button(item.label || name(item.id), 'lb-more', () => navigate(item.id)));
        show.append(links);
      }
      renderComparison(show);
      renderCards(show);
      if (model.nodes.get(selected).folder && !showCategoryText && rows.length) {
        show.append(button('查看本类正文（' + count(rows.length) + '）', 'lb-more lb-reveal-text', () => {
          showCategoryText = true; renderDocument();
        }));
        contents.append(show);
        return;
      }
      if (!rows.length) {
        if (!model.children.get(selected)?.some(allowed)) show.append(element('p', 'lb-empty', '当前文字来源尚无可关联的正文。'));
        contents.append(show);
        return;
      }
      const bar = element('section', 'lb-text-section');
      const tools = element('div', 'lb-text-tools');
      const title = element('h3', 'lb-section-heading', '关联正文 · ' + count(rows.length));
      const textSearch = element('input', 'lb-search lb-text-search');
      textSearch.type = 'search';
      textSearch.setAttribute('aria-label', '检索当前条目正文');
      textSearch.placeholder = '在当前原文中查找';
      textSearch.value = textQuery;
      tools.append(title, textSearch);
      const filters = element('div', 'lb-kinds');
      const output = element('div', 'lb-output');
      function renderResults() {
        const counts = new Map();
        for (const entry of rows) for (const type of entry.kinds) counts.set(type, (counts.get(type) || 0) + 1);
        if (!counts.has(kind)) kind = '';
        filters.replaceChildren(...[['', '全部'], ...Object.entries(kinds).filter(([id]) => counts.has(id))].map(([id, label]) => {
          const filter = button(label + ' ' + count(id ? counts.get(id) : rows.length), 'lb-filter', () => {
            kind = id; page = 0; renderResults();
            filters.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
          });
          filter.setAttribute('aria-pressed', String(kind === id));
          return filter;
        }));
        const q = normalize(textQuery);
        const filtered = rows.filter((entry) => {
          if (kind && !entry.kinds.has(kind)) return false;
          if (!q) return true;
          entry.searchText ??= normalize([entry.title?.zh, entry.title?.en,
            readable(entry.record.zh, 'zh'), readable(entry.record.en, 'en')].filter(Boolean).join(' '));
          return entry.searchText.includes(q);
        });
        const pages = Math.ceil(filtered.length / pageSize);
        page = Math.max(0, Math.min(page, pages - 1));
        if (!filtered.length) { output.replaceChildren(element('p', 'lb-empty', '没有匹配的正文。')); return; }
        const list = element('ol', 'lb-lines');
        list.setAttribute('aria-label', '正文列表');
        list.append(...filtered.slice(page * pageSize, (page + 1) * pageSize).map(textRow));
        output.replaceChildren(list);
        if (pages <= 1) return;
        const pagination = element('nav', 'lb-pagination');
        pagination.setAttribute('aria-label', '正文分页');
        const go = (offset) => {
          page += offset; renderResults();
          title.tabIndex = -1; title.focus({ preventScroll: true });
          title.scrollIntoView({ block: 'start' });
        };
        const prev = button('上一页', 'lb-more', () => go(-1));
        const next = button('下一页', 'lb-more', () => go(1));
        prev.disabled = !page; next.disabled = page + 1 >= pages;
        pagination.append(prev, element('span', 'lb-small', count(page + 1) + ' / ' + count(pages)), next);
        output.append(pagination);
      }
      textSearch.addEventListener('input', () => { textQuery = textSearch.value; page = 0; renderResults(); });
      bar.append(tools, filters, output);
      show.append(bar);
      contents.append(show);
      renderResults();
    }

    function redraw() {
      renderTree();
      const hiddenAt = path.findIndex((id) => !allowed(id));
      blocked = hiddenAt >= 0;
      const visiblePath = blocked ? path.slice(0, hiddenAt) : path.slice(0, -1);
      crumbs.replaceChildren(...visiblePath.map((id, index) => button(name(id), 'lb-crumb', () => navigate(id, visiblePath.slice(0, index + 1)))));
      crumbs.hidden = !visiblePath.length;
      heading.textContent = blocked ? '结局' : name(selected);
      const en = model.nodes.get(selected)?.en;
      subtitle.textContent = en && normalize(en) !== normalize(heading.textContent) && !blocked ? en : '';
      if (!blocked) window.ARCHIVE_LABELS.credit(subtitle,model.nodes.get(selected)?.source);
      subtitle.hidden = !subtitle.textContent;
      rows = blocked ? [] : gatherRows();
      renderDocument();
    }
    function syncLayout() { drawer.open = !small.matches; }
    function update(next) {
      if (next.game && next.game !== settings.game) {
        pendingId = Object.keys(next.categories || standardCategories)[0]; revealed = false; expanded.clear(); limits.clear();
      }
      settings = { ...settings, ...next };
      shell.dataset.game = settings.game || '';
      categories = settings.categories || standardCategories;
      roles = settings.roles || standardRoles;
      model = buildModel(settings.nodes, settings.records, categories, roles);
      const requested = next.initialId ?? pendingId;
      navigate(model.nodes.has(requested) ? requested : Object.keys(categories)[0], null, false, false);
      pendingId = requested;
    }
    search.addEventListener('input', () => {
      nameQuery = search.value.trim(); resultLimit = branchSize;
      if (nameQuery) drawer.open = true;
      renderTree();
    });
    small.addEventListener('change', syncLayout);
    syncLayout();
    const initialId = pendingId;
    navigate(model.nodes.has(initialId) ? initialId : Object.keys(categories)[0], null, false, false);
    pendingId = initialId;
    return {
      select(id) {
        pendingId = id;
        if (model.nodes.has(id)) navigate(id, null, false, false);
      },
      update,
      destroy() {
        small.removeEventListener('change', syncLayout);
        shell.remove();
      },
    };
  }
  window.LOATHING_BROWSER = { mount };
})();
