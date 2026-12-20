# 个人译文划线与批注：GitHub 公开共享维护规范

此功能服务于「个人译作」栏目下的阅读页面，让用户把划线和批注手动共享到公开博客仓库，供 AI 直接读取。它与 `/papers/` 的论文划线公开文件相互独立；`/tidbits/` 豆知识等其他页面的摘录仍只能通过私库同步保存。

## 授权与隐私边界（2026-12-19）

- 2026-12-19 用户在论文划线公开同步之后，进一步要求「个人译文也加上类似的同步功能」，授权将个人译文/阅读页面的划线与批注公开。
- 覆盖页面：
  - `/translations/` 下的作品目录页、章节/分篇正文页，以及《一个男孩和他的狗》本机 EPUB 阅读页；
  - `/posts/` 下的个人译作与英文文学文章页。
- 不覆盖页面：`/papers/`（走独立的论文公开文件）、`/tidbits/` 豆知识、`/favorites/`、`/playthings/` 等其他页面。
- 公开文件是明文 JSON，任何访问者、搜索引擎和 GitHub 历史都能读取；请勿写入令牌、账号、访问记录或不愿公开的内容。用户每次上传前都会看到明确的公开确认提示。
- 本机 EPUB 阅读页（如 `/translations/a-boy-and-his-dog/`）只公开用户划选的短引文与批注，**不上传 EPUB 文件或整篇正文**；如不希望该页内容公开，请不要在该页执行公开共享。
- 该授权独立于论文四项标记公开（`assets/data/paper-marks-shared.json`）与论文划线公开（`assets/data/paper-highlights-shared.json`）；三份文件不要混用。

## 文件与读取地址

- 固定文件：`assets/data/translation-highlights-shared.json`（公开博客仓库 `LRXuanxuan/lrxuanxuan.github.io`，`main` 分支）。
- GitHub 页面：https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/assets/data/translation-highlights-shared.json
- Raw（AI 推荐直接读取）：https://raw.githubusercontent.com/LRXuanxuan/lrxuanxuan.github.io/main/assets/data/translation-highlights-shared.json
- 博客 Pages（部署完成后）：https://lrxuanxuan.github.io/assets/data/translation-highlights-shared.json
- 初始空文件：`{"version":1,"kind":"translation-highlights","updatedAt":null,"notes":[],"deleted":{}}`。

## 数据格式

```json
{
  "version": 1,
  "kind": "translation-highlights",
  "updatedAt": "2026-12-19T08:30:00.000Z",
  "notes": [
    {
      "id": "rn-mabc123-xyz789",
      "book": "/translations/star-maker/",
      "page": "/translations/star-maker/chapter-01/",
      "title": "造星主 · 第一章",
      "lang": "zh",
      "quote": "被划线的原文，可包含换行。",
      "comment": "用户写的批注；没有批注时为空字符串。",
      "color": "#f6df51",
      "mark": "fill",
      "created": 1766118000000,
      "updated": 1766118100000,
      "parts": [
        { "block": 3, "start": 0, "end": 13, "text": "被划线的原文，可包含换行。" }
      ]
    }
  ],
  "deleted": {
    "rn-old-id": 1766118200000
  }
}
```

字段说明：

| 字段 | 含义 |
|---|---|
| `version` | 固定为 `1`；不兼容其他版本。 |
| `kind` | 固定为 `translation-highlights`，用于与论文公开文件、私库备份等区分。 |
| `updatedAt` | 上一次成功上传的 UTC ISO 时间；可能为 `null`（尚未共享）。 |
| `notes[]` | 当前有效的个人译文划线与批注；**只包含 `page` 以 `/translations/` 或 `/posts/` 开头的记录**；顺序不保证，请按 `updated` 或 `created` 排序。 |
| `notes[].id` | 摘录的稳定 ID（`rn-...`），用于跨设备合并与删除追踪。 |
| `notes[].book` | 所属作品/页面根路径：`/translations/<work>/`（章节目录页与章节页共享同一 `book`），或 `/posts/<slug>/`。 |
| `notes[].page` | 摘录所在的具体页面路径；章节目录页、章节页或文章页。 |
| `notes[].title` | 页面主标题（`h1`，最多 200 字符）。 |
| `notes[].lang` | 摘录语言：`zh` 或 `en`。 |
| `notes[].quote` | 被划线的原文（多段以 `\n` 连接，最多 2000 字符）。 |
| `notes[].comment` | 用户批注（最多 4000 字符，可为空）。 |
| `notes[].color` | 六种颜色之一：`#9ee2e8`、`#f6df51`、`#f8cbc8`、`#91aad3`、`#db5071`、`#88b14b`；2026-12-18 前的旧记录可能缺省。 |
| `notes[].mark` | 标注样式：`wave` 波浪线、`line` 横线、`fill` 高亮；旧记录可能缺省，按默认波浪线理解。 |
| `notes[].created` / `updated` | 毫秒时间戳；合并时以 `updated` 较新者为准。 |
| `notes[].parts` | 页面 DOM 定位信息（块序号与字符偏移），仅供本站重新高亮和跳转；AI 阅读可忽略。 |
| `deleted` | 删除墓碑：`{摘录ID: 删除时间毫秒}`；当前有效集合以 `notes` 为准，`deleted` 用于防止已删摘录在合并时复活。 |

## AI 如何读取

1. 先取 raw JSON：`https://raw.githubusercontent.com/LRXuanxuan/lrxuanxuan.github.io/main/assets/data/translation-highlights-shared.json`。若返回 404 或空文件，说明尚未共享或文件未部署，不要断言用户没有划线。
2. 校验 `version === 1` 且 `kind === "translation-highlights"`；否则停止解析并提示文件格式已变更。
3. 读取 `notes` 作为当前有效划线；每条取 `book`、`page`、`title`、`lang`、`quote`、`comment`、`mark`、`color`、`updated`。按 `updated` 倒序通常最符合最近阅读顺序；旧记录缺 `mark`/`color` 时按默认波浪线理解。
4. 按 `book` 分组（同一部作品/同一篇文章），用 `page` 定位到具体章节或页面；`quote` 是原文摘录，`comment` 是用户批注，`lang` 区分中英文摘录。同一 `page` 可能同时有中英文摘录。
5. 论文页面划线在另一个文件 `assets/data/paper-highlights-shared.json`（`kind: "paper-highlights"`）；用户若问「我所有的划线」，需要同时读取两份文件，按 `updated` 排序并在展示时标明来源（论文/个人译文）。
6. **这是上一次用户主动同步的快照，不是浏览器实时状态。** 若 `updatedAt` 较旧或用户说刚划了线，提醒用户到对应个人译文页面的「〰 摘录 → ☁ 共享个人译文划线与批注（GitHub 公开）」点击「↑ 公开共享到 GitHub」。
7. `deleted` 墓碑表示已删除；`notes` 已过滤掉这些记录。不要用旧缓存把已删除条目恢复。
8. 不要假称实时监控，也不要把公开文件内容扩展到 `/tidbits/` 豆知识等未授权页面（那些不在本文件中）。

## 用户操作

1. 打开任意个人译文/阅读页面（`/translations/...` 或 `/posts/...`）。
2. 展开正文下方的「〰 摘录（N）」，再展开「☁ 共享个人译文划线与批注（GitHub 公开）」。
3. 首次上传前在 [GitHub fine-grained token 设置](https://github.com/settings/personal-access-tokens/new) 创建令牌：
   - Resource owner：`LRXuanxuan`
   - Repository access：**Only select repositories** → `lrxuanxuan.github.io`
   - Repository permissions：**Contents = Read and write**；Metadata 只读通常自动包含
   - 不要授权其他仓库，设置合理过期时间。
4. 把令牌粘贴到临时输入框，点击「↑ 公开共享到 GitHub」；页面会先读取远端、按时间戳合并，再弹出确认框说明将公开多少条。确认后写入公开文件。令牌只在本次上传期间短暂使用，尝试结束后清空，不写入浏览器存储、仓库或日志。
5. 点击「↓ 从 GitHub 合并到本机」**不需要令牌**；会把公开文件中的个人译文划线按 `updated` 合并进本机，不会动论文或豆知识摘录，也不会删除本机独有的个人译文划线。
6. 出现 409/422 冲突时表示远端刚被其他设备更新，重新点击共享即可；不会无条件覆盖远端 SHA。

## 合并与并发规则

- 同一摘录 ID：`updated` 较新者胜出；时间相同时保留任一方（现有合并逻辑按先出现者）。
- 删除墓碑与摘录冲突：以较新的时间戳为准；墓碑不会删除时间更晚的新编辑。
- 每次写入必须带当前文件的 `sha`（新建文件除外）；409/422 必须提示用户重试，禁止静默覆盖。
- 公开载荷只包含个人译文范围（`/translations/`、`/posts/`）的摘录；论文、豆知识等其他范围的摘录在进入公开载荷前被再次过滤。
- 公开文件的墓碑只影响本范围（`/translations/`、`/posts/`）的本机笔记；不得让论文文件或私库的墓碑跨范围删除。
- 公开文件不保存令牌、账号、IP 或访问日志；不自动同步，不引入后台服务或第三方依赖。

## 实现入口与维护约束

- 逻辑与面板：`assets/js/reading-notes.js` 的通用 `publicSyncPanel(config)`、`normalizePublic`、`scopedPublicStore`、`mergePublicWithLocal`、`applyPublicResult`、`publicPayload`；`PUBLIC_SCOPES.translation` 定义本文件的范围 `isTranslationPage`（`/translations/` 与 `/posts/`）。
- 样式：`assets/css/reading-notes.css`（`.rn-sync-public`）；入口：`_includes/metadata-hook.html` 自动加载阅读摘录脚本，新翻译页/文章无需逐页添加代码。
- 公开文件固定为 `assets/data/translation-highlights-shared.json`；仓库、分支、路径全部硬编码，界面不提供自定义仓库输入。
- `_tabs/translations.md` 的「阅读摘录」说明保留公开共享与私库同步两种方式；`/papers/` 页面不显示本范围面板。
- 后续改动必须保持：① 范围校验（`page` 以 `/translations/` 或 `/posts/` 开头）；② 上传前公开确认；③ 临时令牌不落盘；④ `/papers/` 与 `/tidbits/` 不进入本公开文件；⑤ 拉取不依赖令牌；⑥ 本地存储键与旧版阅读摘录兼容；⑦ 不得让论文/个人译文两个公开文件的墓碑互相删除对方范围笔记。
- 与私库同步的关系：`docs/reading-notes-private-sync.md` 的「☁ 私库同步（手动）」继续保留，可同步**全部**摘录；`/tidbits/` 等其他未授权内容只能走私库。两个同步面板互不替代，互不混写。
