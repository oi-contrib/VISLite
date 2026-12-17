/* 桑基图通用布局与绘制：节点/流量由调用方传入，这里只负责分层定位、色带路径与标签 */
(function (global) {

    // data: { nodes: [{ name, layer }], links: [{ s, t, v }] }
    // opts: { vertical, box, title, subtitle, linkColor(i, link), linkOpacity, nodeColor(i, node) }
    function draw(kit, data, opts) {
        opts = opts || {};
        var vertical = !!opts.vertical;
        var box = opts.box || (vertical
            ? { x: 50, y: 76, w: kit.W - 100, h: kit.H - 108 }
            : { x: 28, y: 76, w: kit.W - 56, h: kit.H - 108 });

        kit.title(opts.title || "桑基图", opts.subtitle || "从一次能源到终端消费");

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
        var usable = span - 8 * 6;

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
                offset += n.size;
            });
        });

        var linkPath = function (l, fill) {
            var s = l.source, t = l.target, d;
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
            return kit.path(d, fill, "none", 0, opts.linkOpacity == null ? 0.36 : opts.linkOpacity);
        };

        data.links.forEach(function (l, i) {
            var fill = opts.linkColor ? opts.linkColor(i, l) : global.SVGKit.rgba(global.SVGKit.color(i), 0.4);
            var band = linkPath(l, fill);
            if (band) {
                kit.tip(band, "<label>" + l.s + " → " + l.t + "</label>"
                    + "<span>流量：" + l.v + " 单位</span>"
                    + "<span>占来源流出：" + (l.v / Math.max(1, byName[l.s] ? byName[l.s].out : l.v) * 100).toFixed(0) + "%</span>");
            }
        });

        nodes.forEach(function (n, i) {
            var c = opts.nodeColor ? opts.nodeColor(i, n) : global.SVGKit.color(i);
            var bar;
            if (vertical) bar = kit.rect(n.x - n.size / 2, n.y - 6, n.size, 12, c, "#fff", 1, 3);
            else bar = kit.rect(n.x - 6, n.y - n.size / 2, 12, n.size, n.layer === 0 ? c : "#33445a", "#fff", 1, 3);

            kit.tip(bar, "<label>" + n.name + "</label>"
                + "<span>流入：" + n.in + " · 流出：" + n.out + "</span>"
                + "<span>占比：" + (Math.max(n.in, n.out) / Math.max(1, total) * 100).toFixed(1) + "%</span>");

            var lx = vertical ? n.x : n.x + 12;
            var ly = vertical ? n.y + 22 : n.y;
            var align = vertical ? "middle" : "left";
            if (!vertical && n.layer === maxLayer) { lx = n.x - 12; align = "right"; }
            kit.text(lx, ly, n.name, 10, vertical ? "#657286" : (n.layer === 0 ? "#1f2d3d" : "#657286"), align);
        });
    }

    global.SVGSankey = { draw: draw };

})(window);
