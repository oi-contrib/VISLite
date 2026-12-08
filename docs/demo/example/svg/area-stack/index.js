import { SVG } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
var series = [
    { name: "到店", color: "rgba(63, 108, 246, 0.78)", data: [32, 36, 41, 45, 52, 58, 64, 61, 55, 49, 44, 40] },
    { name: "外卖", color: "rgba(63, 191, 143, 0.72)", data: [24, 26, 30, 35, 40, 46, 52, 54, 50, 45, 39, 35] },
    { name: "电商", color: "rgba(245, 166, 35, 0.68)", data: [12, 14, 18, 22, 27, 31, 36, 40, 38, 34, 30, 28] }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;
var box = { left: 66, top: 108, right: 70, bottom: 58 };
var plotW = width - box.left - box.right;
var plotH = height - box.top - box.bottom;
var maxV = 160;

var painter = new SVG(content);
var px = function (i) { return box.left + plotW / (months.length - 1) * i; };
var py = function (v) { return box.top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("渠道订单趋势", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年 · 三渠道月度堆叠", box.left, 60);

for (var v = 0; v <= maxV; v += 40) {
    painter.config({ strokeStyle: v === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(box.left, py(v)).lineTo(box.left + plotW, py(v)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(v), box.left - 10, py(v) + 4);
}

for (var m = 0; m < months.length; m++) {
    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
        .appendEl("text").fillText(months[m], px(m), box.top + plotH + 18);
}

var base = months.map(function () { return 0; });
for (var s = 0; s < series.length; s++) {
    var top = [], bottom = [];
    for (var k = 0; k < months.length; k++) {
        top.push(base[k] + series[s].data[k]);
        bottom.push(base[k]);
        base[k] = top[k];
    }

    painter.config({ fillStyle: series[s].color })
        .appendBoard("path")
        .beginPath().moveTo(px(0), py(top[0]));
    for (k = 1; k < months.length; k++) painter.lineTo(px(k), py(top[k]));
    for (k = months.length - 1; k >= 0; k--) painter.lineTo(px(k), py(bottom[k]));
    painter.closePath().fill();
}

// 图例
var legendX = width - 330;
for (var l = 0; l < series.length; l++) {
    painter.config({ fillStyle: series[l].color.replace(/0\.\d+\)/, "1)") })
        .appendBoard("rect").fillRect(legendX + l * 96, 52, 10, 10);
    painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "left" })
        .appendEl("text").fillText(series[l].name, legendX + 16 + l * 96, 61);
}

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + plotW || y < box.top || y > box.top + plotH) return null;

    var i = Math.max(0, Math.min(months.length - 1, Math.round((x - box.left) / (plotW / (months.length - 1)))));
    var base = 0, pick = null, mid = 0;

    for (var s = 0; s < series.length; s++) {
        var bottom = base, top = base + series[s].data[i];
        var y1 = py(top), y2 = py(bottom);

        if (y >= y1 && y <= y2) {
            pick = series[s];
            mid = (y1 + y2) / 2;
        }

        base = top;
    }

    if (!pick) return null;

    return {
        x: px(i),
        y: mid,
        color: pick.color.replace(/0\.\d+\)/, "1)"),
        guide: { x: px(i), top: box.top, height: plotH },
        html: "<label>" + months[i] + " · " + pick.name + "</label>"
            + "<span>订单：" + pick.data[i] + " 万单</span>"
            + "<span>堆叠合计：" + (series[0].data[i] + series[1].data[i] + series[2].data[i]) + " 万单</span>"
    };
});
