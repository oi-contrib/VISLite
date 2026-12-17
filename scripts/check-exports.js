#!/usr/bin/env node

/**
 * 校验对外导出清单一致性（发版前门禁）
 * 1、package/ 下每个模块目录，都能在 package/index.esm.ts 找到同名具名导出，且路径为 ./目录/index
 * 2、package/index.ts 的默认聚合对象包含每个模块，并有同名 import
 * 3、types/index.d.ts 导出了同名类型
 * 4、具名入口保留默认导出（import VISLite from "vislite" 仍然可用）
 * 5、三份清单都不能出现不存在的模块或拼写错误
 */

const fs = require("fs")
const path = require("path")

const rootDir = path.join(__dirname, "..")
const packageDir = path.join(rootDir, "package")

// 独立子路径模块：只通过 "vislite/<name>" 引入，不进入主包聚合对象与具名导出
const standaloneModules = require("../build/standalone-modules.js")
const isStandalone = name => standaloneModules.indexOf(name) >= 0

const moduleDirs = fs.readdirSync(packageDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()

const readPackageFile = file => fs.readFileSync(path.join(packageDir, file), "utf-8")
const esmSource = readPackageFile("index.esm.ts")
const mainSource = readPackageFile("index.ts")
const typeSource = fs.readFileSync(path.join(rootDir, "types", "index.d.ts"), "utf-8")

// 历史例外：聚合对象里的 RawCanvas 直接引用底层实现，而不是 package/RawCanvas 包装
const importExceptions = {
    RawCanvas: "../src/common/canvas/index"
}

const errors = []

function fail(message) {
    errors.push(message)
}

function matchAll(source, regExp) {
    const result = []
    let match
    regExp.lastIndex = 0
    while ((match = regExp.exec(source)) !== null) {
        result.push(match)
    }
    return result
}

// 1. 具名 ESM 入口
const esmExports = new Map()
matchAll(esmSource, /export\s*\{\s*default\s+as\s+(\w+)\s*\}\s*from\s*"(\S+?)"/g).forEach(match => {
    const name = match[1]
    const from = match[2]

    if (esmExports.has(name)) {
        fail(`package/index.esm.ts 重复导出：${name}`)
    }
    if (from !== `./${name}/index`) {
        fail(`package/index.esm.ts 中 ${name} 的路径应为 "./${name}/index"，实际是 "${from}"`)
    }
    esmExports.set(name, from)
})

moduleDirs.forEach(dir => {
    if (isStandalone(dir)) {
        if (esmExports.has(dir)) {
            fail(`package/${dir} 是独立子路径模块，不应出现在 package/index.esm.ts 的具名导出中`)
        }
        return
    }
    if (!esmExports.has(dir)) {
        fail(`package/${dir} 缺少具名导出（package/index.esm.ts 未导出 ${dir}）`)
    }
})

esmExports.forEach((_, name) => {
    if (moduleDirs.indexOf(name) < 0) {
        fail(`package/index.esm.ts 导出了不存在的模块：${name}`)
    }
})

if (!/export\s*\{\s*default\s*\}\s*from\s*"\.\/index"/.test(esmSource)) {
    fail(`package/index.esm.ts 缺少默认导出（应为 export { default } from "./index"）`)
}

// 2. 默认聚合对象
const objectStart = mainSource.indexOf("export default {")
if (objectStart < 0) {
    fail("package/index.ts 缺少 export default { ... } 聚合对象")
}

const aggregateKeys = matchAll(mainSource.slice(objectStart), /^\s{4}(\w+)(?:,)?\r?$/gm).map(match => match[1])
const imports = new Map()
matchAll(mainSource, /^import\s+(\w+)\s+from\s+"(\S+)"/gm).forEach(match => {
    imports.set(match[1], match[2])
})

aggregateKeys.forEach(key => {
    if (key !== key.trim()) return
    if (isStandalone(key)) {
        fail(`package/index.ts 聚合对象不应包含独立子路径模块：${key}`)
        return
    }
    if (!imports.has(key)) {
        fail(`package/index.ts 聚合对象中的 ${key} 没有对应的 import`)
    }
    const expected = importExceptions[key] || `./${key}/index`
    if (imports.has(key) && imports.get(key) !== expected) {
        fail(`package/index.ts 中 ${key} 的导入路径应为 "${expected}"，实际是 "${imports.get(key)}"`)
    }
    if (moduleDirs.indexOf(key) < 0) {
        fail(`package/index.ts 聚合对象包含不存在的模块：${key}`)
    }
})

moduleDirs.forEach(dir => {
    if (isStandalone(dir)) return
    if (aggregateKeys.indexOf(dir) < 0) {
        fail(`package/${dir} 未出现在 package/index.ts 的聚合对象中`)
    }
})

// 3. 类型定义
const typeExports = new Set(
    matchAll(typeSource, /^export\s+(?:let|const|var|class|function)\s+(\w+)/gm).map(match => match[1])
)
moduleDirs.forEach(dir => {
    if (isStandalone(dir)) {
        // 独立模块需要自己的类型文件，并且不能被合并进 types/index.d.ts
        const standaloneTypeFile = path.join(rootDir, "types", dir + ".d.ts")
        if (!fs.existsSync(standaloneTypeFile)) {
            fail(`独立子路径模块 types/${dir}.d.ts 不存在`)
        }
        if (typeExports.has(dir)) {
            fail(`types/index.d.ts 不应导出独立子路径模块：${dir}`)
        }
        return
    }
    if (!typeExports.has(dir)) {
        fail(`types/index.d.ts 缺少类型导出：${dir}`)
    }
})

// 汇总输出
if (errors.length > 0) {
    console.error("✘ 导出清单校验失败：")
    errors.forEach(error => console.error(`    - ${error}`))
    process.exit(1)
}

console.log(`✔ 导出清单校验通过：${moduleDirs.length} 个模块，ESM 具名导出 / 默认聚合 / 类型定义三处一致`)
