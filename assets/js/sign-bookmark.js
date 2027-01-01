// Loaded on demand. Keep the names and fallback stacks aligned with LightDraw's
// drawing-studio.html#textFont and assets/drawing-studio/app.js (MARK_FONTS).
const fonts = {
  system: ['系统默认 / 无衬线', 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif'],
  yahei: ['微软雅黑 / 苹方', '"Microsoft YaHei", "PingFang SC", sans-serif'],
  heiti: ['黑体', '"SimHei", "Heiti SC", sans-serif'],
  song: ['宋体', '"SimSun", "Songti SC", serif'],
  kai: ['楷体', '"KaiTi", "Kaiti SC", "STKaiti", serif'],
  fangsong: ['仿宋', '"FangSong", "STFangsong", serif'],
  arial: ['Arial / Helvetica', 'Arial, "Helvetica Neue", sans-serif'],
  times: ['Times New Roman', '"Times New Roman", Times, "Songti SC", serif'],
  georgia: ['Georgia', 'Georgia, "Times New Roman", serif'],
  mono: ['Consolas / 等宽', 'Consolas, "Courier New", monospace']
};
const papers = {
  hills: ['远山', '#f7f4e8', '#183f3b', '#446960', '#b85137'],
  stars: ['星夜', '#142944', '#fffae8', '#c4d5e6', '#ebc288'],
  petals: ['花信', '#fff3eb', '#492f39', '#87525d', '#b34453'],
  ivory: ['素笺', '#fffdf7', '#342e26', '#71604e', '#a84433']
};

// All drawing uses a 600 × 1800 design grid, including the print and PNG paths.
function landscape(ctx, paper) {
  const night = paper === 'stars';
  const circle = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  function path(d, color, width = 0) {
    const shape = new Path2D(d);
    if (width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    } else {
      ctx.fillStyle = color;
      ctx.fill(shape);
    }
  }
  // Stable speckles and stars across preview changes and reprints.
  let seed = 51;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  if (paper === 'petals') {
    const ink = '#79534d';
    path('M-5 1762 Q74 1714 134 1641 Q163 1609 236 1600 Q332 1586 425 1490 Q326 1597 241 1607 Q176 1616 145 1647 Q101 1716 -5 1789Z', ink);
    path('M58 1720 Q105 1645 89 1542 M94 1617 Q133 1582 145 1520 M202 1614 Q286 1622 348 1666 T509 1664 M313 1645 Q371 1640 413 1614 M295 1584 Q337 1514 323 1448', ink, 4);
    for (const [x,y,r] of [[88,1549,34],[145,1520,19],[105,1601,32],[167,1637,50],[235,1604,26],[323,1452,19],[327,1512,34],[389,1526,45],[429,1483,16],[415,1610,31],[360,1668,46],[478,1679,26],[511,1662,14]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(random() * 5);
      ctx.scale(r, r);
      for (let i = 0; i < 5; i++) {
        ctx.rotate(Math.PI * .4);
        path('M0 0 C-.9 -.54 -.39 -1.1 0 -.91 C.52 -1.12 .85 -.4 0 0', i % 2 ? '#e89694' : '#f0afa5');
        path('M0 0 L.04 -.46 M0 0 L-.18 -.37', '#aa4650', .03);
        circle(.04, -.46, .046, '#fff2bc');
      }
      circle(0, 0, .16, '#a73f48');
      ctx.restore();
    }
    path('M531 1519q-11 -38 28 -36q6 25 -28 36 M196 1723q28 -34 48 -7q-17 22 -48 7 M467 1582q-21 -8 -10 -29q26 -5 10 29', '#eda69a');
  } else if (paper === 'ivory') {
    path('M216 1570h64m40 0h64 M300 1558l12 12 -12 12 -12 -12z', '#ac9270', 2);
  } else {
    const glow = ctx.createLinearGradient(0, 1370, 0, 1770);
    glow.addColorStop(0, night ? '#142944' : '#f7f4e8');
    glow.addColorStop(1, night ? '#6681a0' : '#f1d7af');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 1370, 600, 430);
    if (night) {
      for (let i = 0; i < 93; i++)
        circle(random() * 600, 1410 + random() * 265, random() * 2 + .6, '#fdf4d6');
      for (const [x,y] of [[94,1492],[228,1572],[304,1455],[522,1516]]) {
        path('M'+x+' '+(y-15)+'q0 15 11 15q-11 0 -11 15q0 -15 -11 -15q11 0 11 -15', '#ffeac2');
      }
      circle(415, 1524, 68, '#fae2aa');
      path('M247 1610C100 1660 297 1543 438 1484S702 1387 475 1495', '#e1c591', 2);
    } else {
      circle(413, 1524, 62, '#df875e');
      path('M135 1512q15 0 24 12q3 -14 19 -23 M209 1480q11 0 16 7q1 -10 13 -15 M206 1536q11 0 18 9q2 -9 12 -14', '#45665d', 3);
    }
    path('M0 1534L45 1562 99 1589 144 1585 208 1551 238 1558 286 1540 334 1570 401 1578 507 1541 560 1555 600 1543V1800H0Z', night ? '#49688c' : '#b9cbc0');
    path('M0 1507Q58 1518 115 1566T233 1601Q300 1606 361 1638T600 1610V1800H0Z', night ? '#314f74' : '#82a99b');
    path('M0 1681L119 1634 187 1647 305 1611 372 1603 465 1566 514 1567 600 1518V1800H0Z', night ? '#263e61' : '#56867a');
    path('M0 1578Q72 1606 166 1667T374 1705Q509 1647 600 1664V1800H0Z', night ? '#1b304f' : '#32665f');
    path('M0 1693Q86 1667 204 1710T395 1692T600 1617V1800H0Z', night ? '#101f36' : '#1e4845');
    for (let i=0; i<5000; i++) {
      ctx.fillStyle = i%2 ? '#ffedd126' : '#163b411c';
      ctx.fillRect(random()*600, 1450+random()*350, 1.6, 2.5);
    }
  }
}

// Wrap measured words, keeping closing punctuation with the preceding glyph.
// Each explicit newline always starts a new row/column, including blank stanzas.
const sideways = /^[\x20-\x7e’‘“”–—…（）《》〈〉「」『』【】〔〕]/;
const smallMark = /^[，。、；：]/;
const closes = /^[，。、；：？！）》〉」』】〕”’.,:;!?)]$/;
const opens = /^[（《〈「『【〔“‘(]$/;
const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('zh', {granularity:'grapheme'});
function tokens(value) {
  return value.split('\n').map(paragraph => {
    const chars = segmenter ? Array.from(segmenter.segment(paragraph), s => s.segment) : [...paragraph];
    const result = [];
    for (const c of chars) {
      if (/^[A-Za-z0-9'’]$/.test(c) && /^[A-Za-z0-9'’]+$/.test(result.at(-1) || ''))
        result[result.length-1] += c;
      else result.push(c);
    }
    return result;
  });
}

function typeset(ctx, paragraphs, face, vertical, width, height, cap, leading) {
  const limit = vertical ? height : width;
  const cross = vertical ? width : height;
  function layout(size, balance = false) {
    ctx.font = size+'px '+face;
    const advance = t => !vertical || sideways.test(t) ? ctx.measureText(t).width
      : size * (smallMark.test(t) ? .68 : 1.19);
    const lines = [];
    for (const paragraph of paragraphs) {
      const pieces = [];
      function add(t) {
        const span = advance(t);
        if (span > limit && [...t].length > 1) {
          for (const c of t) add(c);
          return;
        }
        const prev = pieces.at(-1);
        if (prev && prev.span + span <= limit && (closes.test(t) || opens.test(prev.glyphs.at(-1).t))) {
          prev.span += span;
          prev.glyphs.push({t, span});
        } else pieces.push({span, glyphs:[{t, span}]});
      }
      paragraph.forEach(add);
      function wrap(max) {
        const rows = [];
        let line = [], used = 0;
        for (const {span, glyphs} of pieces) {
          if (used + span > max && line.length) {
            rows.push({line, used});
            line = [];
            used = 0;
          }
          if (!line.length && rows.length && glyphs.length === 1 && glyphs[0].t === ' ') continue;
          line.push(...glyphs);
          used += span;
        }
        if (line.length || !rows.length) rows.push({line, used});
        return rows;
      }
      let rows = wrap(limit);
      // Balance a short final line without changing the stanza or its line count.
      if (balance && rows.length > 1) {
        let lo = 0, hi = limit;
        while (hi - lo > 1) {
          const middle = (lo + hi) / 2;
          const candidate = wrap(middle);
          if (candidate.length <= rows.length) {
            rows = candidate;
            hi = middle;
          } else lo = middle;
        }
      }
      lines.push(...rows);
    }
    const pitch = size * leading;
    const depth = (lines.length - 1) * pitch + size;
    return {lines, size, pitch, depth, fits: depth <= cross && lines.every(l => l.used <= limit)};
  }
  let low = 1, high = cap;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (layout(mid).fits) low = mid;
    else high = mid - 1;
  }
  return layout(low, true);
}

function write(ctx, block, face, y, vertical) {
  const {lines, size, pitch} = block;
  ctx.font = size+'px '+face;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const longest = Math.max(...lines.map(l => l.used));
  for (const [i, {line}] of lines.entries()) {
    const offset = (i - (lines.length - 1)/2) * pitch;
    if (!vertical) {
      const text = line.map(g => g.t).join('').trimEnd();
      ctx.fillText(text, 300, y + offset, 466);
      continue;
    }
    let top = y - longest/2;
    for (const {t, span} of line) {
      ctx.save();
      ctx.translate(300 - offset, top + span/2);
      if (sideways.test(t)) ctx.rotate(Math.PI/2);
      if (smallMark.test(t)) ctx.translate(size*.36, -size*.27);
      ctx.fillText(t, 0, 0);
      ctx.restore();
      top += span;
    }
  }
}

function credits(quote) {
  const chapter = quote.chapter || '';
  if (chapter.startsWith('演唱：')) {
    const performer = chapter.slice(3).split('｜')[0].trim() || quote.author;
    const year = (chapter.match(/首发：\s*(\d{4})/) || chapter.match(/发行：\s*(\d{4})/) || [])[1];
    return [performer, year].filter(Boolean).join(' · ');
  }
  const parts = chapter.split('｜');
  const year = parts.findIndex(part => /^\d{4}$/.test(part));
  if (year > 0 && (quote.sourceType === 'film' || /｜(?:AFI|IGN) /.test(chapter)))
    return [...parts.slice(0, year), quote.releaseDate || parts[year]].join(' · ');
  return quote.author || '';
}

function draw(canvas, quote, options) {
  const ctx = canvas.getContext('2d');
  const {font, paper, vertical, date, seal, size} = options;
  const face = fonts[font][1];
  const [, background, ink, detail, accent] = papers[paper];
  ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 600, 1800);
  landscape(ctx, paper);
  ctx.strokeStyle = paper === 'stars' ? '#d9bd87' : '#ac956e';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(24, 24, 552, 1752);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (seal) {
    const name = globalThis.RCSignAspects?.get(quote)?.name || '日签';
    const w = name.length > 1 ? 130 : 82;
    ctx.fillStyle = accent;
    ctx.fillRect(300-w/2, 74, w, 82);
    ctx.strokeStyle = background;
    ctx.lineWidth = 2;
    ctx.strokeRect(305-w/2, 79, w-10, 72);
    ctx.fillStyle = background;
    ctx.font = 'bold 48px '+fonts.kai[1];
    ctx.fillText(name, 300, 117);
  }
  if (date) {
    const y = seal ? 213 : 125;
    ctx.fillStyle = detail;
    ctx.font = '32px Georgia, serif';
    ctx.fillText(quote.date.replaceAll('-', '  ·  '), 300, y);
    ctx.fillRect(114, y-2, 46, 2);
    ctx.fillRect(440, y-2, 46, 2);
  }
  const start = (date ? 88 : 0) + (seal ? 102 : 0) + 100;
  const source = ['《'+quote.book+'》', credits(quote)].filter(Boolean).join('\n');
  const byline = typeset(ctx, tokens(source), face, false, 460, 175, 34, 1.55);
  const end = 1350 - byline.depth - 110;
  const words = tokens(quote.text.replace(/\r\n?/g, '\n'));
  const body = typeset(ctx, words, face, vertical, 425, end-start, 68, vertical ? 1.68 : 1.55);
  const target = Math.round(body.size * size / 100);
  const block = target === body.size ? body :
    typeset(ctx, words, face, vertical, 425, end-start, target, vertical ? 1.68 : 1.55);
  if (!block.fits || !byline.fits) return 0;
  ctx.fillStyle = ink;
  write(ctx, block, face, (start+end)/2, vertical);
  ctx.fillStyle = detail;
  ctx.fillRect(275, end+55, 50, 2);
  write(ctx, byline, face, 1350 - byline.depth/2, false);
  return block.size;
}

let styles;
function loadStyles() {
  if (!styles) styles = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../css/sign-bookmark.css?v=20270101', import.meta.url);
    link.onload = resolve;
    link.onerror = () => { link.remove(); styles = null; reject(new Error('bookmark styles')); };
    document.head.append(link);
  });
  return styles;
}

export async function openBookmark(quote) {
  await loadStyles();
  if (document.querySelector('dialog.rc-bookmark')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'rc-bookmark';
  dialog.setAttribute('aria-labelledby', 'rc-bookmark-title');
  // Only constant markup goes through innerHTML. Quotes may be private imports.
  dialog.innerHTML = `
    <div class="rb-preview"><canvas width="900" height="2700" role="img"></canvas></div>
    <form class="rb-controls" method="dialog">
      <header><strong id="rc-bookmark-title">日签书签</strong>
        <button type="submit" aria-label="关闭" class="rb-close">×</button>
      </header>
      <fieldset><legend>纸样</legend>
        <div class="rb-papers"></div>
      </fieldset>
      <label class="rb-font">轻绘字体<select name="font"></select></label>
      <small>使用本机字体，未安装时由系统替代。</small>
      <label class="rb-font" hidden>签文内容<select name="language">
        <option value="both">中英双语</option><option value="zh">仅中文</option><option value="en">仅英文</option>
      </select></label>
      <fieldset class="rb-direction"><legend>排版</legend>
        <label><input type="radio" name="direction" value="vertical">竖排</label>
        <label><input type="radio" name="direction" value="horizontal">横排</label>
      </fieldset>
      <label class="rb-size">字号<input type="range" name="size" min="60" max="100" step="5" value="100"><output></output></label>
      <div class="rb-checks">
        <label><input type="checkbox" name="date" checked>日期</label>
        <label><input type="checkbox" name="seal" checked>准则印章</label>
      </div>
      <div class="rb-export">
        <button type="button" data-save>保存 PNG</button>
        <button type="button" data-print>打印书签</button>
      </div>
      <small>5 × 15 厘米 · 打印时选择实际大小（100%）</small>
      <small role="status"></small>
    </form>`;
  const canvas = dialog.querySelector('canvas');
  const form = dialog.querySelector('form');
  const controls = form.elements;
  const status = dialog.querySelector('[role=status]');
  const parts = quote.text.replace(/\r\n?/g, '\n').split(/\n{2,}/);
  if (parts.length === 2 && /[a-z]/i.test(parts[0]) && /[\u3400-\u9fff]/.test(parts[1]))
    controls.language.parentElement.hidden = false;
  const texts = {both:quote.text, en:parts[0], zh:parts[1]};
  for (const [key,[name]] of Object.entries(fonts))
    controls.font.add(new Option(name, key));
  for (const [key,[name]] of Object.entries(papers)) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'paper';
    input.value = key;
    label.append(input, name);
    dialog.querySelector('.rb-papers').append(label);
  }
  // Format choices only. Never persist a quote, its image, or a private draw.
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem('rc-sign-bookmark-v1')) || {}; } catch (_) {}
  controls.font.value = Object.hasOwn(fonts, prefs.font) ? prefs.font : 'song';
  controls.paper.value = Object.hasOwn(papers, prefs.paper) ? prefs.paper : 'hills';
  controls.date.checked = prefs.date !== false;
  controls.seal.checked = prefs.seal !== false;
  controls.direction.value = /[a-z]{2,}/i.test(quote.text) || quote.text.split('\n').length > 5
    ? 'horizontal' : 'vertical';

  function redraw() {
    const prefs = {font:controls.font.value, paper:controls.paper.value,
      date:controls.date.checked, seal:controls.seal.checked};
    const size = Number(controls.size.value);
    const text = texts[controls.language.value];
    canvas.setAttribute('aria-label', [prefs.date && quote.date, text, quote.book, credits(quote)].filter(Boolean).join(' '));
    const actual = draw(canvas, {...quote, text}, {...prefs, vertical:controls.direction.value === 'vertical', size});
    form.querySelector('output').textContent = size === 100 ? '自适应' : size+'%';
    for (const button of form.querySelectorAll('[data-save], [data-print]')) button.disabled = !actual;
    status.textContent = !actual ? '内容放不下，请切换排版或选择单语。' : actual < 26 ? '这条签文较长，印出来的字会偏小。' : '';
    return prefs;
  }
  form.addEventListener('input', () => {
    const prefs = redraw();
    try { localStorage.setItem('rc-sign-bookmark-v1', JSON.stringify(prefs)); } catch (_) {}
  });
  dialog.querySelector('[data-save]').addEventListener('click', () => {
    canvas.toBlob(blob => {
      if (!blob) { status.textContent = '图片生成失败，请重试。'; return; }
      const link = document.createElement('a');
      link.download = '日签书签-'+quote.date+'-'+quote.book.replace(/[\\/:*?"<>|]/g,'').slice(0,45)+'.png';
      link.href = URL.createObjectURL(blob);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }, 'image/png');
  });
  // A same-origin print document isolates the actual-size bitmap from the blog,
  // including long archives and browsers that print a modal on every page.
  dialog.querySelector('[data-print]').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = '打印日签书签';
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    dialog.append(frame);
    const doc = frame.contentDocument;
    doc.title = '日签书签 ' + quote.date;
    const sheet = doc.createElement('canvas');
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    sheet.style.cssText = 'width:50mm;height:150mm;display:block;print-color-adjust:exact';
    sheet.getContext('2d').drawImage(canvas, 0, 0);
    doc.body.append(sheet);
    frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), {once:true});
    frame.contentWindow.print();
  });
  dialog.addEventListener('close', () => {
    canvas.width = 0;
    dialog.remove();
  }, {once:true});
  redraw();
  document.body.append(dialog);
  dialog.showModal();
}
