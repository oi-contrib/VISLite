import { SVG } from "vislite";

var seed = 20261127;
var random = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
var points = [];
for (var i = 0; i < 46; i++) {
    var x = 0.1 + random() * 0.85;
    var y = 0.2 + x * 0.55 + (random() + random() - 1) * 0.16;
    points.push({ x: x, y: Math.max(0.08, Math.min(0.95, y)) });
}

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 72, right = 60, top = 112, bottom = 66;
var plotW = width - left - right, plotH = height - top - bottom;

var painter = new SVG(content);
var px = function (x) { return left + x * plotW; };
var py = function (y) { return top + plotH - y * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("用户活跃度散点", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("使用时长与复访率", left, 60);

for (var g = 0; g <= 5; g++) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(px(g / 5), top).lineTo(px(g / 5), top + plotH).stroke()
        .beginPath().moveTo(left, py(g / 5)).lineTo(left + plotW, py(g / 5)).stroke();
}

for (var p = 0; p < points.length; p++) {
    painter.config({ fillStyle: "rgba(63, 108, 246, 0.7)" })
        .appendEl("circle").fillCircle(px(points[p].x), py(points[p].y), 5);
}

painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
    .appendEl("text").fillText("使用时长 →", left + plotW / 2, top + plotH + 30);

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 16;

    for (var p = 0; p < points.length; p++) {
        var dist = Math.sqrt(Math.pow(px(points[p].x) - x, 2) + Math.pow(py(points[p].y) - y, 2));
        if (dist < bestDist) { bestDist = dist; best = points[p]; }
    }

    if (!best) return null;

    return {
        x: px(best.x),
        y: py(best.y),
        html: "<label>活跃用户样本</label>"
            + "<span>使用时长：" + Math.round(best.x * 100) + " 分钟</span>"
            + "<span>复访率：" + (best.y * 100).toFixed(1) + "%</span>"
    };
});
