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

  function reader(write) {
    function fields(object, scope, fieldNames = ['Name', 'Description']) {
      if (!object || typeof object !== 'object') return;
      const {category, path, stable, context} = scope;
      const title = display(object, scope.title);
      for (const field of fieldNames) {
        if (!nonempty(object[field])) continue;
        write({
          category, path: [...path, field], stable, context,
          label: title ? title + ' · ' + (partNames[field] || field) : partNames[field] || field,
          text: object[field]
        });
      }
    }

    function child(parent, edge, row, position, category = parent.category) {
      const key = keyOf(row);
      return {
        category,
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
      list(scope, '解锁条件', row.QualitiesRequired, requirement);
      list(scope, '结果状态变化', row.QualitiesAffected, requirement);
    }

    function eventCategory(category, fallback) {
      const tags = String(category ?? '').split(',').map((tag) => tag.trim());
      if (tags.some((tag) => ['Ambition', 'QuesticleStart', 'QuesticleStep'].includes(tag))) return 'ambitions';
      if (tags.includes('Episodic')) return 'episodes';
      return fallback;
    }

    function event(row, scope) {
      fields(row, scope, ['Name', 'Description', 'Teaser']);
      requirements(row, scope);
      list(scope, '选择', row.ChildBranches, (branch, branchScope) => {
        fields(branch, branchScope, ['Name', 'Description', 'ButtonText']);
        requirements(branch, branchScope);
        for (const [key, label] of Object.entries(outcomeNames)) {
          const result = branch[key];
          if (result && typeof result === 'object') event(result, child(branchScope, label, result, 0, 'outcomes'));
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
      const scope = {
        category: file.group, path: [file.namespace, file.name, key ?? '@' + index],
        stable: key !== null, title: display(row, '记录 ' + (index + 1)), context: ''
      };
      switch (file.name) {
        case 'events.json':
          event(row, {...scope, category: eventCategory(row.Category, scope.category)});
          break;
        case 'areas.json': area(row, scope); break;
        case 'qualities.json': {
          const category = row.Category === 'Companion' ? 'officers'
            : ['BasicAbility', 'SidebarAbility', 'SpecificAbility', 'Menace'].includes(row.Category)
              ? 'aspects' : scope.category;
          quality(row, {...scope, category});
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
      const readRow = reader((row) => {
        used.add(file.source);
        const id = JSON.stringify(row.stable ? row.path : [...row.path, '@file', file.index]);
        const slot = slots.get(id) ?? {en: new Map(), zh: new Map()};
        const language = han.test(row.text) ? 'zh' : 'en';
        const candidate = slot[language].get(row.text);
        if (candidate) candidate.sources.add(file.source);
        else slot[language].set(row.text, {...row, sources: new Set([file.source]), fileIndex: file.index});
        slots.set(id, slot);
      });
      rows.forEach((row, index) => readRow(file, row, index));
    }
    if (!used.size) throw new Error('请选择无光之海的 resources.assets，或游戏数据目录中 entities、geography 与 encyclopaedia 下的 JSON 文件。');

    const records = [];
    let paired = 0;
    for (const [id, {en, zh}] of slots) {
      const english = [...en.values()];
      const chinese = [...zh.values()];
      function add(englishRow, chineseRow, suffix) {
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
    return {records, files: [...used], notices, categories};
  }

  window.GAME_CORPUS_ADAPTERS ??= {};
  window.GAME_CORPUS_ADAPTERS.sea = {read};
})();
