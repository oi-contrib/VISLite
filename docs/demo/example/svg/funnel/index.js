import { SVG, animation } from "vislite";

var stages = [
    { name: "访问", value: 12800, color: "#3b6cf6" },
    { name: "注册", value: 8600, color: "#4f8df7" },
    { name: "激活", value: 5400, color: "#5fa8f0" },
    { name: "下单", value: 2380, color: "#7dc0e8" },
    { name: "复购", value: 860, color: "#a6d7df" }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    top: 112,
    left: 82,
    right: 120,
    bottom: 64
};
box.plotWidth = width - box.left - box.right;
box.plotHeight = height - box.top - box.bottom;

var maxWidth = Math.min(box.plotWidth, 520);
var cx = box.left + box.plotWidth / 2;
var gap = 8;

var painter = new SVG(content);
var stageEls = [];

// 标题
painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("漏斗图", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("从访问到复购的转化衰减 · 单位：人", box.left, 60);

var topValue = stages[0].value;
var stageHeight = (box.plotHeight - gap * (stages.length - 1)) / stages.length;

var widthAt = function (index) {
    return maxWidth * stages[index].value / topValue;
};

var topOf = function (index) {
    return box.top + index * (stageHeight + gap);
};

// 每一层用独立 path，后续动画只改 d
for (var i = 0; i < stages.length; i++) {
    stageEls.push(painter.appendBoard("path").getEl());

    // 左侧数值
    painter.config({
        fontSize: 11,
        fillStyle: "#9aa6b5",
        textAlign: "right"
    }).appendEl("text").fillText(String(stages[i].value), box.left - 14, topOf(i) + stageHeight / 2);

    // 层内名称与占比；太窄的层把文字挪到右侧，避免白字压浅色底看不清
    var narrow = widthAt(i) < 120;
    var labelX = narrow ? cx + widthAt(i) / 2 + 12 : cx;
    var labelAlign = narrow ? "left" : "center";
    var labelColor = narrow ? "#31505f" : "#ffffff";
    var subColor = narrow ? "rgba(49,80,95,0.72)" : "rgba(255,255,255,0.82)";

    painter.config({
        fontSize: 13,
        fillStyle: labelColor,
        textAlign: labelAlign
    }).appendEl("text").fillText(stages[i].name, labelX, topOf(i) + stageHeight / 2 - 8);

    painter.config({
        fontSize: 10,
        fillStyle: subColor,
        textAlign: labelAlign
    }).appendEl("text").fillText((stages[i].value / topValue * 100).toFixed(1) + "%", labelX, topOf(i) + stageHeight / 2 + 10);

    // 右侧转化率
    if (i > 0) {
        var rate = stages[i].value / stages[i - 1].value * 100;

        painter.config({
            fontSize: 11,
            fillStyle: "#8c98a8",
            textAlign: "left"
        }).appendEl("text").fillText("↓ " + rate.toFixed(1) + "%", box.left + box.plotWidth + 18, topOf(i) - gap / 2 + 2);
    }
}

var drawStage = function (index, rate) {
    var w = widthAt(index) * rate;
    var nextW = index < stages.length - 1 ? widthAt(index + 1) * rate : w * 0.86;
    var y0 = topOf(index), y1 = y0 + stageHeight;

    // 梯形：上宽下窄，最后一层收一个小底
    painter.useEl(stageEls[index]).config({
        fillStyle: stages[index].color
    }).beginPath()
        .moveTo(cx - w / 2, y0)
        .lineTo(cx + w / 2, y0)
        .lineTo(cx + nextW / 2, y1)
        .lineTo(cx - nextW / 2, y1)
        .closePath()
        .fill();

    stageEls[index].setAttribute("opacity", "0.95");
};

animation(function (deep) {
    for (var k = 0; k < stages.length; k++) {
        drawStage(k, deep);
    }
}, 1000, function () {
    for (var k = 0; k < stages.length; k++) {
        drawStage(k, 1);
    }
});

window.createChartHover(content, function (x, y) {
    var i = Math.floor((y - box.top) / (stageHeight + gap));

    if (i < 0 || i >= stages.length) return null;
    if (y > topOf(i) + stageHeight) return null;
    if (x < cx - widthAt(i) / 2 - 20 || x > cx + widthAt(i) / 2 + 20) return null;

    var s = stages[i];
    var rate = i === 0 ? 100 : s.value / stages[i - 1].value * 100;

    return {
        x: cx,
        y: topOf(i) + stageHeight / 2,
        color: s.color,
        html: "<label>" + s.name + "</label>"
            + "<span>人数：" + s.value + "</span>"
            + "<span>整体转化：" + (s.value / topValue * 100).toFixed(1) + "%</span>"
            + "<span>较上一层：" + rate.toFixed(1) + "%</span>"
    };
});
