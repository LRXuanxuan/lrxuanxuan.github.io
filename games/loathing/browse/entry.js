(() => {
  'use strict';
  const script = document.currentScript;
  const directory = new URL('.', script.src);
  const collection = script.dataset.page === 'collection';
  const params = new URLSearchParams(location.search);
  const game = collection ? (params.get('game') || 'west') : 'shadows';
  const games = {
    shadows:['憎恶之影','Shadows over Loathing'], west:['憎恶之西','West of Loathing'],
    sea:['无光之海','Sunless Sea'], cultist:['密教模拟器','Cultist Simulator'], hours:['司辰之书','Book of Hours'],
  };
  const weather = game==='cultist' || game==='hours';
  const rawMode = params.get('view') === 'raw' || (weather && ['endings','characters'].includes(params.get('view')));
  const seaObjects = game==='sea' && params.get('view')==='objects';
  const active = Object.hasOwn(games,game) && (game!=='sea' || seaObjects) && !rawMode;
  window.ARCHIVE_STORY_ACTIVE = active;
  if (!active) {
    if (Object.hasOwn(games,game)) window.ARCHIVE_LABELS.control(document.querySelector('.masthead-links'));
    if (game==='sea') {
      const link = document.createElement('a');
      link.className='quiet'; link.href='?game=sea&view=objects';
      link.textContent='剧情物件';
      document.querySelector('.index-view')?.append(link);
    } else if (Object.hasOwn(games,game)) {
      const link = document.createElement('a');
      link.href = collection ? '?game='+game : './';
      link.textContent = '返回故事目录';
      document.querySelector('.masthead-links')?.prepend(link);
    }
    return;
  }
  const old = document.querySelector('main.layout');
  old.hidden = true;
  const root = document.createElement('main');
  root.id = 'browse-reader';
  root.className = 'browse-reader';
  old.before(root);
  document.querySelector('.skip').href = '#browse-reader';
  document.title = games[game][0]+' · 异闻档案馆';
  if (collection) {
    const nav = document.getElementById('game-nav');
    nav.replaceChildren();
    for (const [key,[name]] of Object.entries(games)) {
      const el = document.createElement('a');
      el.textContent = name;
      el.href = key==='shadows' ? '../' : '?game='+key;
      if (key===game) el.setAttribute('aria-current','page');
      nav.append(el);
    }
  } else {
    document.getElementById('about-button').onclick = () => document.getElementById('about').showModal();
  }
  const element = (tag,text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const header = element('div');
  header.className = 'browse-bar';
  const title = element('h1',games[game][0]);
  const englishTitle = element('small',games[game][1]);
  englishTitle.lang = 'en';
  title.append(englishTitle);
  const actions = element('div');
  actions.className = 'browse-actions';
  const raw = element('a',weather?'全文、人物与性相':seaObjects?'全文与角色':'全文检索');
  raw.href = collection ? '?game='+game+'&view=raw' : '?view=raw';
  actions.append(raw);
  window.ARCHIVE_LABELS.control(actions);
  if (weather) {
    const endings = element('a','结局索引');
    endings.href = '?game='+game+'&view=endings'; actions.append(endings);
  }
  const sources = element('details');
  const summary = element('summary','正文来源');
  const input = element('input');
  input.type = 'file'; input.multiple = true;
  input.accept = seaObjects ? '.json,.csv,.tsv,.assets' : '.json,.json5,.txt'; input.hidden = true;
  const folder = element('input');
  folder.type = 'file'; folder.multiple = true; folder.setAttribute('webkitdirectory',''); folder.hidden = true;
  const choose = element('button','选择本机文件'), chooseFolder = element('button','选择本机目录');
  choose.type = chooseFolder.type = 'button';
  choose.onclick = () => input.click();
  chooseFolder.onclick = () => folder.click();
  chooseFolder.hidden = !('webkitdirectory' in folder);
  const sourceBox = element('div'); sourceBox.className = 'browse-source-options';
  const restore = element('button','使用在线正文'); restore.type='button';
  const sourceInfo = element('p','在线馆藏');
  sourceBox.append(sourceInfo,chooseFolder,choose,restore,input,folder);
  sources.append(summary,sourceBox); actions.append(sources);
  header.append(title,actions);
  const status = element('p','正在载入故事目录…'); status.className='browse-status'; status.setAttribute('role','status');
  const retry = element('button','重新载入'); retry.hidden=true;
  const frame = element('div');
  root.append(header,status,retry,frame);
  const css = element('link');
  css.rel='stylesheet'; css.href=new URL('browser.css?v=11',directory);
  document.head.append(css);

  let browser, selected, ticket=0, resources, localFiles=new Map();
  const readJSON = async (file) => {
    const response = await fetch(new URL(file+'.json?v=11', directory));
    if (!response.ok) throw Error('游戏目录读取失败');
    return response.json();
  };
  function loadScripts(file) {
    return new Promise((resolve,reject) => {
      const tag=element('script'); tag.src = new URL(file+'?v=11',directory);
      tag.onload=resolve; tag.onerror=()=>reject(Error('阅读界面读取失败')); document.head.append(tag);
    });
  }
  const categories = seaObjects ? {objects:'剧情物件'} : game==='hours' ? {origins:'九种出身'} : game==='cultist'
    ? {ordinary:'常规飞升',apostles:'使徒',expansions:'扩展剧情',exile:'流亡者',items:'物件与书籍'} : undefined;
  function resourcesForGame() {
    if (!resources) {
      resources = Promise.all([
        window.ARCHIVE_LABELS.metadata(game), loadScripts('browser.js'),loadScripts('data.js'), readJSON(seaObjects?'sea-states':game),
        game==='shadows' ? readJSON('character-topics') : game==='cultist' ? readJSON('exile') : null,
        weather ? readJSON('../hosted/aspects/'+game) : null,
        game==='shadows' ? readJSON('object-states') : game==='west' ? readJSON('west-states') : null,
      ]).catch(error=>{resources=null;throw error;});
    }
    return resources;
  }
  const oldCategories={enemies:'role:enemy',allies:'role:ally','other-characters':'role:other',people:'role:npc',
    chapters:'places',encounters:'events'};
  const oldPlaces={'ocean-city':'places/map-oceancity','crystaldream-lake':'places/map-crystaldream',
    'sit-campus':'places/map-sit','murrays-antiques':'places/hub_antiquestore','ch-prologue':'places/map-prologue',
    'ch-1':'places/map-oceancity','ch-2':'places/map-crystaldream','ch-3':'places/map-sit','ch-4':'places/map-swamp',
    'ch-5':'places/map-graycounty','ch-6':'places/map-shadow'};
  function requestedNode() {
    const hash=new URLSearchParams(location.hash.slice(1));
    const entry=hash.get('entry'), cat=hash.get('category');
    return hash.get('node') || oldPlaces[entry] || entry || oldCategories[cat] || cat ||
      (params.get('view')==='endings'?'endings':undefined);
  }
  async function load(files) {
    const current=++ticket;
    status.hidden=false; status.textContent='正在载入故事目录…'; retry.hidden=true;
    try {
      const corpusPromise = files
        ? (game==='shadows' ? window.LOCAL_STORY_CORPUS.read(files.values(),{folder:true})
          : window.GAME_CORPUS_ADAPTERS[game].read(files.values()))
        : window.HOSTED_CORPUS.get(game==='shadows'?'loathing':game);
      const [[labels,,,catalog,extra,aspects,itemStates],corpus]=await Promise.all([resourcesForGame(),corpusPromise]);
      if (current!==ticket) return;
      if (!corpus.records.length) throw Error('所选文件中没有可读的正文');
      const data = weather || seaObjects
        ? window.LOATHING_BROWSE_DATA.weather(corpus,[catalog,...(extra?[extra]:[])],files?corpus.aspects:aspects,labels.aspects)
        : await window.LOATHING_BROWSE_DATA.loathing(game,corpus,catalog,extra,itemStates,labels.names);
      if (current!==ticket) return;
      const initialId=selected || requestedNode() || Object.keys(categories||{places:1})[0];
      const options={game,title:games[game][0],...data,initialId,onSelect(id) {
        selected=id;const url=new URL(location.href);
        url.hash=new URLSearchParams({node:id}).toString();
        if (url.href!==location.href) history.pushState(null,'',url);
      }};
      if (categories) options.categories=categories;
      const directMobileLink = !browser && requestedNode() && matchMedia('(max-width: 760px)').matches;
      browser?.destroy();
      browser=window.LOATHING_BROWSER.mount(frame,options);
      localFiles=files||new Map();
      sourceInfo.textContent=(files?'本机文件':'在线馆藏')+' · '+corpus.records.length.toLocaleString('zh-CN')+' 条文字';
      status.hidden=true;
      if (directMobileLink) requestAnimationFrame(() => frame.querySelector('.lb-article')?.scrollIntoView());
    } catch (err) {
      if (current!==ticket) return;
      status.textContent = (files?'本机正文载入失败。':'在线目录载入失败。')+(err.message||'请重试。');
      retry.hidden=false;
    }
  }
  function chooseFiles(control) {
    const next=new Map(localFiles);
    for (const file of control.files) {
      if (!(seaObjects ? /\.(json|csv|tsv|assets)$/i : /\.(json5?|txt)$/i).test(file.name)) continue;
      next.set(weather||seaObjects?(file.webkitRelativePath||file.name):file.name.toLowerCase(),file);
    }
    control.value='';
    if (next.size) { sources.open=false;load(next); }
  }
  input.onchange=()=>chooseFiles(input);folder.onchange=()=>chooseFiles(folder);
  retry.onclick=restore.onclick=()=>{ sources.open=false;load(null); };
  window.addEventListener('popstate',()=>{
    selected=requestedNode() || Object.keys(categories||{places:1})[0];
    browser?.select(selected);
  });
  load(null);
})();
