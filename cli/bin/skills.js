const { join, resolve } = require("path");
const { readdirSync } = require("fs");
const { copyDisk } = require("oipage/nodejs/disk/index");
const packageValue = require("../package.json");

module.exports = function (config) {
    let isForce = false;
    let copyTarget;
    let isList = false;

    for (let i = 0; i < config.value.length; i++) {
        const item = config.value[i];
        if (item.name === "--force") isForce = true;
        else if (item.name === "--copy") copyTarget = item.value[0];
        else if (item.name === "--list") isList = true;
    }

    const skillsRoot = join(__dirname, "../skills");
    const skills = readdirSync(skillsRoot);

    // 列出内置 skills
    if (isList) {
        console.log(`\n@vislite/cli@v${packageValue.version} 内置 skills：\n`);
        skills.forEach(name => console.log(`    - ${name}`));
        console.log("");
        return;
    }

    // 缺少目标目录时给出明确提示，而不是抛出难以理解的 TypeError
    if (copyTarget === undefined) {
        console.log("\x1b[31m\n✘ 缺少复制目标目录：vislite-cli skills --copy ./skills\n\x1b[0m");
        process.exitCode = 1;
        return;
    }

    const targetRoot = resolve(join(process.cwd(), copyTarget));

    // 防止在包根目录执行时把 skills 复制回自己
    if (targetRoot === resolve(skillsRoot) || targetRoot === resolve(join(skillsRoot, ".."))) {
        console.log("\x1b[31m\n✘ 复制目标不能是 CLI 自身的 skills 目录\n\x1b[0m");
        process.exitCode = 1;
        return;
    }

    for (let skillName of skills) {
        copyDisk(join(skillsRoot, skillName), join(targetRoot, skillName), isForce);
    }

    console.log(`\n✔ skills 已复制到 ${targetRoot}（版本 v${packageValue.version}）\n`);
};
