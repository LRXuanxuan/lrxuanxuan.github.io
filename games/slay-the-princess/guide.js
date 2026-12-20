(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const many = selector => Array.from(document.querySelectorAll(selector));
  const query = one('#query'), kind = one('#kind'), jump = one('#jump');
  const output = one('output'), sidebar = one('aside');
  const clean = value => value.toLowerCase().replace(/\s+/g, ' ').trim();
  const aliases = {
    grey: '水灰 火灰 火烧 水淹 淹死 溺死 烧死',
    happy: '幸福生活 幸福结局', oblivion: '转身 逃离 遗忘',
    dragon: '温和 冷酷 版画', cage: '抛头 扔刀', red: '红字 隐藏结局'
  };
  const sections = many('main section').map(el => {
    const id = el.id;
    const context = [...el.querySelectorAll('.sectionhead>div,.note,.hint,.back')].map(n => n.textContent);
    const common = clean(context.join(' ') + ' ' + (aliases[id] || ''));
    const rows = [...el.querySelectorAll('.entry')].map(row => ({
      row,
      text: common + ' ' + clean(row.textContent + ' ' + (row.parentElement.querySelector(':scope > h3')?.textContent || ''))
    }));
    return {el, rows, link:one('aside a[href="#' + id + '"]'), option:one('option[value="' + id + '"]')};
  });
  one('.filters').hidden = false;
  jump.hidden = false;
  let current;
  function mark() {
    const cutoff = one('.tools').offsetHeight + 40;
    const visible = sections.filter(s => !s.el.hidden);
    let top = visible[0];
    for (const s of visible) {
      if (s.el.getBoundingClientRect().top > cutoff) break;
      top = s;
    }
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2 && window.scrollY > 0) top = visible.at(-1);
    if (top === current) return;
    if (current) current.link.removeAttribute('aria-current');
    current = top;
    if (!top) return;
    top.link.setAttribute('aria-current','location');
    if (sidebar.clientHeight) {
      const a = top.link.getBoundingClientRect(), b = sidebar.getBoundingClientRect();
      if (a.bottom > b.bottom) sidebar.scrollTop += a.bottom - b.bottom + 30;
      if (a.top < b.top) sidebar.scrollTop -= b.top - a.top + 30;
    }
  }
  function filter() {
    const key = clean(query.value), words = key.split(' ');
    const number = kind && /^#?\d{1,3}$/.test(key) ? 'a'+key.replace('#','').padStart(3,'0') : '';
    let total = 0;
    for (const s of sections) {
      let count = 0;
      for (const {row, text} of s.rows) {
        const matches = number ? row.id === number : words.every(word => text.includes(word));
        row.hidden = !matches || !!(kind?.value && kind.value !== row.dataset.kind);
        if (!row.hidden) count++;
      }
      for (const set of s.el.querySelectorAll('.branchset')) set.hidden = !set.querySelector('.entry:not([hidden])');
      s.el.hidden = s.link.hidden = s.option.hidden = !count;
      s.link.querySelector('small').textContent = count;
      s.el.querySelector('.full').hidden = count === s.rows.length;
      total += count;
    }
    for (const h of many('aside h2')) {
      let n = h.nextElementSibling;
      while (n && n.tagName === 'A' && n.hidden) n = n.nextElementSibling;
      h.hidden = !n || n.tagName !== 'A';
    }
    for (const group of many('optgroup')) group.hidden = !group.querySelector('option:not([hidden])');
    output.textContent = total + ' ' + output.dataset.unit;
    one('.empty').hidden = !!total;
    mark();
  }
  const reset = () => {
    query.value = '';
    if (kind) kind.value = '';
    filter();
  };
  function search() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    filter();
    if (window.scrollY > one('header').offsetHeight) window.scrollTo(0, one('header').offsetHeight);
  }
  query.addEventListener('input', search);
  kind?.addEventListener('change', search);
  one('#reset').addEventListener('click', () => {reset(); search(); query.focus({preventScroll:true});});
  function follow() {
    const id = location.hash.slice(1);
    if (id === 'heart-list' && kind) {
      query.value = '';
      kind.value = '容器之心';
      filter();
      one('#guide').scrollIntoView();
      return;
    }
    const el = id && document.getElementById(id);
    if (el && el.closest('[hidden]')) reset();
    if (el) el.scrollIntoView();
    mark();
  }
  function go(hash) {
    if (hash === location.hash) follow();
    else location.hash = hash;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = a.hash.slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    if (a.matches('.full,.related a,.choice a,.back a,.intro a') || id === 'top') reset();
    go(a.hash);
  });
  jump.addEventListener('change', () => {
    if (jump.value) go('#' + jump.value);
    jump.value = '';
  });
  window.addEventListener('hashchange', follow);
  window.addEventListener('scroll', mark, {passive:true});
  window.addEventListener('resize', mark);
  filter();
  if (location.hash) requestAnimationFrame(follow);
})();
