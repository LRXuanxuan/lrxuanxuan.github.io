(() => {
  'use strict';
  const directory = new URL('.', document.currentScript.src);
  const pending = new Map();
  const key = 'fiction-cabinet-tag-originals';
  let originals = false;
  try { originals = localStorage.getItem(key) === 'show'; } catch {}
  function switchOriginals(value) {
    originals = value;
    document.documentElement.classList.toggle('tag-originals-on',value);
  }
  switchOriginals(originals);

  function control(parent) {
    const label = document.createElement('label');
    label.className = 'archive-tag-switch';
    const box = document.createElement('input');
    box.type = 'checkbox'; box.checked = originals;
    box.addEventListener('change', () => {
      switchOriginals(box.checked);
      try { localStorage.setItem(key,originals ? 'show' : 'hide'); } catch {}
      window.dispatchEvent(new Event('archive-tag-change'));
    });
    label.append(box,'标签附英文');
    parent.append(label);
  }
  function original(parent, zh, en) {
    if (!en || !zh || en.trim().toLowerCase() === zh.trim().toLowerCase()) return;
    const span = document.createElement('small');
    span.lang = 'en'; span.className = 'archive-tag-en'; span.textContent = en;
    parent.append(span);
  }
  function credit(parent,source) {
    if (source !== 'editorial' && source !== 'related') return;
    const note = document.createElement('small');
    note.className = 'archive-tag-credit';
    note.textContent = source==='related' ? '依游戏译名编目' : '编目译名';
    parent.append(note);
  }
  function text(zh, en) {
    return originals && zh && en && zh !== en ? zh+'（'+en+'）' : zh || en || '';
  }
  function fetchMap(file) {
    if (!pending.has(file)) pending.set(file, (async () => {
      const response = await fetch(new URL(file+'?v=11',directory));
      if (!response.ok) throw Error('无法读取汉化标签');
      return response.json();
    })().catch(() => { pending.delete(file); return {}; }));
    return pending.get(file);
  }
  async function metadata(game) {
    if (game === 'shadows' || game === 'west') {
      const map = await fetchMap('loathing-labels.json');
      return {names:map[game] || {}, scenes:game === 'shadows' ? map.scenes : {}};
    }
    if (game === 'sea') return fetchMap('sea-labels.json');
    const data = await fetchMap('../hosted/aspects/label-overrides.json');
    return {aspects:data[game] || {}};
  }
  function rename(entry, names) {
    const updated = names?.[entry.id];
    if (!updated) return entry;
    const aliases = new Set([...(entry.aliases || []), ...(updated.aliases || []),entry.zh,entry.en].filter(Boolean));
    return {...entry,...updated,aliases:[...aliases]};
  }
  function aspectLabels(aspects, overrides) {
    const labels = {...aspects?.labels};
    for (const [id,patch] of Object.entries(overrides || {})) {
      const old = labels[id] || {};
      // Keep a player's genuinely localized name when the archive has only an editorial substitute.
      const preferLocal = patch.source !== 'native' && /\p{Script=Han}/u.test(old.zh || '');
      labels[id] = {...old,...patch,...(preferLocal ? {zh:old.zh,en:old.en || patch.en} : {})};
    }
    return labels;
  }
  window.ARCHIVE_LABELS = {control,original,credit,text,metadata,rename,aspectLabels};
})();
