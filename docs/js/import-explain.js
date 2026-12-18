/**
 * API「更多引入方式」弹框。
 *
 * 每个 API 的推荐写法只在页面上保留一行 ESM，点击「更多引入方式」后，
 * 由本脚本按按钮上的 data-* 配置生成完整写法（默认聚合 / CommonJS / 子路径 / CDN）。
 *
 * 按钮配置：
 *   data-names      主包具名导出，逗号分隔（如 "rotate,move,scale"）；为空表示独立子模块
 *   data-sub        子路径名 / CDN 全局属性名，默认取第一个 name（如 camera）
 *   data-default    子路径 ESM 默认导入的变量名，默认取 sub（camera 模块为 OrbitCamera）
 *   data-main       "1" 主包模块（默认）；"0" 独立子模块
 *   data-named-sub  "1" 子路径同时支持具名导入（目前仅 CoordTransform）
 *   data-since      该模块/API 自身的起始版本（如 "2.1.0"）；设置后所有引入方式都标注该版本
 *   data-title      弹框标题，默认取第一个 name 或 sub
 *
 * 版本口径：
 *   - 主包 UMD / CDN script：1.x 起
 *   - 具名 ESM、默认聚合、CommonJS、exports 子路径：2.0.0 起（教程口径）
 *   - 2.1.0 新增的独立模块（color/camera/orbit/geometry/pick 等）：全部方式 2.1.0 起
 */
(function () {
    var CDN_VERSION = "2.1.0-alpha.0";

    function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function zh(z, e) {
        return '<span class="zh-content">' + z + "</span>" +
            '<span class="en-content">' + e + "</span>";
    }

    function code(block) {
        return '<pre tag="javascript">\n' + esc(block) + "\n</pre>";
    }

    function badge(version) {
        if (!version) return "";
        return '<span class="import-since" title="该引入方式的起始版本">' +
            esc(version) + "+</span>";
    }

    function h3(z, e, version) {
        return "<h3>" + zh(z, e) + badge(version) + "</h3>";
    }

    function p(z, e) {
        return "<p>" + zh(z, e) + "</p>";
    }

    function parseConfig(btn) {
        var ds = btn.dataset;
        var names = (ds.names || "").split(",").map(function (s) {
            return s.trim();
        }).filter(Boolean);
        var sub = ds.sub || names[0] || "";
        var defaultName = ds.default || sub;
        var main = ds.main !== "0";
        var namedSub = ds.namedSub === "1";
        var since = ds.since || "";
        var title = ds.title || names[0] || sub;
        return {
            names: names, sub: sub, defaultName: defaultName,
            main: main, namedSub: namedSub, since: since, title: title
        };
    }

    // 某一种引入方式的起始版本
    function sinceFor(kind, cfg) {
        if (cfg.since) return cfg.since;
        if (kind === "cdn-main") return "1.x";
        return "2.0.0";
    }

    function buildHtml(cfg) {
        var out = [];
        out.push("<header>" + zh(cfg.title, cfg.title) + "</header>");

        if (cfg.main) {
            var named = cfg.names.join(", ");
            var esmSince = sinceFor("esm", cfg);
            var cjsSince = sinceFor("cjs", cfg);
            var subSince = sinceFor("sub", cfg);
            var cdnSince = sinceFor("cdn-main", cfg);

            out.push(h3("ESM 具名导入（推荐）", "Named ESM import (recommended)", esmSince));
            out.push(code("import { " + named + ' } from "vislite"'));

            out.push(h3("默认聚合对象 / CommonJS", "Default aggregate / CommonJS", cjsSince));
            out.push(code(
                'import VISLite from "vislite"\n' +
                "const { " + named + " } = VISLite\n\n" +
                "// CommonJS\n" +
                'const { ' + named + ' } = require("vislite")'
            ));

            out.push(h3("子路径默认导入", "Default subpath import", subSince));
            out.push(p(
                "若只想加载该模块，可使用同名子路径。子路径仅提供默认导出；需要具名写法时请从主包 vislite 导入。",
                "To load only this module, use its same-named subpath. Subpaths expose a default export only; use the main vislite package for named imports."
            ));
            var subLines = cfg.names.map(function (n) {
                return 'import ' + n + ' from "vislite/' + n + '"';
            });
            subLines.push("");
            cfg.names.forEach(function (n) {
                subLines.push("// CommonJS");
                subLines.push('const ' + n + ' = require("vislite/' + n + '")');
            });
            out.push(code(subLines.join("\n")));

            out.push(h3("CDN script 标签", "CDN script tag", cdnSince));
            out.push(p(
                "浏览器中可直接通过 script 标签引入主包，全局对象为 VISLite：",
                "In the browser you can load the main bundle via a script tag; the global object is VISLite:"
            ));
            out.push(code(
                '<script src="https://cdn.jsdelivr.net/npm/vislite@' + CDN_VERSION +
                '/lib/index.umd.min.js"><\/script>\n' +
                "<script>\n" +
                "  const { " + named + " } = VISLite\n" +
                "<\/script>"
            ));
            out.push(p(
                "若只需要单个模块，也可以引入该模块的 UMD 产物，全局为 VISLite." + cfg.sub + "：",
                "To load a single module, use its UMD build; the global is VISLite." + cfg.sub + ":"
            ));
            out.push(code(
                '<script src="https://cdn.jsdelivr.net/npm/vislite@' + CDN_VERSION +
                '/lib/' + cfg.sub + '/index.umd.min.js"><\/script>\n' +
                "<script>\n" +
                "  const " + cfg.names[0] + " = VISLite." + cfg.sub + "\n" +
                "<\/script>"
            ));
        } else {
            var esmSince = sinceFor("esm", cfg);
            var cjsSince = sinceFor("cjs", cfg);
            var cdnSince = sinceFor("cdn-sub", cfg);

            out.push(p(
                "该模块是独立子模块，不包含在主包聚合中，请通过子路径导入。",
                "This is a standalone module not included in the main aggregate; import it from its subpath."
            ));

            out.push(h3("ESM 默认导入", "Default ESM import", esmSince));
            out.push(code('import ' + cfg.defaultName + ' from "vislite/' + cfg.sub + '"'));

            out.push(h3("CommonJS", "CommonJS", cjsSince));
            out.push(code('const ' + cfg.defaultName + ' = require("vislite/' + cfg.sub + '")'));

            out.push(h3("CDN script 标签", "CDN script tag", cdnSince));
            out.push(p(
                "浏览器中可直接引入该模块的 UMD 产物，全局为 VISLite." + cfg.sub + "：",
                "In the browser, load the module's UMD build directly; the global is VISLite." + cfg.sub + ":"
            ));
            out.push(code(
                '<script src="https://cdn.jsdelivr.net/npm/vislite@' + CDN_VERSION +
                '/lib/' + cfg.sub + '/index.umd.min.js"><\/script>\n' +
                "<script>\n" +
                "  const " + cfg.defaultName + " = VISLite." + cfg.sub + "\n" +
                "<\/script>"
            ));

            if (cfg.namedSub && cfg.names.length) {
                out.push(h3("具名导入", "Named imports", esmSince));
                out.push(code(
                    "import { " + cfg.names.join(", ") + ' } from "vislite/' + cfg.sub + '"'
                ));
                out.push(p(
                    "该子路径同时提供默认导出（包含全部函数的对象）与具名导出；CommonJS 中可直接从默认对象解构。",
                    "This subpath provides both a default export (an object containing all functions) and named exports; in CommonJS you can destructure from the default object."
                ));
            } else {
                out.push(p(
                    "子路径仅提供默认导出。",
                    "The subpath exposes a default export only."
                ));
            }
        }

        return out.join("\n");
    }

    function ensureRoot() {
        var root = document.getElementById("import-explain-root");
        if (root) return root;

        root = document.createElement("div");
        root.className = "explain-view";
        root.id = "import-explain-root";
        root.innerHTML =
            '<div class="panel" role="dialog" aria-modal="true" aria-label="更多引入方式">' +
            '<button type="button" aria-label="关闭" title="关闭">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" ' +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M18 6 6 18M6 6l12 12"></path></svg>' +
            "</button>" +
            '<div class="content" id="import-explain-content"></div>' +
            "</div>";
        document.body.appendChild(root);

        var close = function () {
            root.style.display = "none";
        };
        root.querySelector("button").addEventListener("click", close);
        root.addEventListener("click", function (e) {
            if (e.target === root) close();
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && root.style.display === "block") close();
        });
        window.addEventListener("hashchange", close);

        return root;
    }

    document.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("[data-import-more]") : null;
        if (!btn) return;

        var root = ensureRoot();
        var box = document.getElementById("import-explain-content");
        box.innerHTML = buildHtml(parseConfig(btn));
        root.style.display = "block";
        box.scrollTop = 0;

        if (window.pageby && typeof pageby.shader === "function") {
            pageby.shader(box);
        }
    });
})();
