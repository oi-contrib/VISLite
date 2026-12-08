import { SVG } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月"];
var values = [180, 260, 240, 340, 320, 410, 390, 470];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 64,
    right: 40,
    top: 100,
    bottom: 56,
    plotWidth: content.clientWidth - 104,
    plotHeight: content.clientHeight - 156
};

var maxValue = 500;
var plotBottom = box.top + box.plotHeight;

var painter = new SVG(content);

var xOf = function (index) {
    return box.left + box.plotWidth * (index + 0.5) / months.length;
};
var yOf = function (value) {
    return box.top + box.plotHeight * (1 - value / maxValue);
};

// 面积渐变
var stepGradient = painter.createLinearGradient(0, 0, 0, 100)
    .setColor(0, "rgba(245,166,35,0.34)")
    .setColor(1, "rgba(245,166,35,0.02)");

// 标题
painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("阶梯折线图", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("数据按区间整体跳变 · 单位：万元", box.left, 60);

// 网格与刻度
for (var i = 0; i <= 5; i++) {
    var gridValue = maxValue * i / 5;
    var gridY = yOf(gridValue);

    painter.appendBoard("path").config({
        strokeStyle: i === 0 ? "#c8d2df" : "#eef2f7",
        lineWidth: 1
    }).beginPath().moveTo(box.left, gridY).lineTo(width - box.right, gridY).stroke();

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "right"
    }).appendEl("text").fillText(String(gridValue), box.left - 10, gridY + 4);
}

for (var m = 0; m < months.length; m++) {
    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "center"
    }).appendEl("text").fillText(months[m], xOf(m), height - 24);
}

// 阶梯坐标：每段中点处垂直跳变
var stepPoints = [];
for (var s = 0; s < values.length; s++) {
    var x = xOf(s), y = yOf(values[s]);

    if (s === 0) {
        stepPoints.push([x, y]);
    } else {
        var prev = stepPoints[stepPoints.length - 1];
        stepPoints.push([(prev[0] + x) / 2, prev[1]]);
        stepPoints.push([(prev[0] + x) / 2, y]);
        stepPoints.push([x, y]);
    }
}

painter.appendBoard("path").config({
    fillStyle: stepGradient.value()
}).beginPath()
    .moveTo(box.left, plotBottom);

for (var a = 0; a < stepPoints.length; a++) {
    painter.lineTo(stepPoints[a][0], stepPoints[a][1]);
}
painter.lineTo(stepPoints[stepPoints.length - 1][0], plotBottom)
    .closePath()
    .fill();

painter.appendBoard("path").config({
    strokeStyle: "#e08a12",
    lineWidth: 2.4,
    lineJoin: "round"
}).beginPath()
    .moveTo(stepPoints[0][0], stepPoints[0][1]);

for (var l = 1; l < stepPoints.length; l++) {
    painter.lineTo(stepPoints[l][0], stepPoints[l][1]);
}
painter.stroke();

// 节点
values.forEach(function (value, index) {
    painter.config({
        fillStyle: "#ffffff",
        strokeStyle: "#e08a12",
        lineWidth: 2
    }).appendBoard("circle").fullCircle(xOf(index), yOf(value), 3.5);

    painter.config({
        fontSize: 10,
        fillStyle: "#9a6a20",
        textAlign: "center"
    }).appendEl("text").fillText(String(value), xOf(index), yOf(value) - 12);
});

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > width - box.right || y < box.top || y > plotBottom) return null;

    var i = Math.max(0, Math.min(values.length - 1, Math.floor((x - box.left) / (box.plotWidth / months.length))));

    return {
        x: xOf(i),
        y: yOf(values[i]),
        color: "#e08a12",
        guide: { x: xOf(i), top: box.top, height: box.plotHeight },
        html: "<label>" + months[i] + "</label>"
            + "<span>营收：" + values[i] + " 万元</span>"
            + "<span>环比：" + (i === 0 ? "—" : ((values[i] - values[i - 1]) >= 0 ? "+" : "") + (values[i] - values[i - 1]) + " 万元") + "</span>"
    };
});
