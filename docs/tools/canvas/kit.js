/* Canvas 通用工具：坐标系、渐变、标题、挂载与提示框。
   这里只放与具体示例无关的方法，各示例的业务绘制与数据写在自己的 index.js。 */
(function (global) {

    var PALETTE = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6", "#2fa9c9", "#e58bbd", "#8fbf4a", "#c48a5a", "#9aa6b8"];

    var TAU = Math.PI * 2;

    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function color(i) { return PALETTE[i % PALETTE.length]; }
    function fmt(v) { return Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + "k" : String(Math.round(v)); }

    function line(p, x1, y1, x2, y2, stroke, width, dash) {
        p.config({ strokeStyle: stroke || "#333", lineWidth: width || 1, lineDash: dash || [] });
        p.beginPath().moveTo(x1, y1).lineTo(x2, y2).stroke().config({ lineDash: [] });
    }

    function text(p, str, x, y, size, fill, weight, align, baseline) {
        p.config({ fillStyle: fill || "#1f2d3d", fontSize: size || 12, fontWeight: weight || 400, textAlign: align || "left", textBaseline: baseline || "middle" });
        p.fillText(str, x, y);
    }

    // 颜色工具：把 #rrggbb 调亮/调暗
    function shade(hex, k) {
        var n = parseInt(hex.slice(1), 16);
        var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
        else { r *= (1 + k); g *= (1 + k); b *= (1 + k); }
        return "rgb(" + Math.round(r) + "," + Math.round(g) + "," + Math.round(b) + ")";
    }

    // 竖向渐变填充的矩形（顶部亮、底部实）
    function barGrad(p, x, y, w, h, hex, radius, hover) {
        if (h <= 0.6 || w <= 0.6) return;
        var g = p.createLinearGradient(x, y, x, y + h).setColor(0, shade(hex, 0.34)).setColor(1, hex).value();
        p.config({
            fillStyle: g,
            rectRadius: radius || 0,
            shadowColor: hover ? "rgba(31,45,61,0.20)" : "rgba(31,45,61,0)",
            shadowBlur: hover ? 14 : 0
        }).fillRect(x, y, w, h);
        p.config({ shadowBlur: 0 });
    }

    function hbarGrad(p, x, y, w, h, hex, radius) {
        if (h <= 0.6 || w <= 0.6) return;
        var g = p.createLinearGradient(x, y, x + w, y).setColor(0, shade(hex, 0.30)).setColor(1, hex).value();
        p.config({ fillStyle: g, rectRadius: radius || 0 }).fillRect(x, y, w, h);
    }

    function header(p, cfg, w) {
        text(p, cfg.title || "VISLite Chart", 44, 34, 19, "#1f2d3d", 700, "left", "middle");
        if (cfg.subtitle) text(p, cfg.subtitle, 44, 58, 11, "#8b98aa", 400, "left", "middle");
        if (cfg.badge) {
            p.config({ fillStyle: "#eef4ff", rectRadius: 7, strokeStyle: "#dce7ff" }).fillRect(w - 132, 24, 88, 24);
            text(p, cfg.badge, w - 88, 36, 10, "#3b6cf6", 700, "center", "middle");
        }
    }

    // 直角坐标系网格 + 刻度，返回「数值 → y」的映射函数
    function axis(p, box, xLabels, yMin, yMax, opts) {
        opts = opts || {};
        var i, t, y, v, x;
        var steps = opts.ySteps || 5;
        p.config({ fontSize: 10, fillStyle: "#98a4b5", textAlign: "right", textBaseline: "middle" });
        for (i = 0; i <= steps; i++) {
            t = i / steps;
            y = box.bottom - box.height * t;
            v = yMin + (yMax - yMin) * t;
            line(p, box.left, y, box.left + box.width, y, "#edf1f7", 1);
            p.fillText(fmt(v), box.left - 8, y);
        }
        p.config({ textAlign: "center", textBaseline: "top", fontSize: 10, fillStyle: "#98a4b5" });
        var n = xLabels ? xLabels.length : 0;
        for (i = 0; i < n; i++) {
            if (opts.skipX && opts.skipX(i, n)) continue;
            x = box.left + (n === 1 ? 0 : box.width * i / (n - 1));
            p.fillText(xLabels[i], x, box.bottom + 10);
        }
        return function (value) { return box.bottom - (value - yMin) / (yMax - yMin) * box.height; };
    }

    // 悬停提示：命中区域由示例通过 addRegion / setRegion 自行登记
    function poptip(probe, el, regions, state, redraw) {
        if (!window.createChartTooltip) return;
        var tooltip = window.createChartTooltip();
        el.addEventListener("mousemove", function (event) {
            probe.getRegion(event.offsetX, event.offsetY).then(function (id) {
                if (!id || !regions[id]) {
                    if (state.hover) { state.hover = null; redraw(); }
                    tooltip.hide();
                    return;
                }
                if (state.hover !== id) { state.hover = id; redraw(); }
                tooltip.show(regions[id], event.offsetX, event.offsetY);
            });
        });
        el.addEventListener("mouseleave", function () {
            if (state.hover) { state.hover = null; redraw(); }
            tooltip.hide();
        });
    }

    // 挂载画布：负责尺寸、入场动画、尺寸变化重绘与交互绑定
    function mount(el, CanvasClass, cfg) {
        var painter, state = { hover: null, progress: 1, level: 0 }, raf = 0, regions = {}, W = 0, H = 0;

        function size() {
            W = el.clientWidth || 720;
            H = el.clientHeight || 405;
        }

        function addRegion(id, html) { regions[id] = html; }

        // 命中表原地清空：事件监听只绑一次，闭包里拿到的一直是同一个对象
        function clearRegions() {
            for (var key in regions) delete regions[key];
        }

        function draw() {
            if (!painter) return;
            painter.setRegion("").clearRect(0, 0, W, H);
            clearRegions();
            header(painter, cfg, W);
            if (cfg.draw) cfg.draw({ p: painter, w: W, h: H, state: state, addRegion: addRegion, color: color });
            painter.setRegion("");
        }

        // 事件里始终用「当前」的 painter（resize 会重建），避免闭包指向被销毁的实例
        var probe = {
            getRegion: function (x, y) { return painter.getRegion(x, y); }
        };
        var redraw = function () { draw(); };

        function rebuild(animate) {
            if (painter) painter.destroy();
            size();
            painter = new CanvasClass(el);
            state.progress = 0;
            draw();
            if (window.__bareShotMode) {
                // 无头截图模式：rAF 不执行，直接出结束帧
                state.progress = 1;
                draw();
            } else if (animate === false) {
                // 尺寸变化重建时直接出终态：重播入场动画会让人以为画面闪了一下
                state.progress = 1;
                draw();
            } else if (cfg.animate !== false) {
                var start = Date.now();
                var tick = function () {
                    var t = clamp((Date.now() - start) / (cfg.duration || 900), 0, 1);
                    state.progress = cfg.linear ? t : ease(t);
                    draw();
                    if (t < 1) raf = requestAnimationFrame(tick);
                };
                raf = requestAnimationFrame(tick);
            }
        }

        // 交互只绑一次：以前放在 rebuild 里，窗口一改尺寸就会重复绑定，
        // 同一个 mousemove 触发多次重绘、叠加多个提示框，看起来像闪烁
        if (cfg.interactive !== false) {
            poptip(probe, el, regions, state, redraw);
            el.addEventListener("click", function (event) {
                probe.getRegion(event.offsetX, event.offsetY).then(function (id) {
                    if (id && cfg.onClick) { cfg.onClick(id, state, draw); }
                });
            });
        }

        // 窗口尺寸变化时不要去抖：拖窗口边缘会连续触发，
        // 每次都重建画布再播一遍入场动画，看起来就是一通白闪
        var resizeTimer = 0;
        window.addEventListener("resize", function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                cancelAnimationFrame(raf);
                rebuild(false);
            }, 120);
        });
        rebuild(true);
    }

    global.CanvasKit = {
        PALETTE: PALETTE, TAU: TAU,
        clamp: clamp, ease: ease, color: color, fmt: fmt,
        line: line, text: text, shade: shade,
        barGrad: barGrad, hbarGrad: hbarGrad,
        header: header, axis: axis, poptip: poptip, mount: mount
    };

    global.renderCanvasExample = mount;

})(window);
