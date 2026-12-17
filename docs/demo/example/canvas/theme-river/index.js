import { Canvas, getLoopColors } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

var series = [
    { name: "线上商城", data: [120, 132, 150, 168, 180, 196, 210, 205, 188, 170, 186, 215] },
    { name: "线下门店", data: [90, 78, 86, 96, 110, 118, 124, 120, 105, 95, 102, 130] },
    { name: "分销批发", data: [60, 64, 70, 72, 80, 88, 92, 90, 82, 74, 78, 86] },
    { name: "直播带货", data: [20, 28, 36, 45, 58, 66, 74, 80, 86, 92, 120, 150] },
    { name: "海外站点", data: [30, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 90] },
    { name: "其他渠道", data: [18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 42] }
];

var colors = getLoopColors(series.length);
var dimColors = getLoopColors(series.length, 0.35);

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, width, height, box, maxTotal = 1, hover = -1;

// 平滑折线：以相邻点的中点作终点，用当前点作控制点
var smoothPath = function (points, skipFirst) {
    var i, mid;
    if (!skipFirst) painter.moveTo(points[0].x, points[0].y);
    for (i = 1; i < points.length - 1; i++) {
        mid = {
            x: (points[i].x + points[i + 1].x) * 0.5,
            y: (points[i].y + points[i + 1].y) * 0.5
        };
        painter.quadraticCurveTo(points[i].x, points[i].y, mid.x, mid.y);
    }
    painter.lineTo(points[points.length - 1].x, points[points.length - 1].y);
};

var layout = function () {

    width = content.clientWidth;
    height = content.clientHeight;

    box = {
        left: 62,
        right: 56,
        top: 128,
        bottom: 62
    };

    var i, j, total;
    maxTotal = 1;

    for (j = 0; j < months.length; j++) {
        total = 0;
        for (i = 0; i < series.length; i++) {
            total += series[i].data[j];
        }
        maxTotal = Math.max(maxTotal, total);
    }

    box.plotWidth = width - box.left - box.right;
    box.plotHeight = height - box.top - box.bottom;
};

var render = function () {

    var i, j, k, lower, upper, x, cum;

    painter.setRegion("").clearRect(0, 0, width, height);

    // 标题
    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d",
        shadowBlur: 0
    }).fillText("各渠道销售额构成", box.left, 34)
        .config({ fontWeight: 400, fontSize: 12, fillStyle: "#8c98a8" })
        .fillText("2026 年 · 单位：万元", box.left, 56);

    // 图例
    var legendX = box.left;
    for (i = 0; i < series.length; i++) {
        painter.config({ fillStyle: hover === -1 || hover === i ? colors[i] : dimColors[i], rectRadius: [2] })
            .fillRect(legendX, 84, 10, 10)
            .config({ fillStyle: "#5a6a7d", fontSize: 11, textAlign: "left", textBaseline: "middle" })
            .fillText(series[i].name, legendX + 16, 90);
        legendX += 16 + painter.textWidth(series[i].name) + 18;
    }

    // 网格与纵轴
    var gridCount = 4;
    for (i = 0; i <= gridCount; i++) {
        var gridValue = maxTotal * i / gridCount;
        var gridY = box.top + box.plotHeight - box.plotHeight * i / gridCount;
        painter.config({
            strokeStyle: i === 0 ? "#c8d2df" : "#eef2f7",
            lineWidth: 1,
            textAlign: "right",
            textBaseline: "middle",
            fillStyle: "#a8b3c2",
            fontSize: 10
        }).beginPath().moveTo(box.left, gridY).lineTo(width - box.right, gridY).stroke()
            .fillText(Math.round(gridValue), box.left - 8, gridY);
    }

    // 月份刻度
    for (j = 0; j < months.length; j++) {
        x = box.left + box.plotWidth * j / (months.length - 1);
        painter.config({ fillStyle: "#a8b3c2", fontSize: 10, textAlign: "center", textBaseline: "top" })
            .fillText(months[j], x, box.top + box.plotHeight + 10);
    }

    // 堆叠的河流带
    for (i = 0; i < series.length; i++) {

        upper = [];
        lower = [];

        for (j = 0; j < months.length; j++) {

            x = box.left + box.plotWidth * j / (months.length - 1);

            cum = 0;
            for (k = 0; k <= i; k++) cum += series[k].data[j];
            upper.push({ x: x, y: box.top + box.plotHeight * (1 - cum / maxTotal) });

            cum = 0;
            for (k = 0; k < i; k++) cum += series[k].data[j];
            lower.push({ x: x, y: box.top + box.plotHeight * (1 - cum / maxTotal) });
        }

        painter.setRegion("band-" + i);

        painter.config({
            fillStyle: hover === -1 || hover === i ? colors[i] : dimColors[i],
            lineWidth: 0
        }).beginPath();

        smoothPath(upper);

        painter.lineTo(lower[lower.length - 1].x, lower[lower.length - 1].y);
        smoothPath(lower.slice().reverse(), true);

        painter.closePath().fill();
    }

    // 最后一个月再画一条收口线，强调边界
    painter.config({ strokeStyle: "rgba(255,255,255,0.7)", lineWidth: 1.2 })
        .beginPath()
        .moveTo(box.left + box.plotWidth, box.top)
        .lineTo(box.left + box.plotWidth, box.top + box.plotHeight)
        .stroke();
};

layout();
painter = new Canvas(content);
render();

content.addEventListener("mousemove", function (event) {

    if (!painter) return;

    painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

        if (!regionName) {
            if (hover !== -1) {
                hover = -1;
                render();
            }
            tooltip.hide();
            return;
        }

        var index = Number(regionName.replace("band-", ""));
        var monthIndex = Math.round((event.offsetX - box.left) / box.plotWidth * (months.length - 1));
        monthIndex = Math.max(0, Math.min(months.length - 1, monthIndex));

        if (index !== hover) {
            hover = index;
            render();
        }

        tooltip.show(
            "<label>" + series[index].name + " · " + months[monthIndex] + "</label>"
            + "<span>" + series[index].data[monthIndex] + " 万元</span>",
            event.offsetX, event.offsetY
        );
    });
});

content.addEventListener("mouseleave", function () {
    if (hover !== -1) {
        hover = -1;
        render();
    }
    tooltip.hide();
});

window.addEventListener("resize", function () {
    // 重建画布，避免新坐标画到旧尺寸的缓冲区外
    layout();
    painter = new Canvas(content);
    render();
});
