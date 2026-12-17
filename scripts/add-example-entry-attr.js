// 一次性维护脚本：给 <example tag="..."> 补 entry 属性，避免加载时先探测目录产生 404
// 规则：demo/<tag>/index.html 存在 → entry="demo/<tag>/index.html"
//       demo/<tag>.html 存在      → entry="demo/<tag>.html"
//       都不存在 → 跳过并报告
// 用法: node scripts/add-example-entry-attr.js [--check]
const fs = require("fs");
const path = require("path");

const docsRoot = path.resolve(__dirname, "..", "docs");
const pagesRoot = path.join(docsRoot, "pages");
const checkOnly = process.argv.includes("--check");

function walk(dir, out) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) walk(full, out);
        else if (/\.html$/i.test(name)) out.push(full);
    }
    return out;
}

const files = walk(pagesRoot, []);
let total = 0, touched = 0;
const missing = [];

for (const file of files) {
    let text = fs.readFileSync(file, "utf8");
    const before = text;

    text = text.replace(/<example\b([^>]*)>/g, function (whole, attrs) {
        if (/\bentry=/.test(attrs)) return whole;

        const tagMatch = /\btag=["']([^"']+)["']/.exec(attrs);
        if (!tagMatch) return whole;
        const tag = tagMatch[1];
        total++;

        const dirEntry = path.join(docsRoot, "demo", tag, "index.html");
        const legacyEntry = path.join(docsRoot, "demo", tag + ".html");

        let entry = null;
        if (fs.existsSync(dirEntry)) entry = "demo/" + tag + "/index.html";
        else if (fs.existsSync(legacyEntry)) entry = "demo/" + tag + ".html";
        else { missing.push(tag + "  (" + path.relative(docsRoot, file) + ")"); return whole; }

        return "<example" + attrs.replace(/\s*\/?$/, "") + ' entry="' + entry + '">';
    });

    if (text !== before) {
        touched++;
        if (!checkOnly) fs.writeFileSync(file, text, "utf8");
    }
}

console.log("example 标签:", total, "涉及文件变更:", touched);
if (missing.length) console.log("找不到入口:\n  " + missing.join("\n  "));