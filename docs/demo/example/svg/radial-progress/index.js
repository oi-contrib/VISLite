import { SVG, animation } from "vislite";

var rings = [
    { name: "线上商城", value: 0.86, color: "#3b6cf6" },
    { name: "线下门店", value: 0.72, color: "#3fbf8f" },
    { name: "直播带货", value: 0.64, color: "#f5a623" },
    { name: "海外站点", value: 0.55, color: "#e4635c" }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var cx = width * 0.38;
var cy = height * 0.52;
var outer = Math.min(width * 0.22, height * 0.38);
var ringWidth = 18;
var gap = 12;
var startDeg = -90;

var painter = new SVG(content);

// 标题
painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("各渠道目标达成率", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年 11 月 · 越外圈目标越高", 44, 60);

var progressEls = [];

// 从外到内画四圈：先铺底色轨道，进度弧稍后由动画填充
for (var i = 0; i < rings.length; i++) {

    var r2 = outer - i * (ringWidth + gap);
    var r1 = r2 - ringWidth;

    painter.config({ fillStyle: "#eef2f8" })
        .appendBoard("arc").fillArc(cx, cy, r1, r2, startDeg, 360);

    painter.appendBoard("arc");
    progressEls.push(painter.getEl());
}

// 中心文字
painter.config({
    fontSize: 12,
    fillStyle: "#8c98a8",
    textAlign: "center"
}).appendEl("text").fillText("综合达成率", cx, cy - 44);

painter.config({
    fontSize: 40,
    fillStyle: "#1f2d3d",
    textAlign: "center"
}).appendEl("text").fillText("72%", cx, cy + 8);

painter.config({
    fontSize: 11,
    fillStyle: "#a8b3c2",
    textAlign: "center"
}).appendEl("text").fillText("4 项核心指标", cx, cy + 40);

// 右侧图例
var legendX = cx + outer + 90;
var legendTop = cy - (rings.length * 52) / 2 + 20;

for (var j = 0; j < rings.length; j++) {

    var y = legendTop + j * 52;

    painter.config({ fillStyle: rings[j].color })
        .appendEl("circle").fillCircle(legendX, y - 5, 5);

    painter.config({
        fontSize: 13,
        fillStyle: "#5a6a7d",
        textAlign: "left"
    }).appendEl("text").fillText(rings[j].name, legendX + 18, y);

    painter.config({
        fontSize: 16,
        fillStyle: "#1f2d3d",
        textAlign: "left"
    }).appendEl("text").fillText(Math.round(rings[j].value * 100) + "%", legendX + 18, y + 24);
}

var drawRing = function (index, rate) {
    var r2 = outer - index * (ringWidth + gap);
    var r1 = r2 - ringWidth;

    painter.config({ fillStyle: rings[index].color })
        .useEl(progressEls[index])
        .fillArc(cx, cy, r1, r2, startDeg, 360 * rings[index].value * rate);
};

// 动画：四圈同时从 0 扫到目标值
animation(function (deep) {
    for (var k = 0; k < rings.length; k++) {
        drawRing(k, deep);
    }
}, 1200, function () {
    for (var k = 0; k < rings.length; k++) {
        drawRing(k, 1);
    }
});

window.createChartHover(content, function (x, y) {
    // 图例
    if (x >= legendX - 10 && x <= legendX + 150) {
        var j = Math.floor((y - legendTop + 20) / 52);
        if (j >= 0 && j < rings.length) {
            return {
                x: legendX,
                y: legendTop + j * 52 - 5,
                color: rings[j].color,
                html: "<label>" + rings[j].name + "</label>"
                    + "<span>目标达成率：" + Math.round(rings[j].value * 100) + "%</span>"
                    + "<span>缺口：" + Math.round((1 - rings[j].value) * 100) + "%</span>"
            };
        }
    }

    var dist = Math.sqrt(Math.pow(x - cx, 2) + Math.pow(y - cy, 2));
    var i = Math.floor((outer - dist) / (ringWidth + gap));

    if (i < 0 || i >= rings.length) return null;

    var innerR = outer - i * (ringWidth + gap) - ringWidth;
    var outerR = outer - i * (ringWidth + gap);

    if (dist < innerR || dist > outerR) return null;

    return {
        x: cx + (innerR + outerR) / 2,
        y: cy,
        color: rings[i].color,
        html: "<label>" + rings[i].name + "</label>"
            + "<span>目标达成率：" + Math.round(rings[i].value * 100) + "%</span>"
            + "<span>缺口：" + Math.round((1 - rings[i].value) * 100) + "%</span>"
    };
});
