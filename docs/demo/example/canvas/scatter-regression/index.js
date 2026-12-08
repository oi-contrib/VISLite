import { Canvas, animation } from "vislite";

// 固定随机序列，保证每次生成同一批散点
var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};

var points = [];
for (var i = 0; i < 36; i++) {
    var x = 0.6 + random() * 9.2;
    var y = 2.2 + x * 0.56 + (random() + random() - 1) * 1.5;
    points.push({ x: x, y: Math.max(0.4, Math.min(9.6, y)), city: "样本 " + (i + 1) });
}

// 最小二乘拟合
var sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
points.forEach(function (p) {
    sumX += p.x; sumY += p.y; sumXY += p.x * p.y; sumXX += p.x * p.x;
});
var n = points.length;
var slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
var intercept = (sumY - slope * sumX) / n;

var meanY = sumY / n, ssTot = 0, ssRes = 0;
points.forEach(function (p) {
    ssTot += Math.pow(p.y - meanY, 2);
    ssRes += Math.pow(p.y - (slope * p.x + intercept), 2);
});
var r2 = 1 - ssRes / ssTot;

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, box, hoverIndex = -1, deepValue = 0, stopAnimation = null;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;
    box = {
        left: 72,
        right: 54,
        top: 104,
        bottom: 58,
        width: width - 126,
        height: height - 162
    };
};

var px = function (x) {
    return box.left + x / 10 * box.width;
};
var py = function (y) {
    return box.top + box.height - y / 10 * box.height;
};

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var i;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700,
        textAlign: "left",
        textBaseline: "middle"
    }).fillText("广告投入与销售额", box.left, 34)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("36 家门店样本 · 线性回归拟合", box.left, 58);

    // 网格
    for (i = 0; i <= 10; i += 2) {
        painter.config({ strokeStyle: i === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(box.left, py(i)).lineTo(box.left + box.width, py(i)).stroke()
            .beginPath().moveTo(px(i), box.top).lineTo(px(i), box.top + box.height).stroke();

        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "right",
            textBaseline: "middle"
        }).fillText(String(i), box.left - 10, py(i));

        painter.config({ textAlign: "center", textBaseline: "top" })
            .fillText(String(i), px(i), box.top + box.height + 10);
    }

    // 轴标题
    painter.config({
        fillStyle: "#8c98a8",
        fontSize: 11,
        textAlign: "center",
        textBaseline: "top"
    }).fillText("广告投入（万元）", box.left + box.width / 2, box.top + box.height + 34);

    painter.config({ textAlign: "right", textBaseline: "middle" })
        .fillText("销售额（万元）", box.left - 36, box.top + 8);

    // 回归线
    var x1 = 0.4, x2 = 9.8;
    painter.config({
        strokeStyle: "#f0a23c",
        lineWidth: 2
    }).beginPath()
        .moveTo(px(x1), py(slope * x1 + intercept))
        .lineTo(px(x2), py(slope * x2 + intercept))
        .stroke();

    // 散点
    for (i = 0; i < points.length; i++) {
        var p = points[i];
        var active = i === hoverIndex;
        var radius = (active ? 8 : 5.5) * (0.55 + deepValue * 0.45);

        painter.setRegion("pt-" + i).config({
            fillStyle: active ? "#2f5fd0" : "rgba(63, 108, 246, 0.82)",
            shadowBlur: active ? 14 : 8,
            shadowColor: "rgba(63, 108, 246, 0.28)"
        }).fillCircle(px(p.x), py(p.y), radius);

        painter.config({ shadowBlur: 0 });
    }

    // 悬浮点标签
    if (hoverIndex >= 0 && deepValue > 0.96) {
        var hp = points[hoverIndex];
        painter.config({
            fillStyle: "#1f2d3d",
            fontSize: 11,
            fontWeight: 600,
            textAlign: "center",
            textBaseline: "bottom"
        }).fillText("(" + hp.x.toFixed(1) + ", " + hp.y.toFixed(1) + ")", px(hp.x), py(hp.y) - 12);
    }

    // 拟合信息卡
    var cardX = box.left + 18, cardY = box.top + 14;
    painter.config({ fillStyle: "#f7f9fc", rectRadius: [8, 8, 8, 8] })
        .fillRect(cardX, cardY, 200, 68);
    painter.config({
        fillStyle: "#8c98a8",
        fontSize: 10,
        textAlign: "left",
        textBaseline: "middle"
    }).fillText("拟合方程", cardX + 14, cardY + 18);
    painter.config({ fillStyle: "#1f2d3d", fontSize: 13, fontWeight: 600 })
        .fillText("y = " + slope.toFixed(2) + "x + " + intercept.toFixed(2), cardX + 14, cardY + 38);
    painter.config({ fillStyle: "#3fbf8f", fontSize: 11 })
        .fillText("R² = " + r2.toFixed(3), cardX + 14, cardY + 56);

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
    }, 700, function () {
        deepValue = 1;
        render();
    });
};

window.addEventListener("resize", doit);
doit();

content.addEventListener("mousemove", function (event) {
    if (!painter || deepValue < 0.9) return;

    var best = -1, bestDist = 18 * 18;
    for (var i = 0; i < points.length; i++) {
        var dx = event.offsetX - px(points[i].x);
        var dy = event.offsetY - py(points[i].y);
        var dist = dx * dx + dy * dy;
        if (dist < bestDist) { bestDist = dist; best = i; }
    }

    if (best !== hoverIndex) {
        hoverIndex = best;
        render();
    }

    if (best < 0) { tooltip.hide(); return; }

    var p = points[best];
    tooltip.show(
        "<label>" + p.city + "</label>" +
        "<span>广告投入：" + p.x.toFixed(1) + " 万元</span>" +
        "<span>销售额：" + p.y.toFixed(1) + " 万元</span>",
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
