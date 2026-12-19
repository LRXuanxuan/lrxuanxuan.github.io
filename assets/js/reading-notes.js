/* 阅读摘录 v2：本地优先；论文与个人译文页面可分别手动公开共享到 GitHub，豆知识等其他摘录仅手动同步私有仓库。无第三方依赖、不自动上传。 */
(function () {
  "use strict";
  var path = location.pathname;
  if (!path.endsWith("/")) path += "/";
  function isPaperPage(p) {
    return typeof p === "string" && p.indexOf("/papers/") === 0;
  }
  function isTranslationPage(p) {
    return typeof p === "string" && (p.indexOf("/translations/") === 0 || p.indexOf("/posts/") === 0);
  }
  function workOf(p) {
    if (p.includes("/../") || p.includes("/./")) return null;
    var m = p.match(/^\/translations\/([a-z0-9-]+)\/(?:[a-z0-9-]+\/)?$/);
    if (m) return "/translations/" + m[1] + "/";
    if (p === "/tidbits/" || p === "/papers/tokencom/") return p;
    return /^\/(?:posts|papers\/(?:translations|items|reports))\/[\w.%-]+\/$/i.test(p) ? p : null;
  }
  var book = workOf(path);
  if (!book) return;
  var reader = document.getElementById("stapledon-reader");
  var index = !reader && path === book && path.startsWith("/translations/");
  var tidbits = path === "/tidbits/";
  var host = document.querySelector("#post-content") || document.querySelector("article .content") || document.querySelector("#main-wrapper .content");
  var textRoot = reader || (!index ? host : null);
  if (!host && !reader) return;
  var holder = reader || host;
  var KEY = "lrx-reading-notes-v1", MAX_NOTES = 2500, MAX_QUOTE = 2000, MAX_COMMENT = 4000;
  var MAX_DELETED = 10000, REMOTE_FILE = "reading-notes.json", MAX_REMOTE_BYTES = 1024 * 1024;
  var PUBLIC_REPO = "LRXuanxuan/lrxuanxuan.github.io";
  var PUBLIC_SCOPES = {
    paper: {
      kind: "paper-highlights",
      file: "assets/data/paper-highlights-shared.json",
      docPath: "docs/paper-highlights-github-sync.md",
      isInScope: isPaperPage,
      pageNoun: "论文页面",
      noun: "论文划线",
      title: "☁ 共享论文划线与批注（GitHub 公开）",
      hint: "只同步 /papers/ 页面的划线与批注到博客的公开仓库；个人译文与豆知识的摘录不会上传。共享后任何访问者与 AI 都能读取。默认仅存本机，点击按钮才访问 GitHub。",
      linkLabel: "查看已共享的论文划线",
      message: "chore(papers): sync public paper highlights"
    },
    translation: {
      kind: "translation-highlights",
      file: "assets/data/translation-highlights-shared.json",
      docPath: "docs/translation-highlights-github-sync.md",
      isInScope: isTranslationPage,
      pageNoun: "个人译文页面",
      noun: "个人译文划线",
      title: "☁ 共享个人译文划线与批注（GitHub 公开）",
      hint: "只同步 /translations/ 与 /posts/ 个人译文页面的划线与批注到博客的公开仓库；论文与豆知识的摘录不会上传。共享后任何访问者与 AI 都能读取。默认仅存本机，点击按钮才访问 GitHub。",
      linkLabel: "查看已共享的个人译文划线",
      message: "chore(translations): sync public personal translation highlights"
    }
  };
  Object.keys(PUBLIC_SCOPES).forEach(function (key) {
    var scope = PUBLIC_SCOPES[key];
    scope.api = "https://api.github.com/repos/" + PUBLIC_REPO + "/contents/" + scope.file;
    scope.blob = "https://github.com/" + PUBLIC_REPO + "/blob/main/" + scope.file;
    scope.raw = "https://raw.githubusercontent.com/" + PUBLIC_REPO + "/main/" + scope.file;
    scope.doc = "https://github.com/" + PUBLIC_REPO + "/blob/main/" + scope.docPath;
  });
  var nativeHighlight = !!(window.CSS && CSS.highlights && typeof window.Highlight === "function");
  var notebook, list, summary, empty, pop, active = null;
  // sRGB from drawing-studio/palettes-pantone.js. Keep saved colors independent of swatch order.
  var colors = ["#9ee2e8","#f6df51","#f8cbc8","#91aad3","#db5071","#88b14b"];
  var styles = {wave:"波浪线",line:"横线",fill:"高亮"};
  var prefKey = "lrx-reading-pen-v1", pen = {};
  try { pen = JSON.parse(localStorage.getItem(prefKey)) || {}; } catch (_) {}
  function ink(n) { return colors.includes(n.color) ? n.color : colors[0]; }
  function mode(n) { return Object.keys(styles).includes(n.mark) ? n.mark : "wave"; }
  function markName(n) {
    if (!colors.includes(n.color)) return "rn-saved-waves"; // Original unstyled notes
    return "rn-"+mode(n)+"-"+colors.indexOf(n.color);
  }
  // Generate both renderers from the same closed palette. Never insert imported CSS.
  var sheet = make("style");
  colors.forEach(function(color) {
    Object.keys(styles).forEach(function(mark) {
      var name=markName({mark:mark,color:color});
      var css=mark==="fill" ? "background-color:"+color+"70" :
        "text-decoration:underline "+(mark==="wave"?"wavy":"solid")+" "+color+" 2px;text-underline-offset:.2em";
      sheet.textContent+="."+name+"{"+css+"}::highlight("+name+"){"+css+"}\n";
    });
  });
  document.head.append(sheet);
  function valid(n) {
    return n && typeof n.id === "string" && /^[a-zA-Z0-9_-]{3,90}$/.test(n.id) &&
      typeof n.page === "string" && n.page.length < 180 &&
      !!n.book && n.book === workOf(n.page) && (n.lang === "zh" || n.lang === "en") &&
      typeof n.quote === "string" && n.quote.length > 0 && n.quote.length <= MAX_QUOTE + 100 &&
      typeof n.title === "string" && n.title.length <= 200 &&
      typeof n.comment === "string" && n.comment.length <= MAX_COMMENT &&
      Array.isArray(n.parts) && n.parts.length >= 1 && n.parts.length <= 60 &&
      n.parts.every(function (s) {
        return Number.isInteger(s.block) && s.block >= 0 && s.block < 100000 &&
          Number.isInteger(s.start) && s.start >= 0 && s.start < 200000 &&
          Number.isInteger(s.end) && s.end > s.start && s.end < 200000 &&
          typeof s.text === "string" && s.text.length === s.end - s.start && s.text.length <= MAX_QUOTE;
      });
  }
  function readDeleted(value) {
    var result = Object.create(null);
    if (!value || typeof value !== "object" || Array.isArray(value)) return result;
    var pairs = Object.entries(value);
    if (pairs.length > MAX_DELETED) throw Error("删除记录超出上限");
    pairs.forEach(function (pair) {
      if (/^[a-zA-Z0-9_-]{3,90}$/.test(pair[0]) &&
          Number.isSafeInteger(pair[1]) && pair[1] > 0) result[pair[0]] = pair[1];
    });
    return result;
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {notes:Array.isArray(d.notes) ? d.notes.filter(valid).slice(0,MAX_NOTES) : [],
        deleted:readDeleted(d.deleted)};
    } catch (_) { return {notes:[],deleted:Object.create(null)}; }
  }
  var state = load(), notes = state.notes, deleted = state.deleted;
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({version:2,notes:notes,deleted:deleted}));
      return true;
    } catch (_) {
      alert("无法保存笔记：浏览器可能禁用了本地存储，或存储空间已满。请先导出备份。");
      return false;
    }
  }
  function make(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function btn(txt, fn) {
    var b = make("button","rn-btn",txt);
    b.type = "button"; b.addEventListener("click",fn); return b;
  }
  function contentBlocks(lang,entry) {
    if (!textRoot) return [];
    var scope = reader ? reader.querySelector('[data-story-lang="' + lang + '"]') : textRoot;
    if (tidbits) {
      var item = typeof entry==="string" && document.getElementById(entry);
      scope = item && item.matches(".rc-tidbit-entry") && item.querySelector(".rc-tidbit-body");
    }
    if (!scope) return [];
    return Array.from(scope.querySelectorAll(reader ? "p,h2,h3,h4,li,blockquote" : "p,h2,h3,h4,li,blockquote,td,th")).filter(function (el) {
      return !(el.matches("li,blockquote,td,th") && el.querySelector("p,li")) &&
        !el.closest(".rn-notebook,.rn-float,.pm-detail,nav,aside,.footnotes,.stapledon-chapter-nav");
    });
  }
  function createRange(el,start,end) {
    if (start < 0 || end <= start) return null;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, pos=0, a=null,b=null,x=0,y=0;
    while ((n=w.nextNode())) {
      var next=pos+n.length;
      if (!a && start < next) { a=n; x=start-pos; }
      if (a && end <= next) { b=n; y=end-pos; break; }
      pos=next;
    }
    if (!a || !b) return null;
    var r=document.createRange(); r.setStart(a,x); r.setEnd(b,y); return r;
  }
  function locate(part, elements) {
    var el=elements[part.block], at=-1;
    if (el) {
      var str=el.textContent;
      if (str.slice(part.start,part.end) === part.text) at=part.start;
      else at=str.indexOf(part.text);
    }
    if (at<0) {
      var found=[];
      elements.forEach(function (e,i) {
        var x=e.textContent.indexOf(part.text);
        if (x>=0 && e.textContent.indexOf(part.text,x+1)<0) found.push({el:e,at:x,i:i});
      });
      if (found.length===1) { el=found[0].el; at=found[0].at; }
    }
    return at<0 ? null : createRange(el,at,at+part.text.length);
  }
  function ranges(n,blocks) {
    if (n.page !== path || !textRoot) return [];
    var els=blocks || contentBlocks(n.lang,n.entry);
    return n.parts.map(function (p) { return locate(p,els); }).filter(Boolean);
  }
  function resetMarks() {
    if (!textRoot) return;
    var parents=new Set();
    textRoot.querySelectorAll("span.rn-mark").forEach(function (el) {
      parents.add(el.parentNode);
      el.replaceWith(...el.childNodes);
    });
    parents.forEach(function (el) { el.normalize(); });
  }
  function wrap(r,name) {
    var common=r.commonAncestorContainer, base=common.nodeType===1?common:common.parentNode;
    var w=document.createTreeWalker(base,NodeFilter.SHOW_TEXT), matches=[], n;
    while ((n=w.nextNode())) {
      if (!n.length || !r.intersectsNode(n)) continue;
      var a=n===r.startContainer?r.startOffset:0, b=n===r.endContainer?r.endOffset:n.length;
      if (a<b) matches.push({n:n,a:a,b:b});
    }
    matches.reverse().forEach(function (m) {
      var n=m.n;
      if (m.b<n.length) n.splitText(m.b);
      if (m.a) n=n.splitText(m.a);
      var s=make("span","rn-mark "+name); n.replaceWith(s); s.appendChild(n);
    });
  }
  var painted = new Set();
  function repaint() {
    if (!textRoot) return;
    if (!nativeHighlight) resetMarks();
    var blocks=new Map(), groups=new Map(), fallback=[];
    notes.forEach(function(n) {
      if (n.page!==path) return;
      var key=tidbits?n.entry:n.lang, name=markName(n);
      if (!blocks.has(key)) blocks.set(key,contentBlocks(n.lang,n.entry));
      ranges(n,blocks.get(key)).forEach(function(r){
        if (!nativeHighlight) {fallback.push({range:r,name:name});return;}
        if (!groups.has(name)) groups.set(name,new Highlight());
        groups.get(name).add(r);
      });
    });
    if (nativeHighlight) {
      painted.forEach(function(name){CSS.highlights.delete(name);});
      painted.clear();
      groups.forEach(function(group,name){CSS.highlights.set(name,group);painted.add(name);});
    } else {
      fallback.sort(function(a,b){return b.range.compareBoundaryPoints(Range.START_TO_START,a.range);});
      fallback.forEach(function(m){wrap(m.range,m.name);});
    }
  }
  function selected() {
    if (!textRoot) return null;
    var s=window.getSelection();
    if (!s || s.isCollapsed || s.rangeCount!==1) return null;
    var r=s.getRangeAt(0);
    if (!textRoot.contains(r.commonAncestorContainer)) return null;
    var lang="zh";
    if (reader) {
      var a=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
      var z=r.endContainer.nodeType===1?r.endContainer:r.endContainer.parentElement;
      var left=a && a.closest("[data-story-lang]"),right=z && z.closest("[data-story-lang]");
      if (!left || left!==right || left.hidden) return null;
      lang=left.dataset.storyLang==="en"?"en":"zh";
    }
    var entry;
    if (tidbits) {
      var root=r.commonAncestorContainer;
      var item=(root.nodeType===1?root:root.parentElement).closest(".rc-tidbit-entry");
      if (!item) return null;
      entry=item.id;
    }
    var parts=[],chunks=[],total=0,els=contentBlocks(lang,entry);
    els.forEach(function(el,i){
      if (!r.intersectsNode(el)) return;
      try {
        var whole=document.createRange(); whole.selectNodeContents(el);
        var part=r.cloneRange();
        if (part.compareBoundaryPoints(Range.START_TO_START,whole)<0)
          part.setStart(whole.startContainer,whole.startOffset);
        if (part.compareBoundaryPoints(Range.END_TO_END,whole)>0)
          part.setEnd(whole.endContainer,whole.endOffset);
        if (part.collapsed) return;
        var prior=document.createRange(); prior.selectNodeContents(el);
        prior.setEnd(part.startContainer,part.startOffset);
        var start=prior.toString().length, txt=part.toString();
        if (!txt.trim()) return;
        total+=txt.length;
        parts.push({block:i,start:start,end:start+txt.length,text:txt});
        chunks.push(txt);
      } catch (_) {}
    });
    if (!parts.length || parts.length>60 || total>MAX_QUOTE || !total) return null;
    return {lang:lang,entry:entry,parts:parts,quote:chunks.join("\n")};
  }
  function hidePop(){if(pop)pop.classList.remove("rn-show");active=null;}
  // Only keep inverse operations in this document. Never back up the undo stack.
  var historySteps=[], undoButton, notice, noticeText, quickUndo, noticeTimer;
  function updateUndo(message) {
    if (!undoButton) return;
    var last=historySteps[historySteps.length-1];
    undoButton.disabled=!last;
    undoButton.textContent=last?"↶ 撤销"+last.label:"↶ 撤销";
    quickUndo.hidden=!last;
    clearTimeout(noticeTimer);
    notice.hidden=!message;
    if (!message) return;
    noticeText.textContent=message;
    noticeTimer=setTimeout(function(){notice.hidden=true;},8000);
  }
  function clearHistory() {
    historySteps.length=0;
    hidePop();
    updateUndo();
  }
  // Undo is a fresh edit or deletion for the existing timestamp-based private sync.
  function changeNote(before,after,label) {
    var id=(before||after).id, at=before?notes.indexOf(before):notes.length;
    if (at<0) return false;
    if (!before && notes.length>=MAX_NOTES) {alert("摘录已满，请先整理后再试。");return false;}
    var tomb=deleted[id], stamp=Math.max(Date.now(),tomb?tomb+1:0,before?noteTime(before)+1:0);
    if (after) {
      after.updated=stamp;
      notes[at]=after;
      delete deleted[id];
    } else {
      notes.splice(at,1);
      deleted[id]=stamp;
    }
    if (!save()) {
      if (!before) notes.pop();
      else if (after) notes[at]=before;
      else notes.splice(at,0,before);
      if (tomb) deleted[id]=tomb;else delete deleted[id];
      return false;
    }
    if (label) {
      historySteps.push({id:id,before:before,label:label});
      if (historySteps.length>50) historySteps.shift();
    }
    hidePop();
    repaint();showList();
    return true;
  }
  function undo() {
    var step=historySteps[historySteps.length-1];
    if (!step) return;
    var current=notes.find(function(n){return n.id===step.id;});
    var prior=step.before?Object.assign({},step.before):null;
    if (!current && !prior) return;
    if (!changeNote(current,prior)) return;
    historySteps.pop();
    updateUndo("已撤销"+step.label);
  }
  function removeNote(n) {
    if (!confirm(n.comment?"删除这条标注和附带的笔记？":"删除这条标注？")) return;
    if (changeNote(n,null,"删除")) {
      window.getSelection()?.removeAllRanges();
      updateUndo("已删除标注");
    }
  }
  function applyMark(s,choice,withComment) {
    hidePop();
    if (!s) return;
    var prior=s.id ? notes.find(function(n){return n.id===s.id;}) : null;
    if (s.id && !prior) return;
    if (!prior && notes.length>=MAX_NOTES) {alert("笔记条数已达到上限，请导出备份并整理。");return;}
    var comment=prior?prior.comment:"";
    if (withComment) {
      var input=prompt("写下你的笔记（取消则不保存）",comment);
      if (input===null) return;
      comment=input.slice(0,MAX_COMMENT);
    }
    var title=(document.querySelector("h1")||{}).textContent||document.title||"网页";
    if (tidbits && !prior && s.entry) {
      var item=document.getElementById(s.entry);
      if (item) title=item.querySelector(".rc-tidbit-summary-title").textContent;
    }
    var n=prior ? Object.assign({},prior) : {
      id:"rn-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9),
      book:book,page:path,title:title.trim().slice(0,200),lang:s.lang,entry:s.entry,
      quote:s.quote,parts:s.parts,created:Date.now()
    };
    n.color=ink(choice);n.mark=mode(choice);n.comment=comment;
    if (prior && prior.color===n.color && prior.mark===n.mark && prior.comment===comment) {
      window.getSelection()?.removeAllRanges();
      return;
    }
    var label=!prior?"新增标注":comment!==prior.comment?"笔记修改":"样式修改";
    if (!changeNote(prior,n,label)) return;
    updateUndo(!prior?"已标注":comment!==prior.comment?"已更新笔记":"已更新样式");
    pen={color:n.color,mark:n.mark};
    try {localStorage.setItem(prefKey,JSON.stringify(pen));}catch(_){}
    try {window.getSelection().removeAllRanges();}catch(_){}
  }
  function pickerFor(s,withNote) {
    var panel=make("div","rn-picker"), row=make("div","rn-colors"), actions=make("div","rn-modes");
    var choice={color:ink(s.id?s:pen),mark:mode(s.id?s:pen)};
    function refresh(){
      panel.style.setProperty("--rn-ink",choice.color);
      Array.from(row.children).forEach(function(b,i){b.setAttribute("aria-pressed",String(colors[i]===choice.color));});
    }
    colors.forEach(function(color,i){
      var b=btn("",function(){choice.color=color;refresh();});
      b.className="rn-swatch";b.style.setProperty("--rn-swatch",color);
      b.setAttribute("aria-label","颜色 "+(i+1)+" "+color);
      row.append(b);
    });
    Object.keys(styles).forEach(function(mark){
      var b=btn(styles[mark],function(){choice.mark=mark;applyMark(s,choice,false);});
      b.dataset.mark=mark;
      actions.append(b);
    });
    if(withNote) actions.append(btn(s.id?"改笔记":"写笔记",function(){applyMark(s,choice,true);}));
    panel.append(row,actions);
    if (withNote && s.id) {
      var remove=btn(s.comment?"删除标注和笔记":"移除标注",function(){removeNote(s);});
      remove.className+=" rn-remove";panel.append(remove);
    }
    refresh();
    return panel;
  }
  function popup() {
    pop=make("div","rn-float");
    pop.setAttribute("role","group");pop.setAttribute("aria-label","选色后点击样式即可保存");
    var picker=make("div");
    pop.append(picker);
    // 读者主动触发：将短摘录复制成提问，不调用在线 API，也不上传 EPUB。
    if (book === "/translations/a-boy-and-his-dog/") {
      pop.append(btn("💬 问 GPT",function(){
        var chosen=active;
        hidePop();
        if(!chosen)return;
        var question="我正在阅读 Harlan Ellison 的 A Boy and His Dog。请用中文解释以下英文原文的生词、俚语、句法和语气；必要时提供忠实的逐句译意，不要提前剧透。\n\n"+chosen.quote;
        var tab=window.open("https://chatgpt.com/","_blank","noopener,noreferrer");
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(question).then(function(){
            alert("提问已复制；请在打开的 ChatGPT 页面粘贴发送。");
          }).catch(function(){prompt("复制这段提问，再粘贴到 ChatGPT：",question);});
        } else prompt("复制这段提问，再粘贴到 ChatGPT：",question);
        if(!tab) { /* 浏览器可能阻止弹窗；复制文本仍可用。 */ }
      }));
    }
    document.body.appendChild(pop);
    pop.addEventListener("mousedown",function(e){e.preventDefault();});
    function show() {
      if (document.activeElement && pop.contains(document.activeElement)) return;
      var s=selected();
      if (!s) {hidePop();return;}
      active=notes.find(function(n){
        return n.page===path && n.lang===s.lang && n.entry===s.entry &&
          JSON.stringify(n.parts)===JSON.stringify(s.parts);
      }) || s;
      var next=pickerFor(active,true);
      picker.replaceWith(next);picker=next;
      var r=window.getSelection().getRangeAt(0), box=r.getBoundingClientRect();
      pop.style.left="0";pop.style.top="0";
      pop.classList.add("rn-show");
      var w=pop.offsetWidth,h=pop.offsetHeight;
      var x=Math.max(8,Math.min(innerWidth-w-8,box.left+(box.width-w)/2));
      var y=box.top-h-8;
      if(y<8)y=Math.min(innerHeight-h-8,box.bottom+8);
      pop.style.left=Math.round(x)+"px";pop.style.top=Math.max(8,Math.round(y))+"px";
    }
    window.addEventListener("resize",hidePop);
    document.addEventListener("mouseup",function(e){if(!pop.contains(e.target)) show();});
    document.addEventListener("keyup",function(e){if(e.key==="Shift"||e.key.startsWith("Arrow"))show();});
    document.addEventListener("touchend",function(e){if(!pop.contains(e.target))setTimeout(show,120);},{passive:true});
    document.addEventListener("scroll",hidePop,true);
  }
  function titleOf(n){
    if(n.page===book && book.startsWith("/translations/") && !reader)return "全书目录";
    return n.title.replace(/^\s*/,"").replace(/\s*[-|]\s*.*$/,"").slice(0,90);
  }
  function jump(n) {
    if(n.page!==path) {location.href=n.page+"?rn="+encodeURIComponent(n.id);return;}
    if(reader){
      var b=document.querySelector('[data-stapledon-lang="'+n.lang+'"]');
      if(b && b.getAttribute("aria-pressed")!=="true")b.click();
    }
    if(tidbits && n.entry && document.getElementById(n.entry) &&
        location.hash!=="#"+encodeURIComponent(n.entry)){
      location.hash=encodeURIComponent(n.entry);
      window.addEventListener("hashchange",function(){requestAnimationFrame(function(){jump(n);});},{once:true});
      return;
    }
    var rs=ranges(n);
    if(!rs.length) {alert("原文可能已有调整，暂时无法自动定位；摘录文字仍保留在笔记里。");return;}
    var t=rs[0].startContainer,el=t.nodeType===1?t:t.parentElement;
    if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
  }
  function showList() {
    if(!list)return;
    var subset=notes.filter(function(n){return n.book===book && (index||n.page===path);})
      .sort(function(a,b){return (b.created||0)-(a.created||0);});
    summary.textContent="〰 "+(index?"本书摘录":"本页摘录")+"（"+subset.length+"）";
    list.replaceChildren();
    if(!subset.length){list.append(make("p","rn-empty",index?"还没有摘录。进入任一章节，选择喜欢的句子就能收藏在这里。":"还没有摘录。用鼠标或触屏选中文字，即可划线、高亮或写笔记。"));return;}
    subset.forEach(function(n){
      var li=make("li","rn-entry");
      var quote=make("button","rn-jump");quote.append(make("span",markName(n),n.quote));quote.type="button";quote.title="定位到原文";
      quote.addEventListener("click",function(){jump(n);});li.append(quote);
      var date=Number.isFinite(n.created)?new Date(n.created).toLocaleDateString("zh-CN"):"";
      li.append(make("div","rn-meta",titleOf(n)+" · "+(n.lang==="en"?"English":"中文")+(date?" · "+date:"")));
      if(n.comment)li.append(make("div","rn-comment",n.comment));
      var actions=make("div","rn-inline");
      actions.append(btn(n.comment?"修改笔记":"添加笔记",function(){
        var next=prompt("笔记：",n.comment);
        if(next===null || next.slice(0,MAX_COMMENT)===n.comment)return;
        var revised=Object.assign({},n,{comment:next.slice(0,MAX_COMMENT)});
        if(changeNote(n,revised,"笔记修改"))updateUndo("已更新笔记");
      }));
      var edit=btn("改样式",function(){
        var panel=li.querySelector(".rn-picker");
        if(panel)panel.remove();else li.append(pickerFor(n,false));
        edit.setAttribute("aria-expanded",String(!panel));
      });
      edit.setAttribute("aria-expanded","false");actions.append(edit);
      actions.append(btn("复制",function(){
        var value=n.quote+(n.comment?"\n\n"+n.comment:"");
        if(navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(value).catch(function(){prompt("复制以下内容：",value);});
        else prompt("复制以下内容：",value);
      }));
      actions.append(btn("删除",function(){removeNote(n);}));
      li.append(actions);list.append(li);
    });
  }
  function exportNotes() {
    var json=JSON.stringify({version:2,exportedAt:new Date().toISOString(),notes:notes,deleted:deleted},null,2);
    var url=URL.createObjectURL(new Blob([json],{type:"application/json;charset=utf-8"}));
    var a=make("a");a.href=url;a.download="reading-notes-"+new Date().toISOString().slice(0,10)+".json";
    document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);
  }
  function importNotes(file) {
    if(!file||file.size>3*1024*1024){alert("请选择不大于 3 MB 的笔记 JSON 备份。");return;}
    file.text().then(function(text){
      var obj=JSON.parse(text);
      if(!obj||(obj.version!==1&&obj.version!==2)||!Array.isArray(obj.notes))throw Error("格式不正确");
      var received=obj.notes.filter(valid), ids=new Set(notes.map(function(n){return n.id;}));
      var added=received.filter(function(n){return !ids.has(n.id);}).slice(0,MAX_NOTES-notes.length);
      var before=notes.slice(), oldDeleted=Object.assign(Object.create(null),deleted);
      added.forEach(function(n){if(deleted[n.id]){n.updated=Date.now();delete deleted[n.id];}});
      notes=notes.concat(added);
      if(!save()){notes=before;deleted=oldDeleted;return;}
      if(added.length)clearHistory();
      repaint();showList();alert("导入完成：新增 "+added.length+" 条（重复笔记已跳过）。");
    }).catch(function(){alert("读取失败：请使用本站导出的 JSON 备份。");});
  }

  // 只接受用户明确指定的私有仓库。令牌仅在 input 中，绝不写入本地存储/仓库。
  function noteTime(n) {
    return Number.isSafeInteger(n.updated) && n.updated > 0 ? n.updated :
      (Number.isSafeInteger(n.created) && n.created > 0 ? n.created : 0);
  }
  function normalizeRemote(doc) {
    if (!doc || (doc.version !== 1 && doc.version !== 2) || !Array.isArray(doc.notes) ||
        doc.notes.length > MAX_NOTES || !doc.notes.every(valid))
      throw Error("私库备份格式无效或摘录数量超限，请先手动备份并检查。");
    return {notes:doc.notes,deleted:readDeleted(doc.deleted)};
  }
  function mergeStores(a,b) {
    var entries=new Map(), removed=Object.create(null);
    a.notes.forEach(function(n){entries.set(n.id,n);});
    b.notes.forEach(function(n){
      var old=entries.get(n.id);
      if(!old || noteTime(n)>noteTime(old))entries.set(n.id,n);
    });
    [a.deleted,b.deleted].forEach(function(obj){
      Object.entries(obj).forEach(function(pair){
        if(!removed[pair[0]] || pair[1]>removed[pair[0]])removed[pair[0]]=pair[1];
      });
    });
    if(Object.keys(removed).length>MAX_DELETED)throw Error("删除记录超出上限，请先导出备份。");
    var merged=Array.from(entries.values()).filter(function(n){
      return !removed[n.id] || noteTime(n)>removed[n.id];
    });
    if(merged.length>MAX_NOTES)throw Error("合并后摘录超出 "+MAX_NOTES+" 条上限，请先导出整理。");
    return {notes:merged,deleted:removed};
  }
  function applyStore(result) {
    var previousNotes=notes, previousDeleted=deleted;
    notes=result.notes;deleted=result.deleted;
    if(!save()){notes=previousNotes;deleted=previousDeleted;return false;}
    clearHistory();repaint();showList();return true;
  }
  function utf8ToBase64(value) {
    var bytes=new TextEncoder().encode(value), str="";
    for(var i=0;i<bytes.length;i+=8192)
      str+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
    return btoa(str);
  }
  function base64ToUtf8(value) {
    var bin=atob(value.replace(/\s/g,"")), bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  }
  function syncPanel() {
    var pane=make("details","rn-sync");
    pane.append(make("summary",null,"☁ 私库同步（手动）"));
    pane.append(make("p","rn-hint","将全部作品摘录保存到你自己的 GitHub 私有仓库。默认仅存本机；点击按钮才访问 GitHub。"));
    var fields=make("div","rn-sync-fields");
    var repoLabel=make("label",null,"私有仓库（用户名/仓库名）");
    var repoInput=make("input","rn-sync-input");
    repoInput.type="text";repoInput.value="LRXuanxuan/reading-notes-private";
    repoInput.autocomplete="off";repoInput.spellcheck=false;
    repoLabel.append(repoInput);fields.append(repoLabel);
    var tokenLabel=make("label",null,"GitHub fine-grained token（仅本页临时使用）");
    var tokenInput=make("input","rn-sync-input");
    tokenInput.type="password";tokenInput.placeholder="粘贴只授权该私库 Contents 读写的令牌";
    tokenInput.autocomplete="off";tokenInput.spellcheck=false;
    tokenLabel.append(tokenInput);fields.append(tokenLabel);pane.append(fields);
    var help=make("p","rn-hint");
    help.append("首次使用：先在 GitHub ");
    var newRepo=make("a",null,"创建私有仓库");
    newRepo.href="https://github.com/new";newRepo.target="_blank";newRepo.rel="noopener noreferrer";help.append(newRepo);
    help.append("（勾选 Private 和 Add README），再");
    var newToken=make("a",null,"创建细粒度令牌");
    newToken.href="https://github.com/settings/personal-access-tokens/new";
    newToken.target="_blank";newToken.rel="noopener noreferrer";help.append(newToken);
    help.append("（仅该仓库、Contents: Read and write）。不要将令牌发送给他人或填写到公开文件。");
    pane.append(help);
    var status=make("p","rn-sync-status","尚未同步。令牌不会被网站保存，关闭/刷新页面后需重新输入。");
    status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    function showStatus(message){status.textContent=message;}
    var actions=make("div","rn-actions"), push=btn("↑ 合并并同步到私库",function(){run("push");});
    var pull=btn("↓ 从私库合并到本机",function(){run("pull");});
    actions.append(push,pull);pane.append(actions);pane.append(status);
    async function run(mode) {
      var full=repoInput.value.trim(), token=tokenInput.value.trim();
      if(!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(full)) {
        showStatus("请填写有效的 GitHub 用户名/仓库名。");return;
      }
      if(!token){showStatus("请先输入私库的细粒度访问令牌。");return;}
      var endpoint="https://api.github.com/repos/"+full;
      var headers={"Accept":"application/vnd.github+json",
        "Authorization":"Bearer "+token};
      async function api(url,options) {
        var response=await fetch(url,Object.assign({headers:headers,cache:"no-store"},options||{}));
        if(!response.ok){
          var message=response.status===401?"令牌无效或已失效":
            response.status===403?"访问被拒绝：请检查私库权限、令牌有效期或 API 限额":
            response.status===409?"私库已被其他设备更新，请重新点击同步":
            response.status===404?"仓库或文件不可访问：确认私库存在且令牌已授权":
            "GitHub API 返回 HTTP "+response.status;
          var err=Error(message);err.status=response.status;throw err;
        }
        return response.json();
      }
      push.disabled=true;pull.disabled=true;
      showStatus("正在核对私库权限并"+(mode==="push"?"合并同步":"读取摘录")+"……");
      try {
        var info=await api(endpoint);
        if(info.private!==true)throw Error("安全限制：目标仓库不是 Private，已阻止上传或读取。");
        var fileUrl=endpoint+"/contents/"+REMOTE_FILE;
        var file=null;
        try {file=await api(fileUrl);}catch(error){if(error.status!==404)throw error;}
        if(mode==="pull"&&!file)throw Error("私库尚无摘录文件，可先点击「合并并同步到私库」。");
        if(file && (file.size>MAX_REMOTE_BYTES || typeof file.content!=="string"))
          throw Error("远端摘录文件过大或不是普通文件，已停止同步。");
        var remote=file?normalizeRemote(JSON.parse(base64ToUtf8(file.content))):
          {notes:[],deleted:Object.create(null)};
        // 发送之前重新读取本地状态，避免把本页的其他操作遗漏。
        var merged=mergeStores(mergeStores({notes:notes,deleted:deleted},load()),remote);
        if(mode==="push"){
          var content=JSON.stringify({version:2,notes:merged.notes,deleted:merged.deleted},null,2);
          if(new TextEncoder().encode(content).length>MAX_REMOTE_BYTES)
            throw Error("合并后的文件超过 1 MB，请先导出整理。");
          var body={message:"Backup private reading notes",content:utf8ToBase64(content)};
          if(file)body.sha=file.sha;
          await api(fileUrl,{method:"PUT",headers:Object.assign({},headers,{"Content-Type":"application/json"}),
            body:JSON.stringify(body)});
        }
        // 若同步过程中用户又新建/编辑了摘录，不要覆盖这些改动。
        var current=mergeStores(mergeStores({notes:notes,deleted:deleted},load()),merged);
        if(!applyStore(current))throw Error("GitHub 操作完成，但本地保存失败：请先导出备份。");
        showStatus(mode==="push"?
          "私库同步完成，共 "+merged.notes.length+" 条摘录。若同步时又修改了笔记，请再次同步。":
          "已从私库合并到本机，目前共 "+current.notes.length+" 条摘录；不会删除本机独有内容。");
      } catch(error) {
        showStatus("同步失败："+(error&&error.message?error.message:"请检查网络与授权后重试"));
      } finally {push.disabled=false;pull.disabled=false;}
    }
    return pane;
  }

  // 公开共享：论文页面与个人译文页面各用一份独立文件；只收集本范围笔记。
  // 论文、个人译文、豆知识等不同范围互不混写；未授权页面永不进入公开文件。
  function normalizePublic(doc, config) {
    if (!doc || doc.version !== 1 || doc.kind !== config.kind ||
        !Array.isArray(doc.notes) || doc.notes.length > MAX_NOTES ||
        !doc.notes.every(function (n) { return valid(n) && config.isInScope(n.page); }))
      throw Error("公开" + config.noun + "文件格式无效或数量超限，请先检查 GitHub 文件。");
    return {notes:doc.notes, deleted:readDeleted(doc.deleted)};
  }
  function scopedPublicStore(current, remoteIds, config) {
    var ids = new Set(remoteIds || []);
    var scopedNotes = current.notes.filter(function (n) { return config.isInScope(n.page); });
    scopedNotes.forEach(function (n) { ids.add(n.id); });
    var scopedDeleted = Object.create(null);
    Object.keys(current.deleted).forEach(function (id) {
      if (ids.has(id)) scopedDeleted[id] = current.deleted[id];
    });
    return {notes:scopedNotes, deleted:scopedDeleted};
  }
  function mergePublicWithLocal(remote, config) {
    var current = load();
    var remoteIds = remote.notes.map(function (n) { return n.id; })
      .concat(Object.keys(remote.deleted));
    return {current:current, merged:mergeStores(scopedPublicStore(current, remoteIds, config), remote)};
  }
  function applyPublicResult(merged, config) {
    var current = load();
    var remoteIds = merged.notes.map(function (n) { return n.id; })
      .concat(Object.keys(merged.deleted));
    var next = mergeStores(scopedPublicStore(current, remoteIds, config), merged);
    var otherNotes = current.notes.filter(function (n) { return !config.isInScope(n.page); });
    var scopedIds = new Set(current.notes.filter(function (n) { return config.isInScope(n.page); })
      .map(function (n) { return n.id; }));
    var nextDeleted = Object.create(null);
    Object.keys(current.deleted).forEach(function (id) { nextDeleted[id] = current.deleted[id]; });
    Object.keys(next.deleted).forEach(function (id) {
      // A public tombstone may only be adopted locally when it names a note in this
      // same scope known on this device; it must never delete notes from another scope.
      if (!scopedIds.has(id)) return;
      if (!nextDeleted[id] || next.deleted[id] > nextDeleted[id]) nextDeleted[id] = next.deleted[id];
    });
    if (Object.keys(nextDeleted).length > MAX_DELETED) throw Error("删除记录超出上限，请先导出备份。");
    var active = otherNotes.concat(next.notes).filter(function (n) {
      if (!config.isInScope(n.page)) return true;
      return !nextDeleted[n.id] || noteTime(n) > nextDeleted[n.id];
    });
    return applyStore({notes:active, deleted:nextDeleted});
  }
  function publicPayload(merged, config) {
    var notes = merged.notes.filter(function (n) { return config.isInScope(n.page); });
    var present = new Set(notes.map(function (n) { return n.id; }));
    var deleted = Object.create(null);
    Object.keys(merged.deleted).forEach(function (id) {
      if (!present.has(id)) deleted[id] = merged.deleted[id];
    });
    return {version:1, kind:config.kind, updatedAt:new Date().toISOString(), notes:notes, deleted:deleted};
  }
  function publicSyncPanel(config) {
    var pane = make("details","rn-sync rn-sync-public");
    pane.append(make("summary",null,config.title));
    pane.append(make("p","rn-hint",config.hint));
    var fields = make("div","rn-sync-fields");
    var tokenLabel = make("label",null,"临时 GitHub 令牌（仅上传时需要）");
    var tokenInput = make("input","rn-sync-input");
    tokenInput.type = "password";
    tokenInput.placeholder = "Fine-grained token（仅本博客仓库 Contents 读写）";
    tokenInput.autocomplete = "off"; tokenInput.spellcheck = false;
    tokenLabel.append(tokenInput); fields.append(tokenLabel); pane.append(fields);
    var help = make("p","rn-hint");
    help.append("首次使用：在 GitHub ");
    var newToken = make("a",null,"创建细粒度令牌");
    newToken.href = "https://github.com/settings/personal-access-tokens/new";
    newToken.target = "_blank"; newToken.rel = "noopener noreferrer"; help.append(newToken);
    help.append("（Repository access 仅选 " + PUBLIC_REPO + "；Contents = Read and write；不要授权其他仓库）。拉取不需要令牌；令牌只在本次上传临时使用，不会保存在网站里。");
    pane.append(help);
    var links = make("p","rn-hint");
    var blob = make("a",null,config.linkLabel);
    blob.href = config.blob; blob.target = "_blank"; blob.rel = "noopener noreferrer";
    var raw = make("a",null,"raw JSON（AI 可直接读取）");
    raw.href = config.raw; raw.target = "_blank"; raw.rel = "noopener noreferrer";
    var doc = make("a",null,"公开共享说明");
    doc.href = config.doc; doc.target = "_blank"; doc.rel = "noopener noreferrer";
    links.append(blob," · ",raw," · ",doc); pane.append(links);
    var status = make("p","rn-sync-status","尚未共享。拉取不需要令牌；上传前会再次确认公开可见。");
    status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
    function showStatus(message){ status.textContent = message; }
    var actions = make("div","rn-actions");
    var push = btn("↑ 公开共享到 GitHub", function(){ run("push"); });
    var pull = btn("↓ 从 GitHub 合并到本机", function(){ run("pull"); });
    actions.append(push,pull); pane.append(actions); pane.append(status);

    async function api(url, options, token) {
      var headers = {"Accept":"application/vnd.github+json"};
      if (token) headers.Authorization = "Bearer " + token;
      var opts = Object.assign({headers:headers, cache:"no-store"}, options || {});
      if (options && options.headers) opts.headers = Object.assign({}, headers, options.headers);
      var response = await fetch(url, opts);
      if (!response.ok) {
        var message = response.status === 401 ? "令牌无效或已失效" :
          response.status === 403 ? (token ? "访问被拒绝：请检查令牌是否只授权本博客仓库 Contents 读写，或稍后重试" : "GitHub API 访问受限（可能是未登录限额），请稍后重试") :
          response.status === 409 || response.status === 422 ? "公开文件刚好被其他更新修改，请重新点击共享" :
          response.status === 404 ? "找不到公开文件或仓库不可访问" :
          "GitHub API 返回 HTTP " + response.status;
        var err = Error(message); err.status = response.status; throw err;
      }
      return response.json();
    }
    async function readRemote(token) {
      try {
        var item = await api(config.api + "?ref=main", null, token);
        if (!item || item.size > MAX_REMOTE_BYTES || !item.sha ||
            item.encoding !== "base64" || typeof item.content !== "string" || !item.content)
          throw Error("公开" + config.noun + "文件过大或格式不正确，已停止同步。");
        return {sha:item.sha, data:normalizePublic(JSON.parse(base64ToUtf8(item.content)), config)};
      } catch (error) {
        if (error.status === 404) return null;
        throw error;
      }
    }
    async function run(mode) {
      var token = tokenInput.value.trim();
      if (mode === "push" && !token) {
        showStatus("请先填写仅授权本博客仓库 Contents 读写的 GitHub fine-grained token。");
        return;
      }
      push.disabled = true; pull.disabled = true;
      showStatus(mode === "push" ? "正在读取公开文件并核对" + config.noun + "…" : "正在读取公开的" + config.noun + "…");
      try {
        var remoteFile = await readRemote(mode === "push" ? token : "");
        if (mode === "pull" && !remoteFile) {
          showStatus("GitHub 上还没有公开的" + config.noun + "文件；可先在" + config.pageNoun + "点击「公开共享到 GitHub」。");
          return;
        }
        var remote = remoteFile ? remoteFile.data : {notes:[], deleted:Object.create(null)};
        var merged = mergePublicWithLocal(remote, config).merged;
        if (mode === "pull") {
          if (!applyPublicResult(merged, config)) throw Error("读取成功，但本机保存失败：请先导出备份。");
          showStatus("读取完成：公开文件共 " + merged.notes.length + " 条" + config.noun + "，已按更新时间合并到本机；其他范围的摘录不受影响。");
          return;
        }
        var doc = publicPayload(merged, config);
        var noteCount = doc.notes.length, tombCount = Object.keys(doc.deleted).length;
        if (!noteCount && !tombCount) {
          showStatus("当前没有可公开共享的" + config.noun + "或批注；未写入 GitHub。");
          return;
        }
        if (!confirm("将把 " + noteCount + " 条" + config.noun + "与批注公开写入 GitHub 博客仓库（任何访问者与 AI 都能读取）。" +
            (tombCount ? "同时记录 " + tombCount + " 条删除。" : "") + "确定继续？")) {
          showStatus("已取消公开共享，本机内容未改动。");
          return;
        }
        var content = JSON.stringify(doc, null, 2) + "\n";
        if (new TextEncoder().encode(content).length > MAX_REMOTE_BYTES)
          throw Error("合并后的公开文件超过 1 MB，请先导出整理。");
        var body = {message:config.message, content:utf8ToBase64(content), branch:"main"};
        if (remoteFile) body.sha = remoteFile.sha;
        await api(config.api, {method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)}, token);
        if (!applyPublicResult(merged, config)) throw Error("GitHub 写入完成，但本机保存失败：请先导出备份。");
        showStatus("公开共享完成：已写入 " + noteCount + " 条" + config.noun + "。GitHub 文件已更新；Pages 部署完成后网页链接才会刷新，raw 链接可立即读取。");
      } catch (error) {
        showStatus((mode === "push" ? "公开共享失败：" : "读取失败：") +
          (error && error.message ? error.message : "请检查网络与授权后重试"));
      } finally {
        if (mode === "push") tokenInput.value = "";
        push.disabled = false; pull.disabled = false;
      }
    }
    return pane;
  }
  function buildUI() {
    notebook=make("details","rn-notebook");
    notebook.id="reading-notes";
    summary=make("summary");notebook.append(summary);
    var publicConfig = isPaperPage(path) ? PUBLIC_SCOPES.paper :
      (isTranslationPage(path) ? PUBLIC_SCOPES.translation : null);
    notebook.append(make("p","rn-hint",index?
      "本书各章节的摘录汇总于此。点击摘录可回到原文；默认保存在当前浏览器；" +
        (publicConfig ? "个人译文页面可公开共享到 GitHub 供 AI 读取，也可手动同步至私人仓库。" : "可手动同步至私人仓库。") :
      (publicConfig?
        "选中正文，先选颜色，再点波浪线、横线或高亮。点击摘录可回到原句。默认仅存本机；" + publicConfig.pageNoun + "可公开共享到 GitHub 供 AI 读取，也可手动同步到私库。":
        "选中正文，先选颜色，再点波浪线、横线或高亮。点击摘录可回到原句。默认仅存本机，可手动同步到私库。")));
    var actions=make("div","rn-actions");
    undoButton=btn("↶ 撤销",undo);
    undoButton.title="撤销本页最近一次标注操作（Ctrl / ⌘ + Z）";
    undoButton.setAttribute("aria-keyshortcuts","Control+z Meta+z");
    actions.append(undoButton);
    notice=make("div","rn-notice");
    noticeText=make("span");
    noticeText.setAttribute("role","status");
    quickUndo=btn("↶ 撤销",undo);
    notice.append(noticeText,quickUndo);
    document.body.appendChild(notice);
    updateUndo();
    actions.append(btn("↓ 导出 JSON 备份",exportNotes));
    var picker=make("input");picker.type="file";picker.accept=".json,application/json";picker.hidden=true;
    picker.addEventListener("change",function(){if(picker.files&&picker.files[0])importNotes(picker.files[0]);picker.value="";});
    actions.append(btn("↑ 导入 JSON 备份",function(){picker.click();}));
    actions.append(picker);notebook.append(actions);
    if(publicConfig)notebook.append(publicSyncPanel(publicConfig));
    notebook.append(syncPanel());
    list=make("ul","rn-list");notebook.append(list);
    if(index && host){
      var heading=Array.from(host.querySelectorAll("h2")).find(function(e){return /目录|篇目/.test(e.textContent);}) || host.querySelector("h2");
      if(heading) host.insertBefore(notebook,heading);
      else host.appendChild(notebook);
    } else {
      holder.insertAdjacentElement("afterend",notebook);
      var nav=document.querySelector(".stapledon-chapter-nav");
      if(nav){
        var quick=make("a","rn-quick","〰 查看摘录");
        quick.href="#reading-notes";
        quick.addEventListener("click",function(){notebook.open=true;});
        nav.append(quick);
      }
    }
    showList();
  }
  buildUI();
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"){hidePop();notice.hidden=true;return;}
    if(!historySteps.length || e.defaultPrevented || e.isComposing || e.shiftKey || e.altKey ||
       !(e.ctrlKey || e.metaKey) || e.key.toLowerCase()!=="z")return;
    if(e.target.isContentEditable || e.target.closest?.("input,textarea,select,[role=textbox]"))return;
    e.preventDefault();
    if(!e.repeat)undo();
  });
  window.addEventListener("storage",function(event){
    if(event.key!==KEY && event.key!==null)return;
    hidePop();
    var changed=load();
    // Drop stale inverses only for notes another tab changed.
    if(historySteps.length){
      var oldTimes=new Map(notes.map(function(n){return [n.id,noteTime(n)];}));
      var newTimes=new Map(changed.notes.map(function(n){return [n.id,noteTime(n)];}));
      historySteps=historySteps.filter(function(step){
        return oldTimes.get(step.id)===newTimes.get(step.id) && deleted[step.id]===changed.deleted[step.id];
      });
      updateUndo();
    }
    notes=changed.notes;deleted=changed.deleted;
    repaint();showList();
  });
  if(textRoot) {repaint();popup();}
  // 本机导入 EPUB 后 DOM 才出现；此时恢复旧划线，并更新摘录定位。
  window.addEventListener("reading-notes-content-ready",function(){repaint();showList();});
  var rn=new URLSearchParams(location.search).get("rn");
  if(rn) {
    var target=notes.find(function(n){return n.id===rn && n.page===path;});
    if(target)window.addEventListener("load",function(){setTimeout(function(){jump(target);},90);},{once:true});
  }
})();
