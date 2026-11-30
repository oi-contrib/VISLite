const { join, dirname, resolve } = require("path");
const { existsSync, readFileSync } = require("fs");
const { copyDisk, readPlain, writePlain, deleteDisk } = require("oipage/nodejs/disk/index");

// 查找项目中安装的 vislite（v2.0.0 起 CLI 与库分离，组件构建需要读取项目内的库）
function findVisLiteRoot() {

    // 1、项目内安装的 vislite
    try {
        const packagePath = require.resolve("vislite/package.json", { paths: [process.cwd()] });
        return dirname(packagePath);
    } catch (e) {
        // 忽略，继续尝试仓库内直跑
    }

    // 2、在 VISLite 仓库内直接运行（cli 与库同级）
    const repoRoot = resolve(join(__dirname, "..", ".."));
    if (
        existsSync(join(repoRoot, "minialipay")) &&
        existsSync(join(repoRoot, "lib")) &&
        JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf-8")).name === "vislite"
    ) {
        return repoRoot;
    }

    return null;
}

module.exports = function () {
    const packagePath = findVisLiteRoot();

    if (!packagePath) {
        throw new Error("VISLite 未安装：请先在当前项目中安装 vislite（npm i -D vislite），再执行本命令。");
    }

    const componentPath = join(packagePath, "minialipay");
    const rawCanvasPath = join(packagePath, "lib", "RawCanvas");
    const targetPath = join(process.cwd(), "components", "vislite");

    if (!existsSync(componentPath) || !existsSync(join(rawCanvasPath, "index.es.min.js"))) {
        throw new Error("VISLite Alipay Mini Program build files are missing. Reinstall or rebuild vislite before running this command.");
    }

    if (existsSync(targetPath)) {
        deleteDisk(targetPath);
    }

    copyDisk(componentPath, join(targetPath, "minialipay"));
    copyDisk(rawCanvasPath, join(targetPath, "lib", "RawCanvas"));

    writePlain(join(targetPath, "lib", "RawCanvas", "index.es.d.ts"), readPlain(join(targetPath, "lib", "RawCanvas", "index.es.d.ts")).replace("../../types/index", "vislite/types/index"));

    console.log(`Alipay Mini Program component built in ${targetPath}`);
};
