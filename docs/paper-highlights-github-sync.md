# 论文划线与批注：GitHub 公开共享维护规范

此功能服务于 `/papers/` 下的论文页面，让用户把划线和批注手动共享到公开博客仓库，供 AI 直接读取。个人译文/阅读页面（`/translations/` 与 `/posts/`）由独立文件 [translation-highlights-github-sync.md](translation-highlights-github-sync.md) 处理；`/tidbits/` 豆知识及其他未授权页面的摘录**不在**公开范围，仍只能通过私库同步保存。

## 授权与隐私边界（2026-12-19）

- 2026-12-19 用户明确要求「把博客论文高亮同步到 GitHub，方便 AI 读取」，授权将 **`/papers/` 路径下页面**的划线与批注公开。
- 覆盖页面：论文译文 `/papers/translations/<slug>/`、论文详情 `/papers/items/<id>/`、日报 `/papers/reports/<date>/`、TokenCom 专题 `/papers/tokencom/`。
- 不覆盖页面：`/tidbits/` 豆知识及其他未授权页面；`/papers/` 之外的其他页面摘录**严禁**写入本文件。`/translations/` 与 `/posts/` 的个人译文/阅读页面由 2026-12-19 另授权的独立公开文件处理（见 [translation-highlights-github-sync.md](translation-highlights-github-sync.md)），不得写入本文件。
- 公开文件是明文 JSON，任何访问者、搜索引擎和 GitHub 历史都能读取；请勿写入令牌、账号、访问记录或不愿公开的内容。用户每次上传前都会看到明确的公开确认提示。
- 该授权独立于 2026-10-15 的论文四项标记公开授权；两者使用不同文件，不要混用。

## 文件与读取地址

- 固定文件：`assets/data/paper-highlights-shared.json`（公开博客仓库 `LRXuanxuan/lrxuanxuan.github.io`，`main` 分支）。
- GitHub 页面：https://github.com/LRXuanxuan/lrxuanxuan.github.io/blob/main/assets/data/paper-highlights-shared.json
- Raw（AI 推荐直接读取）：https://raw.githubusercontent.com/LRXuanxuan/lrxuanxuan.github.io/main/assets/data/paper-highlights-shared.json
- 博客 Pages（部署完成后）：https://lrxuanxuan.github.io/assets/data/paper-highlights-shared.json
- 初始空文件：`{"version":1,"kind":"paper-highlights","updatedAt":null,"notes":[],"deleted":{}}`。

## 数据格式

```json
{
  "version": 1,
  "kind": "paper-highlights",
  "updatedAt": "2026-12-19T07:05:00.000Z",
  "notes": [
    {
      "id": "rn-mabc123-xyz789",
      "book": "/papers/translations/2026-12-17-7b75db2afb649b3bf74392c2/",
      "page": "/papers/translations/2026-12-17-7b75db2afb649b3bf74392c2/",
      "title": "TokenCom-UEP：面向鲁棒图像传输的语义重要性匹配不等差错保护",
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
| `kind` | 固定为 `paper-highlights`，用于与私库备份等区分。 |
| `updatedAt` | 上一次成功上传的 UTC ISO 时间；可能为 `null`（尚未共享）。 |
| `notes[]` | 当前有效的论文划线与批注；**只包含 `page` 以 `/papers/` 开头的记录**；顺序不保证，请按 `updated` 或 `created` 排序。 |
| `notes[].id` | 摘录的稳定 ID（`rn-...`），用于跨设备合并与删除追踪。 |
| `notes[].page` / `book` | 摘录所在页面的站内路径；论文页面两者相同。 |
| `notes[].title` | 页面主标题（`h1`，最多 200 字符），不保证等于论文书目标题。 |
| `notes[].lang` | 摘录语言：`zh` 或 `en`。 |
| `notes[].quote` | 被划线的原文（多段以 `\n` 连接，最多 2000 字符）。 |
| `notes[].comment` | 用户批注（最多 4000 字符，可为空）。 |
| `notes[].color` | 六种颜色之一：`#9ee2e8`、`#f6df51`、`#f8cbc8`、`#91aad3`、`#db5071`、`#88b14b`；2026-12-18 前的旧记录可能缺省。 |
| `notes[].mark` | 标注样式：`wave` 波浪线、`line` 横线、`fill` 高亮；旧记录可能缺省，按默认波浪线理解。 |
| `notes[].created` / `updated` | 毫秒时间戳；合并时以 `updated` 较新者为准。 |
| `notes[].parts` | 页面 DOM 定位信息（块序号与字符偏移），仅供本站重新高亮和跳转；AI 阅读可忽略。 |
| `deleted` | 删除墓碑：`{摘录ID: 删除时间毫秒}`；当前有效集合以 `notes` 为准，`deleted` 用于防止已删摘录在合并时复活。 |

## AI 如何读取

1. 先取 raw JSON：`https://raw.githubusercontent.com/LRXuanxuan/lrxuanxuan.github.io/main/assets/data/paper-highlights-shared.json`。若返回 404 或空文件，说明尚未共享或文件未部署，不要断言用户没有划线。
2. 校验 `version === 1` 且 `kind === "paper-highlights"`；否则停止解析并提示文件格式已变更。
3. 读取 `notes` 作为当前有效划线；每条取 `page`、`title`、`quote`、`comment`、`mark`、`color`、`updated`。按 `updated` 倒序通常最符合最近阅读顺序；旧记录缺 `mark`/`color` 时按默认波浪线理解。
4. 需要关联论文条目时：`/papers/items/<16位id>/` 直接对应 `assets/papers/library.json` 的 `paper.id`；`/papers/translations/<slug>/` 可用 `title` 或页面 URL 在 `library.json` 的 `translations[]` 中核对，无法确定时不要猜测，直接引用页面标题与链接。
5. 用户可能同时在多处划线：按 `page` 分组；`comment` 非空时把「原文」与「我的批注」分开引用。
6. **这是上一次用户主动同步的快照，不是浏览器实时状态。** 若 `updatedAt` 较旧或用户说刚划了线，提醒用户到对应论文页的「〰 摘录 → ☁ 共享论文划线与批注（GitHub 公开）」点击「↑ 公开共享到 GitHub」。
7. `deleted` 墓碑表示已删除；`notes` 已过滤掉这些记录。不要用旧缓存把已删除条目恢复。
8. 不要假称实时监控，也不要把本文件内容扩展到个人译文或豆知识摘录（个人译文有独立文件，豆知识不在公开范围）。

## 用户操作

1. 打开任意论文页面（论文译文、论文详情、日报或 TokenCom 专题）。
2. 展开正文下方的「〰 摘录（N）」，再展开「☁ 共享论文划线与批注（GitHub 公开）」。
3. 首次上传前在 [GitHub fine-grained token 设置](https://github.com/settings/personal-access-tokens/new) 创建令牌：
   - Resource owner：`LRXuanxuan`
   - Repository access：**Only select repositories** → `lrxuanxuan.github.io`
   - Repository permissions：**Contents = Read and write**；Metadata 只读通常自动包含
   - 不要授权其他仓库，设置合理过期时间。
4. 把令牌粘贴到临时输入框，点击「↑ 公开共享到 GitHub」；页面会先读取远端、按时间戳合并，再弹出确认框说明将公开多少条。确认后写入公开文件。令牌只在本次上传期间短暂使用，尝试结束后清空，不写入浏览器存储、仓库或日志。
5. 点击「↓ 从 GitHub 合并到本机」**不需要令牌**；会把公开文件中的论文划线按 `updated` 合并进本机，不会动个人译文或豆知识等其他范围的摘录，也不会删除本机独有的论文划线。
6. 出现 409/422 冲突时表示远端刚被其他设备更新，重新点击共享即可；不会无条件覆盖远端 SHA。

## 合并与并发规则

- 同一摘录 ID：`updated` 较新者胜出；时间相同时保留任一方（现有合并逻辑按先出现者）。
- 删除墓碑与摘录冲突：以较新的时间戳为准；墓碑不会删除时间更晚的新编辑。
- 每次写入必须带当前文件的 `sha`（新建文件除外）；409/422 必须提示用户重试，禁止静默覆盖。
- 公开载荷只包含论文页面摘录；个人译文、豆知识等其他范围的摘录在进入公开载荷前被再次过滤。
- 公开文件不保存令牌、账号、IP 或访问日志；不自动同步，不引入后台服务或第三方依赖。

## 实现入口与维护约束

- 逻辑与面板：`assets/js/reading-notes.js` 的通用 `publicSyncPanel(config)`、`normalizePublic`、`scopedPublicStore`、`mergePublicWithLocal`、`applyPublicResult`、`publicPayload`；`PUBLIC_SCOPES.paper` 定义本文件的论文范围。
- 样式：`assets/css/reading-notes.css`（`.rn-sync-public`）；入口：`_includes/metadata-hook.html`（仅论文相关路由及阅读页自动加载）。
- 公开文件固定为 `assets/data/paper-highlights-shared.json`；仓库、分支、路径全部硬编码，界面不提供自定义仓库输入。
- 论文库首页 `/papers/` 的「与 GPT 共享阅读标记」面板保留四项标记同步，并链接到本说明和公开论文划线文件。
- 后续改动必须保持：① 页面范围校验（`page` 以 `/papers/` 开头）；② 上传前公开确认；③ 临时令牌不落盘；④ 个人译文、豆知识等其他范围摘录不进入本文件；⑤ 拉取不依赖令牌；⑥ 本地存储键与旧版阅读摘录兼容；⑦ 不得让论文/个人译文两个公开文件的墓碑互相删除对方范围笔记。
- 与私库同步、个人译文公开文件的关系：`docs/reading-notes-private-sync.md` 的「☁ 私库同步（手动）」继续保留，可同步**全部**摘录；`/tidbits/` 等未授权内容只能走私库；个人译文/阅读页面走 [translation-highlights-github-sync.md](translation-highlights-github-sync.md) 的独立公开文件。各同步面板互不替代，互不混写。
