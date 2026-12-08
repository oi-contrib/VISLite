import { SVG, animation } from "vislite";

var groups = [
    { name: "A 组", min: 12, q1: 18, median: 22, q3: 28, max: 36 },
    { name: "B 组", min: 20, q1: 26, median: 32, q3: 40, max: 48 },
    { name: "C 组", min: 8, q1: 15, median: 20, q3: 25, max: 30 },
    { name: "D 组", min: 30, q1: 36, median: 44, q3: 52, max: 60 },
    { name: "E 组", min: 16, q1: 22, median: 28, q3: 34, max: 42 }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 66,
    right: 44,
    top: 104,
    bottom: 58
};
box.plotWidth = width - box.left - box.right;
box.plotHeight = height - box.top - box.bottom;

var maxValue = 70;
var step = box.plotWidth / groups.length;
var boxWidth = Math.min(46, step * 0.36);

var painter = new SVG(content);

var yOf = function (value) {
    return box.top + box.plotHeight * (1 - value / maxValue);
};

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("箱线图", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("五组样本分布 · 最小值 / 四分位 / 中位数 / 最大值", box.left, 60);

for (var i = 0; i <= 7; i++) {
    var gridValue = maxValue * i / 7;
    var gy = yOf(gridValue);

    painter.appendBoard("path").config({
        strokeStyle: i === 0 ? "#c8d2df" : "#eef2f7",
        lineWidth: 1
    }).beginPath().moveTo(box.left, gy).lineTo(width - box.right, gy).stroke();

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "right"
    }).appendEl("text").fillText(String(Math.round(gridValue)), box.left - 10, gy + 4);
}

var els = [];

groups.forEach(function (group, index) {
    var cx = box.left + step * (index + 0.5);

    // 须线
    var whisker = painter.config({
        strokeStyle: "#b8c4d4",
        lineWidth: 1.4
    }).appendBoard("path");

    whisker.beginPath()
        .moveTo(cx, yOf(group.min))
        .lineTo(cx, yOf(group.max))
        .stroke();
    whisker.getEl().setAttribute("opacity", "0");
    els.push(whisker.getEl());

    // 箱体
    var boxPainter = painter.config({
        fillStyle: "rgba(59,108,246,0.16)",
        strokeStyle: "#3b6cf6",
        lineWidth: 1.6,
        rectRadius: [3, 3, 3, 3]
    }).appendBoard("rect");

    boxPainter.fullRect(
        cx - boxWidth / 2,
        yOf(group.q3),
        boxWidth,
        Math.max(2, yOf(group.q1) - yOf(group.q3))
    );
    boxPainter.getEl().setAttribute("opacity", "0");
    els.push(boxPainter.getEl());

    // 中位数
    var median = painter.config({
        strokeStyle: "#1f4fd8",
        lineWidth: 3
    }).appendBoard("path");

    median.beginPath()
        .moveTo(cx - boxWidth / 2, yOf(group.median))
        .lineTo(cx + boxWidth / 2, yOf(group.median))
        .stroke();
    median.getEl().setAttribute("opacity", "0");
    els.push(median.getEl());

    // 端帽
    [group.min, group.max].forEach(function (value) {
        var cap = painter.config({
            strokeStyle: "#b8c4d4",
            lineWidth: 1.4
        }).appendBoard("path");

        cap.beginPath()
            .moveTo(cx - 8, yOf(value))
            .lineTo(cx + 8, yOf(value))
            .stroke();
        cap.getEl().setAttribute("opacity", "0");
        els.push(cap.getEl());
    });

    painter.config({
        fontSize: 10,
        fillStyle: "#8c98a8",
        textAlign: "center"
    }).appendEl("text").fillText(String(group.median), cx + boxWidth / 2 + 14, yOf(group.median) + 3);

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "center"
    }).appendEl("text").fillText(group.name, cx, height - 26);
});

animation(function (deep) {
    for (var k = 0; k < els.length; k++) {
        els[k].setAttribute("opacity", deep);
    }
}, 800);

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > width - box.right || y < box.top || y > box.top + box.plotHeight) return null;

    var i = Math.max(0, Math.min(groups.length - 1, Math.floor((x - box.left) / step)));
    var g = groups[i];

    return {
        x: box.left + step * (i + 0.5),
        y: yOf(g.median),
        guide: { x: box.left + step * (i + 0.5), top: box.top, height: box.plotHeight },
        html: "<label>" + g.name + "</label>"
            + "<span>最小值 " + g.min + " / Q1 " + g.q1 + "</span>"
            + "<span>中位数 " + g.median + " / Q3 " + g.q3 + "</span>"
            + "<span>最大值 " + g.max + "</span>"
    };
});
