import { SVG } from "vislite";

var months = 24;
var series = [
    { color: "#3f6cf6", data: [12, 16, 20, 24, 30, 36, 44, 50, 58, 64, 72, 78, 82, 76, 70, 64, 58, 54, 48, 42, 38, 34, 30, 26] },
    { color: "#3fbf8f", data: [8, 10, 13, 16, 20, 24, 28, 33, 38, 42, 46, 50, 52, 48, 44, 40, 36, 32, 29, 26, 23, 20, 18, 16] },
    { color: "#f5a623", data: [5, 6, 8, 10, 13, 16, 19, 22, 25, 28, 31, 34, 36, 33, 30, 27, 24, 22, 20, 18, 16, 14, 12, 11] },
    { color: "#e4635c", data: [3, 4, 5, 6, 7, 9, 10, 12, 14, 16, 18, 20, 21, 19, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8] }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 50, right = 50, top = 110, bottom = 60;
var plotW = width - left - right, cxY = (height + top - bottom) / 2;
var step = plotW / (months - 1);

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("主题河流", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("四类话题 24 个月热度迁移", left, 60);

var base = new Array(months).fill(0);
for (var s = 0; s < series.length; s++) {
    var up = [], down = [];
    for (var i = 0; i < months; i++) {
        up.push(base[i] + series[s].data[i]);
        down.push(base[i] - series[s].data[i]);
        base[i] += series[s].data[i] * 2;
    }

    painter.config({ fillStyle: series[s].color })
        .appendBoard("path").beginPath().moveTo(left, cxY - up[0]);
    for (i = 1; i < months; i++) painter.lineTo(left + step * i, cxY - up[i]);
    for (i = months - 1; i >= 0; i--) painter.lineTo(left + step * i, cxY - down[i]);
    painter.closePath().fill();
}

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW) return null;

    var i = Math.max(0, Math.min(months - 1, Math.round((x - left) / step)));
    var base = 0, rows = "", total = 0, pickY = null;

    for (var s = 0; s < series.length; s++) {
        var v = series[s].data[i];
        var up = base + v, down = base - v;
        total += v;

        rows += "<span><i style=\"background:" + series[s].color + "\"></i>"
            + "第 " + (s + 1) + " 类：" + v + "</span>";

        if (y <= cxY - down && y >= cxY - up) pickY = (cxY - up + cxY - down) / 2;
        base += v * 2;
    }

    if (!rows) return null;

    return {
        x: left + step * i,
        y: pickY || cxY,
        guide: { x: left + step * i, top: top, height: height - top - bottom },
        html: "<label>第 " + (i + 1) + " 个月</label>" + rows
            + "<span>合计热度：" + total + "</span>"
    };
});
