#!/usr/bin/env node

/**
 * VISLite 发布编排脚本
 * ------------------------------------------------------------
 * 1、`--mode=error`：挂在 prepublishOnly 上，拦截直接执行 npm publish
 * 2、`--mode=publish`：`npm run publish` 使用，负责按顺序发布 vislite 与 @vislite/cli
 *
 * 说明：根包 vislite 本身需要发布，npm 在上传成功后会执行同名 publish 生命周期，
 * 因此内层统一使用 `--ignore-scripts`，既避免递归，也不会绕过 prepublishOnly 的拦截。
 *
 * 2026年11月25日 于南京
 */

const { spawnSync } = require("child_process")
const { join } = require("path")
const fs = require("fs")

const rootDir = join(__dirname, "..")

// 发布统一指向官方 registry，避免本机安装镜像（如 npmmirror）导致发布失败
// 需要其它仓库时通过 VISLITE_REGISTRY 覆盖
const registry = process.env.VISLITE_REGISTRY || "https://registry.npmjs.org"

// 发布顺序：被依赖的包在前
const packages = [
    { name: "vislite", dir: rootDir },
    { name: "@vislite/cli", dir: join(rootDir, "cli") }
]

// vislite 包里不允许出现的目录（防止 files 配置遗漏）
const forbiddenDirs = ["src/", "package/", "build/", "docs/", "test/", "bin/", "skills/", "scripts/"]

const color = {
    red: (text) => `\x1b[31m${text}\x1b[0m`,
    green: (text) => `\x1b[32m${text}\x1b[0m`,
    yellow: (text) => `\x1b[33m${text}\x1b[0m`,
    blue: (text) => `\x1b[36m${text}\x1b[0m`
}

let argv = process.argv.slice(2)
let mode = "error"
let isDryRun = false
let skipVerify = false

for (let i = 0; i < argv.length; i++) {
    if (argv[i].indexOf("--mode=") === 0) mode = argv[i].slice("--mode=".length)
    else if (argv[i] === "--mode") mode = argv[++i]
    else if (argv[i] === "--dry-run") isDryRun = true
    else if (argv[i] === "--skip-verify") skipVerify = true
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, "utf-8"))
}

// 直接 npm publish 会被拦截到这里
if (mode === "error") {
    const version = readJson(join(rootDir, "package.json")).version
    console.log(color.red(`
✘ 请勿直接执行 npm publish

当前版本：v${version}
请使用统一发布命令：

    npm run publish -- --dry-run     # 演练
    npm run publish                  # 发布
`))
    process.exit(1)
}

if (mode !== "publish") {
    console.error(color.red(`✘ 未知模式：${mode}`))
    process.exit(1)
}

// Windows 上 npm 实际是 npm.cmd，Node 18.20 / 20.12 起
// spawn(shell:false) 直接执行 .cmd 会抛 ENOENT / EINVAL，
// 导致 whoami、pack、publish 全部"静默失败"，从而误报"未登录 npm"。
// 因此 Windows 下统一走 shell。
const isWindows = process.platform === "win32"

function run(command, args, options = {}) {
    return spawnSync(command, args, Object.assign({
        stdio: "inherit",
        cwd: rootDir,
        env: process.env,
        shell: isWindows
    }, options))
}

function capture(command, args, options = {}) {
    return spawnSync(command, args, Object.assign({
        cwd: rootDir,
        env: process.env,
        encoding: "utf-8",
        shell: isWindows
    }, options))
}

// 版本号推导 dist-tag：2.0.0-next.1 -> next，2.0.0-beta.0 -> beta
function getDistTag(version) {
    const matched = version.match(/^\d+\.\d+\.\d+-([0-9A-Za-z]+)(?:\.|$)/)
    return matched ? matched[1] : null
}

// 编码 scoped 包名：@vislite/cli -> @vislite%2Fcli
function encodeName(name) {
    return name.charAt(0) === "@"
        ? "@" + encodeURIComponent(name.slice(1))
        : encodeURIComponent(name)
}

function isPublished(name, version) {
    try {
        const result = capture("curl", ["-sf", `${registry}/${encodeName(name)}/${version}`])
        if (result.status === 0 && result.stdout) return true
    } catch (e) {
        // ignore
    }

    const view = capture("npm", ["view", `${name}@${version}`, "version", "--registry", registry])
    return view.status === 0 && String(view.stdout).trim() !== ""
}

function checkVersionLock() {
    const versions = packages.map(item => {
        const version = readJson(join(item.dir, "package.json")).version
        return { name: item.name, version }
    })

    const first = versions[0].version
    for (const item of versions) {
        if (item.version !== first) {
            console.error(color.red(`✘ 版本不一致：${item.name}@${item.version}，vislite@${first}`))
            console.error(color.yellow("提示：两个包必须版本锁步，请先同时修改版本号。"))
            process.exit(1)
        }
    }

    console.log(color.green(`✔ 版本锁步：v${first}`))
    return first
}

function checkPackages() {
    for (const item of packages) {
        const result = capture("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: item.dir })
        if (result.status !== 0) {
            console.error(color.red(`✘ ${item.name} 打包预检失败`))
            console.error(result.stderr)
            process.exit(1)
        }

        let info
        try {
            info = JSON.parse(result.stdout)
        } catch (e) {
            console.error(color.red(`✘ 无法解析 ${item.name} 的打包预检结果`))
            console.error(result.stdout)
            process.exit(1)
        }

        const packed = info[0]
        const files = (packed.files || []).map(file => file.path)

        if (item.name === "vislite") {
            const badFiles = files.filter(file => forbiddenDirs.some(dir => file.indexOf(dir) === 0))
            if (badFiles.length > 0) {
                console.error(color.red(`✘ vislite 包内出现不该发布的文件：`))
                badFiles.slice(0, 20).forEach(file => console.error(`    - ${file}`))
                process.exit(1)
            }
        }

        console.log(color.green(`✔ ${item.name} 预检通过：${files.length} 个文件，${(packed.size / 1024).toFixed(1)} kB`))
    }
}

function publishPackage(item, version) {
    if (isPublished(item.name, version)) {
        console.log(color.yellow(`⏭ ${item.name}@${version} 已存在，跳过`))
        return true
    }

    const tag = getDistTag(version)
    const args = ["publish", "--ignore-scripts", "--auth-type=web", "--registry", registry]

    if (item.name.charAt(0) === "@") args.push("--access", "public")
    if (tag) args.push("--tag", tag)
    if (isDryRun) args.push("--dry-run")

    console.log(color.blue(`\n> 发布 ${item.name}@${version}${tag ? `（tag: ${tag}）` : ""}${isDryRun ? "（演练）" : ""}\n`))

    const result = run("npm", args, { cwd: item.dir })

    if (result.status !== 0) {
        console.error(color.red(`\n✘ ${item.name}@${version} 发布失败`))
        console.error(color.yellow("已成功发布的包在重跑时会自动跳过，修复问题后重新执行 npm run publish 即可。"))
        process.exit(result.status || 1)
    }

    return true
}

// 发布后轮询 registry 确认版本可被解析（最多 5 分钟）
async function verify(name, version) {
    if (isDryRun || skipVerify) return

    console.log(color.blue(`> 校验 ${name}@${version} 是否已同步...`))

    for (let index = 0; index < 20; index++) {
        if (isPublished(name, version)) {
            console.log(color.green(`✔ ${name}@${version} 已同步`))
            return
        }
        await new Promise(resolve => setTimeout(resolve, 15000))
    }

    console.error(color.yellow(`⚠ 5 分钟内未在 registry 查到 ${name}@${version}，请稍后手动确认`))
}

function checkLogin() {
    if (isDryRun) return

    const result = capture("npm", ["whoami", "--registry", registry])
    if (result.error || result.status !== 0 || !String(result.stdout).trim()) {
        console.error(color.red(`✘ 未登录 npm（${registry}），请先执行：`))
        console.error(color.yellow(`    npm login --registry ${registry}`))
        // 把真实错误打出来，避免 ENOENT / EINVAL 之类的调用失败被误读成"没登录"
        if (result.error) console.error(color.yellow(`  底层错误：${result.error.code || result.error.message}`))
        if (result.stderr) console.error(String(result.stderr).trim())
        process.exit(1)
    }
    console.log(color.green(`✔ 已登录：${String(result.stdout).trim()}`))
}

async function main() {
    console.log(color.blue(`
========================================
VISLite 发布${isDryRun ? "（演练）" : ""}
========================================
`))

    checkLogin()

    const version = checkVersionLock()
    checkPackages()

    for (const item of packages) {
        publishPackage(item, version)
        await verify(item.name, version)
    }

    console.log(color.green(`
✔ 发布完成：v${version}

后续步骤：
    git push
    git push --tags
`))
}

main().catch((e) => {
    console.error(color.red("✘ 发布异常"))
    console.error(e)
    process.exit(1)
})
