/* 和弦图通用布局与绘制：分组与流量矩阵由调用方传入 */
(function (global) {

    // opts: { title, subtitle, style: "fill" | "line", fillOpacity, centerLabels: [上, 下] }
    function draw(kit, names, matrix, opts) {
        opts = opts || {};
        var K = global.SVGKit;
        var cx = kit.W / 2, cy = 228, r0 = 120, r1 = 156;

        kit.title(opts.title || "和弦图", opts.subtitle || "分组之间的相互流量");

        var total = 0;
        matrix.forEach(function (row) { row.forEach(function (v) { total += v; }); });

        var angles = [], a = -Math.PI / 2, rowSums = [];
        names.forEach(function (n, i) {
            var sum = matrix[i].reduce(function (s, v) { return s + v; }, 0);
            rowSums[i] = sum;
            angles[i] = { a0: a, a1: a + sum / total * K.TAU, color: K.color(i), name: n };
            a = angles[i].a1;
        });

        // 分组弧
        names.forEach(function (n, i) {
            var seg = kit.ring(cx, cy, r0, r1, angles[i].a0, angles[i].a1, angles[i].color, 1);
            kit.tip(seg, "<label>分组 " + n + "</label>"
                + "<span>对外总量：" + rowSums[i] + "</span>"
                + "<span>占比：" + (rowSums[i] / total * 100).toFixed(1) + "%</span>");

            var mid = (angles[i].a0 + angles[i].a1) / 2;
            kit.text(cx + Math.cos(mid) * (r1 + 15), cy + Math.sin(mid) * (r1 + 15), n, 12, angles[i].color, "middle");
        });

        // 关系带：每个分组在弧上依次切出自己的流量份额，两侧对齐后连线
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

                if (opts.style === "line") {
                    var x1 = cx + Math.cos((s0 + s1) / 2) * r0, y1 = cy + Math.sin((s0 + s1) / 2) * r0;
                    var x2 = cx + Math.cos((t0 + t1) / 2) * r0, y2 = cy + Math.sin((t0 + t1) / 2) * r0;
                    var cord = kit.path("M" + x1 + "," + y1 + " Q" + cx + "," + cy + " " + x2 + "," + y2,
                        "none", angles[i].color, 1.5 + v * 0.35, 0.8);
                    kit.tip(cord, "<label>" + names[i] + " ⇄ " + names[j] + "</label><span>关联强度：" + v + "</span>");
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

                    var band = kit.path(d, K.rgba(angles[i].color, opts.fillOpacity == null ? 0.3 : opts.fillOpacity), "none", 0, 1);
                    kit.tip(band, "<label>" + names[i] + " ⇄ " + names[j] + "</label><span>关联强度：" + v + "</span>");
                }
            });
        });

        var labels = opts.centerLabels || ["关系", "强度"];
        kit.circle(cx, cy, 24, "#ffffff");
        kit.text(cx, cy - 5, labels[0], 9, "#8c98a8", "middle");
        kit.text(cx, cy + 8, labels[1], 9, "#8c98a8", "middle");
    }

    global.SVGChord = { draw: draw };

})(window);
