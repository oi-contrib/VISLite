#!/usr/bin/env node

/**
 * VISLite 版本号同步脚本
 * ------------------------------------------------------------
 * 单一来源：仓库根 package.json 的 version。
 * 执行 npm install（postinstall）或 npm run sync:version 后，把根版本号
 * 幂等地同步到以下白名单位置：
 *
 *   1、cli/package.json          version
 *   2、cli/package.json          peerDependencies.vislite（跟随主版本：^MAJOR.0.0-0）
 *   3、docs/js/system.js         window.VISLite_system.version
 *
 * 注意：
 *   - 只改上述白名单字段，不碰 package-lock.json、test/、CHANGELOG、
 *     docs/pages 中的历史 API 版本标注与 lib/ 构建产物。
 *   - 目标版本已与根一致时跳过写盘，避免每次安装产生无意义的 diff。
 *   - 纯本地执行，无网络依赖。
 *
 * 2026年11月25日 于南京
 */

const { readFileSync, writeFileSync } = require("fs")
const { join } = require("path")

const rootDir = join(__dirname, "..")

const color = {
  red: (text) => `\x1b[31m${text}\x1b[0m`,
  green: (text) => `\x1b[32m${text}\x1b[0m`,
  yellow: (text) => `\x1b[33m${text}\x1b[0m`,
  blue: (text) => `\x1b[36m${text}\x1b[0m`
}

// 语义化版本：MAJOR.MINOR.PATCH[-prerelease][+build]
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf-8"))
}

function writeJson(file, data) {
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf-8")
}

function fail(message) {
  console.error(color.red(`✘ ${message}`))
  process.exit(1)
}

// 根版本号作为唯一来源
const rootPkgPath = join(rootDir, "package.json")
const rootPkg = readJson(rootPkgPath)
const version = rootPkg.version

if (!version || !SEMVER_RE.test(version)) {
  fail(`根 package.json 的 version 不是合法语义化版本：${version}`)
}

const major = version.match(/^(\d+)/)[1]
// peerDependencies 跟随主版本：2.0.0-next.1 -> ^2.0.0-0，3.0.0 -> ^3.0.0-0
const peerRange = `^${major}.0.0-0`

let changed = false

// 1、同步 @vislite/cli 包
const cliPkgPath = join(rootDir, "cli", "package.json")
const cliPkg = readJson(cliPkgPath)

if (cliPkg.version !== version) {
  console.log(color.yellow(`• cli/package.json：version ${cliPkg.version} → ${version}`))
  cliPkg.version = version
  changed = true
}

cliPkg.peerDependencies = cliPkg.peerDependencies || {}
if (cliPkg.peerDependencies.vislite !== peerRange) {
  console.log(color.yellow(`• cli/package.json：peerDependencies.vislite ${cliPkg.peerDependencies.vislite} → ${peerRange}`))
  cliPkg.peerDependencies.vislite = peerRange
  changed = true
}

if (changed) {
  writeJson(cliPkgPath, cliPkg)
}

// 2、同步文档站运行时版本（docs/js/system.js）
const systemPath = join(rootDir, "docs", "js", "system.js")
const systemSource = readFileSync(systemPath, "utf-8")
const systemTemplate = `window.VISLite_system = {
    "version": "${version}"
};
`

if (systemSource.replace(/\s/g, "") !== systemTemplate.replace(/\s/g, "")) {
  console.log(color.yellow(`• docs/js/system.js：version → ${version}`))
  writeFileSync(systemPath, systemTemplate, "utf-8")
  changed = true
}

if (changed) {
  console.log(color.green(`✔ 版本已同步：v${version}（peer 范围 ${peerRange}）`))
} else {
  console.log(color.blue(`✔ 版本已一致：v${version}，无需改动`))
}
