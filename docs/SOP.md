# VISLite 开发与发布规范（SOP）

本文是 VISLite 仓库的工程约定，覆盖目录职责、版本策略、质量门禁、发布流程、回滚方式与文档维护。
所有改动请以本文为准；文档与实现不一致时，先修文档再改代码。

---

## 1. 目录职责

| 路径 | 作用 | 是否发布 |
| --- | --- | --- |
| `src/` | 画笔、布局、投影等实现源码 | 否 |
| `package/` | 对外模块包装层与两个构建入口（`index.ts` / `index.esm.ts`） | 否 |
| `types/` | 对外类型定义（手工维护） | 是（`types/`） |
| `lib/` | 构建产物，被 `.gitignore` 忽略 | 是（`lib/`） |
| `miniprogram/`、`minialipay/`、`uni-app/` | 三端组件 | 是 |
| `cli/` | `@vislite/cli` 独立包（bin + skills） | 是（单独发包） |
| `docs/` | 官网静态页面 | 否 |
| `test/` | 单测与多端示例工程 | 否 |
| `scripts/` | 构建检查、发布编排 | 否 |

`package/` 根目录只放 `index.ts` 与 `index.esm.ts` 两个入口文件，新增模块一律建子目录；根目录出现其它 `.ts` 文件构建会直接忽略。

`lib/` 内的相对布局不能随便调整：三端组件使用 `../../lib/RawCanvas/index.es.min.js` 这类相对路径引用。

---

## 2. 版本策略

1. 采用语义化版本，预发布顺序：`alpha` → `beta` → `rc` → 正式版（`next`是一次大版本变更前的独立预演，不再此顺序中）。
2. **`vislite` 与 `@vislite/cli` 版本锁步**，两个 `package.json` 的 `version` 必须完全一致，`npm run publish` 会强制校验。CLI 的 `peerDependencies.vislite` 跟随主版本（如 `^2.0.0-0`），由同步脚本按根版本推导。
3. 同一大版本内保证向下兼容；确实需要破坏兼容的改动放到下一个大版本，并在 CHANGELOG 中单独标注。

> 修改根 `package.json` 的 `version` 后，执行 `npm run build` 即可自动完成所有版本号同步。

---

## 3. 改动分类与 CHANGELOG

CHANGELOG 只允许三个大类：**修复bug**、**优化改造**、**新增功能**。

- `date:` 保持为空，正式发版时由维护者统一补齐。
- 条目按「模块 / 具体行为」组织，写“修复了什么现象”，不要写内部实现细节。
- 新增能力必须标明版本来源（如“@vislite/cli 提供”），避免用户在主包里找不到。

---

## 4. 质量门禁

提交前与发布前都必须通过：

```bash
npm run typecheck     # tsc --noEmit
npm run lint:check    # eslint（只检查，不改写）
npm run build         # 生成 lib（含 lib/index.es.js）、types/module.d.ts
npm run test:ci       # karma 单次运行
npm run pack:check    # npm pack --dry-run
node ./scripts/check-package.js   # 包内容白名单校验
node ./scripts/check-exports.js   # 三份导出清单一致性校验
```

约定：

- `tsconfig.json` 不再把 `node_modules/@types` 放进 `include`，避免第三方类型把 `tsc` 弄红。
- 编译目标固定为 `ES5`，这是为微信/支付宝小程序与低版本 WebView 保留的兜底，**不要为了消除编辑器提示而改成 ES2015**：`lib` 是直接给宿主环境执行的产物，少了降级就会把 `class`/箭头函数/`for...of` 原样带出去。
- 构建与类型检查统一使用仓库内 TypeScript（当前 `4.9.x`，见 `devDependencies`）。VS Code 自带的 TypeScript 已到 6.x，会对 `target=ES5` 报 “will stop functioning in TypeScript 7.0”，这是编辑器版本不一致导致的误报；仓库已提供 `.vscode/settings.json` 指向 `node_modules/typescript/lib`，请使用 “Select TypeScript Version → Use Workspace Version”。
- 升级到 TypeScript 6/7 属于独立的技术改造：届时要么改用 Babel 单独做 ES5 降级，要么评估目标平台后整体切到 `ES2015`，不要在补丁版本里顺手改掉。
- 单测统一放 `test/unit`，文件名 `*.spec.ts`；新增画笔/布局行为时优先补回归用例。
- 质量门禁目前在本地执行：按上一段命令序列逐条跑通再提交/发布。GitHub Actions 工作流尚未接入本仓库；后续接入时放在仓库根 `.github/workflows/ci.yml`，门禁与上一段保持一致。`test:unit` 与 `test:ci` 等价，都是 karma 单次运行（无 watch），CI 里用后者语义更明确。

---

## 5. 打包与分发

### 5.1 发布内容白名单

`vislite/package.json` 使用 `files` 白名单（已废弃 `.npmignore`）：

```
lib, types, uni-app, miniprogram, minialipay,
README.md, README-en.md, CHANGELOG, LICENSE, AUTHORS.txt, .mailmap
```

- `.mailmap` 是点文件，必须显式列在 `files` 中才会被打包。
- `src/`、`package/`、`build/`、`test/`、`docs/`、`bin/`、`skills/`、`scripts/` 一律不得出现在 `vislite` 包内。
- `scripts/check-package.js` 在发版前手动执行（`node ./scripts/check-package.js`），违规直接失败。

### 5.2 入口字段

| 字段 | 值 | 说明 |
| --- | --- | --- |
| `main` | `./lib/index.umd.min.js` | CommonJS / 旧构建工具 |
| `module` | `./lib/index.es.js` | 具名 ESM 入口，支持摇树 |
| `types` / `typings` | `./types/index.d.ts` | 类型定义 |
| `unpkg` / `jsdelivr` | `./lib/index.umd.min.js` | CDN |
| `miniprogram` | `.` | 微信小程序「构建 npm」的包根 |

`lib/index.es.js` 由 `package/index.esm.ts` 生成，具名导出与默认导出同时存在；不要把它改成只导出默认对象，否则摇树失效。

两个入口分工固定：`package/index.ts` 只导出默认聚合对象（UMD 全局结构依赖它），`package/index.esm.ts` 只负责补充具名导出。二者不能合并成一个文件，否则 UMD 全局会退化成 `VISLite.default.Canvas`。

### 5.3 依赖约定

- `oipage` 只用于构建期（`animation`）与 CLI 运行时，属于 `devDependencies`（CLI 包内是 `dependencies`）。
- 不允许在运行期新增第三方依赖；需要新增时必须先讨论包体积与多端兼容性。

---

## 6. 发布流程

### 6.1 两个包的发布入口

| 包 | 目录 | 说明 |
| --- | --- | --- |
| `vislite` | 仓库根目录 | 运行时库 |
| `@vislite/cli` | `cli/` | CLI + skills，版本锁步 |

### 6.2 发布编排机制（`scripts/publish.js`）

- `prepublishOnly` 指向 `node ./scripts/publish.js --mode=error`：**直接执行 `npm publish` 会被拦截**并提示改用 `npm run publish`。
- `npm run publish` 执行 `npm run build && node ./scripts/publish.js --mode=publish`。
- 根包本身需要发布，npm 上传成功后会触发同名 `publish` 生命周期，因此内层发布统一使用 `npm publish --ignore-scripts`，避免递归，同时不影响拦截逻辑。
- 编排会依次做：登录检查 → 版本锁步校验 → 两个包的 `npm pack` 预检 → 按依赖顺序发布 → 发布后轮询 registry 确认。
- 预发布版本自动推导 dist-tag：`2.0.0-next.1` → `next`，`2.0.0-beta.0` → `beta`，`2.0.0-rc.1` → `rc`；正式版不传 `--tag`（走 `latest`）。
- scoped 包自动追加 `--access public`。
- 已发布过的版本会自动跳过，因此**失败后直接重跑 `npm run publish` 即可续发**，不需要也不允许重发同版本。
- 参数：`--dry-run` 完整演练（不真正上传、不轮询），`--skip-verify` 跳过 registry 轮询（仅本地调试使用）。

### 6.3 标准发布步骤

```bash
# 1) 改版本号（见第 2 节），确认 CHANGELOG 的 date 仍为空
# 2) 全量门禁
npm run typecheck && npm run lint:check && npm run build && npm run test:ci
node ./scripts/check-package.js

# 3) 演练（推荐每次正式发布前都做）
npm run publish -- --dry-run

# 4) 正式发布（预发布只发 next.N，正式版需维护者确认）
npm run publish

# 5) 推送提交与 tag
git push && git push --tags
```

### 6.4 失败处理

| 场景 | 处理 |
| --- | --- |
| 第一个包（`vislite`）发布失败 | 修复后重跑；未发布成功的包会重新发 |
| `vislite` 成功、`@vislite/cli` 失败 | 直接重跑，`vislite` 会被跳过，只补发 CLI |
| 上传成功但 registry 暂时查不到 | 等待同步；`--skip-verify` 后手动确认，不要重复发布 |
| 版本号写错 | **不能覆盖已发布版本**，只能递增新版本（如 `2.0.0-next.2`） |

npm 对已发布版本不可覆盖、不可删除，所以每次真实发布前必须先 `--dry-run`。

---

## 7. CLI 与 skills

- CLI 与 skills 文档同属 `@vislite/cli`，`files` 为 `bin, skills, README.md, LICENSE`。
- 用户未安装 CLI 时，`npx vislite-cli` 会去 registry 找同名包，文档统一写 `npx @vislite/cli`。
- `vislite-cli build minialipay` 读取的是**当前项目安装的 vislite**（`require.resolve("vislite/package.json")`），在仓库内开发时回退到仓库根目录。
- skills 文档必须与真实 API 对齐：
  - WebGL：`Shader.compile/use`、`Buffer.use/write/divide`、`Texture.useImage/useCube`；
  - Canvas：不存在的 `fillRing/strokeRing/fullRing`、`fillEllipse/strokeEllipse`、`painter.scale` 不得出现；
  - TreeLayout 默认方向为 `LR`；
  - SVG 配置不包含 `opacity`。
- 新增/修改 API 时，同一次提交内同步更新 `cli/skills/vislite-lib/*.md`。

---

## 8. 文档规范

- `README.md` 与 `README-en.md` 是项目门面：首屏必须让访问者 30 秒内知道“这是什么、怎么装、怎么用、支持哪些端”。
- 官网文档（`docs/`）改动后需本地起静态服务确认页面能打开；命令类内容必须与 CLI 实际入口一致。
- 本文（`docs/SOP.md`）与 `.github/CONTRIBUTING.md` 必须保持同步；发布机制变化时优先更新本文。

### 8.1 示例与公共工具的组织方式

- 示例一律「一个用例一个目录」：`docs/demo/example/<画笔>/<用例>/`，内含 `index.html` + `index.js` + 可选的 `index.css`；`index.html` 只放骨架与引用，绘制代码写在 `index.js` 里。
- 公共工具按画笔分目录：`docs/tools/canvas/`、`docs/tools/svg/`、`docs/tools/webgl/`，与画笔无关的 DOM 工具放 `docs/tools/common/`。工具文件头必须写明「适用画笔 / 依赖哪些画笔能力」，不允许写“任意画笔通用”。
- 示例通过相对路径引用公共工具（目录层级为 `../../../../tools/canvas/xxx.js`），**不复制副本**；文档站加载时会自动把工具脚本内联进源码面板与复制产物。
- 示例清单统一登记在 `docs/data/examples.json`（`tag`、`group`、`type`、中英文标题、涉及的 API、缩略图），`docs/pages/example/home.html` + `docs/js/examples.js` 渲染成示例库卡片墙，点击直达 `docs/run.html?tag=<group>/<用例>`；**不再为单个示例建 `docs/pages/example/**` 外壳页**，新增用例只需加目录（`docs/demo/example/<画笔>/<用例>/`）、缩略图与一行 json。
- 教程正文里嵌示例仍用 `<example tag="example/canvas/xxx">`（走 `docs/demo/` 目录，与示例库同一份代码），这类内嵌块保留。
- 源码面板由 `docs/js/menu.js` 渲染、`docs/js/tool.js` 的 `loadExampleSource` / `buildExampleBundle` 负责读取与合成；「复制」输出的是合成后的单文件 HTML（vislite 走 CDN，可脱离文档站独立打开）。改这块逻辑时两个函数要一起检查。

---

## 9. 禁止事项

1. 禁止直接执行 `npm publish`（会被 `prepublishOnly` 拦截）。
2. 禁止两个包版本不一致时发布。
3. 禁止把 `src/`、`package/`、`test/`、`docs/` 等打进 `vislite` 包。
4. 禁止在未演练的情况下发布正式版。
5. 禁止为了“修复”已发布版本而覆盖版本号（npm 不允许）。
