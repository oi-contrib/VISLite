/* 层级树通用布局与绘制：数据由调用方传入，这里只负责定位、连线和节点绘制 */
(function (global) {

    // 统计叶子数与深度，并给每个节点算出排序值 ord
    function measure(root) {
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

    function assignParents(root) {
        root.parent = null;
        var walk = function (node) {
            (node.children || []).forEach(function (c) { c.parent = node; walk(c); });
        };
        walk(root);
    }

    // orient：LR / RL / TB / BT / radial
    function layout(root, box, orient) {
        var info = measure(root);
        var n = Math.max(1, info.leaves - 1);
        var each = function (node, fn) { fn(node); if (node.children) node.children.forEach(function (c) { each(c, fn); }); };

        each(info.root, function (node) {
            if (orient === "radial") {
                var a = -Math.PI / 2 + node.ord / Math.max(1, info.leaves) * Math.PI * 2;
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

    function draw(kit, root, box, orient, opts) {
        opts = opts || {};
        assignParents(root);
        var info = layout(root, box, orient);

        // 一级分支各用一个主色，子孙沿用，读者能顺着颜色认出归属
        var topColors = {};
        var topIndex = 0;
        if (root.children) {
            root.children.forEach(function (c) { topColors[c.name] = window.SVGKit.color(topIndex++); });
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

        // 同层标签挨得太近就跳过，避免叶子密集时文字叠成一团（悬浮提示里仍有完整信息）
        var lastLabelY = -1e9;
        each(info.root, function (node) {
            var top = topAncestor(node).name;
            var fill = topColors[top] || "#3b6cf6";
            if (opts.mono) fill = "#3b6cf6";

            var dot;
            if (node.leaf) {
                dot = kit.circle(node.x, node.y, opts.radius || 3, fill, "none", 0, 0.9);
            } else {
                dot = kit.circle(node.x, node.y, Math.max(2.5, (opts.radius || 3) * 1.25), fill, "#ffffff", 0.8, 0.92);
            }

            kit.tip(dot, "<label>" + node.name + "</label>"
                + "<span>" + (node.leaf ? "叶子节点" : "分支 · " + node.children.length + " 个子节点") + "</span>"
                + "<span>所属：" + top + "</span>");

            if (opts.labels && node.depth === 1 && Math.abs(node.y - lastLabelY) >= 15) {
                lastLabelY = node.y;
                kit.text(node.x + 8, node.y - 6, node.name, 10, "#52627a");
            }
        });

        return { info: info, topColors: topColors };
    }

    global.SVGTree = { measure: measure, assignParents: assignParents, layout: layout, draw: draw };

})(window);
