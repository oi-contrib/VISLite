import { Canvas, Cardinal, animation } from "vislite";

var months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
var revenue = [420, 380, 460, 520, 610, 580, 660, 720, 690, 760, 820, 910];
var margin = [12.5, 11.8, 14.2, 15.6, 17.1, 16.4, 18.9, 20.2, 19.4, 21.8, 23.1, 26.4];

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, box, deepValue = 0, hoverIndex = -1, stopAnimation = null;
var leftMax = 1000, rightMax = 40;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;

    box = {
        left: 64,
        right: 60,
        top: 112,
        bottom: 56,
        width: width - 124,
        height: height - 168
    };
};

var xOf = function (index) {
    return box.left + box.width * (index + 0.5) / months.length;
};

var yLeft = function (value) {
    return box.top + box.height * (1 - value / leftMax);
};

var yRight = function (value) {
    return box.top + box.height * (1 - value / rightMax);
};

var smoothPath = function (points) {
    var cardinal = new Cardinal().setP(points);
    var result = [], i, s, x0, x1, x;

    for (i = 0; i < points.length - 1; i++) {
        x0 = points[i][0];
        x1 = points[i + 1][0];

        for (s = 0; s <= 10; s++) {
            if (i > 0 && s === 0) continue;
            x = x0 + (x1 - x0) * s / 10;
            result.push([x, cardinal.use(x)]);
        }
    }

    return result;
};

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var i, linePoints, samples, curY;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700
    }).fillText("营收与毛利率", box.left, 32)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("双 Y 轴 · 柱线组合", box.left, 56);

    // 图例
    painter.config({
        fillStyle: "#5470c6",
        rectRadius: []
    }).fillRect(box.left + box.width - 220, 30, 10, 10)
        .config({ fillStyle: "#3fbf8f" }).fillRect(box.left + box.width - 100, 30, 10, 10);

    painter.config({
        fillStyle: "#5a6a7d",
        fontSize: 11,
        textAlign: "left",
        textBaseline: "middle"
    }).fillText("营业收入", box.left + box.width - 204, 35)
        .fillText("毛利率", box.left + box.width - 84, 35);

    // 左侧网格与刻度
    for (i = 0; i <= 4; i++) {
        var leftValue = leftMax * i / 4;
        var gy = yLeft(leftValue);

        painter.config({
            strokeStyle: i === 0 ? "#c8d2df" : "#f0f3f9",
            lineWidth: 1
        }).beginPath().moveTo(box.left, gy).lineTo(box.left + box.width, gy).stroke();

        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "right"
        }).fillText(String(leftValue), box.left - 10, gy + 4);

        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "left"
        }).fillText(String(rightMax * i / 4) + "%", box.left + box.width + 12, gy + 4);
    }

    // 月度标签
    for (i = 0; i < months.length; i++) {
        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "center"
        }).fillText(months[i], xOf(i), box.top + box.height + 24);
    }

    // 营收柱
    var barWidth = Math.min(26, box.width / months.length * 0.46);

    for (i = 0; i < revenue.length; i++) {
        var value = revenue[i] * deepValue;
        var y = yLeft(value);

        painter.config({
            fillStyle: "rgba(84, 112, 198, 0.82)",
            rectRadius: [3, 3, 0, 0]
        }).fillRect(xOf(i) - barWidth / 2, y, barWidth, box.top + box.height - y);
    }

    // 毛利率折线
    linePoints = [];
    for (i = 0; i < margin.length; i++) {
        linePoints.push([xOf(i), yRight(margin[i] * deepValue)]);
    }
    samples = smoothPath(linePoints);

    painter.config({
        strokeStyle: "#3fbf8f",
        lineWidth: 2.2,
        lineCap: "round"
    }).beginPath().moveTo(samples[0][0], samples[0][1]);
    for (i = 1; i < samples.length; i++) painter.lineTo(samples[i][0], samples[i][1]);
    painter.stroke();

    for (i = 0; i < linePoints.length; i++) {
        painter.config({
            fillStyle: "#ffffff",
            strokeStyle: "#3fbf8f",
            lineWidth: 1.8
        }).strokeCircle(linePoints[i][0], linePoints[i][1], 3.2);
    }

    // 悬浮：双轴竖线 + 两个点
    if (hoverIndex >= 0 && deepValue > 0.96) {
        curY = linePoints[hoverIndex][1];

        painter.config({
            strokeStyle: "rgba(90, 106, 125, 0.35)",
            lineWidth: 1,
            lineDash: [4, 4]
        }).beginPath().moveTo(xOf(hoverIndex), box.top).lineTo(xOf(hoverIndex), box.top + box.height).stroke()
            .config({ lineDash: [] });

        painter.config({
            fillStyle: "#5470c6",
            lineWidth: 1
        }).fillCircle(xOf(hoverIndex), yLeft(revenue[hoverIndex]), 4.5)
            .config({ fillStyle: "#3fbf8f" }).fillCircle(xOf(hoverIndex), curY, 4.5);
    }

    painter.setRegion("");
};

var doit = function () {
    layout();
    painter = new Canvas(content);

    if (stopAnimation) stopAnimation();
    deepValue = 0;
    render();

    stopAnimation = animation(function (deep) {
        deepValue = deep;
        render();
    }, 900, function () {
        deepValue = 1;
        render();
    });
};

window.addEventListener("resize", doit);
doit();

content.addEventListener("mousemove", function (event) {
    if (!painter || deepValue < 0.96) return;

    var step = box.width / months.length;
    var index = Math.floor((event.offsetX - box.left) / step);

    if (event.offsetX < box.left || event.offsetX > box.left + box.width) index = -1;
    if (index > months.length - 1) index = -1;

    if (index !== hoverIndex) {
        hoverIndex = index;
        render();
    }

    if (index < 0) {
        tooltip.hide();
        return;
    }

    tooltip.show(
        "<label>" + months[index] + "</label>" +
        "<span><i style='background:#5470c6'></i>营业收入：" + revenue[index] + " 万元</span>" +
        "<span><i style='background:#3fbf8f'></i>毛利率：" + margin[index] + "%</span>",
        event.offsetX, event.offsetY
    );
});

content.addEventListener("mouseleave", function () {
    if (hoverIndex >= 0) {
        hoverIndex = -1;
        render();
    }
    tooltip.hide();
});
