import { SVG } from "vislite";

var data = [
    { name: "基线", mean: 42, err: 6 },
    { name: "方案 A", mean: 58, err: 8 },
    { name: "方案 B", mean: 66, err: 5 },
    { name: "方案 C", mean: 72, err: 9 },
    { name: "方案 D", mean: 78, err: 7 },
    { name: "方案 E", mean: 85, err: 4 }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 70, right = 60, top = 116, bottom = 66;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotW / data.length, maxV = 100;

var painter = new SVG(content);
var px = function (i) { return left + step * (i + 0.5); };
var py = function (v) { return top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("实验结果与误差", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("均值 ± 标准差 · 95% 置信", left, 60);

for (var g = 0; g <= maxV; g += 20) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(left, py(g)).lineTo(left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(g), left - 10, py(g) + 4);
}

for (var i = 0; i < data.length; i++) {
    var x = px(i), y1 = py(data[i].mean + data[i].err), y2 = py(data[i].mean - data[i].err);

    painter.config({ strokeStyle: "#3f6cf6", lineWidth: 2 })
        .appendBoard("path").beginPath().moveTo(x, y1).lineTo(x, y2).stroke();

    painter.config({ strokeStyle: "#3f6cf6", lineWidth: 1.5 })
        .appendBoard("path").beginPath().moveTo(x - 8, y1).lineTo(x + 8, y1)
        .moveTo(x - 8, y2).lineTo(x + 8, y2).stroke();

    painter.config({ fillStyle: "#3f6cf6" }).appendEl("circle").fillCircle(x, py(data[i].mean), 5);

    painter.config({ fontSize: 10, fillStyle: "#1f2d3d", textAlign: "center" })
        .appendEl("text").fillText(String(data[i].mean), x, y1 - 8);
    painter.config({ fontSize: 11, fillStyle: "#6b7a8d" })
        .appendEl("text").fillText(data[i].name, x, top + plotH + 20);
}

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(data.length - 1, Math.floor((x - left) / step)));
    var d = data[i];

    return {
        x: px(i),
        y: py(d.mean),
        guide: { x: px(i), top: top, height: plotH },
        html: "<label>" + d.name + "</label>"
            + "<span>均值：" + d.mean + "</span>"
            + "<span>区间：" + (d.mean - d.err) + " – " + (d.mean + d.err) + "</span>"
    };
});
