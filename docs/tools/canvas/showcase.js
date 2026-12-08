/* Canvas showcase kit：只依赖传入的 VISLite Canvas 画笔，不引入第三方库 */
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

    function header(p, cfg, w) {
        text(p, cfg.title || "VISLite Chart", 44, 34, 19, "#1f2d3d", 700, "left", "middle");
        if (cfg.subtitle) text(p, cfg.subtitle, 44, 58, 11, "#8b98aa", 400, "left", "middle");
        if (cfg.badge) {
            p.config({ fillStyle: "#eef4ff", rectRadius: 7, strokeStyle: "#dce7ff" }).fillRect(w - 132, 24, 88, 24);
            text(p, cfg.badge, w - 88, 36, 10, "#3b6cf6", 700, "center", "middle");
        }
    }

    function axis(p, box, xLabels, yMin, yMax, opts) {
        opts = opts || {};
        var i, t, y, v;
        var steps = opts.ySteps || 5;
        var x;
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

    function poptip(painter, el, regions, state, redraw) {
        if (!window.createChartTooltip) return;
        var tooltip = window.createChartTooltip();
        el.addEventListener("mousemove", function (event) {
            painter.getRegion(event.offsetX, event.offsetY).then(function (id) {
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

    function mount(el, CanvasClass, cfg) {
        var painter, state = { hover: null, progress: 1, level: 0 }, raf = 0, regions = {}, W = 0, H = 0;

        function size() {
            W = el.clientWidth || 720;
            H = el.clientHeight || 405;
        }

        function addRegion(id, html) { regions[id] = html; }

        function draw() {
            if (!painter) return;
            painter.setRegion("").clearRect(0, 0, W, H);
            regions = {};
            header(painter, cfg, W);
            if (cfg.draw) cfg.draw({ p: painter, w: W, h: H, state: state, addRegion: addRegion, color: color });
            painter.setRegion("");
        }

        function rebuild() {
            if (painter) painter.destroy();
            size();
            painter = new CanvasClass(el);
            state.progress = 0;
            draw();
            if (cfg.animate !== false) {
                var start = Date.now();
                var tick = function () {
                    var t = clamp((Date.now() - start) / (cfg.duration || 900), 0, 1);
                    state.progress = cfg.linear ? t : ease(t);
                    draw();
                    if (t < 1) raf = requestAnimationFrame(tick);
                };
                raf = requestAnimationFrame(tick);
            }
            if (cfg.interactive !== false) {
                var redraw = function () { draw(); };
                poptip(painter, el, regions, state, redraw);
                el.addEventListener("click", function (event) {
                    painter.getRegion(event.offsetX, event.offsetY).then(function (id) {
                        if (id && cfg.onClick) { cfg.onClick(id, state, draw); }
                    });
                });
            }
        }

        window.addEventListener("resize", function () {
            cancelAnimationFrame(raf);
            rebuild();
        });
        rebuild();
    }

    /* ================= 折线 / 面积 ================= */

    function lineChart(p, w, h, state, addRegion, mode) {
        var box = { left: 76, right: 42, top: 92, bottom: h - 48 };
        box.width = w - box.left - box.right;
        box.height = box.bottom - box.top;
        var labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
        var data = [32, 48, 42, 66, 58, 82, 74, 96, 88, 112, 106, 128];
        var series = [
            [12, 18, 16, 24, 22, 30, 28, 38, 34, 42, 40, 48],
            [18, 22, 24, 28, 32, 36, 34, 42, 46, 50, 54, 58],
            [22, 26, 30, 34, 36, 40, 44, 48, 52, 56, 60, 64]
        ];
        var yMax = 150, i, j, x, y, t;

        if (mode === "stackGradient") {
            labels = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q8", "Q9", "Q10", "Q11", "Q12"];
            series = [
                [22, 28, 32, 30, 38, 42, 45, 48, 52, 55, 58, 62],
                [16, 20, 24, 26, 28, 32, 36, 38, 40, 44, 46, 50],
                [10, 12, 14, 18, 20, 22, 24, 26, 28, 30, 32, 34],
                [8, 9, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22]
            ];
            yMax = 180;
            var scale = axis(p, box, labels, 0, yMax, { ySteps: 4 });
            var colors = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c"];
            var base = new Array(labels.length).fill(0);
            for (j = 0; j < series.length; j++) {
                var top = [];
                for (i = 0; i < labels.length; i++) top[i] = base[i] + series[j][i];
                p.beginPath();
                for (i = 0; i < labels.length; i++) {
                    x = box.left + box.width * i / (labels.length - 1);
                    y = scale(top[i]);
                    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
                }
                for (i = labels.length - 1; i >= 0; i--) {
                    x = box.left + box.width * i / (labels.length - 1);
                    p.lineTo(x, scale(base[i]));
                }
                p.closePath();
                var gr = p.createLinearGradient(0, box.top, 0, box.bottom).setColor(0, colors[j] + "d9").setColor(1, colors[j] + "35").value();
                p.config({ fillStyle: gr, strokeStyle: colors[j], lineWidth: 1.2 }).fill().stroke();
                base = top;
            }
            text(p, "累计规模", 44, 78, 11, "#8b98aa");
        } else if (mode === "marker") {
            var s = [32, 48, 42, 28, 55, 44, 60, 70, 52, 48, 78, 88];
            var scale2 = axis(p, box, ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], 20, 100, { ySteps: 4 });
            var grad = p.createLinearGradient(0, box.top, 0, box.bottom).setColor(0, "#5b8cff22").setColor(1, "#5b8cff00").value();
            p.beginPath();
            for (i = 0; i < s.length; i++) {
                x = box.left + box.width * i / (s.length - 1);
                p.lineTo(x, scale2(s[i]));
            }
            p.lineTo(box.left + box.width, box.bottom); p.lineTo(box.left, box.bottom).closePath();
            p.config({ fillStyle: grad }).fill();
            p.config({ strokeStyle: "#5b8cff", lineWidth: 2.4 }).beginPath();
            for (i = 0; i < s.length; i++) {
                x = box.left + box.width * i / (s.length - 1);
                if (i === 0) p.moveTo(x, scale2(s[i])); else p.lineTo(x, scale2(s[i]));
            }
            p.stroke();
            for (i = 0; i < s.length; i++) {
                x = box.left + box.width * i / (s.length - 1);
                y = scale2(s[i]);
                addRegion("pt-" + i, "<label>温度 " + s[i] + "°</label><span>周" + (i + 1) + "</span>");
                p.setRegion("pt-" + i).config({ fillStyle: "#ffffff", strokeStyle: "#5b8cff", lineWidth: 2 }).fullCircle(x, y, state.hover === "pt-" + i ? 7 : 5).setRegion("");
            }
        } else if (mode === "pieces") {
            var values = [30, 58, 42, 78, 64, 96, 82, 54, 70, 46, 88, 72];
            var scale3 = axis(p, box, labels, 0, 110, { ySteps: 4 });
            for (i = 0; i < values.length - 1; i++) {
                var x1 = box.left + box.width * i / (values.length - 1);
                var x2 = box.left + box.width * (i + 1) / (values.length - 1);
                var col = values[i] > 75 ? "#3fbf8f" : (values[i] > 55 ? "#f5a623" : "#5b8cff");
                p.beginPath().moveTo(x1, scale3(values[i])).lineTo(x2, scale3(values[i + 1]))
                    .lineTo(x2, box.bottom).lineTo(x1, box.bottom).closePath();
                p.config({ fillStyle: col + "66", strokeStyle: col, lineWidth: 1.4 }).fill();
                p.config({ fillStyle: col }).fillRect(x1, scale3(values[i]) + 12, 2, 10);
            }
            text(p, "高值", box.left + 4, 78, 10, "#3fbf8f");
            text(p, "中值", box.left + 38, 78, 10, "#f5a623");
            text(p, "低值", box.left + 72, 78, 10, "#5b8cff");
        } else if (mode === "sections") {
            var v = [62, 58, 75, 88, 80, 72, 102, 96, 84, 92, 108, 98];
            var scale4 = axis(p, box, ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "24:00"], 30, 120, { ySteps: 4, skipX: function (i, n) { return i > 0 && i < n - 1 && i % 2 !== 0; } });
            p.config({ fillStyle: "#ff6b8133" }).fillRect(box.left + box.width * 0.18, box.top, box.width * 0.12, box.height);
            p.config({ fillStyle: "#ff6b8133" }).fillRect(box.left + box.width * 0.62, box.top, box.width * 0.1, box.height);
            p.config({ strokeStyle: "#e4635c", lineWidth: 2.2 }).beginPath();
            for (i = 0; i < v.length; i++) {
                x = box.left + box.width * i / (v.length - 1);
                if (i === 0) p.moveTo(x, scale4(v[i])); else p.lineTo(x, scale4(v[i]));
            }
            p.stroke();
            text(p, "用电高峰", box.left + box.width * 0.2, box.top + 16, 10, "#e4635c");
        } else if (mode === "gradient") {
            box = { left: 54, top: 86, width: w - 108, height: h * 0.26, bottom: h * 0.26 + 110 };
            box.bottom = box.top + box.height;
            var scale5 = axis(p, box, labels, 0, 100, { ySteps: 3 });
            var g = p.createLinearGradient(0, box.top, 0, box.bottom).setColor(0, "#3b6cf6").setColor(0.5, "#3fbf8f").setColor(1, "#f5a623").value();
            p.config({ strokeStyle: g, lineWidth: 3 }).beginPath();
            for (i = 0; i < data.length; i++) {
                x = box.left + box.width * i / (data.length - 1);
                if (i === 0) p.moveTo(x, scale5(data[i])); else p.lineTo(x, scale5(data[i]));
            }
            p.stroke();
            var box2 = { left: 54, top: h * 0.62, width: w - 108, height: h * 0.2, bottom: h * 0.82 };
            var scale6 = axis(p, box2, labels, 0, 140, { ySteps: 2 });
            p.config({ strokeStyle: "#7c6cf6", lineWidth: 2 }).beginPath();
            for (i = 0; i < data.length; i++) {
                x = box2.left + box2.width * i / (data.length - 1);
                if (i === 0) p.moveTo(x, scale6(data[i] + 10)); else p.lineTo(x, scale6(data[i] + 10));
            }
            p.stroke();
            text(p, "上：颜色随数值渐变 / 下：常规折线", 54, 78, 10, "#8b98aa");
        } else if (mode === "function") {
            var box3 = { left: 54, top: 82, width: w - 108, height: h - 130, bottom: h - 48 };
            p.config({ strokeStyle: "#e9eef6", lineWidth: 1 });
            for (i = 0; i <= 8; i++) {
                x = box3.left + box3.width * i / 8;
                line(p, x, box3.top, x, box3.bottom, "#edf1f7", 1);
            }
            for (i = 0; i <= 6; i++) {
                y = box3.top + box3.height * i / 6;
                line(p, box3.left, y, box3.left + box3.width, y, "#edf1f7", 1);
            }
            var funcs = [
                { name: "sin(x) * 2", fn: function (x) { return Math.sin(x) * 2; }, c: "#3b6cf6" },
                { name: "cos(x) + 1", fn: function (x) { return Math.cos(x) + 1; }, c: "#e4635c" },
                { name: "sin(2x) / 2", fn: function (x) { return Math.sin(2 * x) / 2; }, c: "#3fbf8f" }
            ];
            for (j = 0; j < funcs.length; j++) {
                p.config({ strokeStyle: funcs[j].c, lineWidth: 2 }).beginPath();
                for (i = 0; i <= 120; i++) {
                    x = -4 + 8 * i / 120;
                    y = funcs[j].fn(x);
                    var px = box3.left + box3.width * (x + 4) / 8;
                    var py = box3.top + box3.height * (1 - (y + 3) / 6);
                    if (i === 0) p.moveTo(px, py); else p.lineTo(px, py);
                }
                p.stroke();
                text(p, funcs[j].name, box3.left + 12 + j * 94, 70, 10, funcs[j].c);
            }
        } else if (mode === "easing") {
            var box4 = { left: 66, top: 88, width: w - 116, height: h - 144, bottom: h - 56 };
            var funcs2 = [
                { name: "linear", fn: function (t) { return t; }, c: "#8b98aa" },
                { name: "easeInQuad", fn: function (t) { return t * t; }, c: "#3b6cf6" },
                { name: "easeOutQuad", fn: function (t) { return 1 - (1 - t) * (1 - t); }, c: "#3fbf8f" },
                { name: "easeInOutCubic", fn: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, c: "#e4635c" },
                { name: "easeOutBounce", fn: function (t) { var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; } t -= 2.625 / d; return n * t * t + 0.984375; }, c: "#f5a623" }
            ];
            for (j = 0; j < funcs2.length; j++) {
                p.config({ strokeStyle: funcs2[j].c, lineWidth: 2 }).beginPath();
                for (i = 0; i <= 80; i++) {
                    t = i / 80;
                    x = box4.left + box4.width * t;
                    y = box4.bottom - box4.height * funcs2[j].fn(t);
                    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
                }
                p.stroke();
                text(p, funcs2[j].name, box4.left + 4 + j * 128, 70, 9, funcs2[j].c);
            }
        }
    }

    /* ================= 柱状 ================= */

    function barChart(p, w, h, state, addRegion, mode) {
        var box = { left: 74, right: 40, top: 100, bottom: h - 52 };
        box.width = w - box.left - box.right;
        box.height = box.bottom - box.top;
        var labels = ["华东", "华南", "华北", "西南", "华中", "东北", "西北", "港澳"];
        var values = [82, 68, 76, 48, 58, 42, 30, 24];
        var i, j, x, y, bw, bh, max, scale, series, total;

        if (mode === "normalized") {
            labels = ["数码", "家电", "服饰", "美妆", "食品", "母婴"];
            series = [
                [32, 24, 20, 14, 10, 6],
                [26, 20, 26, 18, 10, 4],
                [18, 28, 16, 22, 16, 2],
                [12, 14, 18, 20, 36, 8]
            ];
            var colors = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c"];
            var maxTotal = 0;
            for (i = 0; i < labels.length; i++) { total = 0; for (j = 0; j < series.length; j++) total += series[j][i]; maxTotal = Math.max(maxTotal, total); }
            var baseY = box.bottom;
            var catW = box.width / labels.length;
            for (i = 0; i < labels.length; i++) {
                total = 0; for (j = 0; j < series.length; j++) total += series[j][i] || 0;
                var stackH = total ? box.height * 0.76 * (total / maxTotal) : 0;
                var yy0 = baseY;
                for (j = 0; j < series.length; j++) {
                    bh = total ? stackH * (series[j][i] || 0) / total : 0;
                    x = box.left + catW * i + catW * 0.14;
                    bw = catW * 0.72;
                    p.config({ fillStyle: colors[j], rectRadius: j === series.length - 1 ? [5, 5, 0, 0] : 0 }).fillRect(x, yy0 - bh, bw, bh);
                    yy0 -= bh;
                }
                text(p, labels[i], box.left + catW * i + catW * 0.5, box.bottom + 16, 10, "#8b98aa", 400, "center");
                text(p, "100%", box.left + catW * i + catW * 0.5, yy0 - 12, 9, "#52627a", 700, "center");
            }
            text(p, "归一化堆叠", 74, 80, 10, "#8b98aa");
        } else if (mode === "drilldown") {
            var level = state.level || 0;
            labels = level === 0 ? ["华东", "华南", "华北", "西南", "华中", "东北"] : ["上海", "杭州", "南京", "苏州", "宁波", "合肥"];
            values = level === 0 ? [92, 78, 66, 54, 46, 34] : [36, 28, 24, 18, 14, 10];
            max = Math.max.apply(null, values) * 1.2;
            scale = axis(p, { left: box.left, top: box.top, width: box.width, height: box.height, bottom: box.bottom }, labels, 0, max, { ySteps: 4 });
            var cw = box.width / labels.length;
            for (i = 0; i < labels.length; i++) {
                bw = cw * 0.58;
                x = box.left + cw * i + (cw - bw) / 2;
                bh = (box.bottom - scale(values[i])) * state.progress;
                addRegion("bar-" + i, "<label>" + labels[i] + "</label><span>销售额 " + values[i] + " 万元</span><span>点击" + (level === 0 ? "下钻" : "返回") + "</span>");
                p.setRegion("bar-" + i).config({ fillStyle: state.hover === "bar-" + i ? "#3b6cf6" : "#6f91f2", rectRadius: [5, 5, 0, 0] }).fillRect(x, box.bottom - bh, bw, bh).setRegion("");
                text(p, values[i], x + bw / 2, box.bottom - bh - 9, 9, "#3b6cf6", 700, "center");
            }
            text(p, level === 0 ? "省级销售 · 点击柱子下钻" : "城市销售 · 点击柱子返回", 74, 80, 10, "#8b98aa");
        } else if (mode === "race") {
            labels = ["中国", "美国", "印度", "日本", "德国", "英国", "法国", "巴西"];
            values = [148, 132, 118, 96, 84, 72, 64, 58];
            var sorted = values.slice().sort(function (a, b) { return b - a; });
            var maxRace = sorted[0];
            var rowH = box.height / labels.length;
            for (i = 0; i < labels.length; i++) {
                var idx = values.indexOf(sorted[i]);
                bw = box.width * sorted[i] / maxRace * 0.86;
                y = box.top + rowH * i + rowH * 0.22;
                addRegion("race-" + i, "<label>" + labels[idx] + "</label><span>2020 年 " + sorted[i] + " 万辆</span>");
                p.setRegion("race-" + i).config({ fillStyle: i === 0 ? "#e4635c" : (i === 1 ? "#f5a623" : "#5b8cff") }).fillRect(box.left + 40, y, bw, rowH * 0.5).setRegion("");
                text(p, labels[idx], box.left + 32, y + rowH * 0.25, 10, "#52627a", 600, "right");
                text(p, sorted[i], box.left + 48 + bw, y + rowH * 0.25, 10, "#52627a", 700, "left");
            }
            text(p, "全球汽车保有量 · 2020", 74, 80, 10, "#8b98aa");
        } else if (mode === "rich") {
            labels = ["晴", "多云", "小雨", "雷阵雨", "阴", "大风"];
            values = [28, 22, 18, 14, 10, 6];
            var maxRich = 30;
            var rowH2 = box.height / labels.length;
            for (i = 0; i < labels.length; i++) {
                y = box.top + rowH2 * i + rowH2 * 0.18;
                var iconColor = ["#f5a623", "#7c6cf6", "#3b6cf6", "#e4635c", "#8b98aa", "#3fbf8f"][i];
                p.config({ fillStyle: iconColor + "22", strokeStyle: iconColor }).fullCircle(box.left + 20, y + rowH2 * 0.28, 9);
                text(p, labels[i], box.left + 38, y + rowH2 * 0.18, 11, "#1f2d3d", 700, "left");
                text(p, values[i] + " 天", box.left + 38, y + rowH2 * 0.42, 9, "#8b98aa", 400, "left");
                p.config({ fillStyle: "#edf1f7", rectRadius: 4 }).fillRect(box.left + 112, y + rowH2 * 0.24, box.width - 112, 8);
                p.config({ fillStyle: iconColor, rectRadius: 4 }).fillRect(box.left + 112, y + rowH2 * 0.24, (box.width - 112) * values[i] / maxRich, 8);
            }
            text(p, "天气统计 · 富文本标签", 74, 80, 10, "#8b98aa");
        } else if (mode === "delay") {
            labels = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R"];
            values = [32, 42, 26, 54, 38, 62, 48, 74, 58, 44, 68, 82, 56, 36, 50, 70, 46, 60];
            max = 88;
            scale = axis(p, { left: box.left, top: box.top, width: box.width, height: box.height, bottom: box.bottom }, labels, 0, max, { ySteps: 3 });
            var cw2 = box.width / labels.length;
            for (i = 0; i < labels.length; i++) {
                var delay = i / labels.length * 0.55;
                var local = clamp((state.progress - delay) / 0.45, 0, 1);
                bh = (box.bottom - scale(values[i])) * local;
                x = box.left + cw2 * i + cw2 * 0.18;
                p.config({ fillStyle: i % 2 ? "#8fb2ff" : "#5b8cff", rectRadius: [3, 3, 0, 0] }).fillRect(x, box.bottom - bh, cw2 * 0.64, bh);
            }
            text(p, "分批生长的柱状动画", 74, 80, 10, "#8b98aa");
        }
    }

    /* ================= 饼图 ================= */

    function pieChart(p, w, h, state, addRegion, mode) {
        if (mode === "calendar") {
            var box = { left: 54, top: 96, width: w - 230, height: h - 146 };
            var cw = box.width / 20, ch = box.height / 7;
            var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
            for (var m = 0; m < 12; m++) text(p, months[m], box.left + (m / 12) * box.width, box.top - 18, 8, "#8b98aa", 400, "left");
            for (var r = 0; r < 7; r++) {
                for (var c2 = 0; c2 < 20; c2++) {
                    var v = 0.5 + 0.5 * Math.sin(r * 1.1 + c2 * 0.6) * Math.cos(c2 * 0.2 + r * 0.3);
                    p.config({ fillStyle: "rgba(59,108,246," + (0.06 + v * 0.7) + ")", rectRadius: 2 }).fillRect(box.left + c2 * cw + 1.5, box.top + r * ch + 1.5, cw - 3, ch - 3);
                }
            }
            text(p, "全年打卡热度", box.left, box.top + box.height + 18, 10, "#52627a", 600, "left");

            var cx = w - 104, cy = h * 0.56, rr = Math.min(w, h) * 0.22;
            var pie = [{ n: "完成", v: 58, c: "#3b6cf6" }, { n: "进行中", v: 26, c: "#3fbf8f" }, { n: "未开始", v: 16, c: "#e9eef6" }];
            var a0 = -Math.PI / 2;
            pie.forEach(function (d) {
                var a1 = a0 + TAU * d.v / 100;
                p.config({ strokeStyle: d.c, lineWidth: 16 }).strokeArc(cx, cy, rr - 16, rr, a0, a1);
                a0 = a1;
            });
            text(p, "58%", cx, cy - 4, 22, "#1f2d3d", 800, "center");
            text(p, "年度完成率", cx, cy + 18, 9, "#8b98aa", 400, "center");
            return;
        }

        var cx = w * 0.48, cy = h * 0.56, r = Math.min(w, h) * 0.28;
        var data = [
            { name: "搜索", value: 28, c: "#3b6cf6" },
            { name: "社交", value: 22, c: "#3fbf8f" },
            { name: "电商", value: 18, c: "#f5a623" },
            { name: "资讯", value: 14, c: "#e4635c" },
            { name: "视频", value: 10, c: "#7c6cf6" },
            { name: "其他", value: 8, c: "#8b98aa" }
        ];
        var total = 0, i, start, deg, r1, r2, mid;
        for (i = 0; i < data.length; i++) total += data[i].value;
        var base = -Math.PI / 2;
        var patterns = [];

        if (mode === "pattern") {
            for (i = 0; i < data.length; i++) {
                var pc = document.createElement("canvas");
                pc.width = 12; pc.height = 12;
                var pctx = pc.getContext("2d");
                pctx.clearRect(0, 0, 12, 12);
                pctx.strokeStyle = "#ffffff"; pctx.globalAlpha = 0.92; pctx.lineWidth = 1.6;
                pctx.beginPath(); pctx.moveTo(-2, 12); pctx.lineTo(12, -2); pctx.stroke();
                pctx.beginPath(); pctx.moveTo(4, 14); pctx.lineTo(14, 4); pctx.stroke();
                patterns[i] = p.getContext().createPattern(pc, "repeat");
            }
        }

        if (mode === "half") {
            base = -Math.PI;
            for (i = 0; i < data.length; i++) {
                deg = Math.PI * data[i].value / total;
                addRegion("pie-" + i, "<label>" + data[i].name + "</label><span>" + data[i].value + "%</span>");
                p.setRegion("pie-" + i).config({ fillStyle: data[i].c }).fillArc(cx, cy, r * 0.38, r, base, deg).setRegion("");
                mid = base + deg / 2;
                if (data[i].value >= 14) text(p, data[i].name, cx + Math.cos(mid) * r * 0.78, cy + Math.sin(mid) * r * 0.78, 10, "#fff", 700, "center");
                base += deg;
            }
            text(p, "半圆环", 54, 78, 10, "#8b98aa");
        } else {
            for (i = 0; i < data.length; i++) {
                deg = TAU * data[i].value / total;
                var gap = mode === "pad" ? 0.035 : 0;
                start = base + gap;
                r1 = r * 0.4;
                r2 = mode === "custom" ? r * (0.88 + (i % 3) * 0.055) : r;
                addRegion("pie-" + i, "<label>" + data[i].name + "</label><span>" + data[i].value + "% · " + (data[i].value * 3.6).toFixed(0) + "°</span>");
                if (mode === "pattern") {
                    p.setRegion("pie-" + i).config({ fillStyle: data[i].c, strokeStyle: "#ffffff", lineWidth: 1 }).fillArc(cx, cy, r1, r2, start, deg - gap * 2);
                    p.config({ fillStyle: patterns[i] }).fillArc(cx, cy, r1, r2, start, deg - gap * 2).setRegion("");
                } else {
                    p.setRegion("pie-" + i).config({ fillStyle: data[i].c, strokeStyle: "#ffffff", lineWidth: 1 }).fillArc(cx, cy, r1, r2, start, deg - gap * 2).setRegion("");
                }
                mid = start + (deg - gap * 2) / 2;
                text(p, data[i].name, cx + Math.cos(mid) * (r2 + 16), cy + Math.sin(mid) * (r2 + 16), 10, "#52627a", 600, "center");
                base += deg;
            }
        }
        if (mode === "custom") {
            p.config({ fillStyle: "#ffffff", strokeStyle: "#eef2f8", lineWidth: 1 }).fullCircle(cx, cy, r * 0.28);
            text(p, "100%", cx, cy - 5, 20, "#1f2d3d", 800, "center");
            text(p, "流量构成", cx, cy + 16, 9, "#8b98aa", 400, "center");
        }
    }

    /* ================= 散点 ================= */

    function scatterChart(p, w, h, state, addRegion, mode) {
        var i, x, y, box, rand = 1234567;
        function random() { rand = (rand * 9301 + 49297) % 233280; return rand / 233280; }
        var colors = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6"];

        if (mode === "matrix") {
            var gap = 16, mw = (w - 120 - gap) / 2, mh = (h - 160 - gap) / 2;
            var groups = [
                { name: "线性", pts: [[8, 9], [10, 12], [12, 13], [14, 16], [16, 17], [18, 20]] },
                { name: "二次", pts: [[8, 9], [10, 14], [12, 12], [14, 17], [16, 22], [18, 26]] },
                { name: "离群", pts: [[8, 9], [10, 12], [12, 13], [14, 16], [16, 17], [18, 8]] },
                { name: "分组", pts: [[8, 9], [10, 11], [12, 10], [14, 14], [16, 20], [18, 23]] }
            ];
            for (i = 0; i < 4; i++) {
                var ox = 74 + (i % 2) * (mw + gap), oy = 92 + Math.floor(i / 2) * (mh + gap);
                p.config({ fillStyle: "#fbfcff", strokeStyle: "#edf1f7", lineWidth: 1, rectRadius: 8 }).fullRect(ox, oy, mw, mh);
                text(p, groups[i].name, ox + 12, oy + 16, 10, "#52627a", 700, "left");
                for (var k = 0; k < groups[i].pts.length; k++) {
                    x = ox + 24 + mw * 0.62 * groups[i].pts[k][0] / 20;
                    y = oy + mh - 24 - mh * 0.58 * groups[i].pts[k][1] / 28;
                    p.config({ fillStyle: colors[i] + "cc" }).fillCircle(x, y, 4);
                }
            }
            text(p, "四个微型散点矩阵", 74, 76, 10, "#8b98aa");
            return;
        }

        box = { left: 70, top: 88, width: w - 112, height: h - 148, bottom: h - 60 };
        if (mode === "punchCard") {
            box.top = 96; box.height = h - 156;
            var rows = 7, cols = 18, rh = box.height / rows, cw = box.width / cols;
            for (i = 0; i < rows; i++) {
                for (var j = 0; j < cols; j++) {
                    var count = Math.round((Math.sin(i * 2.1 + j * 0.8) + 1.4) * 7 * random());
                    x = box.left + cw * j + cw / 2;
                    y = box.top + rh * i + rh / 2;
                    p.config({ fillStyle: "rgba(59,108,246," + (0.12 + (count / 24) * 0.8) + ")" }).fillCircle(x, y, Math.max(2, count * 0.28 + 2));
                }
            }
            text(p, "提交时段 · 点面积代表次数", 70, 80, 10, "#8b98aa");
            return;
        }

        if (mode === "nebula") {
            for (i = 0; i < 1600; i++) {
                var angle = random() * TAU, radius = Math.pow(random(), 0.55) * Math.min(box.width, box.height) * 0.52;
                var gx = Math.cos(angle) * radius * 1.35;
                var gy = Math.sin(angle) * radius * 0.72;
                x = box.left + box.width * 0.52 + gx;
                y = box.top + box.height * 0.5 + gy;
                p.config({ fillStyle: "rgba(" + (70 + random() * 170) + "," + (100 + random() * 120) + ",255," + (0.15 + random() * 0.55) + ")" }).fillCircle(x, y, 0.7 + random() * 1.8);
            }
            text(p, "散点星云 · 16k 点", 70, 80, 10, "#8b98aa");
            return;
        }

        if (mode === "stream") {
            for (i = 0; i < 2200; i++) {
                var u = (i * 0.754877666) % 1;
                var v = (i * 0.569840291) % 1;
                var wave = Math.sin(u * TAU * 2.2 + v * 1.5) * 0.13 +
                    Math.sin(u * TAU * 5.3 + 0.8) * 0.045;
                x = box.left + box.width * u;
                y = box.top + box.height * (0.5 + wave);
                var hue = 210 - 170 * u;
                p.config({ fillStyle: "hsla(" + hue + ",78%,58%,0.62)" }).fillCircle(x, y, 1.3 + v * 1.3);
            }
            text(p, "流式散点 · 按 x 渐变", 70, 80, 10, "#8b98aa");
            return;
        }

        if (mode === "morph") {
            for (i = 0; i < 3; i++) {
                var cx = w * (0.32 + i * 0.18), cy = h * 0.56;
                var size = Math.min(w, h) * 0.15;
                p.config({ fillStyle: colors[i] + "33", strokeStyle: colors[i], lineWidth: 2 });
                if (i === 0) {
                    p.beginPath().moveTo(cx - size / 2, cy - size / 2).lineTo(cx + size / 2, cy - size / 2).lineTo(cx + size / 2, cy + size / 2).lineTo(cx - size / 2, cy + size / 2).closePath().full();
                } else if (i === 1) {
                    p.fullCircle(cx, cy, size / 2);
                } else {
                    p.beginPath().moveTo(cx, cy - size / 2).lineTo(cx + size / 2, cy + size / 2).lineTo(cx - size / 2, cy + size / 2).closePath().full();
                }
                text(p, ["Square", "Circle", "Triangle"][i], cx, cy + size * 0.85, 10, colors[i], 700, "center");
            }
            text(p, "几何形状之间的 morph", 54, 78, 10, "#8b98aa");
            return;
        }

        var scaleX = function (v) { return box.left + box.width * v / 100; };
        var scaleY = function (v) { return box.bottom - box.height * v / 100; };
        p.config({ strokeStyle: "#edf1f7" });
        for (i = 1; i < 5; i++) {
            line(p, box.left + box.width * i / 5, box.top, box.left + box.width * i / 5, box.bottom, "#edf1f7", 1);
            line(p, box.left, box.top + box.height * i / 5, box.left + box.width, box.top + box.height * i / 5, "#edf1f7", 1);
        }
        if (mode === "effect") {
            var basePts = [[24, 32], [38, 68], [58, 44], [72, 78], [84, 58], [46, 84], [66, 22], [30, 52]];
            for (i = 0; i < basePts.length; i++) {
                x = scaleX(basePts[i][0]); y = scaleY(basePts[i][1]);
                p.config({ strokeStyle: colors[i % colors.length] + "33", lineWidth: 2 }).strokeCircle(x, y, 8 + 16 * state.progress);
                p.config({ fillStyle: colors[i % colors.length] }).fillCircle(x, y, 4);
            }
            text(p, "涟漪散点 · 时间驱动", 70, 80, 10, "#8b98aa");
        } else {
            for (i = 0; i < 180; i++) {
                x = scaleX(random() * 100);
                y = scaleY(random() * 100 * random());
                p.config({ fillStyle: colors[i % colors.length] + "b3" }).fillCircle(x, y, 2 + random() * 3);
            }
            text(p, "散点 + 趋势", 70, 80, 10, "#8b98aa");
        }
    }

    /* ================= 雷达 ================= */

    function radarChart(p, w, h) {
        var cx = w * 0.5, cy = h * 0.56, r = Math.min(w, h) * 0.3;
        var axes = ["性能", "屏幕", "续航", "拍照", "手感", "价格"];
        var series = [
            { name: "A", color: "#3b6cf6", values: [85, 72, 66, 78, 60, 54] },
            { name: "B", color: "#e4635c", values: [62, 88, 78, 60, 72, 70] }
        ];
        var i, angle, x, y;
        for (i = 0; i < axes.length; i++) {
            angle = -Math.PI / 2 + TAU * i / axes.length;
            p.config({ strokeStyle: "#edf1f7" }).beginPath().moveTo(cx, cy).lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r).stroke();
            text(p, axes[i], cx + Math.cos(angle) * (r + 16), cy + Math.sin(angle) * (r + 16), 10, "#8b98aa", 400, "center");
        }
        for (var s = 0; s < series.length; s++) {
            p.beginPath();
            for (i = 0; i < axes.length; i++) {
                angle = -Math.PI / 2 + TAU * i / axes.length;
                var rr = r * series[s].values[i] / 100;
                x = cx + Math.cos(angle) * rr;
                y = cy + Math.sin(angle) * rr;
                if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
            }
            p.closePath();
            p.config({ fillStyle: series[s].color + "33", strokeStyle: series[s].color, lineWidth: 2 }).fill().stroke();
        }
        text(p, "定制雷达 · 多边形轮廓", 54, 78, 10, "#8b98aa");
        text(p, "A", w - 94, 40, 11, "#3b6cf6", 700);
        text(p, "B", w - 64, 40, 11, "#e4635c", 700);
    }

    /* ================= 仪表盘 ================= */

    function gaugeChart(p, w, h, state, addRegion, mode) {
        var cx = w * 0.5, cy = h * 0.58, r = Math.min(w, h) * 0.3;

        if (mode === "clock") {
            r = Math.min(w, h) * 0.28;
            p.config({ fillStyle: "#ffffff", strokeStyle: "#dce5f2", lineWidth: 1 }).fullCircle(cx, cy, r + 12);
            for (var i = 0; i < 12; i++) {
                var a = -Math.PI / 2 + TAU * i / 12;
                var xx = cx + Math.cos(a) * r * 0.86, yy = cy + Math.sin(a) * r * 0.86;
                p.config({ fillStyle: "#1f2d3d", fontSize: 13, textAlign: "center", textBaseline: "middle" }).fillText(i === 0 ? 12 : i, xx, yy);
            }
            for (i = 0; i < 60; i++) {
                a = -Math.PI / 2 + TAU * i / 60;
                var len = i % 5 === 0 ? 10 : 5;
                line(p, cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len), i % 5 === 0 ? "#9aa7bb" : "#e2e8f2", 1);
            }
            var hourA = -Math.PI / 2 + TAU * (10.1 / 12);
            var minA = -Math.PI / 2 + TAU * (10 / 60);
            line(p, cx, cy, cx + Math.cos(hourA) * r * 0.44, cy + Math.sin(hourA) * r * 0.44, "#1f2d3d", 4);
            line(p, cx, cy, cx + Math.cos(minA) * r * 0.66, cy + Math.sin(minA) * r * 0.66, "#3b6cf6", 2);
            p.config({ fillStyle: "#e4635c" }).fillCircle(cx, cy, 4);
            text(p, "10:10", cx, cy + r + 26, 10, "#8b98aa", 400, "center");
            return;
        }

        if (mode === "ring") {
            var vals = [76, 58, 42];
            for (var k = 0; k < 3; k++) {
                var rr = r - k * 24;
                p.config({ strokeStyle: "#edf1f7", lineWidth: 12 }).strokeArc(cx, cy, rr, rr + 10, Math.PI * 0.76, Math.PI * 1.48);
                p.config({ strokeStyle: color(k), lineWidth: 12 }).strokeArc(cx, cy, rr, rr + 10, Math.PI * 0.76, Math.PI * 1.48 * vals[k] / 100);
                text(p, vals[k] + "%", cx + Math.cos(Math.PI * 0.76 + Math.PI * 1.48 * vals[k] / 100) * (rr + 18), cy + Math.sin(Math.PI * 0.76 + Math.PI * 1.48 * vals[k] / 100) * (rr + 18), 9, color(k), 700, "center");
            }
            text(p, "月度目标", cx, cy - 8, 10, "#8b98aa", 400, "center");
            text(p, "76%", cx, cy + 12, 20, "#1f2d3d", 800, "center");
            return;
        }

        var value = 68 * state.progress;
        var start = Math.PI * 0.78, span = Math.PI * 1.44;
        p.config({ strokeStyle: "#edf1f7", lineWidth: 14 }).strokeArc(cx, cy, r - 18, r, start, span);
        p.config({ strokeStyle: "#3b6cf6", lineWidth: 14 }).strokeArc(cx, cy, r - 18, r, start, span * value / 100);
        for (var t = 0; t <= 10; t++) {
            var aa = start + span * t / 10;
            line(p, cx + Math.cos(aa) * (r + 4), cy + Math.sin(aa) * (r + 4), cx + Math.cos(aa) * (r + 12), cy + Math.sin(aa) * (r + 12), "#c5cfdf", 1);
            text(p, t * 10, cx + Math.cos(aa) * (r + 26), cy + Math.sin(aa) * (r + 26), 9, "#9aa7bb", 400, "center");
        }
        var needle = start + span * value / 100;
        p.config({ fillStyle: "#e4635c" }).beginPath().moveTo(cx, cy).lineTo(cx + Math.cos(needle - 0.05) * (r - 22), cy + Math.sin(needle - 0.05) * (r - 22)).lineTo(cx + Math.cos(needle + 0.05) * (r - 22), cy + Math.sin(needle + 0.05) * (r - 22)).closePath().fill();
        p.config({ fillStyle: "#1f2d3d" }).fillCircle(cx, cy, 7);
        text(p, Math.round(value) + " km/h", cx, cy + 36, 22, "#1f2d3d", 800, "center");
    }

    /* ================= 漏斗 ================= */

    function funnelChart(p, w, h, state, addRegion, mode) {
        if (mode === "multiple") {
            var groups = [
                { title: "渠道 A", data: [100, 82, 64, 48, 32], c: "#3b6cf6" },
                { title: "渠道 B", data: [90, 74, 52, 38, 22], c: "#e4635c" }
            ];
            for (var g = 0; g < 2; g++) {
                var cx = w * (0.28 + g * 0.44), top = 110, layerH = (h - 180) / 5;
                text(p, groups[g].title, cx, 88, 11, groups[g].c, 700, "center");
                for (var i = 0; i < groups[g].data.length; i++) {
                    var r1 = Math.min(w * 0.16, 100) * groups[g].data[i] / 100;
                    var r2 = Math.min(w * 0.16, 100) * (groups[g].data[i + 1] || groups[g].data[i] * 0.78) / 100;
                    p.beginPath().moveTo(cx - r1, top + layerH * i).lineTo(cx + r1, top + layerH * i).lineTo(cx + r2, top + layerH * (i + 1) - 4).lineTo(cx - r2, top + layerH * (i + 1) - 4).closePath();
                    p.config({ fillStyle: color(i) + "d9", strokeStyle: "#ffffff", lineWidth: 1 }).fill();
                    text(p, groups[g].data[i] + "%", cx, top + layerH * i + layerH / 2, 10, "#ffffff", 700, "center");
                }
            }
            return;
        }
        var data = [100, 86, 68, 52, 38, 26];
        var labels = ["曝光", "点击", "访问", "加购", "下单", "支付"];
        var top = 106, layerH = (h - 176) / data.length;
        for (var j = 0; j < data.length; j++) {
            var r1 = Math.min(w * 0.3, 210) * data[j] / 100;
            var r2 = Math.min(w * 0.3, 210) * (data[j + 1] || data[j] * 0.7) / 100;
            p.beginPath().moveTo(w * 0.5 - r1, top + layerH * j).lineTo(w * 0.5 + r1, top + layerH * j).lineTo(w * 0.5 + r2, top + layerH * (j + 1) - 5).lineTo(w * 0.5 - r2, top + layerH * (j + 1) - 5).closePath();
            p.config({ fillStyle: color(j), strokeStyle: "#ffffff", lineWidth: 1 }).fill();
            text(p, labels[j], w * 0.5 - r1 - 12, top + layerH * j + layerH / 2, 10, "#52627a", 600, "right");
            text(p, data[j] + "%", w * 0.5, top + layerH * j + layerH / 2, 11, "#ffffff", 700, "center");
        }
    }

    /* ================= 热力 ================= */

    function heatmapChart(p, w, h) {
        var box = { left: 96, top: 96, width: w - 156, height: h - 166 };
        var rows = 7, cols = 14, i, j, x, y, v;
        var labelsY = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
        var labelsX = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22", "", ""];
        for (j = 0; j < cols; j++) text(p, labelsX[j], box.left + box.width * (j + 0.5) / cols, box.top - 10, 8, "#8b98aa", 400, "center");
        for (i = 0; i < rows; i++) text(p, labelsY[i], box.left - 12, box.top + box.height * (i + 0.5) / rows, 9, "#52627a", 400, "right");
        for (i = 0; i < rows; i++) {
            for (j = 0; j < cols; j++) {
                v = 0.5 + 0.5 * Math.sin(i * 0.9 + j * 0.7) * Math.cos(j * 0.2);
                x = box.left + box.width * j / cols;
                y = box.top + box.height * i / rows;
                p.config({ fillStyle: "rgba(59,108,246," + (0.08 + v * 0.82) + ")", rectRadius: 2 }).fillRect(x + 2, y + 2, box.width / cols - 4, box.height / rows - 4);
            }
        }
        text(p, "热力密度 · 14 × 7", 74, 78, 10, "#8b98aa");
    }

    global.renderCanvasExample = mount;
    global.__canvasChart = { line: lineChart, bar: barChart, pie: pieChart, scatter: scatterChart, radar: radarChart, gauge: gaugeChart, funnel: funnelChart, heatmap: heatmapChart };

})(window);

