import { Piano,scoreClock,beatTicks } from './audio.js?v=8';
import { createLyrics } from './lyrics.js?v=14';
import { createPedals } from './pedal.js?v=5';

const $ = id => document.getElementById(id);
const stage = $('stage'), paper = $('paper');
const labels = {plus:'第一辑 · 提升版', main:'第二辑', third:'第三辑', fourth:'第四辑', fifth:'第五辑', byrds:'第五辑 · The Byrds 附册',
  sixth:'第六辑',seventh:'第七辑'};
const buttons = {plus:'提升',main:'原版',fifth:'挑战'};
const collections = {plus:'1',main:'2',third:'3',fourth:'4',fifth:'5',byrds:'5',love:'5',sixth:'6',seventh:'7',baroque:'8'};
const headings = {'1':'第一辑  /  提升版','2':'第二辑  /  进阶','3':'第三辑  /  乔尼与滚石',
  '4':'第四辑  /  旋律与和声','5':'第五辑  /  独奏挑战',
  '6':'第六辑  /  双人和声与西蒙独唱','7':'第七辑  /  披头士','8':'古典曲集  /  巴洛克'};
const release = key => 'https://github.com/LRXuanxuan/lrxuanxuan.github.io/releases/download/' +
  (+collections[key] >= 3 ? 'piano-volume-' + collections[key] + '/' : 'piano-volumes-1-2/');
const editionName = v => v.label || labels[v.key];
const grade = v => v.grade ? '约 ' + String(v.grade).replace(/级$/,'') + ' 级' : '';
const svgNS = 'http://www.w3.org/2000/svg';
const paths = {
  sliders:'M2 7h4m5 0h11M2 17h11m5 0h4M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  back:'M20 12H4m7-7-7 7 7 7',
  close:'M5 5l14 14M5 19 19 5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  list:'M3 5h17M3 11h9M3 17h5m12-7v7a3 2.4 0 1 1-3-2h3M20 10l2-1',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.3',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  collapse:'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
  type:'M2 19 8 5l6 14M5 14h6m5-3c7-3 6 2 6 8m0-5c-9-1-8 9 0 3',
  start:'M5 5v14m14-14L8 12l11 7Z',
  prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7',
  play:'M7 4v16l13-8Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
  repeat:'M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v2m4 10-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-2'
};
function icon(name) {
  const svg = document.createElementNS(svgNS,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const p = document.createElementNS(svgNS,'path');
  for (const [key, value] of Object.entries({d:paths[name], stroke:'currentColor',
    'stroke-width':1.8, 'stroke-linecap':'round', 'stroke-linejoin':'round',
    fill:['play','pause'].includes(name) ? 'currentColor' : 'none'})) p.setAttribute(key,value);
  svg.append(p);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(n => n.replaceWith(icon(n.dataset.icon)));
function label(btn, value) {
  btn.title = value;
  btn.setAttribute('aria-label', value);
}
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
async function read(key,revision) {
  const res = await fetch('./data/' + key + '.json' + (key === 'catalog' ? '?v=15' : revision ? '?v=13' : ''));
  if (!res.ok) throw Error('Cannot load ' + key);
  return res.json();
}

let catalog = [], filter = 'all', request = 0, track, edition, score;
let tick = 0, bar = 0, lines = [], boxes = [], looping = false;
let manualBar = null, resizing = false, pendingFrame, lastWidth, lastHeight;
let playingNotes=false;
const pedals = createPedals({layout,jump,position:()=>({tick,bar,playingNotes})});
const lyrics = createLyrics({layout,jump,current:()=>tick});
const audioAvailable = !!(window.AudioContext || window.webkitAudioContext);
if (!audioAvailable) {
  $('hand').value = '3';
  $('hand').disabled = true;
  $('hand').title = '浏览器不支持琴声，已启用静音跟谱。可从下载菜单获取 MIDI。';
  $('help').prepend(node('p',$('hand').title));
}
const player = new Piano((t,started=false) => {
  playingNotes=started;
  paint(t);
}, running => {
  if (!running) {playingNotes=false; pedals.follow(-1,bar);}
  $('play').replaceChildren(icon(running ? 'pause' : 'play'));
  label($('play'), running ? '暂停' : '播放');
}, message => {
  $('toast').hidden = !message;
  $('toast').textContent = message;
});
const aliases = ['寂静之声 沉默之声','山鹰之歌 老鹰之歌','顺其自然','滑铁卢日落 滑铁卢黄昏','答案在风中飘扬','昨日','没有意外','','愿你在此','让你感受我的爱','','纽约唯一的男孩','美国曲调','漫长而曲折的路','我的一生','斯卡布罗集市 斯卡布罗市集','有一盏永不熄灭的灯','','','','假塑料树','星期天早晨','','完美的一天','忧郁河上的金桥 恶水上的大桥'];
aliases.push('一箱你 乔尼 琼尼','最后一次见理查德 乔尼 琼尼','河流 乔尼 琼尼',
  ...['野马','月光一英里','照亮','玩火','涂成黑色 漆黑','不能总是如愿','甜蜜的弗吉尼亚','枯花','遥远的眼睛','给我庇护'].map(s=>'滚石 '+s));
aliases.push('汉娜 亨特','无人 为谁','金色梦乡 承受重负','雪地里的狐狸','拳击手 拳手','蓝色 乔尼 琼尼',
  '河流 斯普林斯汀','她离家了 离家出走','昨夜我梦见有人爱我','回到黑暗','脚步','自行车','我的老伴 乔尼 琼尼',
  '爱情是场必输的游戏','山上的傻瓜','野孩子','十四行诗','我知道结束了','每一粒沙','如此美好','绿色',
  '男孩又做错了','雷霆之路','沉默的脸','失望','刀刃','多年后依然疯狂','因为','生命中的一天','舒适的麻木',
  '苦乐交响曲','空中大演出','只在梦中','闪耀吧疯狂的钻石','仪式','怪异的三角恋','真正的信仰','冰淇淋钢琴','手鼓先生 鲍勃 迪伦','往日篇章 鲍勃 迪伦','爱的王冠','加州梦','让爱统治我','穿越宇宙','巴巴 奥莱利','当我的吉他轻轻哭泣 吉他在哭泣 白专 白色专辑 White Album Love Demo 抒情');
aliases.push('归途 回家之路 归心似箭','多云 阴天','四月她会来 四月女郎','布利克街 布里克街',
  '星期三凌晨三点 周三清晨三点','凯西之歌 凯西的歌','花儿不向雨水低头 花不为雨折腰','致艾米莉 献给艾米丽',
  '第五十九街桥之歌 59街桥 感觉真好','美国 美利坚','老朋友 书挡 书立主题','我的小镇',
  '邓肯','悄悄溜走 渐行渐远','为了你的爱','无言的眼睛 沉默的眼睛');
aliases.push('我愿意 我会','我爱她','挪威的森林 挪威森林','米歇尔 蜜雪儿',
  '如果我坠入爱河 如果我爱上你','无处可去的人 无处之人','这里那里到处 这里那里和每个地方','某种东西 有些事',
  '黑鸟 乌鸫','埃莉诺里格比 艾莉诺里格比','章鱼花园 章鱼的花园','太阳出来了 太阳来了',
  '便士巷 潘尼巷','永远的草莓地 草莓园 草莓田','你从不给我你的钱 你从来不给我钱','嘿裘德 嘿朱德 嘿裘迪 嗨裘德');
const artistAliases = {
  'The Byrds':'飞鸟乐队 飞鸟合唱团 伯兹 鸟乐队',
  'Simon & Garfunkel':'西蒙和加芬克尔 西蒙与加芬克尔 西蒙加芬克尔',
  'Paul Simon':'保罗西蒙',
  'The Beatles':'披头士 甲壳虫 披头四'
};
const normalize = s => s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f\s’'.,·…→-]/g,'');
// Follow the printed volume order without changing old song IDs or bookmarks.
const fifthOrder = item => item.versions.find(v => collections[v.key] === '5')?.order ?? Infinity;
// A five-octave C-to-C keyboard, counting both end keys. Middle C is MIDI 60.
const lowKey = 36, highKey = 96;
const outside = p => p < lowKey || p > highKey;
const exceeds = v => v.pitchRange?.some(outside);
const nameOf = v => v.short || buttons[v.key] || labels[v.key];
let keyFilter = 'all';
const inFilter = version => (filter==='all' || collections[version.key]===filter) &&
  (keyFilter==='all' || (keyFilter==='outside') === exceeds(version));
function pitchName(n) {
  return ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12] + (Math.floor(n/12)-1);
}
function rangeDescription(v) {
  const [low,high] = v.pitchRange;
  return '本谱 ' + pitchName(low) + '–' + pitchName(high) + '，61 键默认音域 C2–C7（中央 C 为 C4）。';
}
function levelLine(text, version) {
  const line = node('small',text);
  if (exceeds(version)) {
    const tag = node('span','超出 61 键','range-tag');
    tag.title = rangeDescription(version);
    line.append(tag);
  }
  return line;
}
function list() {
  const q = normalize($('search').value);
  const result = document.createDocumentFragment();
  let volume, songs = 0, scores = 0;
  let entries = catalog;
  if (filter==='5') entries = [...catalog].sort((a,b)=>fifthOrder(a)-fifthOrder(b));
  else if (filter==='all' && keyFilter!=='all') {
    // A song's first matching edition may be in a later volume than its original.
    const volumeOf = item => collections[item.versions.find(inFilter)?.key] ?? 8;
    entries = [...catalog].sort((a,b)=>volumeOf(a)-volumeOf(b));
  }
  for (const item of entries) {
    const versions = item.versions.filter(inFilter);
    if (!versions.length) continue;
    const set = collections[versions[0].key];
    const artistMatch = q && versions.find(v => {
      const artist = v.artist || item.artist;
      return normalize([artist,artistAliases[artist]].join(' ')).includes(q);
    });
    if (!artistMatch && !normalize([item.id,item.title,item.aliases,aliases[+item.id-1]].join(' ')).includes(q)) continue;
    songs++;
    scores += versions.length;
    if (set !== volume) {
      result.append(node('h3',headings[set]));
      volume = set;
    }
    const button = node('button',null,'track');
    button.dataset.id = item.id;
    const text = node('span');
    text.append(node('b',item.title));
    if (item.versions.length > 1) {
      const levels = versions.map(v => nameOf(v) + ' ' + grade(v));
      const artists = [...new Set(versions.map(v => v.artist || item.artist))];
      text.append(node('small',artists.join(' / ')));
      if (versions.some(exceeds)) versions.forEach((v,i) => text.append(levelLine(levels[i],v)));
      else text.append(node('small',levels.join(' · ')));
    } else {
      text.append(levelLine([item.artist,grade(versions[0])].filter(Boolean).join(' · '),versions[0]));
    }
    button.append(node('span',item.id,'seq'),text);
    button.setAttribute('aria-current',String(track === item && inFilter(edition)));
    button.onclick = () => {
      if ($('drawer').open) $('drawer').close();
      const selected = artistMatch || versions.find(v=>v.key===edition?.key) || versions[0];
      if (track !== item || selected !== edition) openScore(item,selected);
    };
    result.append(button);
  }
  $('totals').textContent = songs+' 首曲子　·　'+scores+' 个版本';
  if (!songs) result.append(node('p',keyFilter==='all' ? '没有找到，试试作者名或编号。' : '没有符合条件的谱子，试试「不限键数」。'));
  $('tracks').replaceChildren(result);
  $('tracks').scrollTop = 0;
}
$('search').oninput = list;
$('keyFilter').onclick = e => {
  if (!e.target.dataset.fit) return;
  keyFilter = e.target.dataset.fit;
  for (const b of $('keyFilter').children) b.setAttribute('aria-pressed',String(b === e.target));
  list();
};
$('filters').onclick = e => {
  if (!e.target.dataset.set) return;
  filter = e.target.dataset.set;
  for (const b of $('filters').children) b.setAttribute('aria-pressed',String(b.dataset.set === filter));
  list();
};
function revealTrack() {
  const btn = $('tracks').querySelector('[aria-current=true]');
  if (btn) btn.scrollIntoView({block:'nearest'});
}
$('browse').onclick = () => {
  $('drawer').append($('library'));
  $('drawer').showModal();
  $('closeList').focus();
  revealTrack();
};
$('closeList').onclick = () => $('drawer').close();
$('drawer').onclose = () => $('shelf').append($('library'));
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click',e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  });
}
function showError(again) {
  const retry = node('button','重新加载');
  retry.onclick = again;
  $('notice').replaceChildren('曲谱加载失败，',retry);
  $('notice').hidden = false;
}
async function openScore(item, version) {
  const serial = ++request;
  const wasPlaying = track === item && player.running;
  player.stop();
  const key = item.id + '-' + version.key;
  $('notice').hidden = false;
  $('notice').textContent = '正在打开 ' + item.title + '…';
  $('paper').hidden = true;
  $('stage').setAttribute('aria-busy','true');
  $('play').disabled = true;
  let song;
  try { song = await read(item.id+'-'+(version.asset || version.key),version.download); }
  catch {
    if (request === serial) {
      $('stage').removeAttribute('aria-busy');
      showError(() => openScore(item,version));
      $('paper').hidden = false;
      $('play').disabled = !score;
    }
    return;
  }
  if (serial !== request) return;
  // Rehearse the same passage across editions when the bar grid matches.
  const same = track === item && score.starts.length === song.starts.length &&
    score.starts.every((t,i)=>t===song.starts[i]);
  track = item;
  edition = version;
  score = song;
  if (!version.pitchRange) {
    // Older catalogs don't include the per-edition index. Check the opened score.
    const pitches = score.events.flatMap(e => e[3]);
    version.pitchRange = [Math.min(...pitches),Math.max(...pitches)];
    list();
  }
  if (!same) {tick = 0; looping = false;}
  manualBar = null;
  $('play').disabled = false;
  $('notice').hidden = true;
  $('paper').hidden = false;
  $('stage').removeAttribute('aria-busy');
  document.title = item.title + ' · ' + (version.artist ? version.artist + ' · ' : '') + editionName(version) + ' | 日签里的钢琴曲';
  history.replaceState(null,'','#' + key);
  $('title').textContent = item.title;
  $('byline').textContent = item.id + '　/　' + (version.artist || item.artist);
  $('keyWarning').hidden = !exceeds(version);
  $('keyWarning').title = rangeDescription(version) + '点击查看超出范围的小节。';
  $('title').title = item.title;
  $('rating').textContent = '★'.repeat(version.stars);
  if (version.grade) $('rating').append(node('span',grade(version)));
  $('rating').setAttribute('aria-label','难度 ' + version.stars + ' 星 ' + grade(version));
  $('versions').replaceChildren();
  if (item.versions.length > 1) {
    for (const v of item.versions) {
      const button = node('button',nameOf(v));
      button.title = [editionName(v),grade(v),v.pitchRange && (exceeds(v) ? '超出 61 键' : '61 键可弹')].filter(Boolean).join(' · ');
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',String(version===v));
      button.onclick = () => { if (v !== edition) openScore(item,v); };
      $('versions').append(button);
    }
  } else $('versions').append(node('span',editionName(version)));
  for (const b of document.querySelectorAll('.track')) b.setAttribute('aria-current',String(b.dataset.id===item.id && inFilter(version)));
  revealTrack();
  $('part').replaceChildren();
  for (const [idx, title] of Object.entries(score.parts)) $('part').add(new Option((+idx+1)+' '+title,idx));
  $('bar').max = version.bars;
  buildLines();
  pedals.connect(key,score,boxes);
  layout();
  paint(tick,true);
  // Different recordings can have different verses, cue times and saved offsets.
  const lyricTrack = version.lyricId ? {...item, id:version.lyricId, title:song.title, artist:song.artist} : item;
  const instrumental = !!song.instrumental;
  document.querySelector('.sing-along').hidden = instrumental;
  $('singGuide').hidden = $('vocalNote').hidden = instrumental;
  label($('save'), song.files ? '下载五线谱和双手 MIDI' : '下载乐谱和音频');
  lyrics.connect(lyricTrack,score,lines);
  if (same && wasPlaying) start(false);
}
async function route() {
  const [id,key] = location.hash.slice(1).split('-');
  const item = catalog.find(s => s.id===id) || catalog[0];
  if (item) await openScore(item,item.versions.find(v=>v.key===key) || item.versions[0]);
}
// The engraving spaces dense beats more generously. Read its columns once,
// including rests and prolongation dashes, which have no playback events.
function rhythmColumns(el) {
  const columns = [];
  let column;
  // In the exported SVG a chord is a stack of digits, followed by its underlines.
  // 3.7 = dash, 2.5 = duration line, 2.1 / 2 = sharp / flat, r=2.9 = dot.
  const symbols = 'text[text-anchor="middle"], circle[r="2.9"], path[stroke-width="3.7"], ' +
    'path[stroke-width="2.5"], path[stroke-width="2.1"], path[stroke-width="2"]';
  for (const glyph of el.querySelectorAll(symbols)) {
    const stroke = glyph.getAttribute('stroke-width');
    if (glyph.localName === 'circle') { if (column) column.dotted = true; continue; }
    if (stroke === '2.5') { if (column) column.duration /= 2; continue; }
    if (stroke === '2.1' || stroke === '2') { if (column) column.accidental = true; continue; }
    if (!stroke && !/^[0-7]$/.test(glyph.textContent)) continue;
    // A dash starts 10.4 units before the column centre.
    const x = stroke ? parseFloat(glyph.getAttribute('d').slice(1)) + 10.4 : +glyph.getAttribute('x');
    const hand = glyph.getAttribute(stroke ? 'stroke' : 'fill');
    if (column && column.x === x && column.hand === hand) continue;
    column = {x,hand,duration:4};
    columns.push(column);
  }
  return columns;
}
function beatEdges(index,x,width,columns) {
  const length = score.starts[index+1] - score.starts[index];
  const step = beatTicks(score.sigs[index]);
  const count = length / step;
  const ends = new Map();
  const left = Array(count).fill(Infinity), right = Array(count).fill(-Infinity);
  for (const c of columns) {
    if (c.x < x || c.x >= x+width) continue;
    const t = ends.get(c.hand) || 0;
    ends.set(c.hand,t + c.duration * (c.dotted ? 1.5 : 1));
    const i = Math.floor(t / step);
    left[i] = Math.min(left[i],c.x - (c.accidental ? 12 : 0));
    right[i] = Math.max(right[i],c.x + (c.dotted ? 6 : 0));
  }
  // If a future exporter changes its symbols, still show the timed beats.
  if (ends.size !== 2 || [...ends.values()].some(t=>t!==length)) {
    return Array.from({length:count+1},(_,i)=>x+width*i/count);
  }
  const edges = [x];
  for (let i=1; i<count; i++) {
    // A held note can span a full beat without another printed symbol.
    let a=i-1, b=i;
    while (a>0 && !Number.isFinite(right[a])) a--;
    while (b<count && !Number.isFinite(left[b])) b++;
    const stop = b<count ? left[b] : x+width;
    edges.push(right[a] + (stop-right[a])*(i-a)/(b-a+1));
  }
  edges.push(x+width);
  return edges;
}
function buildLines() {
  const group = document.createDocumentFragment();
  lines = [];
  boxes = [];
  for (const {svg,loc} of score.rows) {
    const el = document.createElementNS(svgNS,'svg');
    el.setAttribute('viewBox','0 0 1024 173');
    el.setAttribute('class','line');
    // The local score exporter allow-lists the SVG elements and attributes.
    el.innerHTML = svg;
    // Newly engraved instrumentals carry beat boundaries, including sustained inner voices.
    const explicit = score.instrumental && loc.every(r => Array.isArray(r[3]));
    const columns = explicit ? null : rhythmColumns(el);
    const line = {el, first:loc[0][0], end:loc[loc.length-1][0]+1, index:lines.length};
    lines.push(line);
    for (const [index,x,w,edges] of loc) {
      const hit = document.createElementNS(svgNS,'rect');
      for (const [attr,value] of Object.entries({x,y:0,width:w,height:173,class:'target',
        'data-bar':index,role:'button','aria-label':'第 '+(index+1)+' 小节'})) hit.setAttribute(attr,value);
      el.append(hit);
      boxes[index] = {line,hit,edges:explicit ? edges : beatEdges(index,x,w,columns)};
    }
    group.append(el);
  }
  paper.replaceChildren(group);
}
paper.onclick = event => {
  const hit = event.target.closest('[data-bar]');
  if (hit) jump(+hit.dataset.bar);
};
const mark = document.createElementNS(svgNS,'rect');
mark.setAttribute('class','mark');
mark.setAttribute('y',1);
mark.setAttribute('height',171);
mark.setAttribute('rx',10);
const barShading = $('barShading');
try { barShading.checked = localStorage.getItem('piano-bar-shading')==='on'; } catch {}
mark.classList.toggle('shaded',barShading.checked);
barShading.onchange = () => {
  mark.classList.toggle('shaded',barShading.checked);
  try { localStorage.setItem('piano-bar-shading',barShading.checked ? 'on' : 'off'); } catch {}
};
const beat = document.createElementNS(svgNS,'rect');
beat.setAttribute('class','beat');
beat.setAttribute('aria-hidden','true');
beat.setAttribute('y',27);
beat.setAttribute('height',142);
beat.setAttribute('rx',7);
function beatAt(pos) {
  return Math.floor((pos-score.starts[bar])/beatTicks(score.sigs[bar]));
}
function followBeat(pos) {
  const {edges,line} = boxes[bar];
  const i = beatAt(pos);
  if (beat.parentNode===line.el && beat.dataset.index===String(bar) && beat.dataset.beat===String(i+1)) return;
  beat.dataset.index = bar;
  beat.dataset.beat = i+1;
  beat.setAttribute('x',edges[i]+1);
  beat.setAttribute('width',edges[i+1]-edges[i]-2);
  if (beat.parentNode!==line.el) mark.after(beat);
  if (i>0 && line.end===line.first+1 && stage.scrollWidth>stage.clientWidth) reveal(bar,false);
}
function metadata() {
  if (!score) return;
  const meter = score.sigs[bar];
  const step = beatTicks(meter);
  const speed = Math.round(score.bpm / scoreClock(score).factor(score.starts[bar]) * 4 / step * +$('speed').value);
  $('meta').textContent = '1=C　' + meter + '　' + (step===8 ? '𝅗𝅥 ' : step===6 ? '♩. ' : step===2 ? '♪ ' : '♩ ') + speed;
}
function paint(pos, force=false) {
  tick = pos;
  lyrics.follow(pos);
  const prev = boxes[bar]?.line;
  const unchanged=pos>=score.starts[bar] && pos<score.starts[bar+1];
  if (!unchanged) bar = Math.max(0,score.starts.findIndex(t=>t>Math.min(tick,score.starts[boxes.length]-.001))-1);
  pedals.follow(playingNotes ? pos : -1,bar);
  const {line,hit} = boxes[bar];
  if (force || !unchanged) {
    line.el.prepend(mark);
    for (const k of ['x','width']) mark.setAttribute(k,hit.getAttribute(k));
  }
  if (playingNotes) followBeat(pos);
  else beat.remove();
  if (!force && unchanged) return;
  if (prev) prev.el.classList.remove('loop');
  line.el.classList.toggle('loop',looping);
  $('repeat').setAttribute('aria-pressed',String(looping));
  $('bar').value = bar+1;
  $('bar').style.setProperty('--percent',bar / Math.max(1,boxes.length-1)*100+'%');
  $('number').textContent = (bar+1)+' / '+boxes.length;
  $('part').value = Object.keys(score.parts).filter(i=>+i<=bar).pop();
  metadata();
  if (force || line!==prev || paper.scrollWidth > stage.clientWidth) reveal(bar,force);
}
function reveal(index, force=true) {
  const box = boxes[index];
  if (!box || paper.hidden) return;
  const parent = stage.getBoundingClientRect();
  const rect = (box.line.wrapper || box.line.el).getBoundingClientRect();
  if (!rect.height) return;
  const hit = box.hit.getBoundingClientRect();
  // Leave the page still while another complete line is visible ahead.
  const room = stage.clientHeight-rect.height;
  const ahead = Math.max(0, Math.min(rect.height,room*.55));
  if (!force && stage.scrollWidth<=stage.clientWidth &&
      rect.top>=parent.top-1 && rect.bottom+ahead<=parent.bottom+1) return;
  const previous = Math.max(0,Math.min(Math.floor(room/rect.height),Math.round(room*.32/rect.height)));
  const top = rect.top-parent.top+stage.scrollTop-previous*rect.height-3;
  let left = 0;
  if (hit.width>stage.clientWidth) {
    // At large print sizes a one-measure line can be wider than the phone.
    // Keep the next beat visible too, without panning on every beat.
    const {edges} = box;
    const i = index===bar ? Math.min(beatAt(tick),edges.length-2) : 0;
    const scale = hit.width/(edges.at(-1)-edges[0]);
    const at = j => hit.left-parent.left+stage.scrollLeft+(edges[j]-edges[0])*scale;
    const ahead = at(Math.min(i+2,edges.length-1));
    if (ahead>stage.clientWidth-8) left = Math.min(at(i)-8,stage.scrollWidth-stage.clientWidth);
  } else if (stage.scrollWidth>stage.clientWidth) {
    left = (hit.left+hit.right-parent.left-parent.right)/2+stage.scrollLeft;
  }
  const smooth = !force && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.scrollTo({top:Math.max(0,top),left:Math.max(0,left),behavior:smooth?'smooth':'auto'});
}

// Keep a musical position through reflow, even when browsing away from playback.
stage.addEventListener('scroll', () => {
  if (!score || player.running || resizing || paper.hidden ||
      lastWidth!==stage.clientWidth || lastHeight!==stage.clientHeight) return;
  const r = stage.getBoundingClientRect();
  const current = boxes[bar].line.el.getBoundingClientRect();
  if (current.top>=r.top-1 && current.bottom<=r.bottom+1) {
    manualBar = null;
    return;
  }
  const visible = lines.find(l=>l.el.getBoundingClientRect().bottom>r.top+r.height*.32);
  if (visible) manualBar = visible.first;
},{passive:true});
function layout() {
  if (!score) return;
  resizing = true;
  const size = $('size').value;
  const width = stage.clientWidth;
  const landscape = matchMedia('(orientation: landscape)').matches;
  const short = stage.clientHeight <= 490;
  const two = size==='compact' ? width>=667 :
    size==='auto' && ((landscape && width>=680 && short) || width>=890);
  paper.dataset.cols = two ? '2' : '1';
  paper.dataset.size = size;
  lastWidth = width;
  lastHeight = stage.clientHeight;
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(()=>{
    reveal(player.running ? bar : (manualBar ?? bar));
    resizing = false;
  });
}
if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
window.addEventListener('resize',layout);
window.addEventListener('orientationchange',layout);
window.visualViewport?.addEventListener('resize',layout);
$('size').onchange = layout;
$('focus').onclick = () => {
  const on = document.body.classList.toggle('focus');
  $('focus').setAttribute('aria-pressed',String(on));
  $('focus').replaceChildren(icon(on ? 'collapse':'expand'));
  label($('focus'),on ? '退出专注' : '专注读谱');
  if (on && document.fullscreenEnabled && !document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(()=>{});
  } else if (!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  layout();
};
document.addEventListener('fullscreenchange',()=>{
  if (!document.fullscreenElement && document.body.classList.contains('focus')) $('focus').click();
});

function start(count) {
  if (!score || $('play').disabled) return;
  manualBar = null;
  if (tick>=score.starts[boxes.length]) paint(0,true);
  reveal(bar);
  const {first,end} = boxes[bar].line;
  const loop = looping ? [score.starts[first],score.starts[end]] : null;
  player.start(score,tick,{speed:+$('speed').value,hand:+$('hand').value,loop,count});
}
function jump(index) {
  if (!score || paper.hidden) return;
  manualBar = null;
  const next = Math.max(0,Math.min(boxes.length-1,index));
  paint(score.starts[next],true);
  if (player.running) start(false);
}
function move(delta) {
  if (!score) return;
  const n = boxes[bar].line.index;
  jump(lines[Math.min(lines.length-1,Math.max(0,n+delta))].first);
}
$('play').onclick = () => player.running ? player.stop() : start(score?.starts.includes(tick));
$('part').onchange = () => jump(+$('part').value);
$('bar').oninput = () => jump(+$('bar').value-1);
$('home').onclick = () => jump(0);
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('repeat').onclick = () => {
  if (!score) return;
  looping = !looping;
  if (looping) jump(boxes[bar].line.first);
  else {
    paint(tick,true);
    if (player.running) start(false);
  }
};
$('speed').onchange = $('hand').onchange = () => {
  metadata();
  if (player.running) start(false);
};
window.addEventListener('keydown', e=>{
  if (e.altKey || e.ctrlKey || e.metaKey || $('drawer').open || $('sheet').open ||
      e.target.matches('select,input,textarea')) return;
  if (e.key==='Escape' && document.body.classList.contains('focus')) $('focus').click();
  if (e.key===' ' && e.target.matches('button:focus-visible')) return;
  if (![' ','ArrowRight','ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  if (e.key===' ') $('play').click();
  else move(e.key==='ArrowRight' ? 1 : -1);
});
document.addEventListener('visibilitychange',()=>{ if (document.hidden) player.stop(); });
window.addEventListener('pagehide',()=>player.stop());

function link(url,text) {
  const a = node('a',text);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function showRange() {
  const [low,high] = edition.pitchRange;
  const limited = exceeds(edition);
  $('keyRange').classList.toggle('limited',limited);
  $('rangeTitle').textContent = limited ? '超出 61 键' : '61 键可弹';
  $('rangeInfo').textContent = rangeDescription(edition);
  $('rangeJump').hidden = $('octaveTip').hidden = !limited;
  if (!limited) return;
  // Count a chord once in the measure where its keys are struck, even across ties.
  const bars = [];
  let i = 0;
  for (const [start,,,pitches] of score.events) {
    if (!pitches.some(outside)) continue;
    while (score.starts[i+1] <= start) i++;
    if (bars.at(-1) !== i) bars.push(i);
  }
  const gaps = [];
  if (low < lowKey) gaps.push('最低音比 C2 低 '+(lowKey-low)+' 个半音');
  if (high > highKey) gaps.push('最高音比 C7 高 '+(high-highKey)+' 个半音');
  $('rangeInfo').append(gaps.join('，')+'，共涉及 '+bars.length+' 个小节。');
  if (bars.length>1) $('rangeInfo').append('第一处在第 '+(bars[0]+1)+' 小节。');
  let tip = '';
  if (high-low > highKey-lowKey) tip = '全曲跨度超过五个八度，固定移调也无法覆盖所有音。';
  else if (low >= lowKey-12 && high <= highKey-12)
    tip = '若琴支持八度移位，可设为 −1 八度，双手向右移一个八度弹，实际音高不变。';
  else if (low < lowKey) tip = '键盘整体降一个八度后，最高音会超出右端。';
  $('octaveTip').textContent = tip;
  $('octaveTip').hidden = !tip;
  const next = bars.find(b => b > bar) ?? bars[0];
  $('rangeJump').hidden = next == null;
  $('rangeJump').textContent = (bars.length>1 ? '下一处 · 第 ' : '定位第 ')+(next+1)+' 小节';
  $('rangeJump').onclick = () => {
    $('sheet').close();
    jump(next);
  };
}
function modal(downloads) {
  if (!track) return;
  player.stop();
  $('heading').textContent = track.title;
  $('details').textContent = [edition.artist || track.artist,editionName(edition),edition.bars+' 小节',grade(edition)].filter(Boolean).join('　·　');
  $('downloads').hidden = !downloads;
  $('help').hidden = downloads;
  showRange();
  $('volumes').hidden = !!score.files;
  $('editionNote').hidden = !score.files;
  if (downloads && score.files) {
    $('single').replaceChildren(...score.files.map(([url,title])=>{
      const a = link(url,title);
      if (url.startsWith('./')) a.download = url.split('/').pop();
      return a;
    }));
    $('editionNote').textContent = score.fileNote;
  } else if (downloads) {
    const base = release(edition.key)+track.id+'-'+(edition.download || edition.asset || edition.key);
    $('single').replaceChildren(link(base+'-a4.pdf','A4 竖版 PDF'),link(base+'-y700.pdf','Y700 横版 PDF'),
      link(base+'.mp3','钢琴 MP3'),link(base+'.mid','双手 MIDI'));
    $('books').replaceChildren();
    for (const [key,title] of Object.entries(labels)) {
      const row = node('div');
      const book = release(key) + ({plus:'plus-v2', third:'third-vocal', fourth:'fourth-vocal', fifth:'fifth-v6'}[key] || key);
      row.append(node('span',title),link(book+'-a4.pdf','A4'),link(book+'-y700.pdf','Y700'));
      $('books').append(row);
    }
  } else {
    $('tips').textContent = score.tips.join(' ');
    $('faith').hidden = !score.faith;
    $('faith').textContent = score.faith || '';
    $('refs').replaceChildren();
    for (const [url,name] of score.src) {
      const item = node('li');
      item.append(link(url,name));
      $('refs').append(item);
    }
  }
  $('sheet').showModal();
  $('sheet').scrollTop = 0;
}
$('keyWarning').onclick = $('guide').onclick = () => modal(false);
$('save').onclick = () => modal(true);
async function init() {
  try { catalog = await read('catalog'); }
  catch { showError(init); return; }
  list();
  await route();
  window.addEventListener('hashchange',route);
}
init();
