import { SVG, animation } from "vislite";

var categories = ["1月", "2月", "3月", "4月", "5月", "6月"];
var series = [
    { name: "线上", color: "#3b6cf6", data: [120, 148, 166, 192, 210, 236] },
    { name: "线下", color: "#3fbf8f", data: [92, 88, 96, 102, 110, 118] },
    { name: "分销", color: "#f5a623", data: [64, 72, 68, 84, 92, 104] }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 64,
    right: 44,
    top: 104,
    bottom: 56
};
box.plotWidth = width - box.left - box.right;
box.plotHeight = height - box.top - box.bottom;

var maxValue = 250;
var groupWidth = box.plotWidth / categories.length;
var barWidth = Math.min(18, groupWidth / 4.2);

var painter = new SVG(content);

var yOf = function (value) {
    return box.top + box.plotHeight * (1 - value / maxValue);
};

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("分组柱状图", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("三个渠道的月度营收对比 · 单位：万元", box.left, 60);

// 网格
for (var i = 0; i <= 5; i++) {
    var gridValue = maxValue * i / 5;
    var gy = yOf(gridValue);

    painter.appendBoard("path").config({
        strokeStyle: i === 0 ? "#c8d2df" : "#eef2f7",
        lineWidth: 1
    }).beginPath().moveTo(box.left, gy).lineTo(width - box.right, gy).stroke();

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "right"
    }).appendEl("text").fillText(String(gridValue), box.left - 10, gy + 4);
}

// 图例
series.forEach(function (item, index) {
    var lx = box.left + index * 96;

    painter.config({ fillStyle: item.color })
        .appendBoard("rect").fillRect(lx, 74, 10, 10);

    painter.config({
        fontSize: 11,
        fillStyle: "#5a6a7d",
        textAlign: "left"
    }).appendEl("text").fillText(item.name, lx + 16, 83);
});

// 柱子与分类标签
var rectEls = [];

for (var c = 0; c < categories.length; c++) {
    var groupStart = box.left + groupWidth * c;

    for (var s = 0; s < series.length; s++) {
        var value = series[s].data[c];
        var x = groupStart + groupWidth / 2 + (s - 1) * (barWidth + 4) - barWidth / 2;
        var y = yOf(value);

        var bar = painter.config({
            fillStyle: series[s].color,
            rectRadius: [3, 3, 3, 3]
        }).appendBoard("rect").fillRect(x, y + box.top + box.plotHeight - y, barWidth, 0.01);

        rectEls.push({
            el: bar.getEl(),
            color: series[s].color,
            x: x,
            y: y,
            w: barWidth,
            h: box.top + box.plotHeight - y
        });

        painter.config({
            fontSize: 9,
            fillStyle: "#8c98a8",
            textAlign: "center"
        }).appendEl("text").fillText(String(value), x + barWidth / 2, y - 8);
    }

    painter.config({
        fontSize: 10,
        fillStyle: "#a8b3c2",
        textAlign: "center"
    }).appendEl("text").fillText(categories[c], groupStart + groupWidth / 2, height - 24);
}

animation(function (deep) {
    for (var i = 0; i < rectEls.length; i++) {
        var item = rectEls[i];
        painter.config({
            fillStyle: item.color,
            rectRadius: [3, 3, 3, 3]
        }).useEl(item.el).fillRect(
            item.x,
            item.y + item.h * (1 - deep),
            item.w,
            Math.max(0.01, item.h * deep)
        );
    }
}, 900);

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > width - box.right || y < box.top || y > box.top + box.plotHeight) return null;

    var i = Math.max(0, Math.min(categories.length - 1, Math.floor((x - box.left) / groupWidth)));
    var cx = box.left + groupWidth * (i + 0.5);
    var rows = "", max = series[0].data[i], maxIndex = 0;

    for (var s = 0; s < series.length; s++) {
        rows += "<span><i style=\"background:" + series[s].color + "\"></i>"
            + series[s].name + "：" + series[s].data[i] + " 万元</span>";
        if (series[s].data[i] > max) { max = series[s].data[i]; maxIndex = s; }
    }

    return {
        x: cx,
        y: yOf(max),
        color: series[maxIndex].color,
        guide: { x: cx, top: box.top, height: box.plotHeight },
        html: "<label>" + categories[i] + "</label>" + rows
            + "<span>合计：" + (series[0].data[i] + series[1].data[i] + series[2].data[i]) + " 万元</span>"
    };
});
