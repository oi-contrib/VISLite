/**
 * 公共工具：悬浮标记 + 参考线
 * --------------------------------------------------------
 * 与画笔无关：只操作 DOM，Canvas / SVG / WebGL 场景都可以用。
 * 本文件只负责标记和参考线；提示框本身由 tooltip.js 提供。
 *
 * 依赖：
 *   <script src="./tools/common/tooltip.js"></script>
 *   <script src="./tools/common/hover.js"></script>
 *
 * 用法：
 *   var hover = window.createChartHover(content, function (x, y, rect) {
 *       // 返回 null 表示没有命中
 *       return {
 *           x: 120, y: 80,          // 标记位置（content 内部坐标）
 *           html: "<label>3 月</label><span>销售额：200 万元</span>",
 *           color: "#3f6cf6",       // 可选，标记颜色
 *           guide: { x: 120, top: 60, height: 300 } // 可选，竖向参考线
 *       };
 *   });
 *
 *   hover.hide();
 *   hover.destroy();
 */
(function () {

    var STYLE_ID = "vislite-chart-hover-style";

    var removeNode = function (node) {
        if (node && node.parentNode) node.parentNode.removeChild(node);
    };

    var injectStyle = function () {
        if (document.getElementById(STYLE_ID)) return;

        var styleEl = document.createElement("style");
        styleEl.id = STYLE_ID;
        styleEl.textContent = [
            ".chart-hover-marker{",
            "    position:absolute;display:none;width:14px;height:14px;margin:-7px 0 0 -7px;",
            "    border:2px solid #3f6cf6;border-radius:50%;background:rgba(255,255,255,.45);",
            "    pointer-events:none;z-index:12;box-sizing:border-box;",
            "}",
            ".chart-hover-guide{",
            "    position:absolute;display:none;width:1px;background:rgba(63,108,246,.35);",
            "    pointer-events:none;z-index:11;",
            "}"
        ].join("\n");

        document.head.appendChild(styleEl);
    };

    window.createChartHover = function (content, find) {
        if (!content || typeof content.addEventListener !== "function") {
            throw new Error("createChartHover 需要一个可交互的 DOM 容器");
        }

        if (typeof window.createChartTooltip !== "function") {
            throw new Error("createChartHover 依赖 tooltip.js，请先引入 createChartTooltip");
        }

        injectStyle();

        // 标记和参考线使用绝对定位，需要保证以 content 为定位基准
        if (window.getComputedStyle(content).position === "static") {
            content.style.position = "relative";
        }

        var tooltip = window.createChartTooltip();
        var marker = document.createElement("div");
        var guide = document.createElement("div");
        marker.className = "chart-hover-marker";
        guide.className = "chart-hover-guide";
        content.appendChild(marker);
        content.appendChild(guide);

        var clear = function () {
            marker.style.display = "none";
            guide.style.display = "none";
            content.style.cursor = "";
            tooltip.hide();
        };

        var onMove = function (event) {
            var rect = content.getBoundingClientRect();
            var x = event.clientX - rect.left;
            var y = event.clientY - rect.top;
            var hit = find(x, y, rect);

            if (!hit) {
                clear();
                return;
            }

            marker.style.display = "block";
            marker.style.left = hit.x + "px";
            marker.style.top = hit.y + "px";
            marker.style.borderColor = hit.color || "#3f6cf6";
            guide.style.display = "none";

            if (hit.guide) {
                guide.style.display = "block";
                guide.style.left = hit.guide.x + "px";
                guide.style.top = hit.guide.top + "px";
                guide.style.height = hit.guide.height + "px";
            }

            content.style.cursor = "pointer";
            tooltip.show(hit.html, event.clientX, event.clientY);
        };

        var onLeave = function () {
            clear();
        };

        content.addEventListener("mousemove", onMove);
        content.addEventListener("mouseleave", onLeave);

        return {
            hide: clear,
            destroy: function () {
                content.removeEventListener("mousemove", onMove);
                content.removeEventListener("mouseleave", onLeave);
                removeNode(marker);
                removeNode(guide);
                tooltip.hide();
            },
            tooltip: tooltip
        };
    };

})();
