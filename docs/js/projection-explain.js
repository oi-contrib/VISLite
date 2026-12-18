/**
 * 投影「计算原理」弹框。
 *
 * 每个 API 页通过按钮调用 openProjectionExplain('<file>')，
 * 按需拉取 ./explains/projection-<file>.html 注入弹层。
 * 复用 .explain-view/.panel 的视觉样式，与菜单里的解释弹层保持一致，
 * 但使用独立容器，避免影响既有 explain 菜单逻辑。
 */
(function () {
    function ensureRoot() {
        var root = document.getElementById("projection-explain-root");
        if (root) return root;

        root = document.createElement("div");
        root.className = "explain-view";
        root.id = "projection-explain-root";
        root.innerHTML =
            '<div class="panel" role="dialog" aria-modal="true" aria-label="计算原理">' +
            '<button type="button" aria-label="关闭" title="关闭">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" ' +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M18 6 6 18M6 6l12 12"></path></svg>' +
            "</button>" +
            '<div class="content" id="projection-explain-content"></div>' +
            "</div>";
        document.body.appendChild(root);

        var close = function () {
            root.style.display = "none";
        };
        root.querySelector("button").addEventListener("click", close);
        // 点击遮罩空白处关闭（点击面板内部不关闭）
        root.addEventListener("click", function (e) {
            if (e.target === root) close();
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && root.style.display === "block") close();
        });
        // 切换路由时收起，避免弹层残留
        window.addEventListener("hashchange", close);

        return root;
    }

    window.openProjectionExplain = function (file) {
        var root = ensureRoot();
        var box = document.getElementById("projection-explain-content");

        root.style.display = "block";
        box.scrollTop = 0;
        box.innerHTML =
            '<p style="color:var(--text-soft);padding:28px 0;text-align:center;">加载中…</p>';

        fetch("./explains/projection-" + encodeURIComponent(file) + ".html")
            .then(function (res) {
                if (!res.ok) throw new Error("HTTP " + res.status);
                return res.text();
            })
            .then(function (html) {
                box.innerHTML = html;
                // 代码高亮与表格包裹，和菜单解释弹层保持同一套处理
                if (window.pageby && typeof pageby.shader === "function") {
                    pageby.shader(box);
                }
                if (typeof wrapTables === "function") {
                    wrapTables(box);
                }
                box.scrollTop = 0;
            })
            .catch(function () {
                box.innerHTML =
                    '<p style="color:#dc2626;padding:28px 0;text-align:center;">' +
                    "原理内容加载失败，请稍后重试。</p>";
            });
    };
})();
