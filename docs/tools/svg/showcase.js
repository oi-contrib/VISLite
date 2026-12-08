/* SVG showcase kit：只依赖传入的 VISLite SVG 画笔，不引入第三方库 */
(function (global) {

    var PALETTE = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6", "#2fa9c9", "#e58bbd", "#8fbf4a", "#c48a5a", "#9aa6b8"];
    var TAU = Math.PI * 2;

    function lerp(a, b, t) { return a + (b - a) * t; }
    function color(i) { return PALETTE[i % PALETTE.length]; }
    function rgba(hex, a) {
        var n = parseInt(hex.slice(1), 16);
        return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
    }

    function createKit(painter, W, H, host) {
        var kit = { painter: painter, W: W, H: H };
        var ns = "http://www.w3.org/2000/svg";
        kit.root = (host && host.querySelector("svg")) || (painter.getContext && painter.getContext()) || null;
        kit.layer = document.createElementNS(ns, "g");
        if (kit.root) kit.root.appendChild(kit.layer);

        kit.node = function (tag, obj) {
            var el = document.createElementNS(ns, tag);
            for (var k in obj) el.setAttribute(k, obj[k]);
            if (kit.layer) kit.layer.appendChild(el);
            return el;
        };

        kit.text = function (x, y, s, size, fill, align, weight) {
            var anchor = align === "middle" ? "middle" : (align === "right" ? "end" : "start");
            var el = kit.node("text", {
                x: x, y: y,
                fill: fill || "#1f2d3d",
                "font-size": size || 12,
                "font-family": "Inter, PingFang SC, Microsoft YaHei, sans-serif",
                "font-weight": weight || 400,
                "text-anchor": anchor,
                "dominant-baseline": "middle"
            });
            el.textContent = String(s);
            return kit;
        };

        kit.title = function (title, sub) {
            kit.text(28, 27, title, 19, "#1f2d3d", "left");
            if (sub) kit.text(28, 50, sub, 11.5, "#8c98a8", "left");
            return kit;
        };

        kit.path = function (d, fill, stroke, sw, opacity) {
            return kit.node("path", {
                d: d,
                fill: fill || "none",
                stroke: stroke || "none",
                "stroke-width": sw == null ? 1 : sw,
                "stroke-linejoin": "round",
                "stroke-linecap": "round",
                opacity: opacity == null ? 1 : opacity
            });
        };

        kit.circle = function (x, y, r, fill, stroke, sw, opacity) {
            return kit.node("circle", { cx: x, cy: y, r: r, fill: fill || "none", stroke: stroke || "none", "stroke-width": sw || 1, opacity: opacity == null ? 1 : opacity });
        };

        kit.rect = function (x, y, w, h, fill, stroke, sw, rx, opacity) {
            return kit.node("rect", { x: x, y: y, width: Math.max(0, w), height: Math.max(0, h), fill: fill || "none", stroke: stroke || "none", "stroke-width": sw || 1, rx: rx || 0, opacity: opacity == null ? 1 : opacity });
        };

        kit.line = function (x1, y1, x2, y2, stroke, sw, opacity) {
            return kit.path("M" + x1 + "," + y1 + " L" + x2 + "," + y2, "none", stroke || "#ccd5e3", sw || 1, opacity);
        };

        kit.clear = function () {
            if (kit.layer) {
                while (kit.layer.firstChild) kit.layer.removeChild(kit.layer.firstChild);
            }
            return kit;
        };

        kit.arc = function (cx, cy, r, a0, a1, stroke, sw, opacity) {
            var d = "M" + (cx + Math.cos(a0) * r) + "," + (cy + Math.sin(a0) * r) +
                " A" + r + "," + r + " 0 " + ((a1 - a0) > Math.PI ? 1 : 0) + " 1 " +
                (cx + Math.cos(a1) * r) + "," + (cy + Math.sin(a1) * r);
            return kit.path(d, "none", stroke || "#ccd5e3", sw || 1, opacity);
        };

        kit.ring = function (cx, cy, r0, r1, a0, a1, fill, opacity) {
            var d = "M" + (cx + Math.cos(a0) * r1) + "," + (cy + Math.sin(a0) * r1) +
                " A" + r1 + "," + r1 + " 0 " + ((a1 - a0) > Math.PI ? 1 : 0) + " 1 " + (cx + Math.cos(a1) * r1) + "," + (cy + Math.sin(a1) * r1) +
                " L" + (cx + Math.cos(a1) * r0) + "," + (cy + Math.sin(a1) * r0) +
                " A" + r0 + "," + r0 + " 0 " + ((a1 - a0) > Math.PI ? 1 : 0) + " 0 " + (cx + Math.cos(a0) * r0) + "," + (cy + Math.sin(a0) * r0) + " Z";
            return kit.path(d, fill, "none", 1, opacity);
        };

        return kit;
    }

    // ---------------- 地图 ----------------

    function projectChina(width, height, box) {
        var lon0 = 73, lon1 = 135, lat0 = 18, lat1 = 54;
        var scale = Math.min(box.w / (lon1 - lon0), box.h / (lat1 - lat0));
        var ox = box.x + (box.w - (lon1 - lon0) * scale) / 2;
        var oy = box.y + (box.h - (lat1 - lat0) * scale) / 2;
        return {
            scale: scale,
            x: function (lon) { return ox + (lon - lon0) * scale; },
            y: function (lat) { return oy + (lat1 - lat) * scale; }
        };
    }

    function drawChinaMap(kit, box, mode, frame) {
        var timer = null;

        fetch("./data/china.json").then(function (r) { return r.json(); }).then(function (geo) {
            var prj = projectChina(kit.W, kit.H, box);
            var features = geo.features || [];
            var colorFor = function (f, i) {
                if (mode === "effect") return ["#102b50", "#143865", "#1b4a80", "#225995"][i % 4];
                if (mode === "scatter" || mode === "lines") {
                    return i % 7 === 0 ? "#d3e0f2" : "#e8eef8";
                }
                var v = (i * 37 % 100) / 100;
                return ["#dbe7ff", "#bcd2ff", "#8fb4ff", "#5f8ff5", "#3b6cf6", "#274fb4"][Math.floor(v * 5.99)];
            };

            var drawFeature = function (f, i, opacity) {
                var rings = [];
                if (f.geometry.type === "Polygon") rings = f.geometry.coordinates;
                else if (f.geometry.type === "MultiPolygon") {
                    for (var m = 0; m < f.geometry.coordinates.length; m++) rings = rings.concat(f.geometry.coordinates[m]);
                }
                for (var r = 0; r < rings.length; r++) {
                    var ring = rings[r], d = "";
                    for (var q = 0; q < ring.length; q++) {
                        var pt = prj.x(ring[q][0]) + "," + prj.y(ring[q][1]);
                        d += (q === 0 ? "M" : "L") + pt;
                    }
                    kit.path(d + "Z", colorFor(f, i), mode === "effect" ? "#9db8ff" : "#ffffff", mode === "effect" ? 0.8 : 0.6, opacity);
                }
            };

            features.forEach(function (f, i) { drawFeature(f, i, 1); });

            // 省会/城市点位
            var cities = [
                { n: "北京", lon: 116.4, lat: 39.9, v: 92 },
                { n: "上海", lon: 121.4, lat: 31.2, v: 100 },
                { n: "广州", lon: 113.2, lat: 23.1, v: 86 },
                { n: "成都", lon: 104.0, lat: 30.6, v: 78 },
                { n: "西安", lon: 108.9, lat: 34.2, v: 66 },
                { n: "武汉", lon: 114.3, lat: 30.5, v: 72 },
                { n: "沈阳", lon: 123.4, lat: 41.8, v: 58 },
                { n: "乌鲁木齐", lon: 87.6, lat: 43.8, v: 44 },
                { n: "昆明", lon: 102.8, lat: 24.8, v: 52 },
                { n: "福州", lon: 119.3, lat: 26.0, v: 61 },
                { n: "哈尔滨", lon: 126.6, lat: 45.8, v: 48 },
                { n: "拉萨", lon: 91.1, lat: 29.6, v: 30 }
            ];

            if (mode === "scatter") {
                cities.forEach(function (c, i) {
                    var x = prj.x(c.lon), y = prj.y(c.lat), r = 4 + c.v / 22;
                    kit.circle(x, y, r + 5, rgba("#3b6cf6", 0.08));
                    kit.circle(x, y, r, rgba(i % 3 === 0 ? "#f5a623" : "#3b6cf6", 0.72), "#fff", 1);
                });
            }

            if (mode === "lines") {
                var routes = [[0, 1], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [5, 1], [6, 0], [7, 0], [8, 2], [9, 1], [10, 0], [11, 3]];
                cities.forEach(function (c, i) {
                    var x = prj.x(c.lon), y = prj.y(c.lat);
                    kit.circle(x, y, i % 4 === 0 ? 3.2 : 2.4, i % 4 === 0 ? "#f5a623" : "#3b6cf6", "#fff", 0.8);
                });
                routes.forEach(function (r, i) {
                    var a = cities[r[0]], b = cities[r[1]];
                    var x1 = prj.x(a.lon), y1 = prj.y(a.lat), x2 = prj.x(b.lon), y2 = prj.y(b.lat);
                    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 28 - (i % 4) * 8;
                    kit.path("M" + x1 + "," + y1 + " Q" + mx + "," + my + " " + x2 + "," + y2, "none", i % 2 ? "#2fa77a" : "#3b6cf6", 1.7, 0.8);
                });
            }

            if (mode === "effect") {
                cities.forEach(function (c, i) {
                    var x = prj.x(c.lon), y = prj.y(c.lat);
                    kit.circle(x, y, 10 + (i % 3) * 4, "none", "#3b6cf6", 1, 0.28);
                    kit.circle(x, y, 3.5, "#3b6cf6", "#fff", 1, 1);
                });
                var t = 0;
                timer = setInterval(function () {
                    t += 0.04;
                    kit.clear();
                    kit.title("GEO SVG · 自定义特效", "发光点位、流动虚线与深色底图");
                    kit.rect(box.x, box.y, box.w, box.h, "#0e1b35", null, 0, 12);
                    features.forEach(function (f, i) { drawFeature(f, i, 0.9); });
                    cities.forEach(function (c, i) {
                        var x = prj.x(c.lon), y = prj.y(c.lat);
                        var rr = 6 + ((t + i * 0.4) % 1) * 16;
                        kit.circle(x, y, rr, "none", "#64a0ff", 1.2, 0.4 * (1 - ((t + i * 0.4) % 1)));
                        kit.circle(x, y, 3.2, "#9cc4ff", "#fff", 1, 1);
                    });
                }, 40);
            } else {
                kit.title(mode === "scatter" ? "GEO SVG · 散点" : mode === "lines" ? "GEO SVG · 飞线" : "GEO SVG · 地图", "中国省级行政区 · 轻量 SVG 路径");
            }

            if (frame) frame.__svgTimer = timer;
        });
    }

    function drawOrgan(kit) {
        var cx = kit.W * 0.42, cy = kit.H * 0.54;
        kit.title("器官数据 · SVG 人体", "用内联路径描绘器官位置与指标");
        kit.path("M" + (cx - 62) + "," + (cy - 132) + " C" + (cx - 96) + "," + (cy - 108) + " " + (cx - 98) + "," + (cy - 32) + " " + (cx - 62) + "," + (cy + 34) +
            " L" + (cx - 50) + "," + (cy + 112) + " L" + (cx + 52) + "," + (cy + 112) + " L" + (cx + 64) + "," + (cy + 34) +
            " C" + (cx + 104) + "," + (cy - 30) + " " + (cx + 98) + "," + (cy - 108) + " " + (cx + 62) + "," + (cy - 132) + " Z", "#f6dfcf", "#e7c5b1", 1);
        kit.circle(cx, cy - 154, 30, "#f6dfcf", "#e7c5b1", 1);

        var organs = [
            { n: "大脑", x: cx, y: cy - 154, r: 18, v: 92, c: "#7c6cf6" },
            { n: "心脏", x: cx - 12, y: cy - 58, r: 17, v: 78, c: "#e4635c" },
            { n: "肺", x: cx + 22, y: cy - 56, r: 24, v: 64, c: "#2fa9c9" },
            { n: "肝脏", x: cx + 20, y: cy + 12, r: 22, v: 71, c: "#c48a5a" },
            { n: "胃", x: cx - 20, y: cy + 10, r: 18, v: 55, c: "#f5a623" },
            { n: "肾脏", x: cx - 36, y: cy + 42, r: 15, v: 48, c: "#8fbf4a" }
        ];
        organs.forEach(function (o, i) {
            kit.circle(o.x, o.y, o.r + 7, rgba(o.c, 0.1));
            kit.circle(o.x, o.y, o.r, rgba(o.c, 0.78), "#fff", 1.4);
            kit.text(o.x, o.y - 1, String(o.v), 13, "#fff", "middle");
            var lx = kit.W - 230, ly = 100 + i * 38;
            kit.circle(lx, ly, 7, o.c);
            kit.text(lx + 15, ly, o.n, 12, "#1f2d3d");
            kit.line(lx + 82, ly, lx + 150, ly, "#dbe2ec", 3);
            kit.line(lx + 82, ly, lx + 82 + o.v * 0.68, ly, o.c, 3);
            kit.text(lx + 165, ly, o.v, 11, "#7d8998", "right");
        });
        kit.text(kit.W - 230, 68, "器官健康指数", 14, "#1f2d3d");
        kit.text(kit.W - 230, 88, "0 - 100", 10.5, "#98a3b1");
    }

    function drawSeatmap(kit) {
        var top = 92, h = kit.H - 128;
        kit.title("航班选座 · SVG 座位图", "机身轮廓、舱位分区与已售座位");
        var cx = kit.W / 2;
        var noseY = top + 8, bodyBottom = top + h - 2;
        kit.path("M" + (cx - 86) + "," + (noseY + 8) +
            " Q" + (cx - 122) + "," + (noseY + 12) + " " + (cx - 104) + "," + (noseY + 38) +
            " L" + (cx - 72) + "," + (bodyBottom - 24) +
            " Q" + (cx - 60) + "," + bodyBottom + " " + (cx) + "," + bodyBottom +
            " Q" + (cx + 60) + "," + bodyBottom + " " + (cx + 72) + "," + (bodyBottom - 24) +
            " L" + (cx + 104) + "," + (noseY + 38) +
            " Q" + (cx + 122) + "," + (noseY + 12) + " " + (cx + 86) + "," + (noseY + 8) +
            " Q" + (cx) + "," + (noseY - 12) + " " + (cx - 86) + "," + (noseY + 8) + " Z", "#f4f7fb", "#cfd9e6", 1.2);
        // 驾驶舱风挡
        for (var wIdx = 0; wIdx < 3; wIdx++) {
            kit.rect(cx - 38 + wIdx * 26, top + 26, 20, 7, "#dcebfa", "#b7cee6", 1, 3, 1);
        }
        kit.text(cx + 132, top + 30, "A320", 14, "#1f2d3d", "middle");

        var rows = 10, cols = 6, seatW = 30, seatH = 15, gap = 7;
        var startY = top + 52, startX = cx - (cols * (seatW + gap) - gap) / 2;
        for (var r = 0; r < rows; r++) {
            var y = startY + r * (seatH + gap);
            for (var c = 0; c < cols; c++) {
                if (c === 3) continue;
                var x = startX + c * (seatW + gap);
                var occupied = ((r * 7 + c * 5) % 11) < 4;
                var premium = r < 3;
                kit.rect(x, y, seatW, seatH, occupied ? "#dbe2ec" : (premium ? "#ffe9c2" : "#ffffff"), occupied ? "#c7d1df" : (premium ? "#f2c76d" : "#b9c6d8"), 1, 5, 1);
                kit.text(x + seatW / 2, y + seatH / 2, String.fromCharCode(65 + c) + (r + 1), 8.5, occupied ? "#9aa6b8" : "#33445a", "middle");
            }
        }
        kit.text(startX, top + h + 16, "已售", 10, "#8c98a8");
        kit.rect(startX + 26, top + h + 10, 12, 9, "#dbe2ec", "#c7d1df", 1, 3);
        kit.text(startX + 64, top + h + 16, "优选", 10, "#8c98a8");
        kit.rect(startX + 90, top + h + 10, 12, 9, "#ffe9c2", "#f2c76d", 1, 3);
        kit.text(startX + 128, top + h + 16, "可选", 10, "#8c98a8");
        kit.rect(startX + 154, top + h + 10, 12, 9, "#fff", "#b9c6d8", 1, 3);
    }

    // ---------------- 树图 ----------------

    function buildTree(root) {
        var leaves = 0, maxDepth = 0;
        var walk = function (node, depth) {
            node.depth = depth;
            maxDepth = Math.max(maxDepth, depth);
            if (!node.children || !node.children.length) {
                node.ord = leaves++;
                node.leaf = true;
            } else {
                for (var i = 0; i < node.children.length; i++) walk(node.children[i], depth + 1);
                node.ord = (node.children[0].ord + node.children[node.children.length - 1].ord) / 2;
            }
        };
        walk(root, 0);
        return { root: root, leaves: leaves, maxDepth: maxDepth };
    }

    function layoutTree(root, box, orient) {
        var info = buildTree(root);
        var n = Math.max(1, info.leaves - 1);
        var each = function (node, fn) { fn(node); if (node.children) node.children.forEach(function (c) { each(c, fn); }); };
        each(info.root, function (node) {
            if (orient === "radial") {
                var a = -Math.PI / 2 + node.ord / Math.max(1, info.leaves) * TAU;
                var rr = 34 + node.depth / Math.max(1, info.maxDepth) * (Math.min(box.w, box.h) / 2 - 46);
                node.x = box.x + box.w / 2 + Math.cos(a) * rr;
                node.y = box.y + box.h / 2 + Math.sin(a) * rr;
            } else if (orient === "BT") {
                node.x = box.x + 26 + node.ord / n * (box.w - 52);
                node.y = box.y + box.h - 20 - node.depth / Math.max(1, info.maxDepth) * (box.h - 46);
            } else if (orient === "TB") {
                node.x = box.x + 26 + node.ord / n * (box.w - 52);
                node.y = box.y + 20 + node.depth / Math.max(1, info.maxDepth) * (box.h - 46);
            } else if (orient === "RL") {
                node.x = box.x + box.w - 20 - node.depth / Math.max(1, info.maxDepth) * (box.w - 56);
                node.y = box.y + 22 + node.ord / n * (box.h - 44);
            } else {
                node.x = box.x + 20 + node.depth / Math.max(1, info.maxDepth) * (box.w - 56);
                node.y = box.y + 22 + node.ord / n * (box.h - 44);
            }
        });
        return info;
    }

    function topAncestor(node) {
        var p = node;
        while (p.parent && p.parent.parent) p = p.parent;
        return p;
    }

    function assignParents(root) {
        root.parent = null;
        var walk = function (node) {
            (node.children || []).forEach(function (c) { c.parent = node; walk(c); });
        };
        walk(root);
    }

    function drawTree(kit, root, box, orient, opts) {
        opts = opts || {};
        assignParents(root);
        var info = layoutTree(root, box, orient);
        var topColors = {};
        var topIndex = 0;
        if (root.children) {
            root.children.forEach(function (c) { topColors[c.name] = color(topIndex++); });
        }

        var each = function (node, fn) { fn(node); (node.children || []).forEach(function (c) { each(c, fn); }); };
        var edge = function (a, b) {
            if (orient === "radial") {
                kit.path("M" + a.x + "," + a.y + " Q" + ((a.x + b.x) / 2) + "," + ((a.y + b.y) / 2 + 8) + " " + b.x + "," + b.y, "none", "#cfd9e6", 0.9, 0.9);
            } else if (opts.polyline) {
                var mid = orient === "TB" || orient === "BT" ? (a.y + b.y) / 2 : (a.x + b.x) / 2;
                var d = orient === "TB" || orient === "BT"
                    ? "M" + a.x + "," + a.y + " L" + a.x + "," + mid + " L" + b.x + "," + mid + " L" + b.x + "," + b.y
                    : "M" + a.x + "," + a.y + " L" + mid + "," + a.y + " L" + mid + "," + b.y + " L" + b.x + "," + b.y;
                kit.path(d, "none", "#cfd9e6", 0.9, 0.9);
            } else {
                var dx = (b.x - a.x) * 0.5;
                kit.path("M" + a.x + "," + a.y + " C" + (a.x + dx) + "," + a.y + " " + (b.x - dx) + "," + b.y + " " + b.x + "," + b.y, "none", "#cfd9e6", 0.9, 0.9);
            }
        };

        each(info.root, function (node) {
            if (node.children) node.children.forEach(function (c) { edge(node, c); });
        });
        each(info.root, function (node) {
            var top = topAncestor(node).name;
            var fill = topColors[top] || "#3b6cf6";
            if (opts.mono) fill = "#3b6cf6";
            if (node.leaf) {
                kit.circle(node.x, node.y, opts.radius || 3, fill, "none", 0, 0.9);
            } else {
                kit.circle(node.x, node.y, Math.max(2.5, (opts.radius || 3) * 1.25), fill, "#ffffff", 0.8, 0.92);
            }
            if (opts.labels && node.depth === 1) {
                kit.text(node.x + 8, node.y - 8, node.name, 10, "#52627a");
            }
        });
        return { info: info, topColors: topColors };
    }

    function drawTreeExample(kit, mode) {
        kit.title(mode === "radial" ? "径向树图" : mode === "legend" ? "多树图例" : "Flare 层级树", mode === "radial" ? "从中心向外展开的层级结构" : "从左到右的 tidy tree 布局");

        fetch("./data/flare.json").then(function (r) { return r.json(); }).then(function (data) {
            var box = { x: 26, y: 72, w: kit.W - 52, h: kit.H - 96 };
            if (mode === "legend") {
                var parts = data.children.slice(0, 3);
                var colors = ["#3b6cf6", "#3fbf8f", "#f5a623"];
                parts.forEach(function (part, i) {
                    var b = { x: 22 + i * (kit.W - 44) / 3, y: 74, w: (kit.W - 60) / 3, h: kit.H - 126 };
                    kit.rect(b.x, b.y, b.w, b.h, "#f8fafd", "#e5ebf3", 1, 10);
                    kit.text(b.x + 12, b.y + 18, part.name, 13, colors[i]);
                    drawTree(kit, part, { x: b.x + 10, y: b.y + 28, w: b.w - 20, h: b.h - 40 }, "LR", { labels: false, radius: 2.2, mono: true });
                });
                kit.text(24, kit.H - 22, "三大业务分支 · 分别布局", 11, "#8c98a8");
            } else {
                var orient = mode === "vertical" ? "TB" : mode === "bottom-top" ? "BT" : mode === "right-left" ? "RL" : mode === "radial" ? "radial" : "LR";
                drawTree(kit, data, box, orient, { polyline: mode === "polyline", labels: orient !== "radial" && orient !== "TB", radius: mode === "radial" ? 2.4 : 2.8 });
                if (mode === "radial") {
                    kit.circle(kit.W / 2, kit.H / 2, 3.5, "#1f2d3d");
                }
            }
        });
    }

    // ---------------- 矩形树图 ----------------

    function makeBudget() {
        return [
            { name: "医疗", value: 1080, c: "#3b6cf6" },
            { name: "社保", value: 920, c: "#3fbf8f" },
            { name: "国防", value: 700, c: "#f5a623" },
            { name: "教育", value: 620, c: "#e4635c" },
            { name: "交通", value: 420, c: "#7c6cf6" },
            { name: "能源", value: 330, c: "#2fa9c9" },
            { name: "农业", value: 260, c: "#e58bbd" },
            { name: "科研", value: 220, c: "#8fbf4a" },
            { name: "住房", value: 180, c: "#c48a5a" },
            { name: "其他", value: 130, c: "#9aa6b8" }
        ];
    }

    function makeDisk() {
        return [
            { name: "Applications", value: 42, c: "#3b6cf6" },
            { name: "Photos", value: 31, c: "#3fbf8f" },
            { name: "Documents", value: 24, c: "#f5a623" },
            { name: "Music", value: 18, c: "#e4635c" },
            { name: "Movies", value: 15, c: "#7c6cf6" },
            { name: "Downloads", value: 12, c: "#2fa9c9" },
            { name: "System", value: 11, c: "#8fbf4a" },
            { name: "Library", value: 9, c: "#e58bbd" },
            { name: "Caches", value: 7, c: "#c48a5a" },
            { name: "Other", value: 5, c: "#9aa6b8" }
        ];
    }

    function treemapLayout(items, box) {
        function split(list, area) {
            if (!list.length) return;
            if (list.length === 1) {
                list[0].x = area.x; list[0].y = area.y; list[0].w = area.w; list[0].h = area.h;
                return;
            }
            var sum = 0, half = 0, cut = 1;
            list.forEach(function (i) { sum += i.value; });
            for (var k = 0; k < list.length - 1; k++) {
                half += list[k].value;
                if (half >= sum / 2) { cut = k + 1; break; }
            }
            var a = list.slice(0, cut), b = list.slice(cut);
            var av = 0; a.forEach(function (i) { av += i.value; });
            if (area.w >= area.h) {
                var aw = area.w * av / sum;
                split(a, { x: area.x, y: area.y, w: aw, h: area.h });
                split(b, { x: area.x + aw, y: area.y, w: area.w - aw, h: area.h });
            } else {
                var ah = area.h * av / sum;
                split(a, { x: area.x, y: area.y, w: area.w, h: ah });
                split(b, { x: area.x, y: area.y + ah, w: area.w, h: area.h - ah });
            }
        }
        var sorted = items.slice().sort(function (a, b) { return b.value - a.value; });
        split(sorted, { x: box.x, y: box.y, w: box.w, h: box.h });
        items.forEach(function (i) {
            sorted.forEach(function (s) { if (s === i) { i.x = s.x; i.y = s.y; i.w = s.w; i.h = s.h; } });
        });
        return items;
    }

    function drawTreemap(kit, mode) {
        var data = mode === "disk" ? makeDisk() : makeBudget();
        kit.title(mode === "disk" ? "磁盘占用" : mode === "show-parent" ? "预算明细 · 父级标签" : mode === "visual" ? "渐变映射矩形树图" : "预算构成", mode === "disk" ? "按目录体积切分磁盘空间" : "面积代表预算规模 · 总额 3.7 万亿");

        if (mode === "disk") {
            var totalDisk = 0;
            data.forEach(function (d) { totalDisk += d.value; });
            var cx = kit.W / 2, cy = 212, r0 = 48, r1 = 136, a0 = -Math.PI / 2;
            data.forEach(function (d) {
                var a1 = a0 + d.value / totalDisk * TAU;
                kit.ring(cx, cy, r0, r1, a0, a1, d.c, 1);
                kit.line(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1, "#ffffff", 1.2, 1);
                var mid = (a0 + a1) / 2;
                var lx = cx + Math.cos(mid) * (r1 + 16), ly = cy + Math.sin(mid) * (r1 + 16);
                kit.text(lx, ly - 4, d.name, 9, d.c, "middle");
                kit.text(lx, ly + 10, d.value + " GB", 8, "#8c98a8", "middle");
                a0 = a1;
            });
            kit.circle(cx, cy, r0 - 2, "#ffffff");
            kit.text(cx, cy - 8, "已用空间", 10, "#8c98a8", "middle");
            kit.text(cx, cy + 12, totalDisk + " GB", 15, "#1f2d3d", "middle", 700);
            return;
        }

        var box = mode === "show-parent"
            ? { x: 28, y: 88, w: kit.W - 56, h: kit.H - 118 }
            : { x: 28, y: 72, w: kit.W - 56, h: kit.H - 102 };
        var rects = treemapLayout(data, box);
        var max = Math.max.apply(null, data.map(function (d) { return d.value; }));
        rects.forEach(function (item) {
            var fill = item.c;
            if (mode === "visual") {
                var t = item.value / max;
                fill = "rgb(" + Math.round(lerp(220, 59, t)) + "," + Math.round(lerp(232, 108, t)) + "," + Math.round(lerp(255, 246, t)) + ")";
            }
            kit.rect(item.x + 1.5, item.y + 1.5, item.w - 3, item.h - 3, fill, "#fff", 2, 5, 1);
            if (item.w > 52 && item.h > 30) {
                kit.text(item.x + 9, item.y + 16, item.name, Math.min(13, item.w / 5), "#ffffff");
                kit.text(item.x + 9, item.y + 32, item.value + (mode === "disk" ? " GB" : " 亿"), 9.5, "rgba(255,255,255,0.76)");
            }
        });
        if (mode === "show-parent") {
            kit.rect(box.x - 6, box.y - 6, box.w + 12, box.h + 12, "none", "#3b6cf6", 1.4, 8);
            kit.text(box.x, box.y - 16, "联邦预算 · 2026", 11, "#3b6cf6");
        }
    }

    function drawSunburstTransition(kit, frame) {
        kit.title("矩形树图 ⇄ 旭日图", "同一组数据的两种空间表达");
        var data = makeBudget();
        var total = data.reduce(function (s, d) { return s + d.value; }, 0);
        var cx = kit.W / 2, cy = 210, r = 120;
        var t = 0, timer;
        var draw = function (phase) {
            kit.clear();
            kit.title("矩形树图 ⇄ 旭日图", "同一组数据的两种空间表达");
            var box = { x: 52, y: 84, w: 300, h: 230 };
            var rects = treemapLayout(data, box);
            rects.forEach(function (item) {
                kit.rect(item.x + 1, item.y + 1, item.w - 2, item.h - 2, item.c, "#fff", 1.5, 4, 1 - phase);
            });
            var a0 = -Math.PI / 2;
            data.forEach(function (d) {
                var a1 = a0 + d.value / total * TAU;
                kit.ring(cx + 110, cy, 40, r, a0, a1, d.c, phase);
                kit.text(cx + 110 + Math.cos((a0 + a1) / 2) * 94, cy + Math.sin((a0 + a1) / 2) * 94, d.name, 10, "#fff", "middle");
                a0 = a1;
            });
            kit.text(cx + 110, cy, "3.7 万亿", 12, "#1f2d3d", "middle");
        };
        draw(0.25);
        timer = setInterval(function () {
            t += 0.028;
            var phase = (Math.sin(t) + 1) / 2;
            draw(phase);
        }, 40);
        if (frame) frame.__svgTimer = timer;
    }

    // ---------------- 桑基图 ----------------

    function sankeyData() {
        return {
            nodes: [
                { name: "煤炭", layer: 0 }, { name: "石油", layer: 0 }, { name: "天然气", layer: 0 }, { name: "新能源", layer: 0 },
                { name: "发电", layer: 1 }, { name: "工业", layer: 1 }, { name: "交通", layer: 1 }, { name: "居民", layer: 1 },
                { name: "电力", layer: 2 }, { name: "热力", layer: 2 }, { name: "终端", layer: 3 }
            ],
            links: [
                { s: "煤炭", t: "发电", v: 42 }, { s: "煤炭", t: "工业", v: 26 }, { s: "煤炭", t: "居民", v: 8 },
                { s: "石油", t: "交通", v: 34 }, { s: "石油", t: "工业", v: 12 },
                { s: "天然气", t: "发电", v: 18 }, { s: "天然气", t: "居民", v: 16 },
                { s: "新能源", t: "发电", v: 24 },
                { s: "发电", t: "电力", v: 66 }, { s: "发电", t: "热力", v: 18 },
                { s: "工业", t: "终端", v: 38 }, { s: "交通", t: "终端", v: 34 },
                { s: "居民", t: "终端", v: 20 }, { s: "电力", t: "终端", v: 46 }, { s: "热力", t: "终端", v: 14 }
            ]
        };
    }

    function drawSankey(kit, mode) {
        var data = sankeyData();
        var vertical = mode === "vertical";
        var box = vertical ? { x: 50, y: 76, w: kit.W - 100, h: kit.H - 108 } : { x: 28, y: 76, w: kit.W - 56, h: kit.H - 108 };
        kit.title(mode === "energy" ? "能源流向 · 渐变边" : mode === "levels" ? "桑基图 · 层级定位" : mode === "left" ? "桑基图 · 左对齐" : mode === "right" ? "桑基图 · 右对齐" : (vertical ? "纵向桑基图" : "桑基图"), vertical ? "自上而下的能量流" : "从一次能源到终端消费");

        var maxLayer = 0;
        var nodes = data.nodes.map(function (n) {
            maxLayer = Math.max(maxLayer, n.layer);
            return { name: n.name, layer: n.layer, in: 0, out: 0 };
        });
        var byName = {};
        nodes.forEach(function (n) { byName[n.name] = n; });
        data.links.forEach(function (l) {
            byName[l.s].out += l.v;
            byName[l.t].in += l.v;
            l.source = byName[l.s];
            l.target = byName[l.t];
        });
        nodes.forEach(function (n) { n.value = Math.max(n.in, n.out, 1); });

        var total = nodes.filter(function (n) { return n.layer === 0; }).reduce(function (s, n) { return s + n.value; }, 0);
        var span = vertical ? box.w : box.h;
        var gap = 8;
        var usable = span - gap * 6;

        var layers = [];
        nodes.forEach(function (n) {
            if (!layers[n.layer]) layers[n.layer] = [];
            layers[n.layer].push(n);
        });

        layers.forEach(function (layer, li) {
            var sum = layer.reduce(function (s, n) { return s + n.value; }, 0);
            var offset = Math.max(12, (span - (sum / total) * usable) / 2);
            layer.forEach(function (n) {
                n.size = Math.max(8, n.value / total * usable * (vertical ? 0.42 : 1));
                if (vertical) {
                    n.x = box.x + offset + n.size / 2;
                    n.y = box.y + 12 + (li / Math.max(1, maxLayer)) * (box.h - 64);
                } else {
                    n.x = box.x + (li / maxLayer) * (box.w - 18) + 9;
                    n.y = box.y + offset + n.size / 2;
                }
                if (mode === "left") n.x -= 16;
                if (mode === "right") n.x += 16;
                offset += n.size;
            });
        });

        var linkPath = function (l, colorValue) {
            var s = l.source, t = l.target;
            var d;
            if (vertical) {
                var sx0 = s.x - s.size / 2, sx1 = s.x + s.size / 2;
                var tx0 = t.x - t.size / 2, tx1 = t.x + t.size / 2;
                var midy = (s.y + t.y) / 2;
                d = "M" + sx0 + "," + s.y + " C" + sx0 + "," + midy + " " + tx0 + "," + midy + " " + tx0 + "," + t.y +
                    " L" + tx1 + "," + t.y + " C" + tx1 + "," + midy + " " + sx1 + "," + midy + " " + sx1 + "," + s.y + " Z";
            } else {
                var sy0 = s.y - (s.size / 2), sy1 = s.y + (s.size / 2);
                var ty0 = t.y - (t.size / 2), ty1 = t.y + (t.size / 2);
                var midx = (s.x + t.x) / 2;
                d = "M" + s.x + "," + sy0 + " C" + midx + "," + sy0 + " " + midx + "," + ty0 + " " + t.x + "," + ty0 +
                    " L" + t.x + "," + ty1 + " C" + midx + "," + ty1 + " " + midx + "," + sy1 + " " + s.x + "," + sy1 + " Z";
            }
            kit.path(d, colorValue || rgba("#3b6cf6", 0.34), "none", 0, mode === "energy" ? 0.5 : 0.36);
        };

        data.links.forEach(function (l, i) {
            var c = mode === "energy" ? (i % 2 ? "#3fbf8f" : "#3b6cf6") : color(i);
            linkPath(l, rgba(c, mode === "energy" ? 0.5 : 0.4));
        });

        nodes.forEach(function (n, i) {
            var c = color(i);
            if (vertical) kit.rect(n.x - n.size / 2, n.y - 6, n.size, 12, c, "#fff", 1, 3);
            else kit.rect(n.x - 6, n.y - n.size / 2, 12, n.size, n.layer === 0 ? color(i) : "#33445a", "#fff", 1, 3);
            var lx = vertical ? n.x : n.x + 12;
            var ly = vertical ? n.y + 22 : n.y;
            var align = vertical ? "middle" : "left";
            if (!vertical && n.layer === maxLayer) { lx = n.x - 12; align = "right"; }
            kit.text(lx, ly, n.name, 10, vertical ? "#657286" : (n.layer === 0 ? "#1f2d3d" : "#657286"), align);
        });
    }

    // ---------------- 和弦图 ----------------

    function drawChord(kit, mode) {
        var names = ["A", "B", "C", "D", "E", "F", "G", "H"];
        var matrix = [
            [0, 4, 2, 1, 0, 3, 1, 2], [4, 0, 3, 2, 1, 0, 2, 1],
            [2, 3, 0, 4, 2, 1, 0, 1], [1, 2, 4, 0, 3, 2, 1, 0],
            [0, 1, 2, 3, 0, 2, 4, 1], [3, 0, 1, 2, 2, 0, 1, 4],
            [1, 2, 0, 1, 4, 1, 0, 2], [2, 1, 1, 0, 1, 4, 2, 0]
        ];
        var cx = kit.W / 2, cy = 212, r0 = 98, r1 = 128;
        kit.title(mode === "line" ? "和弦关系 · 连线样式" : mode === "style" ? "和弦图 · 渐变填充" : "和弦图", "8 个分组之间的相互流量");

        var total = 0;
        matrix.forEach(function (row) { row.forEach(function (v) { total += v; }); });
        var angles = [], a = -Math.PI / 2, rowSums = [];
        names.forEach(function (n, i) {
            var sum = matrix[i].reduce(function (s, v) { return s + v; }, 0);
            rowSums[i] = sum;
            angles[i] = { a0: a, a1: a + sum / total * TAU, color: color(i), name: n };
            a = angles[i].a1;
        });

        // 组弧
        names.forEach(function (n, i) {
            kit.ring(cx, cy, r0, r1, angles[i].a0, angles[i].a1, angles[i].color, 1);
            var mid = (angles[i].a0 + angles[i].a1) / 2;
            kit.text(cx + Math.cos(mid) * (r1 + 15), cy + Math.sin(mid) * (r1 + 15), n, 12, angles[i].color, "middle");
        });

        var cursor = {};
        names.forEach(function (n, i) { cursor[i] = angles[i].a0; });
        matrix.forEach(function (row, i) {
            row.forEach(function (v, j) {
                if (!v || i >= j) return;
                var aw1 = v / Math.max(1, rowSums[i]) * (angles[i].a1 - angles[i].a0);
                var aw2 = v / Math.max(1, rowSums[j]) * (angles[j].a1 - angles[j].a0);
                var s0 = cursor[i], s1 = s0 + aw1;
                var t0 = cursor[j], t1 = t0 + aw2;
                cursor[i] += aw1; cursor[j] += aw2;
                if (mode === "line") {
                    var x1 = cx + Math.cos((s0 + s1) / 2) * r0, y1 = cy + Math.sin((s0 + s1) / 2) * r0;
                    var x2 = cx + Math.cos((t0 + t1) / 2) * r0, y2 = cy + Math.sin((t0 + t1) / 2) * r0;
                    kit.path("M" + x1 + "," + y1 + " Q" + cx + "," + cy + " " + x2 + "," + y2, "none", angles[i].color, 1.5 + v * 0.35, 0.8);
                } else {
                    var ss0 = [cx + Math.cos(s0) * r0, cy + Math.sin(s0) * r0];
                    var ss1 = [cx + Math.cos(s1) * r0, cy + Math.sin(s1) * r0];
                    var tt0 = [cx + Math.cos(t0) * r0, cy + Math.sin(t0) * r0];
                    var tt1 = [cx + Math.cos(t1) * r0, cy + Math.sin(t1) * r0];
                    var c1 = [cx + (ss0[0] - cx) * 0.18, cy + (ss0[1] - cy) * 0.18];
                    var c2 = [cx + (ss1[0] - cx) * 0.18, cy + (ss1[1] - cy) * 0.18];
                    var d = "M" + ss0[0] + "," + ss0[1] +
                        " C" + c1[0] + "," + c1[1] + " " + (cx + (tt0[0] - cx) * 0.18) + "," + (cy + (tt0[1] - cy) * 0.18) + " " + tt0[0] + "," + tt0[1] +
                        " A" + r0 + "," + r0 + " 0 0 1 " + tt1[0] + "," + tt1[1] +
                        " C" + (cx + (tt1[0] - cx) * 0.18) + "," + (cy + (tt1[1] - cy) * 0.18) + " " + c2[0] + "," + c2[1] + " " + ss1[0] + "," + ss1[1] +
                        " A" + r0 + "," + r0 + " 0 0 0 " + ss0[0] + "," + ss0[1] + " Z";
                    kit.path(d, rgba(angles[i].color, mode === "style" ? 0.54 : 0.3), "none", 0, 1);
                }
            });
        });
        kit.circle(cx, cy, 24, "#ffffff");
        kit.text(cx, cy - 5, "关系", 9, "#8c98a8", "middle");
        kit.text(cx, cy + 8, "强度", 9, "#8c98a8", "middle");
    }

    // ---------------- K 线 ----------------

    function klineData(n) {
        var arr = [], close = 3120, seed = 7;
        for (var i = 0; i < n; i++) {
            seed = (seed * 9301 + 49297) % 233280;
            var rnd = seed / 233280;
            var open = close;
            close = open + (rnd - 0.48) * 80;
            var high = Math.max(open, close) + rnd * 42;
            var low = Math.min(open, close) - (1 - rnd) * 40;
            arr.push({ open: open, close: close, high: high, low: low, vol: 40 + rnd * 120 });
        }
        return arr;
    }

    function drawCandlestick(kit, mode) {
        var data = klineData(mode === "sh" ? 46 : 42);
        var box = { x: 42, y: 80, w: kit.W - 74, h: kit.H - 130 };
        var min = Infinity, max = -Infinity;
        data.forEach(function (d) { min = Math.min(min, d.low); max = Math.max(max, d.high); });
        var pad = (max - min) * 0.12;
        min -= pad; max += pad;
        var y = function (v) { return box.y + (max - v) / (max - min) * box.h; };
        var x = function (i) { return box.x + (i + 0.5) / data.length * box.w; };
        kit.title(mode === "sh" ? "上证指数 · 日 K" : mode === "ohlc" ? "OHLC 图" : "K 线图", "开盘、最高、最低、收盘与成交量");

        for (var g = 0; g <= 4; g++) {
            var gy = box.y + g / 4 * box.h;
            kit.line(box.x, gy, box.x + box.w, gy, "#e8edf4", 1);
            kit.text(box.x - 8, gy, Math.round(max - g / 4 * (max - min)), 9, "#9aa6b8", "right");
        }

        data.forEach(function (d, i) {
            var up = d.close >= d.open;
            var c = up ? "#e4635c" : "#3fbf8f";
            var px = x(i), bw = Math.max(2, box.w / data.length - 2);
            kit.line(px, y(d.high), px, y(d.low), c, 1);
            if (mode === "ohlc") {
                kit.line(px - bw / 2, y(d.open), px, y(d.open), c, 1.4);
                kit.line(px, y(d.close), px + bw / 2, y(d.close), c, 1.4);
            } else {
                var top = y(Math.max(d.open, d.close)), bot = y(Math.min(d.open, d.close));
                kit.rect(px - bw / 2, top, bw, Math.max(1, bot - top), up ? "#e4635c" : "#3fbf8f", "none", 0, 1, 0.88);
            }
        });

        // 均线
        var ma = [], sum = 0;
        data.forEach(function (d, i) {
            sum += d.close;
            if (i >= 5) sum -= data[i - 5].close;
            ma.push(sum / Math.min(5, i + 1));
        });
        var dpath = "";
        ma.forEach(function (v, i) { dpath += (i ? "L" : "M") + x(i) + "," + y(v); });
        kit.path(dpath, "none", "#3b6cf6", 1.6, 0.9);

        if (mode === "sh") {
            var vmax = Math.max.apply(null, data.map(function (d) { return d.vol; }));
            data.forEach(function (d, i) {
                var vh = d.vol / vmax * 26;
                kit.rect(x(i) - 2, box.y + box.h + 26 - vh, 4, vh, d.close >= d.open ? "rgba(228,99,92,0.55)" : "rgba(63,191,143,0.55)", "none", 0, 1);
            });
            kit.text(box.x, box.y + box.h + 38, "成交量", 9, "#8c98a8");
        }
    }

    // ---------------- 入口 ----------------

    function renderSVGExample(el, SVGClass, cfg) {
        var W = el.clientWidth || 720, H = el.clientHeight || 405;
        var painter = new SVGClass(el);
        var kit = createKit(painter, W, H, el);
        var mode = (cfg && cfg.mode) || "map";

        if (mode === "organ") drawOrgan(kit);
        else if (mode === "seatmap") drawSeatmap(kit);
        else if (mode === "map" || mode === "scatter" || mode === "lines" || mode === "effect") drawChinaMap(kit, { x: 26, y: 72, w: W - 52, h: H - 98 }, mode, el);
        else if (mode.indexOf("treemap") === 0) {
            if (mode === "treemap-sunburst" || mode === "treemap-sunburst-transition") drawSunburstTransition(kit, el);
            else drawTreemap(kit, mode.replace("treemap-", ""));
        }
        else if (mode.indexOf("tree") === 0 || mode === "radial" || mode === "polyline" || mode === "vertical" || mode === "bottom-top" || mode === "right-left" || mode === "legend") {
            var treeMode = mode.replace("tree-", "");
            if (treeMode === "orient-bottom-top") treeMode = "bottom-top";
            if (treeMode === "orient-right-left") treeMode = "right-left";
            drawTreeExample(kit, treeMode);
        }
        else if (mode.indexOf("sankey") === 0) drawSankey(kit, mode.replace("sankey-", ""));
        else if (mode.indexOf("chord") === 0) drawChord(kit, mode.replace("chord-", ""));
        else if (mode.indexOf("candlestick") === 0) drawCandlestick(kit, mode.replace("candlestick-", ""));
        else if (mode === "custom-ohlc") drawCandlestick(kit, "ohlc");

        window.__svgChart = { painter: painter, kit: kit, cfg: cfg };
        return window.__svgChart;
    }

    global.renderSVGExample = renderSVGExample;

})(window);
