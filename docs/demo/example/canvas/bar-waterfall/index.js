import { Canvas, ruler, animation } from "vislite";

var items = [
    { name: "营业收入", value: 120, type: "up" },
    { name: "营业成本", value: -45, type: "down" },
    { name: "税金及附加", value: -18, type: "down" },
    { name: "研发投入", value: -22, type: "down" },
    { name: "其他收益", value: 8, type: "up" },
    { name: "净利润", value: 43, type: "total" }
];

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, box, bars = [], hoverIndex = -1, deepValue = 0, stopAnimation = null;
var maxValue = 140;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;

    box = {
        left: 66,
        right: 36,
        top: 108,
        bottom: 62,
        width: width - 66 - 36,
        height: height - 108 - 62
    };

    var baseline = height - box.bottom;
    var step = box.width / items.length;
    var running = 0;

    bars = [];

    for (var i = 0; i < items.length; i++) {
        var start, end;

        if (items[i].type === "total") {
            start = 0;
            end = running;
        } else {
            start = running;
            end = running + items[i].value;
            running = end;
        }

        bars.push({
            x: box.left + step * i + step * 0.18,
            width: step * 0.64,
            start: start,
            end: end,
            startY: baseline - start / maxValue * box.height,
            endY: baseline - end / maxValue * box.height,
            color: items[i].type === "total" ? "#5b6b82" : (items[i].value >= 0 ? "#2fb587" : "#e4635c")
        });
    }
};

var render = function () {
    renderInner();
};

var renderInner = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var baseline = height - box.bottom;
    var i;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700
    }).fillText("瀑布图", box.left, 32)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("从收入到净利润的逐项拆解 · 单位：百万元", box.left, 56);

    window.drawAxis(painter, {
        x: box.left,
        y: baseline,
        width: box.width,
        height: box.height,
        xAxis: {
            type: "category",
            data: items.map(function (item) { return item.name; })
        },
        yAxis: { type: "value", data: ruler(maxValue, 0, 5) },
        grid: { color: "#f0f3f9" }
    });

    // 连接线
    for (i = 0; i < bars.length - 1; i++) {
        var fromY = baseline + (bars[i].endY - baseline) * deepValue;

        painter.config({
            strokeStyle: "rgba(120, 132, 150, 0.5)",
            lineWidth: 1,
            lineDash: [4, 4]
        }).beginPath()
            .moveTo(bars[i].x + bars[i].width, fromY)
            .lineTo(bars[i + 1].x, fromY)
            .stroke()
            .config({ lineDash: [] });
    }

    // 柱体
    for (i = 0; i < bars.length; i++) {
        var bar = bars[i];
        var y0 = baseline + (bar.startY - baseline) * deepValue;
        var y1 = baseline + (bar.endY - baseline) * deepValue;
        var top = Math.min(y0, y1);
        var heightValue = Math.abs(y0 - y1);

        var isHover = hoverIndex === i;
        var light = (function (hex) {
            var n = parseInt(hex.slice(1), 16);
            var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
            r += (255 - r) * 0.36; g += (255 - g) * 0.36; b += (255 - b) * 0.36;
            var to = function (v) {
                var s = Math.round(v).toString(16);
                return s.length < 2 ? "0" + s : s;
            };
            return "#" + to(r) + to(g) + to(b);
        })(bar.color);

        var grad = painter.createLinearGradient(
            bar.x, top,
            bar.x, top + Math.max(heightValue, 0.5)
        ).setColor(0, light).setColor(1, bar.color).value();

        painter.config({
            fillStyle: grad,
            rectRadius: 3,
            shadowColor: "rgba(31,45,61," + (isHover ? "0.22" : "0") + ")",
            shadowBlur: isHover ? 16 : 0
        }).fillRect(bar.x, top, bar.width, Math.max(heightValue, 0.5))
            .config({ shadowBlur: 0 });

        if (deepValue > 0.95) {
            var isDown = items[i].value < 0;
            var textValue = items[i].type === "total" ? bar.end : items[i].value;
            var labelY = isDown ? top + heightValue + 15 : top - 13;

            painter.config({
                fillStyle: isDown ? "#c5463f" : (items[i].type === "total" ? "#3d4a5c" : "#2f8f6b"),
                fontSize: 11,
                fontWeight: 600,
                textAlign: "center",
                textBaseline: "middle",
                rectRadius: []
            }).fillText(
                (items[i].type === "total" ? "" : (textValue > 0 ? "+" : "")) + textValue,
                bar.x + bar.width / 2,
                labelY
            );
        }
    }

    painter.setRegion("");
};

var doit = function () {
    layout();
    painter = new Canvas(content);

    if (stopAnimation) stopAnimation();

    deepValue = 0;
    render();

    // 无头截图模式：rAF 不会走，直接画结束帧
    if (window.__bareShotMode) {
        deepValue = 1;
        render();
        return;
    }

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

    var step = box.width / items.length;
    var index = Math.floor((event.offsetX - box.left) / step);

    if (event.offsetX < box.left || event.offsetX > box.left + box.width) index = -1;
    if (index > items.length - 1) index = -1;

    if (index !== hoverIndex) {
        hoverIndex = index;
        render();
    }

    if (index < 0) {
        tooltip.hide();
        return;
    }

    var item = items[index], extra;

    if (item.type === "total") {
        extra = "净利润率：" + (item.value / 120 * 100).toFixed(1) + "%";
    } else {
        extra = "对利润影响：" + (item.value > 0 ? "增加" : "减少") + " " + Math.abs(item.value) + " 百万元";
    }

    tooltip.show(
        "<label>" + item.name + "</label>" +
        "<span><i style='background:" + bars[index].color + "'></i>金额：" + (item.type === "total" ? item.value : item.value) + " 百万元</span>" +
        "<span>" + extra + "</span>",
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
