import { Canvas, animation, getLoopColors } from "vislite";

var data = [
    { name: "数码", value: 86 },
    { name: "服饰", value: 72 },
    { name: "美妆", value: 63 },
    { name: "生鲜", value: 58 },
    { name: "家居", value: 47 },
    { name: "图书", value: 41 },
    { name: "运动", value: 33 },
    { name: "母婴", value: 26 }
];

var colors = getLoopColors(data.length);

var content = document.getElementById("content");

var painter, width, height, cx, cy, r1, maxValue = 0, hover = -1, lastHover = -1, stopAnimation = null;
var scale = 1;

for (var i = 0; i < data.length; i++) {
    if (data[i].value > maxValue) maxValue = data[i].value;
}

var layout = function () {
    width = content.clientWidth;
    height = content.clientHeight;

    cx = width * 0.5;
    cy = height * 0.55;
    r1 = Math.max(Math.min(width * 0.26, (height - 110) * 0.42), 44);
};

var render = function (deep) {

    if (deep === void 0) deep = 1;

    var perDeg = Math.PI * 2 / data.length;
    var beginDeg = Math.PI * -0.5;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        textAlign: "center",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("品类热度分布", cx, 28)
        .config({ fontWeight: 400, fontSize: 12, fillStyle: "#8c98a8" })
        .fillText("半径越大，热度越高", cx, 52);

    for (i = 0; i < data.length; i++) {

        painter.setRegion("rose-" + i);

        var more = 0;
        if (hover === i) more = deep;
        if (lastHover === i) more = 1 - deep;

        var radius = r1 * data[i].value / maxValue * scale + more * 10;

        painter.config({
            fillStyle: colors[i],
            shadowColor: "rgba(31, 45, 61, 0.25)",
            shadowBlur: hover === i ? 12 : 0
        }).fillArc(cx, cy, 8, Math.max(radius, 9), beginDeg + 0.015, perDeg - 0.03);

        beginDeg += perDeg;
    }

    // 外围品类名：跟着各自扇形的半径走，避免小扇形标签飘太远
    for (i = 0; i < data.length; i++) {

        var angle = Math.PI * -0.5 + perDeg * (i + 0.5);
        var labelRadius = r1 * data[i].value / maxValue * scale + 14;
        var x = cx + Math.cos(angle) * labelRadius;
        var y = cy + Math.sin(angle) * labelRadius;

        painter.config({
            textAlign: Math.cos(angle) >= 0 ? "left" : "right",
            textBaseline: "middle",
            fontSize: 12,
            fontWeight: hover === i ? 600 : 400,
            fillStyle: hover === i ? "#1f2d3d" : "#6b7788",
            shadowBlur: 0
        }).fillText(data[i].name, x, y);
    }
};

layout();
painter = new Canvas(content);

// 入场动画：半径从 0 长到 1
stopAnimation = animation(function (deep) {
    scale = deep;
    render(1);
}, 600);

// 悬浮切换
var setHover = function (index) {
    if (index === hover) return;

    if (stopAnimation) stopAnimation();

    lastHover = hover;
    hover = index;

    stopAnimation = animation(function (deep) {
        render(deep);
    }, 200);
};

window.createChartHover(content, function (x, y) {

    var perDeg = Math.PI * 2 / data.length;
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var angle = Math.atan2(dy, dx) + Math.PI / 2;

    if (angle < 0) angle += Math.PI * 2;

    var index = Math.floor(angle / perDeg) % data.length;
    var outer = r1 * data[index].value / maxValue * scale + (hover === index ? 10 : 0);

    if (dist < 6 || dist > outer + 10) {
        setHover(-1);
        return null;
    }

    setHover(index);

    var mid = Math.PI * -0.5 + perDeg * (index + 0.5);
    var markerRadius = outer * 0.62;

    return {
        x: cx + Math.cos(mid) * markerRadius,
        y: cy + Math.sin(mid) * markerRadius,
        color: colors[index],
        html: "<label>" + data[index].name + "</label>"
            + "<span><i style=\"background:" + colors[index] + "\"></i>热度 "
            + data[index].value + "（满分 " + maxValue + "）</span>"
    };
});

window.addEventListener("resize", function () {
    // 重建画布让 backing store 跟上容器新宽高
    layout();
    painter = new Canvas(content);
    scale = 1;
    render(1);
});
