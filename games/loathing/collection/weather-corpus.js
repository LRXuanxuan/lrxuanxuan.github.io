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
        const key = Object.keys(entity || {}).find(candidate => candidate.toLowerCase() === name);
        return entity?.[key];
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

    function profile(data, file, game, entities) {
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
                if (typeof id === 'string' && id.trim()) {
                    const descriptor = entities.get(keyRoot) || { key: keyRoot, id: stableId, group, variants: [] };
                    descriptor.variants.push({ entity, file, label });
                    entities.set(keyRoot, descriptor);
                }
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

    function characterIdentity(game, subject, variant) {
        const { id } = subject;
        const { entity, file } = variant;
        const { filename } = file;
        const aspects = property(entity, 'aspects');
        const parent = String(property(entity, 'inherits') || '').toLowerCase();
        const unique = String(property(entity, 'uniquenessgroup') || '').toLowerCase();
        const has = (aspect) => Number(property(aspects, aspect)) > 0;
        if (subject.group !== 'elements' || id.startsWith('_')) return null;

        if (game === 'cultist') {
            if (filename === 'followers' || filename === 'independent') {
                const name = unique || 'uq' + id.replace(/_(?:r(?:_[cd])?|[abcdp](?:_\w+)?)$/, '');
                return { name: 'cultist.' + name, role: filename === 'independent' ? 'enemy' : 'ally' };
            }
            if (filename === 'hirelings' || has('follower') && has('mortal')) return { name: id, role: 'ally' };
            if (filename === 'hunters') return { name: id.replace(/prisoner$/, ''), role: /prisoner$/.test(id) ? 'other' : 'enemy' };
            if (filename === 'long_elements' && /^(?:welland|tryphon|diarist|julian)(?:[_\.]|$)/.test(id)) {
                return { name: id.replace(/(?:_unknown|\.defeated)$/, ''), role: 'enemy' };
            }
            if (filename === 'vault_locks' && id.startsWith('guardian_')) {
                return { name: id.replace(/_pre$/, ''), role: 'enemy' };
            }
            if (filename === 'spirits') {
                const name = id.replace(/^pre\./, '').replace(/\.(?:defunct|consumed)$/, '');
                return { name, role: has('follower') ? 'ally' : 'other' };
            }
            if (filename === 'patrons') {
                const name = unique || id.replace(/(?:commissionready|commission|ready|away|\.enroute)$/, '');
                return { name, role: 'npc' };
            }
            if (filename === 'othernpcs' || id.endsWith('.mentor')) return { name: id, role: 'npc' };
            if (filename === 'dlc_exile_exile_elements') {
                if (/^rkx\.(?:scout|operative|enforcer|underboss|foe)(?:\.|$)/.test(id)) {
                    return { name: id.split('.').slice(0, 2).join('.'), role: 'enemy' };
                }
                if (/^(?:ally|contact)\./.test(id)) {
                    const name = id.replace(/^(?:ally|contact)\./, '').replace(/\.(?:fatigued|exhausted)$/, '');
                    return { name: 'exile.' + (unique || name), role: id.startsWith('ally.') ? 'ally' : 'npc' };
                }
            }
            return null;
        }

        if (/^dlc_hol_instituteaspects_(?:ally|foe)$/.test(filename) && !id.endsWith('.none')) {
            return { name: 'faction.' + id.split('.').at(-1), role: id.startsWith('foe.') ? 'enemy' : 'ally' };
        }
        if (filename === 'assistance') {
            const name = id.split('.')[1];
            return name ? { name: 'villager.' + name, role: id.startsWith('assistance.') ? 'ally' : 'npc' } : null;
        }
        if (id === 'visiting.denzil') return { name: 'villager.blacksmith', role: 'npc' };
        if (id === 'visiting.timothy') return { name: 'villager.rector', role: 'npc' };
        if (parent.startsWith('_beast.')) {
            const name = unique || id.replace(/^(?:savage\.)/, '').replace(/\.(?:hungry|tame|wild|living|perilous|chimeric)$/, '');
            return { name: 'beast.' + name, role: has('cooperative') ? 'ally' : 'other' };
        }
        if (filename.startsWith('visitors') || /^_visit(?:ing|or)(?:\.|$)/.test(parent)) {
            const wisp = /^wisp\.(?:(?:skin|trace)\.)?([a-z][a-z0-9]*)$/.exec(id);
            if (wisp) return { name: 'visitor.' + wisp[1], role: 'other' };
            const visitor = id.match(/^(?:embarking_|retired_|retiring_|visiting\.)?([a-z][a-z0-9]*)/);
            if (!visitor) return null;
            return { name: 'visitor.' + visitor[1], role: 'npc' };
        }
        return null;
    }

    const identityFields = new Set([
        'requirements', 'reqs', 'extantreqs', 'effects', 'aspects', 'mutations', 'xtriggers',
        'slots', 'decayto', 'linked', 'alt', 'internaldeck', 'deckeffects', 'successorneighbour',
    ]);

    function referenceTerms(subject) {
        const terms = new Set([subject.id]);
        function visit(value) {
            if (typeof value === 'string' && /^[%a-z][\w.*-]*$/i.test(value)) terms.add(value.toLowerCase());
            if (!value || typeof value !== 'object') return;
            for (const [key, child] of Object.entries(value)) {
                if (!/^\d+$|^(?:label|desc|description|comment|startdescription)$/i.test(key)) terms.add(key.toLowerCase());
                if (!/^(?:label|desc|description|comment|startdescription)$/i.test(key)) visit(child);
            }
        }
        for (const { entity } of subject.variants) {
            for (const [key, value] of Object.entries(entity)) {
                if (identityFields.has(key.toLowerCase())) visit(value);
            }
        }
        return terms;
    }

    function isAdministrativeName(id) {
        return /^(?:%?(?:acted|tx|address|callingcard)|wisp(?:\.skin|\.trace)?)\.([a-z][a-z0-9]*)(?:\.|$)/.exec(id)?.[1];
    }

    function relationKind(subject) {
        if (subject.group === 'elements') return 'description';
        if (subject.group === 'endings' || subject.group === 'legacies') return 'narration';
        if (subject.group !== 'recipes') return 'other';
        if (subject.variants.some(({ file }) => /commission|incident|explore|upgrade|village|hunt/.test(file.filename))) return 'quest';
        if (subject.variants.some(({ entity }) => String(property(entity, 'actionid') || '').startsWith('talk'))) return 'dialogue';
        return 'quest';
    }

    function addRelations(destination, rows, kind) {
        for (const { id } of rows || []) destination.set(id, { id, kind });
    }

    function assembleCharacters(game, entities, records) {
        const rowsFor = new Map();
        for (const row of records) {
            const key = row.id.split('#', 1)[0];
            const rows = rowsFor.get(key) || [];
            rows.push(row);
            rowsFor.set(key, rows);
        }

        const characters = new Map();
        const byState = new Map();
        const byRecipe = new Map();
        for (const subject of entities.values()) {
            if (subject.group === 'recipes') byRecipe.set(subject.id, subject);
            const identity = subject.variants.map(variant => characterIdentity(game, subject, variant)).find(Boolean);
            if (!identity) continue;
            const rows = rowsFor.get(subject.key);
            if (!rows?.length) continue;
            const card = characters.get(identity.name) || { states: new Map(), records: new Map() };
            const title = rows.find(row => /#(?:label|name|title):/.test(row.id));
            const state = { id: subject.id, label: title?.label || rows[0].label, zh: title?.zh, en: title?.en,
                role: identity.role, records: new Map() };
            addRelations(state.records, rows, 'description');
            addRelations(card.records, rows, 'description');
            card.states.set(state.id, state);
            characters.set(identity.name, card);
            byState.set(state.id, card);
        }

        const recipeOwners = new Map();
        for (const subject of entities.values()) {
            if ((subject.group === 'elements' && byState.has(subject.id)) || !rowsFor.has(subject.key)) continue;
            const owners = new Map();
            for (const term of referenceTerms(subject)) {
                const id = byState.has(term) ? term : game === 'hours' ? isAdministrativeName(term) : null;
                const owner = byState.get(id);
                if (!owner) continue;
                const relevant = owners.get(owner) || new Set();
                relevant.add(id);
                owners.set(owner, relevant);
            }
            const kind = relationKind(subject);
            for (const [card, states] of owners) {
                addRelations(card.records, rowsFor.get(subject.key), kind);
                for (const state of states) addRelations(card.states.get(state).records, rowsFor.get(subject.key), kind);
            }
            if (subject.group === 'recipes' && owners.size) recipeOwners.set(subject.id, owners);
        }

        for (const [recipe, owners] of recipeOwners) {
            const seen = new Set([recipe]);
            const next = [byRecipe.get(recipe)];
            for (const subject of next) {
                const linked = subject.variants.flatMap(({ entity }) => ['linked', 'alt'].flatMap(key => property(entity, key) || []));
                for (const edge of linked) {
                    const target = String((typeof edge === 'string' ? edge : property(edge, 'id')) || '').toLowerCase();
                    if (seen.has(target) || target.startsWith('_') || !byRecipe.has(target) || recipeOwners.has(target)) continue;
                    seen.add(target);
                    const child = byRecipe.get(target);
                    next.push(child);
                    const kind = relationKind(child);
                    for (const [card, states] of owners) {
                        addRelations(card.records, rowsFor.get(child.key), kind);
                        for (const state of states) addRelations(card.states.get(state).records, rowsFor.get(child.key), kind);
                    }
                }
            }
        }

        const plainState = (state) => ({ ...state, records: [...state.records.values()] });
        return [...characters].map(([id, card]) => {
            const states = [...card.states.values()];
            const preferred = states.find(state => state.id === id || 'visitor.' + state.id === id) ||
                states.find(state => state.role === 'ally') || states[0];
            const aliases = new Set(states.flatMap(({ id, label, zh, en }) => [id, label, zh, en].filter(Boolean)));
            return {
                id, role: preferred.role, label: preferred.label, zh: preferred.zh, en: preferred.en,
                aliases: [...aliases], states: states.map(plainState), records: [...card.records.values()],
            };
        });
    }

    function directAspectValues(entity) {
        const field = property(entity, 'aspects');
        if (!field || typeof field !== 'object' || Array.isArray(field)) return [];
        return Object.entries(field)
            .filter(([id, value]) => id.trim() && Number.isFinite(value))
            .map(([id, value]) => [id.trim().toLowerCase(), value])
            .sort(([first], [second]) => first.localeCompare(second));
    }

    function sharedAspects(variants) {
        const first = variants[0];
        return first && variants.every(values => JSON.stringify(values) === JSON.stringify(first)) ? first : [];
    }

    function assembleAspects(entities, records, characters) {
        const valuesByEntity = new Map();
        for (const subject of entities.values()) {
            if (subject.group !== 'elements') continue;
            const core = subject.variants.filter(({ file }) => !file.localized);
            const authoritative = core.length ? core : subject.variants;
            const variantsBySource = new Map();
            for (const { entity, file } of authoritative) {
                const alternatives = variantsBySource.get(file.path) || [];
                alternatives.push(directAspectValues(entity));
                variantsBySource.set(file.path, alternatives);
            }
            const bySource = new Map([...variantsBySource].map(([source, alternatives]) => [source, sharedAspects(alternatives)]));
            const common = sharedAspects([...bySource.values()]);
            if (common.length || [...bySource.values()].some(values => values.length)) {
                valuesByEntity.set(subject.key, { bySource, common });
            }
        }

        const recordValues = new Map();
        for (const { id, source } of records) {
            const subject = valuesByEntity.get(id.split('#', 1)[0]);
            if (!subject) continue;
            const provenance = source.split(' ↔ ').find(path => subject.bySource.has(path));
            const values = provenance ? subject.bySource.get(provenance) : subject.common;
            if (values.length) recordValues.set(id, values);
        }

        const characterValues = new Map();
        for (const character of characters) {
            const alternatives = character.states.map(state => {
                const values = valuesByEntity.get('elements.' + state.id)?.common || [];
                if (values.length) characterValues.set(state.id, values);
                return values;
            });
            const common = sharedAspects(alternatives);
            if (common.length) characterValues.set(character.id, common);
        }

        const ids = new Set();
        for (const entries of [recordValues, characterValues]) {
            for (const values of entries.values()) {
                for (const [id] of values) ids.add(id);
            }
        }
        const labels = [...ids].sort().map(id => {
            const variants = entities.get('elements.' + id)?.variants || [];
            const label = language => variants.find(variant =>
                variant.file.language === language &&
                typeof property(variant.entity, 'label') === 'string' &&
                property(variant.entity, 'label').trim()
            );
            const en = label('en');
            const zh = label('zh');
            return [id, { zh: zh ? property(zh.entity, 'label') : null, en: en ? property(en.entity, 'label') : null }];
        });
        return {
            labels: Object.fromEntries(labels),
            records: Object.fromEntries(recordValues),
            characters: Object.fromEntries(characterValues),
        };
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
                const entities = new Map();
                const files = [];
                const invalid = [];
                for (const source of sources) {
                    try {
                        const data = await readData(source.file, source.plainText);
                        addVariants(source.language === 'zh' ? chinese : english, profile(data, source, game, entities));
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
                const characters = assembleCharacters(game, entities, records);
                const aspects = assembleAspects(entities, records, characters);
                return { records, files, notices, categories, characters, aspects };
            },
        };
    }

    window.GAME_CORPUS_ADAPTERS ??= {};
    window.GAME_CORPUS_ADAPTERS.cultist = adapter('cultist', cultistCategories);
    window.GAME_CORPUS_ADAPTERS.hours = adapter('hours', hourCategories);
})();
