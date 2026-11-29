(() => {
    'use strict';

    const baseCategories = {
        elements: '元素与卡牌',
        recipes: '配方与行动',
        legacies: '出身与开局',
        endings: '结局',
        decks: '牌堆',
        verbs: '动作与工作台',
        aspects: '性相',
        cultures: '语言与界面',
        longform: '长篇本地化文本',
        achievements: '成就',
        settings: '设置',
        other: '其他原生字段',
    };
    const hourCategories = {
        books: '书籍',
        skills: '技能',
        memories: '回忆',
        visitors: '来访者',
        rooms: '地点与房间',
        incidents: '事件',
        correspondence: '通信',
        ...baseCategories,
    };
    const cultistCategories = {
        books: '书籍',
        people: '人物与追随者',
        locations: '地点与探险',
        lores: '秘传残篇',
        rituals: '仪式',
        jobs: '工作',
        memories: '回忆',
        skills: '技能',
        ...baseCategories,
    };
    const textKeys = new Set([
        'label', 'title', 'subtitle', 'name', 'shortname', 'endonym', 'exonym',
        'desc', 'description', 'descriptionunlocked', 'descriptionlocked',
        'startdescription', 'enddescription', 'completedescription', 'alternatedescription',
        'flavour', 'flavor', 'flavourtext', 'flavortext', 'preview', 'previewtext',
        'hint', 'tooltip', 'tooltiptext', 'preface', 'text', 'message', 'effectdescription',
        'buttontext', 'actiontext', 'notification', 'completionmessage', 'prompt',
        'credits', 'epigraph', 'quote', 'scrutiny', 'caption',
    ]);
    const textContainers = new Set([
        'xexts', 'uilabels', 'valuelabels', 'valuenotifications',
        'hints', 'tooltips', 'flavourtexts', 'flavortexts',
    ]);
    const referenceKeys = new Set([
        'id', 'identifier', 'extends', 'inherits', 'actionid', 'verbid',
        'icon', 'iconunlocked', 'verbicon', 'image', 'audio', 'audiooneshot',
        'art', 'sprite', 'cover', 'fontscript', 'category', 'sort', 'tabid',
        'datatype', 'ending', 'path', 'comment', 'comments',
        'filter', 'mutate', 'morpheffect', 'additive', 'spec', 'defaultcard',
        'linked', 'link', 'recipe', 'recipeid', 'elementid', 'frompath', 'topath',
        'outputpath', 'decayto', 'manifestationtype', 'cultureid',
    ]);

    function locateFile(file, game) {
        const parts = (file.webkitRelativePath || file.relativePath || file.name || '')
            .replace(/\\/g, '/').split('/').filter(Boolean);
        const lower = parts.map(part => part.toLowerCase());
        const longform = lower.indexOf('longformloc');
        if (longform >= 0 && /\.txt$/i.test(parts.at(-1) || '')) {
            const code = lower[longform + 1];
            if (!/^(?:en|zh(?:[-_](?:hans|cn))?)$/.test(code || '')) return null;
            return {
                file, path: parts.slice(longform).join('/'), relative: lower.slice(longform + 2).join('/'),
                filename: parts.at(-1), folder: 'longform', language: code.startsWith('zh') ? 'zh' : 'en',
                localized: true, plainText: true,
            };
        }
        if (!/\.json$/i.test(parts.at(-1) || '')) return null;

        const layer = lower.findIndex((part, i) =>
            part === 'core' || /^loc[_-][a-z]/.test(part) ||
            part === 'loc' && /^(?:en|zh(?:[-_](?:hans|cn))?)$/.test(lower[i + 1] || '')
        );
        if (layer < 0) return null;
        if (game === 'hours' && lower.includes('cultistsimulator_data')) return null;
        if (game === 'cultist' && (lower.includes('bh_data') || lower.includes('bhcontent'))) return null;

        const directory = lower[layer];
        const code = directory === 'loc' ? lower[layer + 1] : directory.replace(/^loc[_-]/, '');
        const relative = parts.slice(layer + (directory === 'loc' ? 2 : 1));
        const path = parts.slice(layer).join('/');
        const cultureCode = relative[0]?.toLowerCase() === 'cultures' ? relative[1]?.toLowerCase() : '';
        if (directory === 'core' && cultureCode && !/^(?:en|zh(?:[-_](?:hans|cn))?)$/.test(cultureCode)) {
            return null;
        }
        if (directory !== 'core' && !/^(?:en|zh(?:[-_](?:hans|cn))?)$/.test(code)) return null;
        return {
            file,
            path,
            relative: relative.join('/').toLowerCase(),
            filename: relative.at(-1).replace(/\.json$/i, '').toLowerCase(),
            folder: relative.length > 1 ? relative[0].toLowerCase() : '',
            language: (cultureCode || code).startsWith('zh') ? 'zh' : 'en',
            localized: directory !== 'core',
        };
    }

    async function readData(file, plainText) {
        let content;
        if (typeof file.arrayBuffer === 'function') {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const lo = (bytes[0] === 0xff && bytes[1] === 0xfe) ||
                (bytes[1] === 0 && bytes[3] === 0 && bytes[0] !== 0);
            const hi = (bytes[0] === 0xfe && bytes[1] === 0xff) ||
                (bytes[0] === 0 && bytes[2] === 0 && bytes[1] !== 0);
            content = new TextDecoder(lo ? 'utf-16le' : hi ? 'utf-16be' : 'utf-8').decode(bytes);
        } else {
            content = await file.text();
        }
        content = content.replace(/^\uFEFF/, '');
        if (!content.trim() || /\u0000/.test(content)) throw new Error('档案尚未就绪');
        if (plainText) return content;

        try {
            return JSON.parse(content);
        } catch {
            const withoutComments = content.replace(
                /"(?:\\[\s\S]|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
                token => token[0] === '"'
                    ? token.replace(/[\u0000-\u001F]/g, char => JSON.stringify(char).slice(1, -1))
                    : ' '
            );
            const withoutTrailingCommas = withoutComments.replace(
                /"(?:\\[\s\S]|[^"\\])*"|,\s*(?=[}\]])/g,
                token => token[0] === '"' ? token : ''
            );
            const normalized = withoutTrailingCommas.replace(
                /"(?:\\[\s\S]|[^"\\])*"|([,{]\s*)([A-Za-z_$][A-Za-z0-9_.$-]*)(\s*:)/g,
                (token, prefix, name, suffix) => prefix ? prefix + JSON.stringify(name) + suffix : token
            );
            return JSON.parse(normalized);
        }
    }

    function property(entity, name) {
        const key = Object.keys(entity).find(candidate => candidate.toLowerCase() === name);
        return entity[key];
    }

    function makeCategory(game, group, file, entity, id) {
        if (group === 'elements' && game === 'hours') {
            if (/^t\./i.test(id) || /^tomes(?:_|$)/.test(file.filename)) return 'books';
            if (/^skills(?:_|$)/.test(file.filename)) return 'skills';
            if (/^visitors(?:_|$)/.test(file.filename)) return 'visitors';
            const aspects = property(entity, 'aspects');
            if (/^memories(?:_|$)/.test(file.filename) || aspects && Number(property(aspects, 'memory')) > 0) {
                return 'memories';
            }
            if (/^incidents(?:_|$)/.test(file.filename)) return 'incidents';
            if (/^correspondence(?:[ _]|$)/.test(file.filename)) return 'correspondence';
        }
        if (group === 'elements' && game === 'cultist') {
            if (/^books(?:_|$)/.test(file.filename)) return 'books';
            if (/^(?:followers|characters|people|hirelings|hunters|othernpcs|patrons)(?:_|$)/.test(file.filename)) {
                return 'people';
            }
            if (/^(?:city_locations|locations|expeditions|vaults|vault_locks)(?:_|$)/.test(file.filename)) {
                return 'locations';
            }
            if (file.filename === 'fragments') return 'lores';
            if (/^(?:rituals|jobs|memories|skills)$/.test(file.filename)) return file.filename;
        }
        if (group === 'elements') {
            const aspect = property(entity, 'isaspect');
            if (aspect === true || String(aspect).toLowerCase() === 'true') return 'aspects';
        }
        if (game === 'hours') {
            if (group === 'recipes' && /^terrain(?:_|$)/.test(file.filename)) return 'rooms';
            if (group === 'verbs' && /^incidents(?:_|$)/.test(file.filename)) return 'incidents';
        }
        return Object.hasOwn(baseCategories, group) ? group : 'other';
    }

    function readFields(entity, file, path = [], inheritedVisible = false) {
        const fields = [];
        for (const [name, value] of Object.entries(entity)) {
            const key = name.toLowerCase();
            if (referenceKeys.has(key)) continue;
            const canonical = key === 'description' ? 'desc' : key;
            const next = [...path, canonical];
            const visible = inheritedVisible || textKeys.has(key) || textContainers.has(key) ||
                /(?:description|tooltip|message|text)$/.test(key);
            if (typeof value === 'string' && value.trim()) {
                fields.push({ key: next.join('/'), text: value, visible: visible || file.localized, context: next.join(' / ') });
            } else if (Array.isArray(value)) {
                for (let i = 0; i < value.length; i++) {
                    const item = value[i];
                    const itemId = item && typeof item === 'object' ? property(item, 'id') : null;
                    const slot = [...next, typeof itemId === 'string' ? itemId.toLowerCase() : String(i + 1)];
                    if (typeof item === 'string' && item.trim()) {
                        fields.push({ key: slot.join('/'), text: item, visible: visible || file.localized, context: slot.join(' / ') });
                    } else if (item && typeof item === 'object') {
                        fields.push(...readFields(item, file, slot, visible));
                    }
                }
            } else if (value && typeof value === 'object') {
                fields.push(...readFields(value, file, next, visible));
            }
        }
        return fields;
    }

    function profile(data, file, game) {
        if (file.plainText) {
            return [{
                key: 'longform.' + file.relative, text: data, visible: true, context: '原生长篇文本',
                category: 'longform', label: file.filename, id: file.relative,
                source: file.path, relative: file.relative,
            }];
        }
        if (!data || typeof data !== 'object') return [];
        const groups = Array.isArray(data) ? [[file.folder || 'other', data]] :
            Object.entries(data).filter(([, value]) => Array.isArray(value));
        if (!groups.length && typeof property(data, 'id') === 'string') {
            groups.push([file.folder || 'other', [data]]);
        }
        const result = [];
        for (const [section, entries] of groups) {
            const group = section.toLowerCase();
            for (const [index, entity] of entries.entries()) {
                if (!entity || typeof entity !== 'object' || Array.isArray(entity)) continue;
                const id = property(entity, 'id');
                const stableId = typeof id === 'string' && id.trim()
                    ? id.toLowerCase() : file.relative + '#' + (index + 1);
                const label = property(entity, 'label') ?? property(entity, 'name') ?? id ?? file.filename;
                const category = makeCategory(game, group, file, entity, stableId);
                const keyRoot = (group === 'cultures' ? group + '.ui' : group + '.' + stableId);
                for (const field of readFields(entity, file)) {
                    result.push({
                        ...field, key: keyRoot + '#' + field.key, category,
                        label: typeof label === 'string' && label.trim() ? label : file.filename,
                        id: typeof id === 'string' ? id : file.filename + '#' + (index + 1),
                        source: file.path, relative: file.relative,
                    });
                }
            }
        }
        return result;
    }

    function addVariants(index, fields) {
        for (const field of fields) {
            const variants = index.get(field.key) || [];
            if (!variants.some(existing => existing.text === field.text && existing.relative === field.relative)) {
                variants.push(field);
                index.set(field.key, variants);
            }
        }
    }

    function makeRecord(key, en, zh, number) {
        const field = en || zh;
        const category = en?.category === 'elements' && zh ? zh.category : field.category;
        return {
            id: key + ':' + number,
            category,
            label: zh?.label || en?.label,
            en: en?.text ?? null,
            zh: zh?.text ?? null,
            source: [en?.source, zh?.source].filter(Boolean).join(' ↔ '),
            context: field.id + ' · ' + field.context,
        };
    }

    function pairRecords(english, chinese) {
        const records = [];
        for (const key of new Set([...english.keys(), ...chinese.keys()])) {
            const en = english.get(key) || [];
            const zh = (chinese.get(key) || []).slice();
            let number = 0;
            for (const field of en) {
                const exact = zh.findIndex(candidate => candidate.relative === field.relative);
                const match = exact >= 0 ? exact : en.length === 1 && zh.length === 1 ? 0 : -1;
                const translation = match < 0 ? null : zh.splice(match, 1)[0];
                if (field.visible || translation?.visible) records.push(makeRecord(key, field, translation, ++number));
            }
            for (const field of zh) {
                if (field.visible) records.push(makeRecord(key, null, field, ++number));
            }
        }
        return records;
    }

    function adapter(game, categories) {
        return {
            async read(input) {
                const sources = Array.from(input, file => locateFile(file, game)).filter(Boolean);
                if (!sources.length) {
                    throw new Error('没有找到原生 core 或简体中文 loc JSON。请选择 Steam 游戏目录或其 StreamingAssets 目录。');
                }
                const english = new Map();
                const chinese = new Map();
                const files = [];
                const invalid = [];
                for (const source of sources) {
                    try {
                        const data = await readData(source.file, source.plainText);
                        addVariants(source.language === 'zh' ? chinese : english, profile(data, source, game));
                        files.push(source.path);
                    } catch {
                        invalid.push(source.path);
                    }
                }

                const records = pairRecords(english, chinese);
                if (!records.length) {
                    throw new Error(invalid.length
                        ? '原生文字文件尚不可读或未下载完毕。请选择已有完整 JSON 的 Steam 游戏目录。'
                        : '所选原生 JSON 中没有可对应的文字字段。');
                }
                const notices = ['按游戏原生分组和文件字段显示。中英按实体 ID 与字段路径配对，缺少一侧时保留可用语言。'];
                if (invalid.length) {
                    notices.push('有 ' + invalid.length + ' 份 JSON 无法读取或仍为下载占位，已跳过：' +
                        invalid.slice(0, 4).join('、') + (invalid.length > 4 ? ' 等。' : '。'));
                }
                return { records, files, notices, categories };
            },
        };
    }

    window.GAME_CORPUS_ADAPTERS ??= {};
    window.GAME_CORPUS_ADAPTERS.cultist = adapter('cultist', cultistCategories);
    window.GAME_CORPUS_ADAPTERS.hours = adapter('hours', hourCategories);
})();
