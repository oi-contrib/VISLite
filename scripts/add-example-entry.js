// 一次性维护脚本：为 examples.json 的每条示例补 entry（入口文件相对 docs 的路径）
// 用法: node scripts/add-example-entry.js [--check]
const fs = require("fs");
const path = require("path");

const docsRoot = path.resolve(__dirname, "..", "docs");
const jsonPath = path.join(docsRoot, "data", "examples.json");
const checkOnly = process.argv.includes("--check");

const list = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
let changed = 0;
const missing = [];

for (const item of list) {
    const dirEntry = path.join(docsRoot, "demo", "example", item.tag, "index.html");
    const legacyEntry = path.join(docsRoot, "demo", "example", item.tag + ".html");

    let entry = null;
    if (fs.existsSync(dirEntry)) entry = "demo/example/" + item.tag + "/index.html";
    else if (fs.existsSync(legacyEntry)) entry = "demo/example/" + item.tag + ".html";
    else { missing.push(item.tag); continue; }

    if (item.entry !== entry) {
        item.entry = entry;
        changed++;
    }
}

console.log("条目总数:", list.length, "生效变更:", changed);
if (missing.length) console.log("找不到入口:", missing.join(", "));

if (!checkOnly && changed) {
    fs.writeFileSync(jsonPath, JSON.stringify(list, null, 2) + "\n", "utf8");
    console.log("已写回", jsonPath);
}