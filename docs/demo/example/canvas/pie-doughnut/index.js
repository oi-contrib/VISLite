import { Canvas, animation, getLoopColors } from "vislite";

var data = [
    { name: "搜索引擎", value: 1048 },
    { name: "直接访问", value: 735 },
    { name: "邮件营销", value: 580 },
    { name: "联盟广告", value: 484 },
    { name: "视频广告", value: 300 }
];

var colors = getLoopColors(data.length);

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, width, height, cx, cy, r0, r1;
var legendRects = [], hover = -1, lastHover = -1, stopAnimation = null;

// 值总数与占比
var allValue = 0;
for (var i = 0; i < data.length; i++) {
    allValue += data[i].value;
}

var percent = function (value) {
    return (value / allValue * 100).toFixed(1) + "%";
};

// 布局：图形靠上，图例放在底部
var layout = function () {
    width = content.clientWidth;
    height = content.clientHeight;

    cx = width * 0.5;
    cy = height * 0.46;
    r1 = Math.max(Math.min(width * 0.22, height * 0.30), 48);
    r0 = r1 * 0.56;
};

var render = function (deep) {

    if (deep === void 0) deep = 1;

    var beginDeg = Math.PI * -0.5, deg;

    painter.setRegion("").clearRect(0, 0, width, height);

    // 标题
    painter.config({
        textAlign: "center",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("各渠道访问占比", cx, 28)
        .config({
            fontWeight: 400,
            fontSize: 12,
            fillStyle: "#8c98a8"
        }).fillText("2026 年 11 月 · 单位：次", cx, 52);

    // 环图
    for (i = 0; i < data.length; i++) {

        deg = data[i].value / allValue * Math.PI * 2;

        painter.setRegion("slice-" + i);

        // 悬浮时向外扩一点，离开时缩回去
        var more = 0;
        if (hover === i) more = deep;
        if (lastHover === i) more = 1 - deep;

        painter.config({
            fillStyle: colors[i],
            shadowColor: "rgba(31, 45, 61, 0.35)",
            shadowBlur: hover === i ? 14 : 0
        }).fillArc(cx, cy, r0 - more * 2, r1 + more * 9, beginDeg, deg);

        beginDeg += deg;
    }

    // 中心文字：总量
    painter.config({
        textAlign: "center",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontWeight: 600,
        fontSize: Math.max(r0 * 0.34, 14),
        shadowBlur: 0
    }).fillText(Math.round(allValue / 100) / 10 + " 万", cx, cy - 8)
        .config({
            fontWeight: 400,
            fontSize: 12,
            fillStyle: "#8c98a8"
        }).fillText("总访问", cx, cy + Math.max(r0 * 0.34, 14) * 0.9);

    // 图例（底部居中）
    painter.config({ fontSize: 12 });
    var items = [], totalWidth = 0, iconSize = 10, gap = 18;
    for (i = 0; i < data.length; i++) {
        items.push({ name: data[i].name, color: colors[i] });
        totalWidth += iconSize + 6 + painter.textWidth(data[i].name) + gap;
    }

    legendRects = window.drawLegend(painter, {
        items: items,
        x: Math.max((width - totalWidth + gap) * 0.5, 16),
        y: height - 22,
        maxWidth: width - 32,
        fontSize: 12,
        gap: gap,
        iconSize: iconSize,
        active: data.map(function (item, index) {
            return hover === -1 || hover === index || lastHover === index;
        })
    });
};

// 初始化
layout();
painter = new Canvas(content);
render(1);

// 悬浮切换：200ms 过渡，避免闪跳
var setHover = function (index) {
    if (index === hover) return;

    if (stopAnimation) stopAnimation();

    lastHover = hover;
    hover = index;

    stopAnimation = animation(function (deep) {
        render(deep);
    }, 200);
};

// 区间命中 + 图例命中，两者都能触发高亮
content.addEventListener("mousemove", function (event) {

    if (!painter) return;

    var legendIndex = window.hitLegend(legendRects, event.offsetX, event.offsetY);

    if (legendIndex !== -1) {
        setHover(legendIndex);
        tooltip.show(
            "<label>" + data[legendIndex].name + "</label>"
            + "<span><i style=\"background:" + colors[legendIndex] + "\"></i>"
            + data[legendIndex].value + " 次 · " + percent(data[legendIndex].value) + "</span>",
            event.offsetX, event.offsetY
        );
        return;
    }

    painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

        if (!regionName) {
            setHover(-1);
            tooltip.hide();
            return;
        }

        var index = Number(regionName.replace("slice-", ""));

        setHover(index);

        tooltip.show(
            "<label>" + data[index].name + "</label>"
            + "<span><i style=\"background:" + colors[index] + "\"></i>"
            + data[index].value + " 次 · " + percent(data[index].value) + "</span>",
            event.offsetX, event.offsetY
        );
    });
});

content.addEventListener("mouseleave", function () {
    setHover(-1);
    tooltip.hide();
});

// 容器尺寸变化后重算布局
window.addEventListener("resize", function () {
    // 先把画布按新尺寸重建，否则新坐标会落在旧缓冲区外面
    layout();
    painter = new Canvas(content);
    render(1);
});
