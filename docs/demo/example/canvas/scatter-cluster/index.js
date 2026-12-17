import { Canvas } from "vislite";

var SEED = 20261127;
var seed = SEED;
var random = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

var clusters = [
    { name: "高价值", color: "rgba(63,108,246,0.75)", halo: "rgba(63,108,246,0.12)", cx: 0.32, cy: 0.62, rx: 0.16, ry: 0.2 },
    { name: "潜力", color: "rgba(63,191,143,0.75)", halo: "rgba(63,191,143,0.12)", cx: 0.56, cy: 0.42, rx: 0.13, ry: 0.16 },
    { name: "流失风险", color: "rgba(228,99,92,0.75)", halo: "rgba(228,99,92,0.12)", cx: 0.74, cy: 0.7, rx: 0.11, ry: 0.13 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, wide;
var points = [];

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("客户分群", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("消费频次 × 客单价 · 三类人群", left, 62);

    points = [];

    for (var g = 0; g < clusters.length; g++) {
        var c = clusters[g];
        var gx = left + c.cx * plotW, gy = top + (1 - c.cy) * plotH;

        painter.config({ fillStyle: c.halo })
            .beginPath().arc(gx, gy, Math.max(c.rx * plotW, c.ry * plotH), 0, Math.PI * 2).fill();

        for (var k = 0; k < 42; k++) {
            var a = random() * Math.PI * 2;
            var r = Math.sqrt(random());
            var x = gx + Math.cos(a) * r * c.rx * plotW;
            var y = gy + Math.sin(a) * r * c.ry * plotH;
            painter.config({ fillStyle: c.color }).fillCircle(x, y, 4.2);
            points.push({ x: x, y: y, cluster: c });
        }
    }

    // 宽屏图例在右上角，窄屏挪到左下角排一列，避免压住标题
    var lx = wide ? width - 200 : left;
    var ly = wide ? 64 : height - 100;
    for (var j = 0; j < clusters.length; j++) {
        painter.config({ fillStyle: clusters[j].color }).fillCircle(lx, ly + j * 28, 5);
        painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "left", textBaseline: "middle" })
            .fillText(clusters[j].name, lx + 14, ly + j * 28);
    }
}

// 按当前容器尺寸重新排版：绘图区与三团簇的位置全部重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = 64;
    right = 50;
    top = 112;
    bottom = 66;
    plotW = width - left - right;
    plotH = height - top - bottom;
    wide = width >= 620;

    seed = SEED;
    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 16;

    for (var p = 0; p < points.length; p++) {
        var dist = Math.sqrt(Math.pow(points[p].x - x, 2) + Math.pow(points[p].y - y, 2));
        if (dist < bestDist) { bestDist = dist; best = points[p]; }
    }

    if (!best) return null;

    var fx = (best.x - left) / plotW, fy = 1 - (best.y - top) / plotH;

    return {
        x: best.x,
        y: best.y,
        color: best.cluster.color,
        html: "<label>" + best.cluster.name + "</label>"
            + "<span>消费频次：" + (fx * 10).toFixed(1) + " 次/月</span>"
            + "<span>客单价：" + (fy * 800 + 40).toFixed(0) + " 元</span>"
    };
});
