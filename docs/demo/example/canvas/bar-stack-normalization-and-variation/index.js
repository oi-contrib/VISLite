import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 四个品类按季度占比，每根柱子归一化到 100%
var labels = ["数码", "家电", "服饰", "美妆", "食品", "母婴"];
var series = [
    [32, 24, 20, 14, 10, 6],
    [26, 20, 26, 18, 10, 4],
    [18, 28, 16, 22, 16, 2],
    [12, 14, 18, 20, 36, 8]
];
var colors = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c"];

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 74, right: 40, top: 100, bottom: h - 52 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var i, j, total, maxTotal = 0;
    for (i = 0; i < labels.length; i++) {
        total = 0;
        for (j = 0; j < series.length; j++) total += series[j][i];
        maxTotal = Math.max(maxTotal, total);
    }

    var catW = box.width / labels.length;
    var topRadius = [5, 5, 0, 0];

    for (i = 0; i < labels.length; i++) {
        total = 0;
        for (j = 0; j < series.length; j++) total += series[j][i] || 0;

        // 最高的那根也留 24% 余量，柱顶数字才有位置
        var stackH = total ? box.height * 0.76 * (total / maxTotal) : 0;
        var yy = box.bottom;
        var x = box.left + catW * i + catW * 0.14;
        var bw = catW * 0.72;

        for (j = 0; j < series.length; j++) {
            var bh = total ? stackH * (series[j][i] || 0) / total : 0;
            var isTop = j === series.length - 1;
            K.barGrad(p, x, yy - bh, bw, bh, colors[j], isTop ? topRadius : 0);
            yy -= bh;
        }

        K.text(p, labels[i], box.left + catW * i + catW * 0.5, box.bottom + 16, 10, "#8b98aa", 400, "center");
        K.text(p, "100%", box.left + catW * i + catW * 0.5, yy - 12, 9, "#52627a", 700, "center");
    }

    K.text(p, "归一化堆叠", 74, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "归一化堆叠柱",
    subtitle: "VISLite Canvas · bar",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});