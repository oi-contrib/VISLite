import { SVG, animation } from "vislite";

var data = [
    { name: "手机数码", value: 320 },
    { name: "家用电器", value: 260 },
    { name: "服饰鞋包", value: 210 },
    { name: "美妆个护", value: 180 },
    { name: "食品生鲜", value: 150 },
    { name: "母婴玩具", value: 120 },
    { name: "运动户外", value: 96 },
    { name: "汽车用品", value: 80 },
    { name: "图书文娱", value: 60 },
    { name: "其他类目", value: 40 }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 44,
    right: 44,
    top: 100,
    bottom: 44
};
box.width = width - box.left - box.right;
box.height = height - box.top - box.bottom;

var total = data.reduce(function (sum, item) { return sum + item.value; }, 0);

var colors = [
    "#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6",
    "#2fa9c9", "#e58bbd", "#8fbf4a", "#c48a5a", "#9aa6b8"
];

var painter = new SVG(content);
var tooltip = window.createChartTooltip();

// 标题
painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("品类营收占比", box.left, 40)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年 · 面积代表营收规模", box.left, 62);

// ---- 二分切分布局：每次沿较长边把剩余项按面积对半分 ----
var layoutItems = function (items, rect) {

    if (items.length === 0) return;

    if (items.length === 1) {
        items[0].x = rect.x;
        items[0].y = rect.y;
        items[0].w = rect.w;
        items[0].h = rect.h;
        return;
    }

    var sumAll = 0, i;
    for (i = 0; i < items.length; i++) sumAll += items[i].value;

    // 找最接近一半面积的切点
    var half = sumAll / 2, acc = 0, splitIndex = 1;
    for (i = 0; i < items.length - 1; i++) {
        acc += items[i].value;
        if (acc >= half) {
            splitIndex = i + 1;
            break;
        }
    }

    var groupA = items.slice(0, splitIndex);
    var groupB = items.slice(splitIndex);

    var sumA = 0;
    for (i = 0; i < groupA.length; i++) sumA += groupA[i].value;

    if (rect.w >= rect.h) {
        var wa = rect.w * sumA / sumAll;
        layoutItems(groupA, { x: rect.x, y: rect.y, w: wa, h: rect.h });
        layoutItems(groupB, { x: rect.x + wa, y: rect.y, w: rect.w - wa, h: rect.h });
    } else {
        var ha = rect.h * sumA / sumAll;
        layoutItems(groupA, { x: rect.x, y: rect.y, w: rect.w, h: ha });
        layoutItems(groupB, { x: rect.x, y: rect.y + ha, w: rect.w, h: rect.h - ha });
    }
};

data.sort(function (a, b) { return b.value - a.value; });
layoutItems(data, { x: box.left, y: box.top, w: box.width, h: box.height });

// 画矩形
var rectEls = [];
for (var i = 0; i < data.length; i++) {

    var item = data[i];

    var rectPainter = painter.config({
        fillStyle: colors[i % colors.length],
        strokeStyle: "#ffffff",
        lineWidth: 2,
        rectRadius: [4, 4, 4, 4]
    }).appendBoard("rect");

    rectPainter.fullRect(item.x, item.y, Math.max(0, item.w), Math.max(0, item.h));
    var rectEl = rectPainter.getEl();
    rectEl.setAttribute("opacity", "0");
    rectEls.push(rectEl);

    // 标签：大格子写名称+占比，窄格子只写名称，避免出现无说明的色块
    var canLabel = item.w > 86 && item.h > 52;
    var compact = !canLabel && item.w > 40 && item.h > 26;

    if (canLabel || compact) {

        painter.config({
            fontSize: canLabel ? (item.w > 160 ? 15 : 12) : 9,
            fillStyle: "rgba(255,255,255,0.96)",
            textAlign: "center"
        }).appendEl("text").fillText(item.name, item.x + item.w / 2, item.y + item.h / 2 - (canLabel ? 4 : 0));

        if (canLabel) {
            painter.config({
                fontSize: item.w > 160 ? 12 : 10,
                fillStyle: "rgba(255,255,255,0.72)",
                textAlign: "center"
            }).appendEl("text").fillText(
                Math.round(item.value / total * 100) + "%",
                item.x + item.w / 2, item.y + item.h / 2 + 16
            );
        }
    }
}

// 入场淡入
animation(function (deep) {
    for (var k = 0; k < rectEls.length; k++) {
        rectEls[k].setAttribute("opacity", deep);
    }
}, 700);

// 悬浮高亮
var highlightPainter = painter.config({
    fillStyle: "none",
    strokeStyle: "#1f2d3d",
    lineWidth: 2
}).appendBoard("rect");

highlightPainter.strokeRect(0, 0, 0, 0);
var highlightEl = highlightPainter.getEl();
highlightEl.setAttribute("opacity", "0");

var findItem = function (x, y) {
    for (var i = 0; i < data.length; i++) {
        if (x >= data[i].x && x <= data[i].x + data[i].w && y >= data[i].y && y <= data[i].y + data[i].h) {
            return data[i];
        }
    }
    return null;
};

content.querySelector("svg").addEventListener("mousemove", function (event) {

    var svgRect = this.getBoundingClientRect();
    var item = findItem(event.clientX - svgRect.left, event.clientY - svgRect.top);

    if (!item) {
        highlightEl.setAttribute("opacity", "0");
        tooltip.hide();
        return;
    }

    highlightPainter.strokeRect(item.x, item.y, item.w, item.h);
    highlightEl.setAttribute("opacity", "1");

    tooltip.show(
        "<label>" + item.name + "</label>"
        + "<span>" + item.value + " 万元 · 占比 " + (item.value / total * 100).toFixed(1) + "%</span>",
        event.clientX, event.clientY
    );
});

content.querySelector("svg").addEventListener("mouseleave", function () {
    highlightEl.setAttribute("opacity", "0");
    tooltip.hide();
});
