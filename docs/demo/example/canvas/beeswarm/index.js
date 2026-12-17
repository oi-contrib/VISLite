import { Canvas } from "vislite";

var SEED = 20261127;
var seed = SEED;
var random = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

var groups = [
    { name: "A", color: "#3f6cf6", mu: 0.45, spread: 0.1 },
    { name: "B", color: "#3fbf8f", mu: 0.58, spread: 0.13 },
    { name: "C", color: "#f5a623", mu: 0.62, spread: 0.09 },
    { name: "D", color: "#e4635c", mu: 0.72, spread: 0.15 },
    { name: "E", color: "#8b93a7", mu: 0.55, spread: 0.12 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, step;
var points = [];

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("蜂群分布", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("五组样本 · 抖动散点", left, 62);

    points = [];

    for (var i = 0; i < groups.length; i++) {
        var gx = left + step * (i + 0.5);
        for (var k = 0; k < 34; k++) {
            var gaussian = (random() + random() + random() - 1.5) / 1.5;
            var value = Math.max(0.02, Math.min(0.98, groups[i].mu + gaussian * groups[i].spread));
            var x = gx + (random() - 0.5) * step * 0.55;
            var y = top + plotH - value * plotH;

            painter.config({ fillStyle: groups[i].color }).fillCircle(x, y, 4.2);
            points.push({ x: x, y: y, value: value, group: groups[i] });
        }

        painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "center", textBaseline: "top" })
            .fillText(groups[i].name + " 组", gx, top + plotH + 18);
    }
}

// 按当前容器尺寸重新排版：重播同一组随机种子，散点位置随布局重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = 64;
    right = 50;
    top = 112;
    bottom = 66;
    plotW = width - left - right;
    plotH = height - top - bottom;
    step = plotW / groups.length;

    seed = SEED;
    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 18;

    for (var p = 0; p < points.length; p++) {
        var dist = Math.sqrt(Math.pow(points[p].x - x, 2) + Math.pow(points[p].y - y, 2));
        if (dist < bestDist) { bestDist = dist; best = points[p]; }
    }

    if (!best) return null;

    return {
        x: best.x,
        y: best.y,
        color: best.group.color,
        html: "<label>" + best.group.name + " 组样本</label>"
            + "<span>测量值：" + best.value.toFixed(2) + "</span>"
            + "<span>组均值：" + best.group.mu.toFixed(2) + "</span>"
    };
});
