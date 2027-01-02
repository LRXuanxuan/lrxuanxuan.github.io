// The site stores recording IDs and bar positions only. A lyric sheet stays in memory.
const $ = id => document.getElementById(id);
const times = /\[(\d{1,3}):([0-5]?\d(?:[.:]\d{1,3})?)\]/g;

export function parseLrc(text) {
  const offset = Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1] || 0) / 1000;
  const entries = [];
  for (const raw of text.split(/\r?\n/)) {
    const words = raw.replace(times, '').replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim();
    for (const m of raw.matchAll(times)) {
      const sec = Number(m[1])*60 + Number(m[2].replace(':','.')) - offset;
      entries.push({sec, text:/^([♪♫♬\s]+|\[?(instrumental|music|intro|outro|solo)\]?)$/i.test(words) ? '' : words});
    }
  }
  if (!entries.some(e => e.text)) throw Error('No timestamped lyrics');
  return entries.sort((a,b)=>a.sec-b.sec);
}

// The score can change meter. Interpolate in bars first and convert to ticks
// with the current arrangement's actual bar lengths, never playback seconds.
function project(sec, anchors, offset, starts) {
  let j = 1;
  while (j < anchors.length-1 && sec > anchors[j][0]) j++;
  const [x,a] = anchors[j-1], [y,b] = anchors[j];
  const at = Math.max(0, Math.min(starts.length-1.001, a+(b-a)*(sec-x)/(y-x)+offset));
  const i = Math.floor(at);
  const tick = starts[i] + (at-i)*(starts[i+1]-starts[i]);
  return Math.min(starts[starts.length-1]-.01,Math.round(tick*1000)/1000);
}

export function distribute(score, cues, timing, shift) {
  const {starts, events, rows} = score;
  const last = starts[starts.length-1];
  const endTicks = rows.map(row=>starts[row.loc[row.loc.length-1][0]+1]);
  const projected = cues.filter(c => !(timing.omit || []).some(t=>Math.abs(t-c.sec)<.006))
    .map(c=>({text:c.text,at:project(c.sec,timing.anchors,shift,starts)}));
  const out = [];
  for (let i=0; i<projected.length; i++) {
    const {at,text} = projected[i];
    if (!text) continue;
    const words = text.split(/\s+/);
    // Limit the phrase before an instrumental break. Long lines can span
    // separate score rows. Split only between words and keep their order.
    const syllables = words.map(w => Math.max(1, (w.match(/[aeiouy]+/ig)||[]).length));
    const weight = syllables.reduce((a,b)=>a+b,0);
    const next = projected[i+1]?.at ?? last;
    const cap = Math.min(60, Math.max(8,weight*2.8));
    const to = Math.min(next,at+cap);
    const attacks = events.filter(e=>e[2]===0 && e[0]>=at-0.5 && e[0]<to-0.2).map(e=>e[0]);
    let units=0, group;
    words.forEach((word,k)=>{
      const ratio = units/weight;
      const expected = at + ratio*(to-at);
      const onset = attacks[Math.floor(ratio*attacks.length)] ?? expected;
      const t = !k ? at : Math.max(at,Math.min(to,expected*.5+onset*.5));
      const row = endTicks.findIndex(end=>t<end);
      if (!group || group.row!==row) {
        const bar = starts.findIndex(end=>t<end)-1;
        group = {row,bar,at:t,text:word,continuation:k>0};
        out.push(group);
      } else group.text += ' '+word;
      units+=syllables[k];
    });
  }
  return out;
}

async function request(url) {
  const ctrl = new AbortController();
  const timeout = setTimeout(()=>ctrl.abort(),12000);
  try {
    const res = await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if (!res.ok) throw Error('Unavailable');
    return await res.json();
  } finally { clearTimeout(timeout); }
}
// A medley has one score timeline and two commercial recording clocks.
// Offset the latter before matching cues to the score. The lyric text itself
// is never written to disk or sent to the site.
async function recordedCues(config) {
  const records = [{id:config.id, offset:0}, ...(config.additional || [])];
  const groups = await Promise.all(records.map(async ({id, offset}, i) => {
    const data = await request('https://lrclib.net/api/get/'+id);
    if (data.id!==id || !data.syncedLyrics) throw Error('No lyrics');
    const cut = records[i+1]?.offset ?? Infinity;
    return parseLrc(data.syncedLyrics).map(c=>({...c, sec:c.sec+offset})).filter(c=>c.sec<cut);
  }));
  return groups.flat();
}
function pref(key,value) {
  try {
    if (value===undefined) return localStorage.getItem('piano-'+key);
    localStorage.setItem('piano-'+key,String(value));
  } catch { /* Works for this tab even with browser storage disabled. */ }
}

export function createLyrics({layout,jump,current}) {
  const toggle = $('sing'), sync = $('syncBox');
  const online = new Map(), imported = new Map(), shifts = new Map();
  let enabled = pref('sing')==='on', token = 0;
  let track, lines, score, schedule, cues, active = -1, segments = [];
  const shift = () => shifts.get(track.id) ?? (Number(pref('shift-'+track.id))||0);
  function follow(tick) {
    if (!segments.length) return;
    if (active>=0 && tick>=segments[active].at && tick<segments[active].until) return;
    if (active>=0) segments[active].node.classList.remove('sounding');
    active = segments.findIndex(s=>tick>=s.at && tick<s.until);
    if (active>=0) segments[active].node.classList.add('sounding');
  }
  function clearRows() {
    segments = [];
    active = -1;
    for (const line of lines) {
      if (line.wrapper) {
        line.wrapper.replaceWith(line.el);
        line.wrapper = null;
      }
    }
  }
  function render() {
    const config = schedule[track.id];
    clearRows();
    segments = distribute(score,cues,config,shift());
    for (const line of lines) {
      const wrap = document.createElement('div');
      wrap.className = 'lyric-row';
      line.el.replaceWith(wrap);
      wrap.append(line.el);
      line.wrapper = wrap;
    }
    for (const [i,s] of segments.entries()) {
      const wrap = lines[s.row].wrapper;
      let caption = wrap.querySelector('.caption');
      if (!caption) {
        caption = document.createElement('div');
        caption.className = 'caption';
        wrap.append(caption);
      }
      const piece = document.createElement('span');
      piece.textContent = (s.continuation ? '… ' : '')+s.text;
      piece.dataset.start = s.bar;
      piece.onclick = ()=>jump(s.bar);
      s.node = piece;
      s.until = Math.min(segments[i+1]?.at ?? Infinity,score.starts[lines[s.row].end],s.at+48);
      caption.append(piece);
    }
    follow(current());
    layout();
  }
  function syncUI() {
    $('lyricTrack').textContent = track.title+' · '+track.artist;
    $('shift').textContent = shift() ? (shift()>0?'+':'')+shift()+' 小节' : '原位';
    $('earlier').disabled = shift()<=-8;
    $('later').disabled = shift()>=8;
    const note = schedule?.[track.id]?.note;
    $('origin').textContent = imported.has(track.id) ? '本地 LRC · 仅当前页面' :
      !$('lyricError').hidden ? '在线歌词暂时不可用，可重试或选择本地文件。' :
      'LRCLIB · '+(cues ? note || '已加载' : enabled ? '载入中' : '已关闭');
  }
  async function refresh() {
    const serial=++token, id=track.id;
    toggle.setAttribute('aria-pressed',String(enabled));
    $('timing').hidden = !enabled;
    $('lyricError').hidden = true;
    toggle.textContent = '歌词';
    toggle.removeAttribute('aria-busy');
    cues = null;
    clearRows();
    layout();
    syncUI();
    if (!enabled || score.instrumental) return;
    toggle.setAttribute('aria-busy','true');
    try {
      schedule ??= await request('./data/timing.json?v=13');
      if (serial!==token) return;
      const config = schedule[id];
      if (!config) throw Error('Missing timing');
      if (!imported.has(id) && !online.has(id)) {
        online.set(id,await recordedCues(config));
      }
      if (serial!==token) return;
      cues = imported.get(id) || online.get(id);
      render();
    } catch {
      if (serial!==token) return;
      clearRows();
      $('lyricError').hidden = false;
      layout();
    } finally {
      if (serial===token) {
        toggle.removeAttribute('aria-busy');
        syncUI();
      }
    }
  }
  function enable(on) {
    enabled = on;
    pref('sing',on?'on':'off');
    if (track) refresh();
  }
  function settings() {
    if (!track) return;
    syncUI();
    sync.showModal();
  }
  function offset(delta) {
    const next = delta===0 ? 0 : Math.max(-8,Math.min(8,shift()+delta));
    shifts.set(track.id,next);
    pref('shift-'+track.id,next);
    syncUI();
    if (enabled && cues) render();
  }
  toggle.onclick = ()=>enable(!enabled);
  $('timing').onclick = $('addLyrics').onclick = settings;
  $('retryLyrics').onclick = refresh;
  $('helpLyrics').onclick = ()=>{ $('sheet').close(); settings(); };
  $('earlier').onclick = ()=>offset(-.5);
  $('later').onclick = ()=>offset(.5);
  $('resetShift').onclick = ()=>offset(0);
  $('useOnline').onclick = ()=>{
    imported.delete(track.id);
    online.delete(track.id);
    enable(true);
  };
  $('importLrc').onclick = ()=>$('lyricFile').click();
  $('lyricFile').onchange = async e=>{
    const file = e.target.files[0], id = track.id;
    if (!file) return;
    e.target.value = '';
    try {
      if (file.size>1048576) throw Error('Large file');
      const data = parseLrc(await file.text());
      if (track.id!==id) return;
      imported.set(id,data);
      enable(true);
    } catch {
      $('origin').textContent = '未能读取。请用 1 MB 内、带 [分:秒] 时间戳的 UTF-8 歌词文件。';
    }
  };
  return {follow,connect(item,song,rows) {
    track = item;
    score = song;
    lines = rows;
    refresh();
  }};
}
