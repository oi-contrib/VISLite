import { SVG } from "vislite";

var weeks = 20;
var days = 7;
var dayNames = ["一", "二", "三", "四", "五", "六", "日"];

var content = document.getElementById("content");
var width = content.clientWidth;

var cell = Math.min(34, (width - 130) / weeks - 4);
var gap = 4;
var gridWidth = weeks * (cell + gap) - gap;
var left = (width - gridWidth) / 2 + 12;
var top = 118;

var maxValue = 24;
var colors = ["#edf3fb", "#c9dcf7", "#8fb8ee", "#4f8fe0", "#1f5fc4"];

var painter = new SVG(content);

// 固定随机序列，保证每次打开一致
var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};

var values = [];
for (var w = 0; w < weeks; w++) {
    values[w] = [];
    for (var d = 0; d < days; d++) {
        var base = 4 + Math.sin(w / 4 + d * 0.4) * 3 + random() * 6;
        if (w > 17 && w < 23) base += random() * 9;
        values[w][d] = Math.max(0, Math.round(base));
    }
}

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("日历热力图", 44, 40)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("最近 20 周 · 每日活跃度", 44, 62);

// 左侧星期
for (var r = 0; r < days; r++) {
    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "right"
    }).appendEl("text").fillText(dayNames[r], left - 10, top + r * (cell + gap) + cell / 2 + 3);
}

// 月份标签（每 4 周）
for (var m = 0; m < weeks; m += 5) {
    painter.config({
        fontSize: 10,
        fillStyle: "#8c98a8",
        textAlign: "left"
    }).appendEl("text").fillText("第" + (m + 1) + "周", left + m * (cell + gap), top - 10);
}

// 格子
for (var wi = 0; wi < weeks; wi++) {
    for (var di = 0; di < days; di++) {
        var value = values[wi][di];
        var level = value === 0 ? 0 : Math.min(4, 1 + Math.floor(value / maxValue * 4));

        painter.config({
            fillStyle: colors[level],
            rectRadius: [4, 4, 4, 4]
        }).appendBoard("rect").fillRect(
            left + wi * (cell + gap),
            top + di * (cell + gap),
            cell,
            cell
        );
    }
}

// 图例
var legendY = top + days * (cell + gap) + 26;
var legendX = width - 44 - 5 * 22;

painter.config({
    fontSize: 10,
    fillStyle: "#8c98a8",
    textAlign: "left"
}).appendEl("text").fillText("少", legendX - 22, legendY + 9)
    .appendEl("text").fillText("多", legendX + 5 * 22 + 6, legendY + 9);

for (var l = 0; l < 5; l++) {
    painter.config({ fillStyle: colors[l], rectRadius: [3, 3, 3, 3] })
        .appendBoard("rect").fillRect(legendX + l * 22, legendY, 18, 18);
}

window.createChartHover(content, function (x, y) {
    var wi = Math.floor((x - left) / (cell + gap));
    var di = Math.floor((y - top) / (cell + gap));

    if (wi < 0 || wi >= weeks || di < 0 || di >= days) return null;
    if (x > left + wi * (cell + gap) + cell || y > top + di * (cell + gap) + cell) return null;

    return {
        x: left + wi * (cell + gap) + cell / 2,
        y: top + di * (cell + gap) + cell / 2,
        color: colors[Math.min(4, 1 + Math.floor(values[wi][di] / maxValue * 4))],
        html: "<label>第 " + (wi + 1) + " 周 · 周" + dayNames[di] + "</label>"
            + "<span>活跃度：" + values[wi][di] + "</span>"
            + "<span>等级：" + Math.min(5, 1 + Math.floor(values[wi][di] / maxValue * 5)) + " / 5</span>"
    };
});

