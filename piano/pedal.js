// Optional visual layer. Each edition has its own sixteenth-note clock and
// engraved x positions. Never change the score, the samples or note lengths.
const $ = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, text) {
  const el = document.createElementNS(ns,tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  if (text) el.textContent = text;
  return el;
}
function beatText(sig, start, stop, length) {
  const beat = sig==='3/2' ? 8 : sig==='6/8' ? 6 : sig.endsWith('/8') ? 2 : 4;
  const release = stop===length ? '小节末松' : '第 '+(stop/beat+1)+' 拍前松';
  return '第 '+(start/beat+1)+' 拍落键后踩，'+release;
}
function bracket(x,y) {
  const g = svg('g',{class:'pedal-span','aria-hidden':true});
  g.append(svg('path',{d:'M'+(x+18)+' 188H'+(y-18)}),
    svg('text',{x,y:189},'踩'),svg('text',{x:y,y:189},'松'));
  return g;
}
export function createPedals({layout,jump,position}) {
  const toggle = $('pedal'), next = $('nextPedal');
  let enabled = false, source, token=0, active, current;
  const items = new Map();
  try { enabled = localStorage.getItem('piano-pedal')==='on'; } catch {}
  function follow(tick,bar) {
    const entry=items.get(bar);
    const node=entry && tick>=entry.down && tick<entry.up ? entry.g : null;
    if (node===active) return;
    active?.classList.remove('holding');
    node?.classList.add('holding');
    active=node;
  }
  function reset() {
    for (const {g,el,hit,label} of items.values()) {
      g.remove();
      el.setAttribute('viewBox','0 0 1024 173');
      hit.setAttribute('height','173');
      hit.setAttribute('aria-label',label);
    }
    active=null;
    items.clear();
    next.hidden=true;
    $('pedalNote').hidden=true;
    toggle.removeAttribute('aria-busy');
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.title='在左手下方显示可选的延音踏板位置';
  }
  async function render() {
    const serial=++token;
    reset();
    if (!enabled || !current) return;
    const {key,score,boxes}=current;
    toggle.setAttribute('aria-busy','true');
    try {
      if (!score.pedals) source ??= fetch('./pedals.json?v=4').then(r=>{
        if (!r.ok) throw Error('Pedal cues unavailable');
        return r.json();
      }).catch(e=>{source=null;throw e;});
      const spans=score.pedals ?? (await source)[key];
      if (token!==serial) return;
      if (!spans?.length) throw Error('No cues for this edition');
      for (const [i,a,b,x,y] of spans) {
        const {line:{el},hit}=boxes[i];
        const start=score.starts[i], length=score.starts[i+1]-start;
        const label=hit.getAttribute('aria-label');
        const text=beatText(score.sigs[i],a,b,length);
        const g=bracket(x,y);
        el.setAttribute('viewBox','0 0 1024 208');
        hit.setAttribute('height','208');
        hit.setAttribute('aria-label',label+'，可选踏板，'+text);
        el.append(g);
        items.set(i,{g,el,hit,label,down:start+a,up:start+b});
      }
      next.hidden=false;
      toggle.title='本版有 '+items.size+' 处可选延音，点右边的箭头跳到下一处';
      const {tick,bar,playingNotes}=position();
      if (playingNotes) follow(tick,bar);
    } catch {
      if (token!==serial) return;
      enabled=false;
      reset();
      $('pedalNote').hidden=false;
    }
    toggle.removeAttribute('aria-busy');
    layout();
  }
  toggle.onclick=()=>{
    enabled=!enabled;
    try { localStorage.setItem('piano-pedal',enabled?'on':'off'); } catch {}
    render();
    if (!enabled) layout();
  };
  next.onclick=()=>{
    const bars=[...items.keys()];
    if (bars.length) jump(bars.find(i=>i>position().bar) ?? bars[0]);
  };
  return {follow, connect(key,score,boxes) {
    current={key,score,boxes};
    render();
  }};
}
