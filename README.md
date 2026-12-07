# 岁家档案

《明日方舟》岁家剧情的非官方资料站，收录从《洪炉示岁》到《辞岁行》的主线、十二位岁家成员、世界内年表、关系与悬案，以及左乐人物线和非官方续写建议。国服资料截至 **2026-10-08**，全站含剧透。

## 本地运行

需要 **Node.js 22.x** 和 npm。

```bash
npm ci
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)。生产构建与本地预览：

```bash
npm run lint
npm run ontology:check
npm run build
npm start
```

## 部署到 Vercel

1. 将本目录的源文件推送到 GitHub。不要上传 `node_modules/`、`.next/` 或其他本地构建产物；保留 `package-lock.json`、`public/` 和 `content/`。
2. 在 Vercel 创建项目，导入 GitHub 仓库。若仓库根目录就是本站，保持 **Root Directory** 默认；若本站在仓库子目录中，选择 **`arknights-sui-web`**。不要为部署个人站点而上传同一工作区内的其他项目。
3. 选用 **Next.js** 框架预设和 **Node.js 22.x**，使用默认构建与输出设置。不需要数据库、API、环境变量或自定义输出目录。
4. 点击 **Deploy**。构建会预渲染全部作品和人物详情页；更新资料后重新部署即可刷新页面。

## 部署到 GitHub Pages

在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。[部署工作流](.github/workflows/pages.yml)会在推送到 `main` 后构建并发布站点，也可以在 **Actions → Deploy Sui to GitHub Pages** 手动运行。不需要个人访问令牌或额外的仓库密钥。

GitHub Pages 构建设置 `PAGES_EXPORT=true`，输出到 `out/`，并加上 `/Sui` 路径前缀。发布后的地址为 [lei-jenny.github.io/Sui/](https://lei-jenny.github.io/Sui/)。普通 Next.js 构建和 Vercel 部署不要设置此变量。

## 路由与资料

| 路由 | 内容 |
| --- | --- |
| `/`、`/timeline` | 可按证据等级与人物联合筛选的世界内时间线 |
| `/stories`、`/stories/[slug]` | 发布顺序索引、剧情档案、前六部逐节点和来源 |
| `/characters`、`/characters/[id]` | 十二岁家成员、左乐档案、重岳和望的专题 |
| `/relationships`、`/questions` | 重点关系线与未解问题 |
| `/ontology`、`/ontology/[id]`、`/ontology.jsonld` | 实体目录、关系与证据、可机器读取的图谱导出 |
| `/search` | 站内搜索：知识条目与档案正文，显示片段并直达相应章节 |
| `/archive`、`/guide`、`/writing/zuo-le` | 总览、逐节点指南与左乐续写指南 |

[知识索引](http://localhost:3000/ontology) 支持名称、别名、编号和组合词，例如 `均 书刀` 或 `DC-ST5`。搜索和分类随网址保留，可以返回或分享；条目详情把有据关系、原文和档案关联分开。

站内搜索的正文索引随构建自动从四份 Markdown 档案生成。给新增正文小节写明 `{#稳定锚点}`，结果就能直达该小节；未单独命名的段落链接到所属栏目。不需要单独维护搜索文案，也不要提交生成的 `archive-search.generated.json`。

[结构化资料](content/site-data.json)提供索引、时间线、人物关系、证据等级和来源；[剧情总览](content/01-story-overview.md)、[逐节点指南](content/02-chapter-guide.md)和[左乐专题](content/03-zuo-le-story-bible.md)在构建时渲染。新增或重命名作品、人物时，保持 JSON ID 和 Markdown 中的 `{#锚点}` 对应。未有文本定论的内容不要改标为原文；创作建议不等于游戏剧情。

## 扩充知识本体

在 [knowledge.json](ontology/knowledge.json) 中维护词表、实体和断言。现有人物、作品、年表、档案、悬案、续写建议和来源从 [site-data.json](content/site-data.json) 自动导入，不要为它们再建同一个 ID。若当前工作区有 `arknights_sui_story_data.json` 原稿，先改原稿，再运行 `node scripts/sync-content.mjs ..` 同步；独立部署仓库使用 `content/site-data.json`。长篇解读继续写在 Markdown，不用把故事拆成一串断言才能发表。

1. **加实体。** 在 `entities` 添加 `id`、`type`、`label`，可选 `aliases`、`description`、`href`。ID 用小写英文、数字和连字符，不因改显示名而更换。已有类别的新条目不需要改代码；要加类别，在 `classes` 注册它。
2. **加关系。** 先复用 `predicates`。新关系声明正向名称、反向名称、允许的起点类别 `domain` 和终点类别 `range`。`links` 只用于「所属作品」「参考出处」等档案连接；不能靠它表示人物确实到场。
3. **加断言。** 在 `claims` 写 `subject`、`predicate`、`object`、`evidence`、`layer`、`note` 和 `citations`。引用用 `source` 的稳定 ID 加 `locator`，定位到可核对的场景或档案小节。`alternate` 必填 `branch`；将结局先登记在 `branches` 并关联作品。这类记录不自动进入主世界年表。未定、推断和正文可以并列，不会被合并成同一事实。
4. **验证并查看。** `npm run ontology:check` 会拦截重复 ID、断链、关系端点类型不符、缺出处和缺分支；运行 `npm run ontology:build` 刷新正在运行的本地预览，或 `npm run build` 重新构建。不要手改或提交生成的 `ontology.generated.json` 和 `ontology.jsonld`。

例：夕在原文中被嵯峨提到，但不在谋善村出场。修改断言时，关系谓词和叙事层要同时保留：

```json
{
	"id": "dusk-mentioned-by-saga",
	"subject": "dusk",
	"predicate": "mentioned-in",
	"object": "dc-st5",
	"evidence": "text",
	"layer": "testimony",
	"note": "嵯峨回忆夕的画卷。",
	"citations": [{ "source": "src-chunfen-dc5", "locator": "嵯峨回想画卷的字幕" }]
}
```

多方事件用一个事件实体连接其参与者：`jun-entrusts-knife` 分别连到均、陈晖洁和书刀。还没逐项核实的旧关系留在档案索引中；不要因为它有条目就给它补成带证据的断言。JSON-LD 中 `StoryClaim` 和 `IndexLink` 分开表示；导出不把推断或分支断言写成无条件 RDF 三元组。
