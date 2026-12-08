/**
 * 公共工具：悬浮提示框
 * --------------------------------------------------------
 * 与画笔无关：只操作 DOM，Canvas / SVG / WebGL 场景都可以用。
 * 本文件只负责提示框；标记和参考线见同目录的 hover.js。
 *
 * 用法：
 *   var tooltip = window.createChartTooltip();
 *
 *   tooltip.show("<label>3 月</label><span>销售额：200 万元</span>", x, y);
 *   tooltip.hide();
 *   tooltip.destroy();
 *
 * 说明：
 *   1. 只在实例化时注入一次样式，页面里不需要再写 tooltip 的 CSS；
 *   2. 靠近右 / 下边缘会自动翻转，避免被裁掉；
 *   3. 内部结构用 label / span 两类标签即可，颜色由调用方通过行内 style 指定。
 */
(function () {

    var STYLE_ID = "vislite-chart-tooltip-style";

    var injectStyle = function () {
        if (document.getElementById(STYLE_ID)) return;

        var styleEl = document.createElement("style");
        styleEl.id = STYLE_ID;
        styleEl.textContent = [
            ".chart-tooltip{",
            "    position:absolute;left:0;top:0;display:none;z-index:20;",
            "    padding:9px 12px;border:1px solid #e6e9f0;border-radius:6px;",
            "    background:#fff;color:#4a4a4a;font:13px/20px sans-serif;",
            "    box-shadow:0 4px 16px rgb(31 45 61 / 12%);pointer-events:none;",
            "    white-space:nowrap;",
            "}",
            ".chart-tooltip label{",
            "    display:block;margin-bottom:2px;font-size:13px;font-weight:600;color:#1f2d3d;",
            "}",
            ".chart-tooltip span{display:block;font-size:13px;color:#5b6573;}",
            ".chart-tooltip i{",
            "    display:inline-block;width:8px;height:8px;margin-right:6px;",
            "    border-radius:50%;vertical-align:middle;",
            "}"
        ].join("\n");

        document.head.appendChild(styleEl);
    };

    window.createChartTooltip = function () {
        injectStyle();

        var el = document.createElement("div");
        el.className = "chart-tooltip";
        document.body.appendChild(el);

        return {
            el: el,

            show: function (html, x, y) {
                el.innerHTML = html;
                el.style.display = "block";

                // 先复位，再根据宽高判断是否需要翻转
                el.style.left = "0px";
                el.style.top = "0px";

                var offset = 16;
                var left = x + offset;
                var top = y + offset;

                if (left + el.offsetWidth > document.documentElement.clientWidth) {
                    left = x - offset - el.offsetWidth;
                }

                if (top + el.offsetHeight > document.documentElement.clientHeight) {
                    top = y - offset - el.offsetHeight;
                }

                el.style.left = Math.max(left, 4) + "px";
                el.style.top = Math.max(top, 4) + "px";

                return this;
            },

            hide: function () {
                el.style.display = "none";
                return this;
            },

            destroy: function () {
                if (el.parentNode) el.parentNode.removeChild(el);
            }
        };
    };

})();
