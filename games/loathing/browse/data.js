(() => {
  'use strict';
  const roles = { enemies: 'enemy', allies: 'ally', people: 'npc', 'other-characters': 'other' };
  const noelIds = ['actor-4-nemesis-darknoel','actor-6-nemesis-darknoel-phase1','actor-6-nemesis-darknoel-phase2'];
  const noelNames = ['沼泽中的宿敌', '最终对峙 · 第一阶段', '最终对峙 · 第二阶段'];
  const compact = (catalog, category) => catalog.nodes.map(({ group, refs = [], ...node }) => ({
    ...node, category: category || group,
    refs: refs.map(([index, kind]) => [...catalog.keys[index], kind]),
  }));

  function charactersAndEndings(game) {
    const shadows = game === 'shadows';
    const actors = shadows ? window.SHADOWS_COMBAT_INDEX : window.WEST_CHARACTER_INDEX;
    const endings = shadows ? window.SHADOWS_ENDINGS_INDEX : window.WEST_ENDINGS_INDEX;
    const nodes = [];
    if (shadows) nodes.push({ id:'dark-noel', category:'people', role:'enemy',
      zh:'黑暗诺尔（黑暗诺艾尔）', en:'Dark Noël', aliases:['Noel','Noël White','黑暗诺埃尔'] });
    for (const entry of actors) {
      const role = roles[entry.category] || entry.role || 'other';
      const rank = noelIds.indexOf(entry.id);
      const node = { ...entry, category:'people', role, roles:(entry.states || []).map(s => s.role).filter(Boolean) };
      if (rank >= 0) Object.assign(node, { parent:'dark-noel', zh:noelNames[rank], spoiler:rank > 0 });
      if (entry.id === 'simone') node.aliases = [...(entry.aliases || []),'西蒙娜','西蒙妮·契诃夫','Simone Chekhov'];
      nodes.push(node);
      for (const state of entry.states || []) {
        nodes.push({ ...state, category:'people', role:state.role || role, parent:node.id });
      }
    }
    const sections = new Map();
    for (const entry of endings) {
      const section = entry.section || (typeof entry.ending === 'object' ? entry.ending.group : '') || '';
      let parent;
      if (section) {
        parent = 'ending-group/' + section;
        if (!sections.has(parent)) sections.set(parent, { id:parent, category:'endings', zh:section });
      }
      nodes.push({ ...entry, category:'endings', parent, spoiler:true });
    }
    return [...nodes, ...sections.values()];
  }

  function indexMentions(nodes, records) {
    const people = nodes.filter(n => n.category === 'people' && !n.parent && n.role);
    const english = new Map(), chinese = new Map();
    function name(map, text, node) {
      const key = text?.normalize('NFKC').trim().toLowerCase();
      if (key?.length >= (map === chinese ? 2 : 4)) {
        const list = map.get(key) || [];
        list.push(node);
        map.set(key,list);
      }
    }
    for (const node of people) {
      name(english,node.en,node); name(chinese,node.zh,node);
      if (node.id === 'dark-noel') name(chinese,'黑暗诺艾尔',node);
    }
    const found = new Map();
    function scan(map, field) {
      if (!map.size) return;
      const terms = [...map.keys()].sort((a,b) => b.length-a.length)
        .map(key => key.replace(/[.*+?^$(){}|[\]\\]/gu,'\\$&'));
      const pattern = new RegExp(terms.join('|'),'gu');
      for (const row of records) {
        const text = row[field]?.normalize('NFKC').toLowerCase() || '';
        for (const match of text.matchAll(pattern)) {
          if (map === english && (/[a-z0-9]/i.test(text[match.index - 1] || '') ||
              /[a-z0-9]/i.test(text[match.index + match[0].length] || ''))) continue;
          for (const node of map.get(match[0])) {
            if (!found.has(node)) found.set(node,new Set());
            found.get(node).add(row.id);
          }
        }
      }
    }
    scan(english,'en'); scan(chinese,'zh');
    const children = new Map();
    for (const node of nodes) {
      if (!children.has(node.parent)) children.set(node.parent,[]);
      children.get(node.parent).push(node);
    }
    for (const [node, ids] of found) {
      function exclude(n) {
        for (const rec of n.records || []) ids.delete(rec.id);
        for (const child of children.get(n.id) || []) exclude(child);
      }
      exclude(node);
      if (ids.size) nodes.push({ id:node.id+'/mentions',category:'people', parent:node.id, aggregate:false,
        zh:'其他场景中的名字提及', records:[...ids].map(id => ({id,kind:'mention'})) });
    }
  }

  function addCharacterScenes(nodes, records) {
    const byRecord = new Map();
    const sourceNodes = nodes.filter(node => node.category === 'places' || node.category === 'events');
    for (const node of sourceNodes) {
      for (const {id} of node.records) {
        if (!byRecord.has(id)) byRecord.set(id,new Set());
        byRecord.get(id).add(node);
      }
    }
    const textById = new Map(records.map(row=>[row.id,row]));
    for (const actor of nodes.filter(node => node.category === 'people' && !node.parent && node.records?.length)) {
      const byScene = new Map();
      for (const ref of actor.records) {
        for (const scene of byRecord.get(ref.id) || []) {
          if (!byScene.has(scene)) byScene.set(scene,new Map());
          byScene.get(scene).set(ref.id,ref);
        }
      }
      const groups = new Set();
      for (const [scene, shared] of byScene) {
        const substantial = [...shared.keys()].filter(id => (textById.get(id)?.en || '').length >= 40);
        if (new Set(substantial.map(id=>textById.get(id).en)).size < 3) continue;
        const parent = actor.id+'/by-'+scene.category;
        if (!groups.has(parent)) {
          nodes.push({id:parent,parent:actor.id,category:'people',zh:scene.category==='places'?'按地点查阅':'按事件查阅',aggregate:false});
          groups.add(parent);
        }
        nodes.push({ id:parent+'/'+scene.id, parent, category:'people', zh:scene.zh, en:scene.en,
          records:[...shared.values()], spoiler:scene.spoiler });
      }
    }
  }

  function prepareItemFamilies(nodes, catalog, names) {
    if (!catalog?.families?.length) return () => {};
    const byId = new Map(nodes.map(node => [node.id,node]));
    const root = {id:'objects/story-states',category:'objects',zh:'随剧情变化的物件',en:'Objects through the story',refs:[]};
    const inserted = [root];
    const families = [];
    for (const family of catalog.families) {
      const node = {id:family.id,category:'objects',parent:root.id,zh:family.zh,en:family.en,refs:[],compareStates:[]};
      const data = {node, members:[], scenes:[]};
      inserted.push(node);
      families.push(data);
      for (const [i, member] of family.members.entries()) {
        const original = byId.get(member.nodeId);
        if (!original) continue;
        const key = catalog.keys[member.descriptionKey];
        const leaf = {id:family.id+'/state-'+(i+1),category:'objects',parent:node.id,
          zh:member.zh || original.zh,en:member.en || original.en,
          stage:member.stage,stats:member.stats,related:[{id:node.id,label:'查看物件的全部经历'}],
          aliases:[member.stage],refs:key ? [[...key,'description']] : []};
        data.members.push({leaf,original,member});
        inserted.push(leaf);
      }
      for (const [i, scene] of (family.scenes || []).entries()) {
        const original = byId.get(scene.nodeId);
        if (!original) continue;
        const leaf = {id:family.id+'/scene-'+(i+1),category:'objects',parent:node.id,
          zh:scene.title || original.zh,en:original.en,aggregate:false,refs:[]};
        data.scenes.push({leaf,original});
        inserted.push(leaf);
      }
      for (const topic of family.topics || []) {
        inserted.push({id:topic.id,category:'objects',parent:node.id,zh:topic.zh,en:topic.en,
          refs:topic.refs.map(([index,kind]) => [...catalog.keys[index],kind])});
      }
    }
    for (const node of inserted) if (names?.[node.id]) Object.assign(node,window.ARCHIVE_LABELS.rename(node,names));
    nodes.unshift(...inserted);
    return function connect() {
      for (const {node,members,scenes} of families) {
        for (const {leaf,original,member} of members) {
          const descriptionId = leaf.records[0]?.id ?? original.records.find(ref => ref.kind === 'description')?.id;
          if (member.descriptionKey == null || !leaf.records.length) leaf.records.push(...original.records);
          node.compareStates.push({id:leaf.id,stage:member.stage,descriptionId,stats:member.stats || []});
          // Inventory and scenery entries use the same comparison as the story directory.
          original.compareStates = node.compareStates;
          original.related = [{id:node.id,label:'查看物件的全部经历'}];
        }
        for (const {leaf,original} of scenes) leaf.records = original.records;
      }
    };
  }

  async function loathing(game, corpus, catalog, topics, itemStates, names) {
    const records = corpus.records.map((r,index) => ({
      id:index+1, en:r.en ?? r.english ?? '', zh:r.zh ?? r.chinese ?? '', contexts:r.contexts,
    }));
    const nodes = [...compact(catalog), ...charactersAndEndings(game)];
    if (topics) nodes.push(...compact(topics,'people'));
    for (let i=0; i<nodes.length; i++) nodes[i] = window.ARCHIVE_LABELS.rename(nodes[i],names);
    const connectItems = prepareItemFamilies(nodes,itemStates,names);
    const { verifiedKinds } = await window.LOCAL_STORY_CORPUS.matchReferences(records,nodes.map(n=>({
      id:n.id,refs:n.refs || [],
    })), r=>r.en);
    for (const node of nodes) {
      const matches = verifiedKinds.get(node.id);
      node.records = [];
      for (const [row,kinds] of matches || []) {
        for (const kind of kinds.size ? kinds : ['narration']) node.records.push({id:row.id,kind});
      }
      delete node.refs;
      delete node.states;
    }
    connectItems();
    const byId = new Map(nodes.map(n=>[n.id,n]));
    if (topics) {
      const ending = byId.get('simone/ending');
      if (ending) ending.records.push(...(byId.get('ending-simone')?.records || []));
      for (const chapter of nodes.filter(n=>n.parent && n.spoiler && n.category==='people')) {
        const hidden = new Set(chapter.records.map(ref=>ref.id));
        const parent=byId.get(chapter.parent);
        if (parent) parent.records = parent.records.filter(ref=>!hidden.has(ref.id));
      }
      // Chinese-only scene overlays carry their own native scene/field path.
      for (const row of records) if (!row.en && row.zh) {
        for (const context of row.contexts || []) {
          const scene = /^waas\.([^.]+)\./u.exec(context)?.[1];
          if (scene) byId.get('places/'+scene)?.records.push({id:row.id,kind:'description'});
        }
      }
    }
    addCharacterScenes(nodes,records);
    indexMentions(nodes,records);
    return {nodes,records};
  }

  function weather(corpus, catalogs, aspects, overrides) {
    const labels = window.ARCHIVE_LABELS.aspectLabels(aspects,overrides);
    const records = corpus.records.map(row => {
      const values = aspects?.records?.[row.id];
      return values ? {...row,aspects:values.filter(([id])=>!labels[id]?.hidden).map(([id,value])=>({
        ...labels[id],label:labels[id]?.zh || labels[id]?.en, value,
      }))} : row;
    });
    const indexed = new Map(records.map(row=>[row.id,row]));
    function conditionalText(text, condition) {
      if (!text) return '';
      for (const block of text.matchAll(/@(#[^@]*)@/gu)) {
        const body = block[1];
        const labels = [...body.matchAll(/#([a-zA-Z0-9_.:!-]*)\|/gu)];
        const position = labels.findIndex(label=>label[1]===condition);
        if (position >= 0) {
          const label = labels[position];
          return body.slice(label.index+label[0].length,labels[position+1]?.index ?? body.length).trim();
        }
      }
      return '';
    }
    function match(ref) {
      const original = indexed.get(ref.id);
      if (!original) return null;
      if (!Object.hasOwn(ref,'condition')) return ref;
      const id = JSON.stringify([ref.id,ref.condition]);
      if (!indexed.has(id)) {
        const en = conditionalText(original.en,ref.condition);
        const zh = conditionalText(original.zh,ref.condition);
        if (!en && !zh) return null;
        const row = {...original,id,en,zh};
        indexed.set(id,row); records.push(row);
      }
      return {...ref,id};
    }
    const nodes = catalogs.flatMap(catalog=>catalog.nodes).map(node=>({
      ...node, records:(node.records || []).map(match).filter(Boolean),
    }));
    const nodeIds = new Set(nodes.map(node => node.id));
    const extra = [];
    for (const node of nodes) {
      if (!node.compareStates) continue;
      node.compareStates = node.compareStates.map((state,index) => {
        if (state.stats) state = {...state,stats:state.stats.filter(s=>!labels[s.id]?.hidden).map(stat=>({
          ...stat,...labels[stat.id],label:labels[stat.id]?.zh || stat.label, en:labels[stat.id]?.en || stat.en,
        }))};
        if (nodeIds.has(state.id)) return state;
        const id = node.id+'/state-'+(index+1);
        extra.push({id,parent:node.id,category:node.category,zh:state.zh,en:state.en,
          stage:state.stage,stats:state.stats,related:[{id:node.id,label:'查看日记的全部阶段'}],
          records:indexed.has(state.descriptionId)?[{id:state.descriptionId,kind:'description'}]:[]});
        return {...state,id};
      });
    }
    return {nodes:[...nodes,...extra],records,aspectLabels:labels};
  }
  window.LOATHING_BROWSE_DATA = {loathing,weather};
})();
