import { SVG, animation } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
var values = [120, 132, 150, 168, 186, 198, 214, 206, 188, 170, 186, 218];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 62,
    right: 40,
    top: 96,
    bottom: 56
};
box.plotWidth = width - box.left - box.right;
box.plotHeight = height - box.top - box.bottom;

var maxValue = 240;

var painter = new SVG(content);
var svgEl = content.querySelector("svg");
var tooltip = window.createChartTooltip();

var xOf = function (index) {
    return box.left + box.plotWidth * index / (months.length - 1);
};
var yOf = function (value) {
    return box.top + box.plotHeight * (1 - value / maxValue);
};

// 渐变定义
var areaGradient = painter.createLinearGradient(0, 0, 0, 100)
    .setColor(0, "rgba(59,108,246,0.42)")
    .setColor(0.55, "rgba(111,149,255,0.18)")
    .setColor(1, "rgba(174,198,255,0.02)");

// 标题
painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("月访问量", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年 · 单位：万次", box.left, 60);

// 横向网格与刻度
for (var i = 0; i <= 4; i++) {
    var gridValue = maxValue * i / 4;
    var gridY = yOf(gridValue);

    painter.appendBoard("path").config({
        strokeStyle: i === 0 ? "#c8d2df" : "#eef2f7",
        lineWidth: 1
    }).beginPath()
        .moveTo(box.left, gridY)
        .lineTo(width - box.right, gridY)
        .stroke();

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "right"
    }).appendEl("text").fillText(String(Math.round(gridValue)), box.left - 10, gridY + 4);
}

// 月份刻度
for (var m = 0; m < months.length; m++) {
    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "center"
    }).appendEl("text").fillText(months[m], xOf(m), height - 24);
}

// 面积与折线
var linePoints = values.map(function (value, index) {
    return [xOf(index), yOf(value)];
});

painter.appendBoard("path").config({
    fillStyle: areaGradient.value()
}).beginPath()
    .moveTo(linePoints[0][0], box.top + box.plotHeight);

for (var a = 0; a < linePoints.length; a++) {
    painter.lineTo(linePoints[a][0], linePoints[a][1]);
}
painter.lineTo(linePoints[linePoints.length - 1][0], box.top + box.plotHeight)
    .closePath()
    .fill();

var areaEl = painter.getEl();

painter.appendBoard("path").config({
    strokeStyle: "#2f5fe0",
    lineWidth: 2,
    lineJoin: "round"
}).beginPath()
    .moveTo(linePoints[0][0], linePoints[0][1]);

for (var l = 1; l < linePoints.length; l++) {
    painter.lineTo(linePoints[l][0], linePoints[l][1]);
}
painter.stroke();

var lineEl = painter.getEl();

// 入口动画：面积渐显 + 折线描边
var totalLength = lineEl.getTotalLength();
lineEl.setAttribute("stroke-dasharray", totalLength);
lineEl.setAttribute("stroke-dashoffset", totalLength);
areaEl.setAttribute("opacity", "0");

animation(function (deep) {
    areaEl.setAttribute("opacity", deep * 0.95);
    lineEl.setAttribute("stroke-dashoffset", totalLength * (1 - deep));
}, 900, function () {
    areaEl.setAttribute("opacity", "0.95");
    lineEl.removeAttribute("stroke-dasharray");
    lineEl.removeAttribute("stroke-dashoffset");
});

// 悬浮：竖线 + 圆点
var hoverLine = painter.config({
    strokeStyle: "#b9c8e6",
    lineWidth: 1
}).appendBoard("path");

hoverLine.beginPath().moveTo(box.left, box.top).lineTo(box.left, box.top).stroke();
var hoverLineEl = hoverLine.getEl();
hoverLineEl.setAttribute("opacity", "0");

var hoverDot = painter.config({
    fillStyle: "#ffffff",
    strokeStyle: "#2f5fe0",
    lineWidth: 2
}).appendBoard("circle");

hoverDot.fullCircle(0, 0, 5);
var hoverDotEl = hoverDot.getEl();
hoverDotEl.setAttribute("opacity", "0");

// 透明热区
var hitPainter = painter.config({ fillStyle: "transparent" }).appendBoard("rect");
hitPainter.fillRect(box.left, box.top, box.plotWidth, box.plotHeight);
var hitEl = hitPainter.getEl();

var hideHover = function () {
    hoverLineEl.setAttribute("opacity", "0");
    hoverDotEl.setAttribute("opacity", "0");
    tooltip.hide();
};

hitEl.addEventListener("mousemove", function (event) {

    var rect = svgEl.getBoundingClientRect();
    var x = event.clientX - rect.left;
    var ratio = (x - box.left) / box.plotWidth;
    var index = Math.max(0, Math.min(values.length - 1, Math.round(ratio * (values.length - 1))));

    var px = linePoints[index][0];
    var py = linePoints[index][1];

    hoverLine.beginPath()
        .moveTo(px, box.top)
        .lineTo(px, box.top + box.plotHeight)
        .stroke();
    hoverLineEl.setAttribute("opacity", "1");

    hoverDot.fullCircle(px, py, 5);
    hoverDotEl.setAttribute("opacity", "1");

    tooltip.show(
        "<label>" + months[index] + "</label>"
        + "<span>" + values[index] + " 万次</span>",
        event.clientX, event.clientY
    );
});

hitEl.addEventListener("mouseleave", hideHover);
