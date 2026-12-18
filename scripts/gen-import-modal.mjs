// 把标准单 API 页的「引入」区间统一为：一行推荐 ESM + 「更多引入方式」按钮。
// 弹框内容由 docs/js/import-explain.js 按 data-* 生成（含 CJS/聚合/子路径/CDN/版本）。
//
// 不处理（需手工）：
//   - color（一页多 API，已手工）
//   - transform / option（一页多 API，需按函数拆分）
//   - coordTransform / geometry / pick（专属说明、双导出）
//   - canvas/import、svg/import（多端平台结构）
//   - canvas/rawCanvas（含跨端 WARN，需保留）
//
// 幂等：已含 data-import-more 的区间跳过。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_DIR = path.join(__dirname, "..", "docs", "pages", "api");

const zh = (s) => `<span class="zh-content">${s}</span>`;
const en = (s) => `<span class="en-content">${s}</span>`;

// [文件, 对外名/标题, 类型 main|standalone, ESM默认变量(standalone), since]
const PAGES = [
    // —— 主包模块（ESM 具名）——
    ["animation", "animation", "main"],
    ["assemble", "assemble", "main"],
    ["barLayout", "BarLayout", "main"],
    ["cardinal", "Cardinal", "main"],
    ["hermite", "Hermite", "main"],
    ["mapCoordinate", "MapCoordinate", "main"],
    ["matrix4", "Matrix4", "main"],
    ["pieLayout", "PieLayout", "main"],
    ["ruler", "ruler", "main"],
    ["throttle", "throttle", "main"],
    ["treeLayout", "TreeLayout", "main"],
    ["webgl/buffer", "Buffer", "main"],
    ["webgl/getWebGLContext", "getWebGLContext", "main"],
    ["webgl/shader", "Shader", "main"],
    ["webgl/texture", "Texture", "main"],

    // —— 独立子模块（2.1.0 新增，ESM 默认导入）——
    ["camera", "camera", "standalone", "OrbitCamera", "2.1.0"],
    ["orbit", "orbit", "standalone", "orbitControl", "2.1.0"],

    // —— 投影：进主包 ——
    ["eoap", "Eoap", "main"],
    ["mercator", "Mercator", "main"],
    ["orthographic", "Orthographic", "main", null, "2.1.0"],
    ["equirectangular", "Equirectangular", "main", null, "2.1.0"],
    ["albersEqualArea", "AlbersEqualArea", "main", null, "2.1.0"],
];

const H2_RE = /<h2[^>]*>(?:(?!<\/h2>)[\s\S])*?引入[\s\S]*?<\/h2>[\s\S]*?(?=<h2)/;

function block(file, name, kind, def, since) {
    const isMain = kind === "main";
    const importLine = isMain
        ? `import { ${name} } from "vislite"`
        : `import ${def || name} from "vislite/${name}"`;

    const attrs = [
        `data-import-more`,
        isMain ? `data-names="${name}"` : `data-main="0"`,
        `data-sub="${name}"`,
    ];
    if (!isMain) attrs.push(`data-default="${def || name}"`);
    if (since) attrs.push(`data-since="${since}"`);
    attrs.push(`data-title="${name}"`);

    return `<h2>
    ${zh("引入")}
    ${en("Import")}
</h2>
<pre tag="javascript">
${importLine}
</pre>
<button type="button" class="principle-btn" ${attrs.join(" ")}>
    ${zh("更多引入方式")}
    ${en("More import options")}
</button>
`;
}

let changed = 0;
let skipped = 0;

for (const [file, name, kind, def, since] of PAGES) {
    const fp = path.join(API_DIR, `${file}.html`);
    if (!fs.existsSync(fp)) {
        console.error(`✘ ${file}: 文件不存在`);
        skipped++;
        continue;
    }
    let html = fs.readFileSync(fp, "utf8");

    const m = html.match(H2_RE);
    if (!m) {
        console.error(`✘ ${file}: 未匹配到「引入」h2 区间`);
        skipped++;
        continue;
    }
    if (/data-import-more/.test(m[0])) {
        console.log(`– ${file}: 已是弹框形态，跳过`);
        skipped++;
        continue;
    }
    // 安全检查：区间内若有 warn/h3/其它按钮，不自动覆盖
    if (/<div class="warn"|<h3|<button/.test(m[0])) {
        console.error(`✘ ${file}: 引入区间含 warn/h3/button，需手工处理，跳过`);
        skipped++;
        continue;
    }

    html = html.replace(H2_RE, block(file, name, kind, def, since));
    fs.writeFileSync(fp, html);
    changed++;
    console.log(`✔ ${file} (${kind}${since ? `, ${since}` : ""})`);
}

console.log(`\nupdated ${changed}, skipped ${skipped}`);
