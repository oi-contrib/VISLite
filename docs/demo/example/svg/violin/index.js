import { SVG } from "vislite";

var groups = [
    { name: "A 组", color: "#3f6cf6", mu: 0.62 },
    { name: "B 组", color: "#3fbf8f", mu: 0.72 },
    { name: "C 组", color: "#f5a623", mu: 0.55 },
    { name: "D 组", color: "#e4635c", mu: 0.8 },
    { name: "E 组", color: "#8b93a7", mu: 0.66 }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 70, right = 60, top = 120, bottom = 70;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotW / groups.length, maxW = step * 0.34;

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("分布小提琴图", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("五组样本密度 · 中位线标记", left, 60);

for (var g = 0; g <= plotH; g += plotH / 4) {
    painter.config({ strokeStyle: g === plotH ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(left, top + g).lineTo(left + plotW, top + g).stroke();
}

for (var i = 0; i < groups.length; i++) {
    var cx = left + step * (i + 0.5);
    var baseY = top + plotH;
    var up = [], down = [];

    for (var k = 0; k <= 12; k++) {
        var t = k / 12;
        var y = baseY - t * plotH * 0.82;
        var d = Math.exp(-Math.pow((t - groups[i].mu) / 0.22, 2) - Math.pow((t - 0.35) / 0.7, 2) * 0.3);
        var w = maxW * (0.15 + 0.85 * d);
        up.push([cx - w, y]);
        down.push([cx + w, y]);
    }

    painter.config({ fillStyle: groups[i].color })
        .appendBoard("path").beginPath().moveTo(cx, baseY);
    for (k = 1; k <= 12; k++) painter.lineTo(up[k][0], up[k][1]);
    for (k = 12; k >= 0; k--) painter.lineTo(down[k][0], down[k][1]);
    painter.closePath().fill();

    painter.config({ strokeStyle: "#1f2d3d", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(cx - maxW * 0.5, baseY - groups[i].mu * plotH * 0.82).lineTo(cx + maxW * 0.5, baseY - groups[i].mu * plotH * 0.82).stroke();

    painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "center" })
        .appendEl("text").fillText(groups[i].name, cx, baseY + 20);
}

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(groups.length - 1, Math.floor((x - left) / step)));
    var cx = left + step * (i + 0.5);

    if (Math.abs(x - cx) > maxW) return null;

    var t = 1 - (y - top) / plotH;
    var d = Math.exp(-Math.pow((t - groups[i].mu) / 0.22, 2));

    return {
        x: cx,
        y: y,
        color: groups[i].color,
        html: "<label>" + groups[i].name + "</label>"
            + "<span>估计中位数：" + (groups[i].mu * 100).toFixed(0) + "</span>"
            + "<span>当前位置密度：" + (d * 100).toFixed(0) + "%</span>"
    };
});
