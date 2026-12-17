/* SVG 通用工具：节点工厂、标题、几何片段、悬浮提示与挂载脚手架。
   这里只放与具体示例无关的方法，各示例的图形与数据写在自己的 index.js。 */
(function (global) {

    var PALETTE = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6", "#2fa9c9", "#e58bbd", "#8fbf4a", "#c48a5a", "#9aa6b8"];
    var TAU = Math.PI * 2;
    var NS = "http://www.w3.org/2000/svg";

    function lerp(a, b, t) { return a + (b - a) * t; }
    function color(i) { return PALETTE[i % PALETTE.length]; }
    function rgba(hex, a) {
        var n = parseInt(hex.slice(1), 16);
        return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
    }

    // 在宿主元素里建一个 <g> 作为绘图层，并提供最常用的建节点方法
    function createKit(painter, W, H, host) {
        var kit = { painter: painter, W: W, H: H };
        kit.root = (host && host.querySelector("svg")) || (painter.getContext && painter.getContext()) || null;
        kit.layer = document.createElementNS(NS, "g");
        if (kit.root) kit.root.appendChild(kit.layer);

        kit.node = function (tag, obj) {
            var el = document.createElementNS(NS, tag);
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

        // 给任意 SVG 元素挂上悬浮提示：SVG 元素本身就能响应鼠标，不必像 canvas 那样做区域查询。
        // 这里用事件委托把上千个节点的提示统一挂在一个 mousemove 上，避免为每个节点单独绑定。
        var tipInstance = null, tipDelegated = false;
        kit.tip = function (el, html) {
            if (!el) return el;
            if (typeof html === "function") el.__tipFn = html;
            else el.setAttribute("data-tip", html);
            el.style.cursor = "pointer";
            if (!tipDelegated && kit.layer) {
                tipDelegated = true;
                kit.layer.addEventListener("mousemove", function (event) {
                    var node = event.target;
                    var content = null;
                    while (node && node !== kit.layer) {
                        if (node.__tipFn) { content = node.__tipFn(); break; }
                        if (node.getAttribute && node.getAttribute("data-tip")) { content = node.getAttribute("data-tip"); break; }
                        node = node.parentNode;
                    }
                    if (!content || !window.createChartTooltip) {
                        if (tipInstance) tipInstance.hide();
                        return;
                    }
                    if (!tipInstance) tipInstance = window.createChartTooltip();
                    tipInstance.show(content, event.clientX, event.clientY);
                });
                kit.layer.addEventListener("mouseleave", function () {
                    if (tipInstance) tipInstance.hide();
                });
            }
            return el;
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

    // 挂载：所有图形按 860×470 的设计稿绘制，再整体缩放到实际画布，避免宽屏下图形缩在左上角
    function renderSVGExample(el, SVGClass, cfg) {
        var viewW = el.clientWidth || 720, viewH = el.clientHeight || 405;
        var W = 860, H = 470;
        var scale = Math.min(viewW / W, viewH / H, 1.55);
        var painter = new SVGClass(el);
        var kit = createKit(painter, W, H, el);

        if (kit.layer) {
            var ox = (viewW - W * scale) / 2, oy = (viewH - H * scale) / 2;
            kit.layer.setAttribute("transform", "translate(" + ox + "," + oy + ") scale(" + scale + ")");
        }

        if (cfg && cfg.render) cfg.render(kit);

        return { painter: painter, kit: kit, cfg: cfg };
    }

    global.SVGKit = {
        PALETTE: PALETTE, TAU: TAU,
        lerp: lerp, color: color, rgba: rgba,
        create: createKit
    };
    global.renderSVGExample = renderSVGExample;

})(window);
