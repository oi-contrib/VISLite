// 统一非投影 API 页顶部「引入」小节的写法。
// 投影 API 页为手写维护，不在此处理。
// geometry / pick / coordTransform 含专属说明或具名+默认双导出，
// color / option / transform 为一页多导出，均为手工维护，不在本脚本。
// 幂等：每次都用标准片段整体替换「引入」h2 到下一个 h2 之间的内容。
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const API_DIR = path.join(__dirname, "..", "docs", "pages", "api")

const zh = (s) => `<span class="zh-content">${s}</span>`
const en = (s) => `<span class="en-content">${s}</span>`
const bi = (z, e) => `<p>\n    ${zh(z)}\n    ${en(e)}\n</p>`

const h2Import = () => `<h2>
    ${zh("引入")}
    ${en("Import")}
</h2>`

const pre = (code) => `<pre tag="javascript">
${code}
</pre>`

// 主包模块：ESM 具名 + 默认聚合/CJS + 子路径默认
function mainSection(name, sub) {
    return `${h2Import()}
${bi(
    "推荐使用 ESM 具名导入，打包器可按需摇树：",
    "Use the named ESM import (recommended; bundlers can tree-shake):"
)}
${pre(`import { ${name} } from "vislite"`)}
${bi(
    "也可以使用默认聚合对象，或在 CommonJS 中解构：",
    "Or use the default aggregate object, or destructure in CommonJS:"
)}
${pre(`import VISLite from "vislite"
const { ${name} } = VISLite

// CommonJS
const { ${name} } = require("vislite")`)}
${bi(
    "若只想加载该模块，可使用子路径默认导入。子路径仅提供默认导出；需要具名写法时请从主包 vislite 导入：",
    "To load only this module, use the default subpath import. Subpaths expose a default export only; use the main package vislite for named imports:"
)}
${pre(`import ${name} from "vislite/${sub}"

// CommonJS
const ${name} = require("vislite/${sub}")`)}
`
}

// 独立子模块（不进主包）：仅子路径默认
function standaloneSection(name, sub) {
    return `${h2Import()}
${bi(
    "该模块是独立子模块，不包含在主包聚合中，请通过子路径默认导入：",
    "This is a standalone module not included in the main aggregate; import its default export from the subpath:"
)}
${pre(`import ${name} from "vislite/${sub}"

// CommonJS
const ${name} = require("vislite/${sub}")`)}
${bi(
    "子路径仅提供默认导出。",
    "The subpath exposes a default export only."
)}
`
}

// [html 文件, 导入标识符, 子路径名, 类型]
const MAIN = [
    ["animation", "animation", "animation"],
    ["assemble", "assemble", "assemble"],
    ["barLayout", "BarLayout", "BarLayout"],
    ["cardinal", "Cardinal", "Cardinal"],
    ["hermite", "Hermite", "Hermite"],
    ["mapCoordinate", "MapCoordinate", "MapCoordinate"],
    ["matrix4", "Matrix4", "Matrix4"],
    ["pieLayout", "PieLayout", "PieLayout"],
    ["ruler", "ruler", "ruler"],
    ["throttle", "throttle", "throttle"],
    ["treeLayout", "TreeLayout", "TreeLayout"],
    // 画笔 / WebGL（api 子目录）
    ["canvas/rawCanvas", "RawCanvas", "RawCanvas"],
    ["webgl/buffer", "Buffer", "Buffer"],
    ["webgl/getWebGLContext", "getWebGLContext", "getWebGLContext"],
    ["webgl/shader", "Shader", "Shader"],
    ["webgl/texture", "Texture", "Texture"],
]

const STANDALONE = [
    ["camera", "OrbitCamera", "camera"],
    ["orbit", "orbitControl", "orbit"],
]

const IMPORT_H2_RE = /<h2>\s*<span class="zh-content">引入(?:方式)?<\/span>[\s\S]*?<\/h2>[\s\S]*?(?=<h2)/

let changed = 0
for (const [file, name, sub, kind] of [
    ...MAIN.map((m) => [...m, "main"]),
    ...STANDALONE.map((m) => [...m, "standalone"]),
]) {
    const fp = path.join(API_DIR, `${file}.html`)
    let html = fs.readFileSync(fp, "utf8")
    const section = kind === "main" ? mainSection(name, sub) : standaloneSection(name, sub)

    if (!IMPORT_H2_RE.test(html)) {
        console.error(`✘ ${file}: 未找到「引入」h2 区块，跳过`)
        continue
    }
    html = html.replace(IMPORT_H2_RE, section)
    fs.writeFileSync(fp, html)
    changed++
    console.log(`✔ ${file} (${kind})`)
}

console.log(`\nupdated ${changed} pages`)
