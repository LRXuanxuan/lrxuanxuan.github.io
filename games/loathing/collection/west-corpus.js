(() => {
  'use strict';

  const adapter = window.GAME_CORPUS_ADAPTERS ??= {};
  const filenames = ['data_buckets.json', 'data.json', 'data_fix.json', 'elv_cipher.json'];
  const nativeGroups = ['items', 'skills', 'actors', 'effects', 'waas', 'scripts'];
  const categories = {
    items: '物品',
    skills: '技能',
    actors: '人物与生物',
    effects: '效果',
    waas: '地点',
    scripts: '脚本文字',
    wordpools: '生成词池',
    cipher: 'El Vibrato 密码',
    dictionary: '通用词典',
    fixes: '修订词典',
  };

  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isTextMap = (value) => isObject(value) &&
    Object.entries(value).every(([key, text]) => key.trim() && typeof text === 'string');

  function isBucketFile(value) {
    if (!isObject(value)) return false;
    const groups = Object.keys(value);
    return groups.length > 0 && groups.every((key) => key === 'buckets'
      ? isObject(value.buckets) && Object.values(value.buckets).every(isTextMap)
      : nativeGroups.includes(key) && isTextMap(value[key]));
  }

  function parse(contents, name) {
    let json = contents.replace(/^\uFEFF/u, '');
    if (name === 'data_fix.json') {
      // This patch's correction file has trailing commas. Match strings whole
      // so punctuation inside a game text value is left untouched.
      json = json.replace(/"(?:\\.|[^"\\])*"|,(?=\s*[\]}])/gsu, (part) =>
        part === ',' ? '' : part);
    }
    const value = JSON.parse(json);
    const valid = name === 'data_buckets.json' ? isBucketFile(value) : isTextMap(value);
    if (!valid) throw new TypeError('文件结构与预期的汉化格式不符');
    return value;
  }

  async function read(files) {
    const selected = new Map();
    for (const file of files) {
      const name = file.name.toLowerCase();
      if (!filenames.includes(name)) continue;
      if (selected.has(name)) {
        throw new Error('同名《憎恶之西》汉化文件重复，请选择同一安装目录下的一组文件。');
      }
      selected.set(name, file);
    }

    const loaded = new Map();
    const notices = [];
    for (const name of filenames) {
      const file = selected.get(name);
      if (!file) continue;
      try {
        loaded.set(name, parse(await file.text(), name));
      } catch (error) {
        notices.push(name + ' 未导入（' + error.message + '）。');
      }
    }

    const rows = [];
    const byPair = new Map();
    const translated = (value) => value?.trim() ? value : null;
    const pairKey = (en, zh) => JSON.stringify([en, zh]);

    function add(category, en, zh, context, sources) {
      const row = {category, en, zh, context, sources: new Set(sources)};
      rows.push(row);
      const key = pairKey(en, zh);
      const matches = byPair.get(key);
      if (matches) matches.push(row);
      else byPair.set(key, [row]);
    }

    function addTextGroup(category, group, context) {
      for (const [en, zh] of Object.entries(group ?? {})) {
        add(category, en, translated(zh), context, ['data_buckets.json']);
      }
    }

    const buckets = loaded.get('data_buckets.json');
    if (buckets) {
      for (const group of nativeGroups) addTextGroup(group, buckets[group], group);
      for (const [name, values] of Object.entries(buckets.buckets ?? {})) {
        addTextGroup('wordpools', values, 'buckets.' + name);
      }
    }

    const dictionaries = [
      ['data.json', 'dictionary'],
      ['data_fix.json', 'fixes'],
    ];
    for (const [source, category] of dictionaries) {
      for (const [en, zh] of Object.entries(loaded.get(source) ?? {})) {
        const text = translated(zh);
        const matches = byPair.get(pairKey(en, text));
        if (matches) {
          for (const row of matches) row.sources.add(source);
        } else {
          add(category, en, text, undefined, [source]);
        }
      }
    }

    for (const [cipher, en] of Object.entries(loaded.get('elv_cipher.json') ?? {})) {
      const sources = ['elv_cipher.json'];
      let zh = null;
      for (const [source] of dictionaries.slice().reverse()) {
        const dictionary = loaded.get(source);
        if (dictionary && Object.hasOwn(dictionary, en)) {
          zh = translated(dictionary[en]);
          sources.push(source);
          break;
        }
      }
      add('cipher', en, zh, '密文 ' + cipher, sources);
    }

    if (selected.size === 0) {
      notices.push('请选择《憎恶之西》汉化目录中的 data.json、data_fix.json、data_buckets.json 或 elv_cipher.json。');
    } else if (loaded.size > 0) {
      const omitted = filenames.filter((name) => !selected.has(name));
      if (omitted.length) notices.push('尚未选择 ' + omitted.join('、') + '。');
      notices.push('分组来自汉化文件的原生键。脚本和词池保留原文与可查的来源字段，词典没有记录游戏内的演出顺序。');
    }

    return {
      records: rows.map(({category, en, zh, context, sources}, index) => ({
        id: 'west-' + (index + 1),
        category,
        label: categories[category],
        en,
        zh,
        source: Array.from(sources).join(' · '),
        context,
      })),
      files: Array.from(loaded.keys()),
      categories,
      notices,
    };
  }

  adapter.west = {read};
})();
