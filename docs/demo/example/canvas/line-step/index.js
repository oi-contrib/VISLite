import { Canvas, ruler, animation } from "vislite";

var data = {
    category: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月"],
    data: [320, 480, 430, 610, 560, 720, 680, 840]
};

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, box, points = [], hoverIndex = -1, deepValue = 0, stopAnimation = null;

var rulerData = ruler(Math.max.apply(null, data.data), 0, 5);

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;

    box = {
        left: 64,
        right: 36,
        top: 104,
        bottom: 52,
        width: width - 64 - 36,
        height: height - 104 - 52
    };

    var baseline = height - box.bottom;
    var step = box.width / data.category.length;

    points = [];
    for (var i = 0; i < data.data.length; i++) {
        points.push([
            box.left + step * (i + 0.5),
            baseline - data.data[i] / rulerData[rulerData.length - 1] * box.height
        ]);
    }
};

var stepPath = function (ctxPoints) {
    painter.beginPath();

    if (ctxPoints.length === 0) return;

    painter.moveTo(ctxPoints[0][0], ctxPoints[0][1]);

    for (var i = 0; i < ctxPoints.length; i++) {
        var next = ctxPoints[i + 1] || ctxPoints[i];
        var mid = (ctxPoints[i][0] + next[0]) / 2;

        painter.lineTo(mid, ctxPoints[i][1]);
        if (i < ctxPoints.length - 1) {
            painter.lineTo(mid, ctxPoints[i + 1][1]);
        }
        if (i < ctxPoints.length - 1) {
            painter.lineTo(ctxPoints[i + 1][0], ctxPoints[i + 1][1]);
        }
    }
};

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var baseline = height - box.bottom;
    var i, currentPoints;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700
    }).fillText("阶梯折线图", box.left, 32)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("按区间突变 · 单位：万元", box.left, 56);

    window.drawAxis(painter, {
        x: box.left,
        y: baseline,
        width: box.width,
        height: box.height,
        xAxis: { type: "category", data: data.category },
        yAxis: { type: "value", data: rulerData },
        grid: { color: "#f0f3f9" }
    });

    currentPoints = [];
    for (i = 0; i < points.length; i++) {
        currentPoints.push([points[i][0], baseline + (points[i][1] - baseline) * deepValue]);
    }

    // 面积
    stepPath(currentPoints);
    painter.lineTo(currentPoints[currentPoints.length - 1][0], baseline)
        .lineTo(currentPoints[0][0], baseline)
        .closePath()
        .config({ fillStyle: "rgba(63, 191, 143, 0.14)" })
        .fill();

    // 阶梯线
    stepPath(currentPoints);
    painter.config({
        strokeStyle: "#2fa97a",
        lineWidth: 2.4,
        lineCap: "round"
    }).stroke();

    // 节点
    for (i = 0; i < currentPoints.length; i++) {
        painter.config({
            fillStyle: "#ffffff",
            strokeStyle: "#2fa97a",
            lineWidth: 2
        }).strokeCircle(currentPoints[i][0], currentPoints[i][1], 4);
    }

    if (hoverIndex >= 0 && deepValue > 0.98) {
        var hover = currentPoints[hoverIndex];

        painter.config({
            strokeStyle: "rgba(47, 169, 122, 0.45)",
            lineWidth: 1,
            lineDash: [4, 4]
        }).beginPath().moveTo(hover[0], box.top).lineTo(hover[0], baseline).stroke()
            .config({ lineDash: [] });

        painter.config({
            fillStyle: "#2fa97a",
            lineWidth: 1
        }).fillCircle(hover[0], hover[1], 5);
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
    if (!painter || deepValue < 0.98) return;

    var step = box.width / data.category.length;
    var index = Math.floor((event.offsetX - box.left) / step);

    if (event.offsetX < box.left || event.offsetX > box.left + box.width) index = -1;
    if (index > data.data.length - 1) index = -1;

    if (index !== hoverIndex) {
        hoverIndex = index;
        render();
    }

    if (index < 0) {
        tooltip.hide();
        return;
    }

    tooltip.show(
        "<label>" + data.category[index] + "</label>" +
        "<span><i style='background:#2fa97a'></i>营收：" + data.data[index] + " 万元</span>" +
        "<span>同比：" + (index > 0 ? ((data.data[index] - data.data[index - 1]) / data.data[index - 1] * 100).toFixed(1) + "%" : "—") + "</span>",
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
