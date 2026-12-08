import { SVG } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
var series = [
    { name: "南京", color: "#3f6cf6", data: [42, 48, 55, 63, 72, 81, 94, 98, 90, 78, 66, 54] },
    { name: "苏州", color: "#3fbf8f", data: [36, 40, 46, 54, 60, 68, 76, 82, 79, 70, 58, 47] },
    { name: "无锡", color: "#f5a623", data: [28, 33, 37, 43, 49, 55, 62, 66, 63, 56, 46, 38] }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;
var box = { left: 66, top: 116, right: 60, bottom: 58 };
var plotW = width - box.left - box.right;
var plotH = height - box.top - box.bottom;
var maxV = 120;

var painter = new SVG(content);
var px = function (i) { return box.left + plotW / (months.length - 1) * i; };
var py = function (v) { return box.top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("三城月度活跃用户", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("单位：万人 · 2026 年", box.left, 60);

for (var v = 0; v <= maxV; v += 30) {
    painter.config({ strokeStyle: v === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(box.left, py(v)).lineTo(box.left + plotW, py(v)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(v), box.left - 10, py(v) + 4);
}

for (var m = 0; m < months.length; m++) {
    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
        .appendEl("text").fillText(months[m], px(m), box.top + plotH + 18);
}

for (var s = 0; s < series.length; s++) {
    painter.config({ strokeStyle: series[s].color, lineWidth: 2 })
        .appendBoard("path")
        .beginPath().moveTo(px(0), py(series[s].data[0]));
    for (var k = 1; k < months.length; k++) painter.lineTo(px(k), py(series[s].data[k]));
    painter.stroke();

    for (k = 0; k < months.length; k++) {
        painter.config({ fillStyle: series[s].color })
            .appendEl("circle").fillCircle(px(k), py(series[s].data[k]), 3);
    }
}

var legendX = width - 300;
for (var l = 0; l < series.length; l++) {
    painter.config({ fillStyle: series[l].color })
        .appendEl("circle").fillCircle(legendX + l * 92, 56, 4);
    painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "left" })
        .appendEl("text").fillText(series[l].name, legendX + 12 + l * 92, 60);
}

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + plotW || y < box.top || y > box.top + plotH) return null;

    var i = Math.max(0, Math.min(months.length - 1, Math.round((x - box.left) / (plotW / (months.length - 1)))));
    var rows = "";

    for (var s = 0; s < series.length; s++) {
        rows += "<span><i style=\"background:" + series[s].color + "\"></i>"
            + series[s].name + "：" + series[s].data[i] + " 万人</span>";
    }

    return {
        x: px(i),
        y: py(series[0].data[i]),
        guide: { x: px(i), top: box.top, height: plotH },
        html: "<label>" + months[i] + "</label>" + rows
    };
});
