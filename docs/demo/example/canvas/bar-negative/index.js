import { Canvas, animation } from "vislite";

var data = {
    category: ["华东", "华南", "华北", "西南", "华中", "东北", "西北", "海外"],
    value: [48, -36, 62, -54, 28, -18, 44, -42]
};

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, box, bars = [], hoverIndex = -1, deepValue = 0, stopAnimation = null;
var limit = 80;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;

    box = {
        left: 64,
        right: 36,
        top: 108,
        bottom: 56,
        width: width - 100,
        height: height - 164
    };

    var step = box.width / data.category.length;
    bars = [];

    for (var i = 0; i < data.category.length; i++) {
        bars.push({
            x: box.left + step * i + step * 0.18,
            width: step * 0.64,
            value: data.value[i],
            center: box.left + step * (i + 0.5)
        });
    }
};

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var top = box.top, bottom = top + box.height;
    var zeroY = top + box.height / 2;
    var unit = (box.height / 2) / limit;
    var i;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700
    }).fillText("正负增长对比", box.left, 32)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("各区域同比增减 · 单位：百万元", box.left, 56);

    // 网格与刻度
    for (i = -limit; i <= limit; i += limit / 2) {
        var y = zeroY - i * unit;

        painter.config({
            strokeStyle: i === 0 ? "#c8d2df" : "#f0f3f9",
            lineWidth: 1
        }).beginPath().moveTo(box.left, y).lineTo(box.left + box.width, y).stroke();

        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "right",
            textBaseline: "middle"
        }).fillText(String(i), box.left - 10, y);
    }

    // 零线标签
    painter.config({
        fillStyle: "#8c98a8",
        fontSize: 10,
        textAlign: "left"
    }).fillText("0", box.left + box.width + 8, zeroY);

    // 柱体
    for (i = 0; i < bars.length; i++) {
        var bar = bars[i];
        var value = bar.value * deepValue;
        var barY = value >= 0 ? zeroY - value * unit : zeroY;
        var barH = Math.abs(value) * unit;
        var color = value >= 0 ? "#3fbf8f" : "#e4635c";

        painter.config({
            fillStyle: color,
            rectRadius: value >= 0 ? [3, 3, 0, 0] : [0, 0, 3, 3]
        }).fillRect(bar.x, barY, bar.width, Math.max(barH, 0.5));

        if (deepValue > 0.96) {
            painter.config({
                fillStyle: value >= 0 ? "#2f8f6b" : "#c5463f",
                fontSize: 11,
                fontWeight: 600,
                textAlign: "center",
                textBaseline: value >= 0 ? "bottom" : "top",
                rectRadius: []
            }).fillText(
                (value > 0 ? "+" : "") + bar.value,
                bar.x + bar.width / 2,
                value >= 0 ? barY - 8 : zeroY + Math.abs(bar.value) * unit + 8
            );
        }
    }

    // 横向分类标签
    for (i = 0; i < data.category.length; i++) {
        painter.config({
            fillStyle: "#6b7a8d",
            fontSize: 11,
            textAlign: "center",
            textBaseline: "middle"
        }).fillText(data.category[i], bars[i].center, bottom + 20);
    }

    // 悬浮竖线
    if (hoverIndex >= 0 && deepValue > 0.96) {
        painter.config({
            strokeStyle: "rgba(84, 112, 198, 0.35)",
            lineWidth: 1
        }).beginPath().moveTo(bars[hoverIndex].center, top).lineTo(bars[hoverIndex].center, bottom).stroke();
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

    var step = box.width / data.category.length;
    var index = Math.floor((event.offsetX - box.left) / step);

    if (event.offsetX < box.left || event.offsetX > box.left + box.width) index = -1;
    if (index > data.value.length - 1) index = -1;

    if (index !== hoverIndex) {
        hoverIndex = index;
        render();
    }

    if (index < 0) {
        tooltip.hide();
        return;
    }

    var value = data.value[index];

    tooltip.show(
        "<label>" + data.category[index] + "</label>" +
        "<span><i style='background:" + (value >= 0 ? "#3fbf8f" : "#e4635c") + "'></i>同比：" + (value > 0 ? "+" : "") + value + " 百万元</span>" +
        "<span>" + (value >= 0 ? "增长" : "下滑") + "幅度：" + Math.abs(value) + "%</span>",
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
