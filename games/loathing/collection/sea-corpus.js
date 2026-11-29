(() => {
  const categories = {
    places: '港口与区域', geography: '航海图与发现',
    storylets: '故事与航海事件', ambitions: '野心与任务', episodes: '章节事件',
    options: '故事选择', outcomes: '选择结果', personas: '开局身份',
    officers: '军官与同行者', qualities: '物品与状态', aspects: '能力与威胁',
    exchanges: '交易所与商店', combat: '遭遇与战斗', legacy: '传承与海上活动',
    tutorials: '船长教程'
  };
  const partNames = {
    Name: '名称', Description: '描述', Teaser: '预告', MoveMessage: '抵达文字',
    ButtonText: '按钮文字', ChangeDescriptionText: '状态变化文字',
    LevelDescriptionText: '等级文字', EnhancementsDescription: '增强描述',
    AvailableAt: '获取提示', CompletionMessage: '完成提示', QualityName: '状态名称',
    QualityDescription: '状态描述', HumanName: '显示名称', Label: '地图标记',
    Tooltip: '提示', BuyMessage: '购买文字', SellMessage: '出售文字',
    SaleDescription: '交易描述', OriginPortName: '始发港', DestinationPortName: '目的港',
    ShipName: '船名'
  };
  const outcomeNames = {
    DefaultEvent: '通常结果', SuccessEvent: '成功结果',
    RareDefaultEvent: '罕见通常结果', RareSuccessEvent: '罕见成功结果'
  };
  const tables = {
    'areas.json': ['entities', 'places'], 'events.json': ['entities', 'storylets'],
    'personas.json': ['entities', 'personas'], 'qualities.json': ['entities', 'qualities'],
    'exchanges.json': ['entities', 'exchanges'], 'tiles.json': ['geography', 'geography'],
    'tutorials.json': ['encyclopaedia', 'tutorials'],
    'spawnedentities.json': ['encyclopaedia', 'combat'],
    'combatitems.json': ['encyclopaedia', 'combat'],
    'combatattacks.json': ['encyclopaedia', 'combat'],
    'flavours.json': ['encyclopaedia', 'geography'],
    'associations.json': ['encyclopaedia', 'legacy']
  };
  const nativeNames = ['areas', 'events', 'personas', 'qualities', 'exchanges', 'Tiles',
    'Tutorials', 'SpawnedEntities', 'CombatItems', 'CombatAttacks', 'Flavours', 'Associations'];
  const han = /\p{Script=Han}/u;
  const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
  const array = (value) => Array.isArray(value) ? value : [];
  const display = (object, fallback) => (
    [object?.HumanName, object?.Label, object?.Name].find(nonempty) ?? fallback
  );
  const keyOf = (object) => {
    if (typeof object?.Id === 'number' || nonempty(object?.Id)) return String(object.Id);
    if (nonempty(object?.Name) && !han.test(object.Name)) return object.Name;
    const point = object?.Position;
    if (Number.isFinite(point?.X) && Number.isFinite(point?.Y)) return [point.X, point.Y].join(',');
    return null;
  };

  function fileDetails(file, index) {
    const path = (file.webkitRelativePath || file.relativePath || file.name || '')
      .replace(/\\/g, '/').split('/').filter(Boolean);
    const lower = path.map((segment) => segment.toLowerCase());
    const name = lower.at(-1);
    const table = tables[name];
    if (lower.some((segment) => ['saves', 'preferences'].includes(segment))) return null;
    if (name === 'resources.assets' && typeof file.arrayBuffer === 'function') {
      return {file, index, name, source: path.join('/'), namespace: 'base'};
    }
    if (!table) return null;
    if (path.length > 1 && lower.at(-2) !== table[0]) return null;
    const addon = lower.lastIndexOf('addon');
    const namespace = addon >= 0 ? 'addon/' + lower[addon + 1] : 'base';
    return {file, index, name, group: table[1], source: path.join('/'), namespace};
  }

  function nativeRows(buffer, assetName) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const name = new TextEncoder().encode(assetName);
    const padLength = (4 - name.length % 4) % 4;
    const matches = [];
    for (let position = bytes.indexOf(name[0], 4); position >= 0; position = bytes.indexOf(name[0], position + 1)) {
      const lengthAt = position + name.length + padLength;
      // Serialized Unity TextAssets contain an aligned name followed by a length-prefixed UTF-8 payload.
      if (position % 4 || lengthAt + 4 > bytes.length || view.getUint32(position - 4, true) !== name.length) continue;
      if (!name.every((byte, index) => byte === bytes[position + index])) continue;
      if (bytes.subarray(position + name.length, lengthAt).some(Boolean)) continue;
      const length = view.getUint32(lengthAt, true);
      const start = lengthAt + 4;
      if (length < 3 || start + length > bytes.length) continue;
      const first = bytes[start] === 0xef && bytes[start + 1] === 0xbb && bytes[start + 2] === 0xbf ? start + 3 : start;
      if (![9, 10, 13, 32, 91].includes(bytes[first])) continue;
      try {
        const rows = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(start, start + length)));
        if (Array.isArray(rows) && rows.length && rows.every((row) => row && typeof row === 'object' && !Array.isArray(row))) {
          matches.push(rows);
        }
      } catch {
        // Identical byte names outside text assets are not source tables.
      }
    }
    return matches.length === 1 ? matches[0] : null;
  }

  async function readNative(file) {
    const data = await file.file.arrayBuffer();
    const tablesFound = nativeNames.map((assetName) => [assetName, nativeRows(data, assetName)])
      .filter(([, rows]) => rows);
    if (!['events', 'areas', 'qualities'].every((name) => tablesFound.some(([table]) => table === name))) return [];
    return tablesFound.map(([assetName, rows]) => {
      const name = assetName.toLowerCase() + '.json';
      return {
        ...file, name, group: tables[name][1], index: file.index + ':' + name,
        source: file.source + ' › ' + assetName + '.json', rows
      };
    });
  }

  // These quality IDs replace one another in the same officer storyline.
  const officerStates = [
    [102994, 114971], [102991, 112681], [102984, 115750, 115753],
    [102985, 109757, 109753], [109223, 115758, 115757], [102995, 112851],
    [102989, 116060],
  ];
  const portCharacters = [
    { en: 'Dark-Spectacled Admiral', zh: '黑墨镜将军', e: [120801, 176819], q: [109632, 102328] },
    { en: 'Alarming Scholar', zh: '令人不安的学者', e: [141886, 144203], q: [110362] },
    { en: 'Merchant Venturer', zh: '商人冒险家', e: [168040] },
    { en: 'Cheery Man', zh: '笑脸叔', e: [230554, 231157], q: [124756, 124612, 110370] },
    { en: 'Blind Bruiser', zh: '盲眼壮汉', q: [110363, 124602] },
    { en: 'First Curator', zh: '首席监护官', e: [157004] },
    { en: 'Wandering Parson', zh: '云游牧师', e: [246101] },
  ];

  function characterIndex(inputs) {
    const entries = new Map();
    const events = new Map();
    const qualities = new Map();
    const recordLinks = new Map();
    const link = (map, key, id) => {
      if (!key) return;
      if (!map.has(key)) map.set(key, new Set());
      map.get(key).add(id);
    };
    const labels = (entry, name) => {
      if (!nonempty(name)) return;
      const trimmed = name.trim();
      const language = han.test(trimmed) ? 'zh' : 'en';
      entry[language] ??= trimmed;
    };
    function add(id, role, name, parent) {
      const entry = entries.get(id) || { id, role, parent, records: [] };
      labels(entry, name);
      entries.set(id, entry);
      return entry;
    }

    const owned = new Map();
    for (const { file, rows } of inputs) {
      for (const row of rows) {
        const native = keyOf(row);
        const key = file.namespace + ':' + native;
        if (file.name === 'qualities.json' && native !== null &&
            (row.Category === 'Companion' || row.Category === 106)) {
          const group = file.namespace === 'base' && officerStates.find((ids) => ids.includes(Number(native)));
          const id = 'quality:' + key;
          const parent = group ? 'officer:' + group[0] : undefined;
          add(id, 'ally', row.Name, parent);
          if (group && Number(native) === group[0]) add(parent, 'ally', row.Name);
          link(qualities, key, id);
          owned.set(file.name + ':' + key, id);
        }
        if (file.name === 'personas.json' && native !== null) {
          const id = 'persona:' + key;
          add(id, 'other', row.Name);
          owned.set(file.name + ':' + key, id);
        }
        if (file.name === 'spawnedentities.json' && native !== null &&
            [true, false].includes(row.Neutral) && nonempty(row.HumanName)) {
          const id = 'spawn:' + key;
          add(id, row.Neutral ? 'other' : 'enemy', row.HumanName);
          owned.set(file.name + ':' + key, id);
          for (const field of ['StartCombatEventId', 'KillQualityEventId', 'PacifyEventId']) {
            if (row[field]) link(events, file.namespace + ':' + row[field], id);
          }
        }
      }
    }
    const baseIds = new Set(inputs.filter(({ file }) => file.namespace === 'base').flatMap(({ file, rows }) =>
      rows.map((row) => file.name + ':' + keyOf(row))));
    for (const npc of portCharacters) {
      const e = (npc.e || []).filter((id) => baseIds.has('events.json:' + id));
      const q = (npc.q || []).filter((id) => baseIds.has('qualities.json:' + id));
      if (!e.length && !q.length) continue;
      const id = 'port:' + (npc.e?.[0] ?? npc.q[0]);
      const entry = add(id, 'npc', npc.en);
      labels(entry, npc.zh);
      for (const key of e) link(events, 'base:' + key, id);
      for (const key of q) link(qualities, 'base:' + key, id);
    }
    const related = (map, namespace, native) =>
      map.get(namespace + ':' + native) || (namespace !== 'base' && map.get('base:' + native)) || [];
    return {
      owner(file, key) { return owned.get(file.name + ':' + file.namespace + ':' + key); },
      event(namespace, id) { return related(events, namespace, id); },
      quality(namespace, id) { return related(qualities, namespace, id); },
      record(id, sources) {
        for (const { characters, kinds } of sources.filter(Boolean)) {
          for (const character of characters) {
            const entry = entries.get(character);
            for (const kind of kinds) link(recordLinks, character, JSON.stringify([id, kind]));
            if (entry?.parent) for (const kind of kinds) link(recordLinks, entry.parent, JSON.stringify([id, kind]));
          }
        }
      },
      list() {
        for (const [id, links] of recordLinks) {
          const entry = entries.get(id);
          if (entry) entry.records = [...links].map((value) => {
            const [id, kind] = JSON.parse(value);
            return { id, kind };
          });
        }
        for (const entry of entries.values()) {
          if (!entry.parent) continue;
          const parent = entries.get(entry.parent);
          if (parent) (parent.states ??= []).push(entry);
        }
        return [...entries.values()].filter((entry) => (!entry.parent || !entries.has(entry.parent)) && (entry.zh || entry.en));
      }
    };
  }

  function reader(write, characterIndex) {
    function relations(row, scope) {
      const ids = new Set(scope.characters);
      for (const entry of [...array(row?.QualitiesRequired), ...array(row?.QualitiesAffected)]) {
        for (const id of characterIndex.quality(scope.namespace, entry?.AssociatedQualityId)) ids.add(id);
      }
      return ids;
    }

    function textKinds(field, text, purpose) {
      if (purpose === 'description') return [field === 'Name' || field === 'HumanName' ? 'other' : 'description'];
      if (field === 'ButtonText' || (field === 'Name' && purpose === 'quest')) return ['quest'];
      if (['Description', 'Teaser', 'CompletionMessage'].includes(field)) {
        const types = ['narration'];
        if (/(?:^|[。！？!?]\s+|<br\s*\/?>)\s*(?:["“「『])[^"“”」』]{2,}(?:["”」』])/u.test(text)) types.push('dialogue');
        return types;
      }
      return ['other'];
    }

    function fields(object, scope, fieldNames = ['Name', 'Description']) {
      if (!object || typeof object !== 'object') return;
      const {category, path, stable, context, characters, purpose} = scope;
      const title = display(object, scope.title);
      for (const field of fieldNames) {
        if (!nonempty(object[field])) continue;
        write({
          category, path: [...path, field], stable, context, characters,
          kinds: textKinds(field, object[field], purpose),
          label: title ? title + ' · ' + (partNames[field] || field) : partNames[field] || field,
          text: object[field]
        });
      }
    }

    function child(parent, edge, row, position, category = parent.category) {
      const key = keyOf(row);
      return {
        ...parent, category,
        path: [...parent.path, edge, key ?? '@' + position],
        stable: parent.stable && key !== null,
        title: display(row, parent.title),
        context: [parent.context, parent.title, edge].filter(Boolean).join(' › ')
      };
    }

    function list(parent, edge, values, visit, category = parent.category) {
      array(values).forEach((row, index) => {
        if (row && typeof row === 'object') visit(row, child(parent, edge, row, index, category));
      });
    }

    function requirement(row, scope) {
      fields(row, scope, ['CompletionMessage', 'QualityName', 'QualityDescription']);
    }

    function requirements(row, scope) {
      function relatedField(field, nested) {
        const own = characterIndex.quality(nested.namespace, field.AssociatedQualityId);
        requirement(field, {...nested, characters: new Set([...nested.characters, ...own])});
      }
      list(scope, '解锁条件', row.QualitiesRequired, relatedField);
      list(scope, '结果状态变化', row.QualitiesAffected, relatedField);
    }

    function eventCategory(category, fallback) {
      const tags = String(category ?? '').split(',').map((tag) => tag.trim());
      if (tags.some((tag) => ['Ambition', 'QuesticleStart', 'QuesticleStep'].includes(tag))) return 'ambitions';
      if (tags.includes('Episodic')) return 'episodes';
      return fallback;
    }

    function event(row, input) {
      const anchored = characterIndex.event(input.namespace, row.Id);
      const scope = {
        ...input, purpose: input.category === 'outcomes' ? 'narration' : 'quest',
        characters: new Set([...relations(row, input), ...anchored]),
      };
      fields(row, scope, ['Name', 'Description', 'Teaser']);
      requirements(row, scope);
      list(scope, '选择', row.ChildBranches, (branch, baseBranch) => {
        const branchScope = {...baseBranch, purpose: 'quest', characters: relations(branch, baseBranch)};
        const outcomes = Object.entries(outcomeNames)
          .filter(([key]) => branch[key] && typeof branch[key] === 'object');
        const branchCharacters = new Set(branchScope.characters);
        for (const [key] of outcomes) for (const id of relations(branch[key], branchScope)) branchCharacters.add(id);
        fields(branch, {...branchScope, characters: branchCharacters}, ['Name', 'Description', 'ButtonText']);
        requirements(branch, branchScope);
        for (const [key, label] of outcomes) {
          event(branch[key], child(branchScope, label, branch[key], 0, 'outcomes'));
        }
      }, 'options');
    }

    function area(row, scope) {
      fields(row, scope, ['Name', 'Description', 'MoveMessage']);
    }

    function quality(row, scope) {
      fields(row, scope, ['Name', 'Description', 'AvailableAt', 'ChangeDescriptionText',
        'LevelDescriptionText', 'EnhancementsDescription']);
      if (row.UseEvent && typeof row.UseEvent === 'object') {
        event(row.UseEvent, child(scope, '使用事件', row.UseEvent, 0, 'storylets'));
      }
    }

    function shop(row, scope) {
      fields(row, scope);
      list(scope, '商品', row.Availabilities, (stock, nested) => {
        fields(stock, nested, ['BuyMessage', 'SellMessage', 'SaleDescription']);
        for (const [property, label] of [['Quality', '售出物品'], ['PurchaseQuality', '买入物品']]) {
          const item = stock[property];
          if (item && typeof item === 'object') quality(item, child(nested, label, item, 0));
        }
      });
    }

    function mapTile(row, scope) {
      fields(row, scope, ['HumanName', 'Description']);
      for (const [key, label, keys] of [
        ['LabelData', '地标', ['Label', 'Description']], ['PhenomenaData', '现象', ['HumanName', 'Description']],
        ['TerrainData', '地貌', ['Description']], ['SpawnPoints', '遭遇点', ['Description']]
      ]) {
        list(scope, label, row[key], (entry, entryScope) => fields(entry, entryScope, keys));
      }
    }

    function associations(row, scope) {
      const groups = [
        ['Ambiences', '区域氛围', 'geography', ['Name']],
        ['JettisonEvents', '抛弃货物', 'legacy', ['Name', 'Tooltip']],
        ['LegacyUnlockQualities', '传承项目', 'legacy', ['Name', 'Description', 'Tooltip']],
        ['TradeRoutes', '航线', 'legacy', ['Name', 'OriginPortName', 'DestinationPortName']],
        ['UnlegacyableOfficers', '军官', 'officers', ['Name']]
      ];
      for (const [key, label, category, names] of groups) {
        list(scope, label, row[key], (value, nested) => {
          fields(value, nested, names);
          if (key !== 'TradeRoutes') return;
          array(value.ShipNames).forEach((name, index) => {
            fields({ShipName: name}, {...nested, path: [...nested.path, '船名', index], stable: false}, ['ShipName']);
          });
        }, category);
      }
    }

    return (file, row, index) => {
      if (!row || typeof row !== 'object') return;
      const key = keyOf(row);
      const owned = characterIndex.owner(file, key);
      const scope = {
        category: file.group, path: [file.namespace, file.name, key ?? '@' + index],
        stable: key !== null, title: display(row, '记录 ' + (index + 1)), context: '',
        namespace: file.namespace, purpose: owned ? 'description' : '',
        characters: new Set(owned ? [owned] : []),
      };
      switch (file.name) {
        case 'events.json':
          event(row, {...scope, category: eventCategory(row.Category, scope.category)});
          break;
        case 'areas.json': area(row, scope); break;
        case 'qualities.json': {
          const category = row.Category === 'Companion' || row.Category === 106 ? 'officers'
            : ['BasicAbility', 'SidebarAbility', 'SpecificAbility', 'Menace'].includes(row.Category)
              ? 'aspects' : scope.category;
          const characters = new Set([...scope.characters, ...characterIndex.quality(file.namespace, key)]);
          quality(row, {...scope, category, characters});
          break;
        }
        case 'exchanges.json':
          fields(row, scope);
          list(scope, '商店', row.Shops, shop);
          break;
        case 'tiles.json': list(scope, '图块', row.Tiles, mapTile); break;
        case 'flavours.json': list(scope, '图块变体', row.Items, mapTile); break;
        case 'associations.json': associations(row, scope); break;
        case 'spawnedentities.json': fields(row, scope, ['HumanName', 'Description']); break;
        case 'personas.json':
          fields(row, scope);
          requirements(row, scope);
          break;
        default: fields(row, scope);
      }
    };
  }

  async function read(files) {
    const selected = Array.from(files, fileDetails).filter(Boolean);
    const slots = new Map();
    const used = new Set();
    const notices = [];
    const inputs = [];
    for (const file of selected) {
      if (file.name !== 'resources.assets') {
        inputs.push(file);
        continue;
      }
      try {
        const tables = await readNative(file);
        if (tables.length) inputs.push(...tables);
        else notices.push('未能确认 ' + file.source + ' 为支持的无光之海游戏资源包。');
      } catch {
        notices.push('无法读取 ' + file.source + '。');
      }
    }
    const sources = [];
    for (const file of inputs) {
      let rows;
      try {
        rows = file.rows ?? JSON.parse((await file.file.text()).replace(/^\uFEFF/, ''));
      } catch {
        notices.push('无法读取 ' + file.source + '。');
        continue;
      }
      if (!Array.isArray(rows)) {
        notices.push('未在 ' + file.source + ' 识别到正文记录。');
        continue;
      }
      sources.push({file, rows});
    }
    const characters = characterIndex(sources);
    for (const {file, rows} of sources) {
      const readRow = reader((row) => {
        used.add(file.source);
        const id = JSON.stringify(row.stable ? row.path : [...row.path, '@file', file.index]);
        const slot = slots.get(id) ?? {en: new Map(), zh: new Map()};
        const language = han.test(row.text) ? 'zh' : 'en';
        const candidate = slot[language].get(row.text);
        if (candidate) {
          candidate.sources.add(file.source);
          for (const id of row.characters) candidate.characters.add(id);
          candidate.kinds = [...new Set([...candidate.kinds, ...row.kinds])];
        } else {
          slot[language].set(row.text, {...row, sources: new Set([file.source]),
            characters: new Set(row.characters), fileIndex: file.index});
        }
        slots.set(id, slot);
      }, characters);
      rows.forEach((row, index) => readRow(file, row, index));
    }
    if (!used.size) throw new Error('请选择无光之海的 resources.assets，或游戏数据目录中 entities、geography 与 encyclopaedia 下的 JSON 文件。');

    const records = [];
    let paired = 0;
    for (const [id, {en, zh}] of slots) {
      const english = [...en.values()];
      const chinese = [...zh.values()];
      function add(englishRow, chineseRow, suffix) {
        characters.record(id + suffix, [englishRow, chineseRow]);
        const row = chineseRow ?? englishRow;
        const source = [...new Set([...(chineseRow?.sources ?? []), ...(englishRow?.sources ?? [])])].join(' · ');
        records.push({
          id: id + suffix, category: row.category, label: row.label,
          en: englishRow?.text ?? null, zh: chineseRow?.text ?? null, source,
          context: row.context || row.path.slice(2, -1).join(' › ')
        });
      }
      if (english.length === 1 && chinese.length === 1 && english[0].fileIndex !== chinese[0].fileIndex) {
        add(english[0], chinese[0], '');
        paired++;
      } else {
        english.forEach((row, index) => add(row, null, ':en:' + index));
        chinese.forEach((row, index) => add(null, row, ':zh:' + index));
      }
    }
    notices.push(paired
      ? '中英仅在两个文件的同一稳定记录与字段各有唯一文本时并排。'
      : '当前文件未发现可用稳定记录与字段精确配对的中英文本。正文保留本机文件的原语言。');
    return {records, files: [...used], notices, categories, characters: characters.list()};
  }

  window.GAME_CORPUS_ADAPTERS ??= {};
  window.GAME_CORPUS_ADAPTERS.sea = {read};
})();
