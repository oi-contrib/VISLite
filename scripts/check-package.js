#!/usr/bin/env node

/**
 * 校验 npm 包内容（发版前门禁）
 * 1、vislite 不能包含构建源码、文档、测试、CLI 等目录
 * 2、vislite 必须包含运行期必需目录
 * 3、.mailmap 必须被打包
 */

const { spawnSync } = require("child_process")
const { join } = require("path")

const rootDir = join(__dirname, "..")

const forbidden = ["src/", "package/", "build/", "docs/", "test/", "bin/", "skills/", "scripts/"]
const required = ["lib/index.umd.min.js", "lib/index.es.js", "types/index.d.ts", "miniprogram/", "minialipay/", "uni-app/", ".mailmap"]

// Windows 下 npm 是 npm.cmd，直接 spawn 会 ENOENT / EINVAL，需交给 shell 解析
const result = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: rootDir,
    encoding: "utf-8",
    shell: process.platform === "win32"
})

if (result.error) {
    console.error("✘ 无法执行 npm pack：" + result.error.message)
    process.exit(1)
}

if (result.status !== 0) {
    console.error(result.stderr || ("✘ npm pack 退出码 " + result.status))
    process.exit(1)
}

const packed = JSON.parse(result.stdout)[0]
const files = (packed.files || []).map(file => file.path)

const badFiles = files.filter(file => forbidden.some(dir => file.indexOf(dir) === 0))
if (badFiles.length > 0) {
    console.error("✘ vislite 包内出现不该发布的文件：")
    badFiles.slice(0, 20).forEach(file => console.error(`    - ${file}`))
    process.exit(1)
}

const missing = required.filter(item => !files.some(file => file === item || file.indexOf(item) === 0))
if (missing.length > 0) {
    console.error("✘ vislite 包内缺少必需文件：")
    missing.forEach(item => console.error(`    - ${item}`))
    process.exit(1)
}

console.log(`✔ vislite 包内容校验通过：${files.length} 个文件，${(packed.size / 1024).toFixed(1)} kB`)
