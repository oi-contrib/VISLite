import { Canvas, animation } from "vislite";

var indicators = ["销售额", "利润", "客流", "复购率", "客单价", "满意度"];

var series = [
    { name: "2025 年", values: [82, 68, 74, 55, 63, 78] },
    { name: "2026 年", values: [94, 80, 88, 72, 76, 90] }
];

var colors = ["#b9c6dc", "#3b6cf6"];

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, width, height, cx, cy, radius, axisAngles = [];
var hover = -1, scale = 1, stopAnimation = null;

// #5470c6 -> rgba(84, 112, 198, 0.2)
var toRgba = function (hex, alpha) {
    var value = parseInt(hex.slice(1), 16);
    return "rgba(" + (value >> 16) + ", " + ((value >> 8) & 255) + ", " + (value & 255) + ", " + alpha + ")";
};

var layout = function () {
    width = content.clientWidth;
    height = content.clientHeight;

    cx = width * 0.5;
    cy = (70 + height - 44) * 0.5;
    radius = Math.max(Math.min(width * 0.30, (height - 114) * 0.5 - 30), 40);

    axisAngles.length = 0;
    for (var i = 0; i < indicators.length; i++) {
        axisAngles.push(Math.PI * -0.5 + i * Math.PI * 2 / indicators.length);
    }
};

// 一组值转成多边形顶点
var getPoints = function (values, scaleRate) {
    var points = [];
    for (var i = 0; i < values.length; i++) {
        var r = radius * values[i] / 100 * scaleRate;
        points.push([cx + Math.cos(axisAngles[i]) * r, cy + Math.sin(axisAngles[i]) * r]);
    }
    return points;
};

var drawPolygon = function (points, config) {
    painter.config(config).beginPath();
    for (var i = 0; i < points.length; i++) {
        if (i === 0) painter.moveTo(points[i][0], points[i][1]);
        else painter.lineTo(points[i][0], points[i][1]);
    }
    painter.closePath();
    return painter;
};

var render = function () {

    painter.setRegion("").clearRect(0, 0, width, height);

    // 标题
    painter.config({
        textAlign: "center",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("核心经营指标对比", cx, 30)
        .config({ fontWeight: 400, fontSize: 12, fillStyle: "#8c98a8" })
        .fillText("满分 100 分 · 越高越好", cx, 54);

    // 刻度网格：4 层
    var level, points;
    for (level = 1; level <= 4; level++) {
        points = getPoints([100, 100, 100, 100, 100, 100], level / 4 * scale);
        drawPolygon(points, {
            strokeStyle: level === 4 ? "#cfd8e6" : "#e8edf6",
            fillStyle: "rgba(0, 0, 0, 0)",
            lineWidth: 1
        }).stroke();
    }

    // 轴线 + 指标名
    for (var i = 0; i < indicators.length; i++) {
        painter.config({
            strokeStyle: hover === i ? "#3357cf" : "#dfe6f1",
            lineWidth: hover === i ? 2 : 1
        }).beginPath()
            .moveTo(cx, cy)
            .lineTo(cx + Math.cos(axisAngles[i]) * radius * scale, cy + Math.sin(axisAngles[i]) * radius * scale)
            .stroke();

        var labelR = radius * scale + 22;
        painter.config({
            textAlign: "center",
            textBaseline: "middle",
            fontSize: 12,
            fontWeight: hover === i ? 600 : 400,
            fillStyle: hover === i ? "#1f2d3d" : "#6b7788"
        }).fillText(indicators[i], cx + Math.cos(axisAngles[i]) * labelR, cy + Math.sin(axisAngles[i]) * labelR);
    }

    // 两个系列的多边形
    var s, sPoints;
    for (s = 0; s < series.length; s++) {

        sPoints = getPoints(series[s].values, scale);

        // 只给最新一年铺底色：两层半透明叠在一起会发灰
        drawPolygon(sPoints, {
            fillStyle: s === series.length - 1 ? toRgba(colors[s], 0.20) : toRgba(colors[s], 0.10),
            strokeStyle: colors[s],
            lineWidth: s === series.length - 1 ? 2.4 : 1.6
        }).fill().stroke();

        // 顶点
        for (i = 0; i < sPoints.length; i++) {
            painter.config({
                fillStyle: colors[s],
                strokeStyle: "#fff",
                lineWidth: 1
            }).fillCircle(sPoints[i][0], sPoints[i][1], hover === i ? 5 : 3.2);
        }
    }

    // 图例
    var items = [], totalWidth = 0, iconSize = 10, gap = 18;
    painter.config({ fontSize: 12 });
    for (s = 0; s < series.length; s++) {
        items.push({ name: series[s].name, color: colors[s] });
        totalWidth += iconSize + 6 + painter.textWidth(series[s].name) + gap;
    }

    window.drawLegend(painter, {
        items: items,
        x: Math.max((width - totalWidth + gap) * 0.5, 16),
        y: height - 16,
        maxWidth: width - 32,
        fontSize: 12,
        gap: gap,
        iconSize: iconSize
    });
};

// 指针所在的角度落在哪个指标轴上
var whichAxis = function (x, y) {
    var dx = x - cx, dy = y - cy;
    var distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 24 || distance > radius * 1.12) return -1;

    var angle = Math.atan2(dy, dx), index = -1, minDiff = Infinity;

    for (var i = 0; i < axisAngles.length; i++) {
        var diff = Math.abs(((angle - axisAngles[i] + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff < minDiff) {
            minDiff = diff;
            index = i;
        }
    }

    return minDiff <= Math.PI / indicators.length ? index : -1;
};

var setHover = function (index) {
    if (index === hover) return;

    hover = index;

    if (stopAnimation) stopAnimation();
    render();
};

var tooltipHtml = function (index) {
    var html = "<label>" + indicators[index] + "</label>";
    for (var s = 0; s < series.length; s++) {
        html += "<span><i style=\"background:" + colors[s] + "\"></i>"
            + series[s].name + "：" + series[s].values[index] + " 分</span>";
    }
    return html;
};

// 初始化
layout();
painter = new Canvas(content);

// 入场动画：半径从 0 长到 1
stopAnimation = animation(function (deep) {
    scale = deep;
    render();
}, 600);

content.addEventListener("mousemove", function (event) {
    var index = whichAxis(event.offsetX, event.offsetY);

    if (index === -1) {
        setHover(-1);
        tooltip.hide();
        return;
    }

    setHover(index);
    tooltip.show(tooltipHtml(index), event.offsetX, event.offsetY);
});

content.addEventListener("mouseleave", function () {
    setHover(-1);
    tooltip.hide();
});

window.addEventListener("resize", function () {
    // 尺寸变了必须重开一次 Canvas：backing store 还是旧宽高的话，新坐标会画到画布外
    layout();
    painter = new Canvas(content);
    scale = 1;
    render();
});
