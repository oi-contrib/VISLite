import { SVG } from "vislite";

var months = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
var series = [
    { name: "直营", color: "#3f6cf6", data: [28, 31, 35, 38, 42, 46, 52, 55, 51, 47, 42, 38] },
    { name: "加盟", color: "#3fbf8f", data: [18, 20, 23, 26, 29, 33, 36, 38, 35, 32, 28, 25] },
    { name: "线上", color: "#f5a623", data: [8, 10, 12, 15, 18, 21, 24, 27, 26, 23, 20, 18] }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var box = { left: 64, top: 108, right: 50, bottom: 60 };
var plotW = width - box.left - box.right, plotH = height - box.top - box.bottom;
var step = plotW / months.length, barW = step * 0.56;
var maxV = 120;

var painter = new SVG(content);
var py = function (v) { return box.top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("月度订单结构", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("单位：万单 · 三类渠道堆叠", box.left, 60);

for (var g = 0; g <= maxV; g += 30) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(box.left, py(g)).lineTo(box.left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(g), box.left - 10, py(g) + 4);
}

for (var i = 0; i < months.length; i++) {
    var base = 0, x = box.left + step * i + (step - barW) / 2;
    for (var s = 0; s < series.length; s++) {
        var v = series[s].data[i];
        painter.config({ fillStyle: series[s].color, rectRadius: s === series.length - 1 ? [3, 3, 0, 0] : [] })
            .appendBoard("rect").fillRect(x, py(base + v), barW, Math.max(0.5, (base + v - base) / maxV * plotH));
        base += v;
    }
    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
        .appendEl("text").fillText(months[i] + "月", x + barW / 2, box.top + plotH + 18);
}

var lx = width - 300;
for (var l = 0; l < series.length; l++) {
    painter.config({ fillStyle: series[l].color }).appendBoard("rect").fillRect(lx + l * 90, 56, 9, 9);
    painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "left" })
        .appendEl("text").fillText(series[l].name, lx + 14 + l * 90, 65);
}

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + plotW || y < box.top || y > box.top + plotH) return null;

    var i = Math.max(0, Math.min(months.length - 1, Math.floor((x - box.left) / step)));
    var base = 0, pick = null, mid = 0, sum = 0;

    for (var s = 0; s < series.length; s++) {
        var v = series[s].data[i], topV = base + v;
        var y1 = py(topV), y2 = py(base);
        if (y >= y1 && y <= y2) {
            pick = series[s];
            mid = (y1 + y2) / 2;
        }
        base = topV;
    }

    for (var k = 0; k < series.length; k++) sum += series[k].data[i];

    if (!pick) return null;

    return {
        x: box.left + step * i + step / 2,
        y: mid,
        color: pick.color,
        guide: { x: box.left + step * i + step / 2, top: box.top, height: plotH },
        html: "<label>" + months[i] + " 月 · " + pick.name + "</label>"
            + "<span>订单：" + pick.data[i] + " 万单</span>"
            + "<span>当月合计：" + sum + " 万单</span>"
    };
});
