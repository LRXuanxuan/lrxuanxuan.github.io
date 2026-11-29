(() => {
  'use strict';

  const knownFiles = ['data.json', 'data_added.json', 'data_bucket.json', 'propertyResolve.json'];
  const labels = {
    'data.json': '主词典',
    'data_added.json': '补充词典',
    'data_bucket.json': '分桶覆盖',
    'propertyResolve.json': '场景与属性',
  };
  const normalize = (value) => value.normalize('NFKC').toLowerCase();
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  function orderedFiles(selection, folder) {
    const incoming = Array.from(selection);
    const files = new Map();
    for (const file of incoming) {
      const canonical = knownFiles.find((name) => name.toLowerCase() === file.name.toLowerCase());
      if (!canonical && (folder || incoming.length !== 1 || !/\.json$/iu.test(file.name))) continue;
      const key = canonical || file.name;
      if (files.has(key)) throw new Error('发现同名词典。请选择单个汉化 ch 目录，或单独选择四个 JSON 文件。');
      files.set(key, file);
    }
    if (!files.size) throw new Error('未找到汉化词典。请选择 ch 目录，或选择目录里的 JSON 文件。');
    const order = [...knownFiles, ...[...files.keys()].filter((key) => !knownFiles.includes(key))];
    return order.filter((key) => files.has(key)).map((name) => [name, files.get(name)]);
  }

  function addDictionary(data, add) {
    if (!isObject(data)) throw new TypeError();
    const entries = Object.entries(data);
    if (!entries.length) throw new TypeError();
    for (const [english, chinese] of entries) {
      if (!english.trim() || typeof chinese !== 'string') throw new TypeError();
      add(english, chinese);
    }
  }

  function addProperties(data, add) {
    if (!Array.isArray(data) || !data.length) throw new TypeError();
    for (const patch of data) {
      if (!isObject(patch) || typeof patch.key !== 'string') throw new TypeError();
      if (typeof patch.origin === 'string' && typeof patch.locali === 'string') {
        add(patch.origin, patch.locali, patch.key);
        continue;
      }
      if (patch.type !== 'merge' || !isObject(patch.data)) throw new TypeError();
      for (const [field, value] of Object.entries(patch.data)) {
        if (/^text\d*_text$/u.test(field) && typeof value === 'string' && value.trim()) {
          add(null, value, patch.key + '.' + field);
        }
      }
    }
  }

  async function matchReferences(records, entries, original = (record) => record.english) {
    const wanted = new Map();
    const scopes = entries.flatMap(({ id, refs = [], states = [] }) => [
      { id, refs: [...refs, ...states.flatMap((state) => state.refs || [])] },
      ...states,
    ]);
    for (const { refs = [] } of scopes) {
      for (const [length, hash] of refs) {
        if (!wanted.has(length)) wanted.set(length, new Map());
        wanted.get(length).set(hash, []);
      }
    }
    const verifiedRecords = new Map();
    const verifiedKinds = new Map();
    if (!wanted.size || !globalThis.crypto?.subtle) return { verifiedRecords, verifiedKinds };

    const candidates = records.filter((record) => wanted.has(original(record)?.length));
    const encoder = new TextEncoder();
    for (let start = 0; start < candidates.length; start += 256) {
      const matching = await Promise.all(candidates.slice(start, start + 256).map(async (record) => {
        const english = original(record);
        const digest = await globalThis.crypto.subtle.digest('SHA-256', encoder.encode(english));
        const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
        return [wanted.get(english.length).get(hash), record];
      }));
      for (const [bucket, record] of matching) bucket?.push(record);
    }
    for (const { id, refs = [] } of scopes) {
      const matched = new Map();
      for (const [length, hash, kind] of refs) {
        for (const record of wanted.get(length)?.get(hash) || []) {
          if (!matched.has(record)) matched.set(record, new Set());
          if (kind) matched.get(record).add(kind);
        }
      }
      if (matched.size) {
        verifiedRecords.set(id, [...matched.keys()]);
        verifiedKinds.set(id, matched);
      }
    }
    return { verifiedRecords, verifiedKinds };
  }

  async function read(selection, { folder = false, indexEntries = [] } = {}) {
    const files = orderedFiles(selection, folder);
    const recordsByPair = new Map();
    const filesRead = [];
    for (const [name, file] of files) {
      function add(english, chinese, context) {
        const pair = JSON.stringify([english, chinese]);
        if (!recordsByPair.has(pair)) {
          recordsByPair.set(pair, { english, chinese, sources: new Set(), contexts: new Set() });
        }
        const record = recordsByPair.get(pair);
        record.sources.add(name);
        if (context) record.contexts.add(context);
      }

      try {
        const data = JSON.parse((await file.text()).replace(/^\uFEFF/u, ''));
        if (name === 'propertyResolve.json') addProperties(data, add);
        else addDictionary(data, add);
      } catch {
        throw new Error('无法读取 ' + name + '。请检查文件是不是这个游戏汉化目录里的原始 JSON。');
      }
      filesRead.push({ name, label: Object.hasOwn(labels, name) ? labels[name] : name });
    }
    const variants = new Map();
    let overlayCount = 0;
    const records = Array.from(recordsByPair.values(), ({ english, chinese, sources, contexts }) => {
      if (english === null) overlayCount += 1;
      else variants.set(english, (variants.get(english) || 0) + 1);
      const contextKeys = Array.from(contexts);
      return {
        english,
        chinese,
        sources: Array.from(sources),
        contexts: contextKeys,
        indexed: normalize([english || '', chinese, ...contextKeys].join('\n')),
      };
    });
    return {
      ...await matchReferences(records, indexEntries),
      files: filesRead,
      records,
      originalCount: variants.size,
      overlayCount,
      variantCount: Array.from(variants.values()).filter((count) => count > 1).length,
      missing: knownFiles.filter((name) => !filesRead.some((file) => file.name === name)),
    };
  }

  window.LOCAL_STORY_CORPUS = { read, normalize, matchReferences };
})();
