"use strict";

const { entries, sources } = window.STORY_CATALOG;
const categories = {
  all: "全部",
  places: "地点",
  people: "NPC 角色",
  paths: "职业 / 路线",
  chapters: "章节",
  encounters: "随机事件",
  endings: "结局",
};
const futureGames = {
  west: { zh: "憎恶之西", en: "West of Loathing", types: "地点、NPC 角色、职业 / 路线、章节、随机事件、结局" },
  cultist: { zh: "密教模拟器", en: "Cultist Simulator", types: "地点、NPC 角色、职业 / 路线、章节、随机事件、结局、属性（性相）" },
  hours: { zh: "司辰之书", en: "Book of Hours", types: "地点、NPC 角色、职业 / 路线、章节、随机事件、结局、属性（准则与性相）" },
  sea: { zh: "无光之海", en: "Sunless Sea", types: "地点、NPC 角色、职业 / 路线、章节、随机事件、结局" },
};
const references = [
  ["Asymmetric · Steam 商店", "https://store.steampowered.com/app/1939160/Shadows_Over_Loathing/"],
  ["Asymmetric · Steam 成就", "https://steamcommunity.com/achievements/1939160"],
  ["Wiki of Loathing · 章节索引", "https://loathing.wiki.gg/wiki/Chapters"],
  ["《密教模拟器》中文维基", "https://cultist.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5"],
  ["裂锲网与镜像说明", "https://cultist.huijiwiki.com/wiki/%E8%A3%82%E9%94%B2%E7%BD%91"],
  ["裂楔图书馆 · 对照阅读参考", "https://www.reckonermob.club/?id=contentment&title=cs-abilities"],
];
const categoryNav = document.getElementById("categories");
const list = document.getElementById("entry-list");
const count = document.getElementById("result-count");
const reader = document.getElementById("reader");
const query = document.getElementById("query");
const spoilerToggle = document.getElementById("show-spoilers");
const dialog = document.getElementById("reference-dialog");
const dialogContent = document.getElementById("dialog-content");
const byId = new Map(entries.map(entry => [entry.id, entry]));
let activeCategory = "all";
let selectedId = entryInHash() || entries[0].id;

function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeButton(className, text, action) {
  const button = create("button", className, text);
  button.type = "button";
  button.addEventListener("click", action);
  return button;
}

function makeLink(label, url) {
  const link = create("a", "", label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function normalize(text) {
  return text.normalize("NFKC").toLocaleLowerCase().replace(/[’‘']/g, "").replace(/[.\u00b7]/g, "");
}

const searchable = new Map(entries.map(entry => [
  entry.id,
  normalize([entry.en, entry.zh, entry.scope, ...entry.zhText, ...entry.enText, ...(entry.aliases || [])].join(" ")),
]));

function entryInHash() {
  const id = new URLSearchParams(location.hash.slice(1)).get("entry");
  return byId.has(id) ? id : null;
}

function entryHash(id) {
  return "#entry=" + encodeURIComponent(id);
}

function selectEntry(id, { follow = false } = {}) {
  const entry = byId.get(id);
  if (!entry || (entry.spoiler && !spoilerToggle.checked)) return;
  if (follow) {
    activeCategory = "all";
    query.value = "";
  }
  selectedId = id;
  if (location.hash !== entryHash(id)) history.pushState(null, "", entryHash(id));
  render({ reveal: follow });
  if (follow || matchMedia("(max-width: 680px)").matches) {
    reader.focus({ preventScroll: true });
    reader.scrollIntoView({ block: "nearest" });
  }
}

const categoryButtons = new Map();
for (const [key, label] of Object.entries(categories)) {
  const button = makeButton("category", label, () => {
    activeCategory = key;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    render({ resetList: true });
  });
  categoryButtons.set(key, button);
  categoryNav.append(button);
}

function visibleEntries() {
  const terms = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
  return entries.filter(entry => {
    return (activeCategory === "all" || entry.category === activeCategory)
      && (!entry.spoiler || spoilerToggle.checked)
      && terms.every(term => searchable.get(entry.id).includes(term));
  });
}

function render({ resetList = false, reveal = false } = {}) {
  for (const [key, button] of categoryButtons) {
    button.setAttribute("aria-pressed", String(key === activeCategory));
  }
  const matching = visibleEntries();
  const deepLinkedEntry = byId.get(entryInHash());
  const lockedLink = deepLinkedEntry?.spoiler && !spoilerToggle.checked && !query.value.trim() && activeCategory === "all";
  const picked = lockedLink ? null : matching.find(entry => entry.id === selectedId) || matching[0];
  const previousFocusId = document.activeElement?.dataset?.entryId;
  list.replaceChildren();
  count.textContent = matching.length + " 条";
  if (matching.length) {
    const rows = matching.map(entry => {
      const button = makeButton("entry-item", undefined, () => selectEntry(entry.id));
      button.dataset.entryId = entry.id;
      if (entry === picked) button.setAttribute("aria-current", "true");
      const heading = create("span", "entry-title");
      heading.append(create("span", "", entry.zh), create("span", "entry-category", categories[entry.category]));
      const en = create("span", "entry-en", entry.en);
      en.lang = "en";
      button.append(heading, en);
      if (entry.id === previousFocusId) button.dataset.restoreFocus = "true";
      return button;
    });
    list.append(...rows);
    list.querySelector("[data-restore-focus]")?.focus({ preventScroll: true });
  } else {
    const hidden = activeCategory === "endings" && !spoilerToggle.checked;
    list.append(create("p", "empty", hidden ? "结局条目默认折叠。" : "没有找到匹配的条目。"));
  }
  if (resetList) list.scrollTop = 0;
  if (reveal && picked) {
    const row = list.querySelector('[aria-current="true"]').getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    if (row.top < viewport.top) list.scrollTop += row.top - viewport.top;
    if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom;
  }
  renderReader(picked, lockedLink || (activeCategory === "endings" && !spoilerToggle.checked));
}

function renderReader(entry, locked) {
  reader.replaceChildren();
  if (!entry) {
    const message = create("div", "reader-empty");
    if (locked) {
      message.append(
        create("h3", "", "这里有剧透"),
        create("p", "", "展开会显示部分故事走向及结局。"),
        makeButton("text-button", "显示剧透条目", () => {
          spoilerToggle.checked = true;
          render();
          reader.focus({ preventScroll: true });
        }),
      );
    } else {
      message.append(
        create("h3", "", "没有匹配的条目"),
        create("p", "", "试试更短的关键词，或切换到全部类别。"),
        makeButton("text-button", "清除筛选", () => {
          query.value = "";
          activeCategory = "all";
          history.replaceState(null, "", location.pathname + location.search);
          render({ resetList: true });
          query.focus();
        }),
      );
    }
    reader.append(message);
    return;
  }
  const header = create("header", "reader-heading");
  const kicker = create("div", "kicker");
  kicker.append(create("span", "", categories[entry.category]));
  if (entry.scope) kicker.append(create("span", "", entry.scope));
  if (entry.spoiler) kicker.append(create("span", "", "剧透"));
  const englishTitle = create("p", "reader-title-en", entry.en);
  englishTitle.lang = "en";
  header.append(kicker, create("h3", "", entry.zh), englishTitle);

  const pair = create("div", "reading-pair");
  const labels = create("div", "reading-segment reading-pair-labels");
  const zhLabel = create("h4", "reading-column", "中文导读");
  const enLabel = create("h4", "reading-column", "English reading notes");
  enLabel.lang = "en";
  labels.append(zhLabel, enLabel);
  pair.append(labels);
  entry.zhText.forEach((paragraph, index) => {
    const segment = create("div", "reading-segment");
    const zh = create("p", "reading-column", paragraph);
    zh.lang = "zh-CN";
    const en = create("p", "reading-column", entry.enText[index]);
    en.lang = "en";
    segment.append(zh, en);
    pair.append(segment);
  });
  const footer = create("footer", "reader-foot");
  const relatedEntries = (entry.related || []).map(id => byId.get(id))
    .filter(item => item && (!item.spoiler || spoilerToggle.checked));
  if (relatedEntries.length) {
    const related = create("div", "related");
    related.append(create("span", "row-label", "关联条目"));
    for (const item of relatedEntries) {
      related.append(makeButton("", item.zh, () => selectEntry(item.id, { follow: true })));
    }
    footer.append(related);
  }
  const citations = create("div", "citation-list");
  citations.append(create("span", "row-label", "出处"));
  for (const id of entry.sources) {
    const source = sources[id];
    citations.append(makeLink(source.label, source.url));
  }
  footer.append(citations);
  if (entry.localQuery && typeof window.openLocalText === "function") {
    footer.append(makeButton("local-link", "在本机原文中检索", () => window.openLocalText(entry.localQuery)));
  }
  reader.append(header, pair, footer);
}

function showInfo(title, content, englishTitle) {
  const heading = create("h2", "", title);
  heading.id = "dialog-title";
  dialogContent.replaceChildren(heading);
  if (englishTitle) {
    const en = create("p", "reader-title-en", englishTitle);
    en.lang = "en";
    dialogContent.append(en);
  }
  dialogContent.append(...content);
  dialog.showModal();
}

function showSources() {
  const links = create("ul");
  for (const [label, url] of references) {
    const item = create("li");
    item.append(makeLink(label, url));
    links.append(item);
  }
  showInfo("资料来源与编校说明", [
    create("p", "", "索引正文为中英双语导读，按同一叙事段落对照。英文专名沿用游戏常见写法，中文名称参考本机社区汉化及站内译名。条目末尾标出核对出处。"),
    create("p", "", "本机原文工具可读取社区汉化的主词典、补充词典、词池覆盖和场景文本。场景记录保留原字段号。平面词典里的文本可以按关键词检索，出现次序需要回到游戏核对。"),
    links,
  ]);
}

for (const button of document.querySelectorAll("[data-game]")) {
  button.addEventListener("click", () => {
    const game = futureGames[button.dataset.game];
    showInfo(game.zh, [
      create("p", "", "待收录。本站的首卷为《憎恶之影》。"),
      create("p", "", "计划收录 " + game.types + "。"),
    ], game.en);
  });
}
document.getElementById("source-button").addEventListener("click", showSources);
document.getElementById("open-local-text").addEventListener("click", () => window.openLocalText());
document.getElementById("search-form").addEventListener("submit", event => event.preventDefault());
query.addEventListener("input", () => render({ resetList: true }));
spoilerToggle.checked = false;
spoilerToggle.addEventListener("change", () => render({ resetList: true }));
window.addEventListener("hashchange", () => {
  selectedId = entryInHash() || entries[0].id;
  activeCategory = "all";
  query.value = "";
  render({ resetList: true, reveal: true });
});
document.addEventListener("keydown", event => {
  if (event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey
      && !document.querySelector("dialog[open]") && !event.target.closest("input, textarea, [contenteditable]")) {
    event.preventDefault();
    query.focus();
  }
});

render({ reveal: true });
