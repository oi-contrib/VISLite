import { Canvas, animation, ruler } from "vislite";

var dates = ["11/03", "11/04", "11/05", "11/06", "11/07", "11/10", "11/11", "11/12", "11/13", "11/14", "11/17", "11/18"];

// [开盘, 收盘, 最低, 最高]
var data = [
    [122.4, 124.8, 121.6, 125.6],
    [124.9, 123.7, 123.1, 125.4],
    [123.6, 126.2, 122.9, 126.9],
    [126.4, 128.9, 125.8, 129.4],
    [129.1, 128.2, 127.4, 130.2],
    [128.0, 130.6, 127.6, 131.2],
    [130.8, 132.5, 130.1, 133.0],
    [132.6, 131.4, 130.8, 133.4],
    [131.2, 134.2, 130.9, 134.9],
    [134.4, 136.8, 133.7, 137.5],
    [136.9, 135.3, 134.6, 137.2],
    [135.1, 138.4, 134.8, 139.2]
];

var UP_COLOR = "#eb5454", DOWN_COLOR = "#47b262";

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, width, height, box, baseline, x2px, y2px, tickData;
var hover = -1, deepValue = 1;

var minValue = Infinity, maxValue = -Infinity;
for (var i = 0; i < data.length; i++) {
    if (data[i][2] < minValue) minValue = data[i][2];
    if (data[i][3] > maxValue) maxValue = data[i][3];
}

tickData = ruler(maxValue + 1, minValue - 1, 5);

var layout = function () {
    width = content.clientWidth;
    height = content.clientHeight;

    box = {
        left: 62,
        right: 24,
        top: 96,
        bottom: 48,
        width: width - 62 - 24,
        height: height - 96 - 48
    };

    baseline = box.top + box.height;
};

// 值 -> 像素；deep 用来做入场动画（从基线长上来）
var valueY = function (value) {
    return baseline + (y2px(value) - baseline) * deepValue;
};

var render = function () {

    painter.setRegion("").clearRect(0, 0, width, height);

    // 标题
    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("示例标的 · 日 K", box.left, 30)
        .config({ fontWeight: 400, fontSize: 12, fillStyle: "#8c98a8" })
        .fillText("2026 年 11 月 · 单位：元", box.left, 54);

    // 涨跌图例
    window.drawLegend(painter, {
        items: [
            { name: "上涨", color: UP_COLOR },
            { name: "下跌", color: DOWN_COLOR }
        ],
        x: box.left + box.width - 132,
        y: 34,
        gap: 18
    });

    // 坐标系
    var scale = window.drawAxis(painter, {
        x: box.left,
        y: baseline,
        width: box.width,
        height: box.height,
        xAxis: { type: "category", data: dates },
        yAxis: { type: "value", data: tickData },
        grid: { color: "#f0f3f9" }
    });

    x2px = scale.x2px;
    y2px = scale.y2px;

    var slot = box.width / dates.length;
    var bodyWidth = Math.max(slot * 0.56, 3);

    // 悬浮背景带
    if (hover >= 0) {
        painter.config({
            fillStyle: "rgba(84, 112, 198, 0.06)"
        }).fillRect(x2px(hover) - slot * 0.5, box.top, slot, box.height);
    }

    // 逐根蜡烛
    for (i = 0; i < data.length; i++) {

        var open = data[i][0], close = data[i][1], low = data[i][2], high = data[i][3];
        var isUp = close >= open;
        var color = isUp ? UP_COLOR : DOWN_COLOR;

        painter.setRegion("k-" + i);

        // 上下影线
        painter.config({
            strokeStyle: color,
            lineWidth: 1
        }).beginPath()
            .moveTo(x2px(i), valueY(high))
            .lineTo(x2px(i), valueY(low))
            .stroke();

        // 实体：开收价之间，至少 1px 才看得见
        var top = valueY(Math.max(open, close));
        var bodyHeight = Math.max(Math.abs(valueY(open) - valueY(close)), 1.5);

        painter.config({
            fillStyle: color,
            shadowColor: "rgba(31, 45, 61, 0.3)",
            shadowBlur: hover === i ? 8 : 0
        }).fillRect(x2px(i) - bodyWidth / 2, top, bodyWidth, bodyHeight);
    }
};

layout();
painter = new Canvas(content);

// 入场动画：从基线长起来
animation(function (deep) {
    deepValue = deep;
    render();
}, 600);

var setHover = function (index) {
    if (index === hover) return;
    hover = index;
    render();
};

content.addEventListener("mousemove", function (event) {

    if (!painter) return;

    painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

        if (!regionName) {
            setHover(-1);
            tooltip.hide();
            return;
        }

        var index = Number(regionName.replace("k-", ""));

        setHover(index);

        var open = data[index][0], close = data[index][1];
        var change = ((close - open) / open * 100).toFixed(2);
        var color = close >= open ? UP_COLOR : DOWN_COLOR;

        tooltip.show(
            "<label>" + dates[index] + "</label>"
            + "<span>开 " + open + " · 收 " + close + "</span>"
            + "<span>低 " + data[index][2] + " · 高 " + data[index][3] + "</span>"
            + "<span><i style=\"background:" + color + "\"></i>涨跌 " + change + "%</span>",
            event.offsetX, event.offsetY
        );
    });
});

content.addEventListener("mouseleave", function () {
    setHover(-1);
    tooltip.hide();
});

window.addEventListener("resize", function () {
    // 重建画布，避免新坐标画到旧尺寸的缓冲区外
    layout();
    painter = new Canvas(content);
    deepValue = 1;
    render();
});
