import { SVG, animation } from "vislite";

var indicators = ["性能", "易用性", "稳定性", "生态", "性价比"];
var series = [
    { name: "2025", color: "#3b6cf6", data: [78, 62, 85, 70, 90] },
    { name: "2026", color: "#3fbf8f", data: [88, 74, 92, 66, 96] }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var cx = width * 0.46;
var cy = height * 0.54;
var radius = Math.min(width * 0.28, height * 0.34);
var maxValue = 100;
var levels = 4;

var painter = new SVG(content);

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("核心指标雷达", 44, 40)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("两年产品评分对比 · 满分 100", 44, 62);

var pointOf = function (index, value) {
    var angle = -Math.PI / 2 + Math.PI * 2 * index / indicators.length;
    var r = radius * value / maxValue;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
};

// 网格环
for (var l = 1; l <= levels; l++) {
    var ringPoints = [];
    for (var i = 0; i < indicators.length; i++) {
        ringPoints.push(pointOf(i, maxValue * l / levels));
    }

    painter.appendBoard("path").config({
        strokeStyle: l === levels ? "#d5dde8" : "#edf1f6",
        lineWidth: 1
    }).beginPath()
        .moveTo(ringPoints[0][0], ringPoints[0][1]);

    for (var p = 1; p < ringPoints.length; p++) {
        painter.lineTo(ringPoints[p][0], ringPoints[p][1]);
    }
    painter.closePath().stroke();
}

// 轴线
for (var a = 0; a < indicators.length; a++) {
    var end = pointOf(a, maxValue);

    painter.appendBoard("path").config({
        strokeStyle: "#eef2f7",
        lineWidth: 1
    }).beginPath().moveTo(cx, cy).lineTo(end[0], end[1]).stroke();

    var labelPoint = pointOf(a, maxValue + 18);
    painter.config({
        fontSize: 11,
        fillStyle: "#5a6a7d",
        textAlign: "center"
    }).appendEl("text").fillText(indicators[a], labelPoint[0], labelPoint[1] + 4);
}

// 两个系列的多边形
var seriesEls = [];

series.forEach(function (item, sIndex) {
    var points = item.data.map(function (value, index) {
        return pointOf(index, value);
    });

    painter.appendBoard("path").config({
        fillStyle: item.color,
        strokeStyle: item.color,
        lineWidth: 2
    }).beginPath()
        .moveTo(points[0][0], points[0][1]);

    for (var p = 1; p < points.length; p++) {
        painter.lineTo(points[p][0], points[p][1]);
    }
    painter.closePath().full();

    var areaEl = painter.getEl();
    areaEl.setAttribute("fill-opacity", "0.18");
    areaEl.setAttribute("opacity", "0");
    seriesEls.push(areaEl);

    points.forEach(function (pt) {
        var dot = painter.config({
            fillStyle: "#ffffff",
            strokeStyle: item.color,
            lineWidth: 2
        }).appendBoard("circle").fullCircle(pt[0], pt[1], 3.2);

        dot.getEl().setAttribute("opacity", "0");
        seriesEls.push(dot.getEl());
    });

    // 图例
    var lx = cx + radius + 46, ly = cy - 24 + sIndex * 34;

    painter.config({ fillStyle: item.color })
        .appendEl("circle").fillCircle(lx, ly, 4);

    painter.config({
        fontSize: 12,
        fillStyle: "#5a6a7d",
        textAlign: "left"
    }).appendEl("text").fillText(item.name, lx + 12, ly + 4);
});

animation(function (deep) {
    for (var k = 0; k < seriesEls.length; k++) {
        seriesEls[k].setAttribute("opacity", deep);
    }
}, 800);

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 22;
    var i, s, k;

    // 先命中数据点，鼠标靠近节点即可高亮
    for (i = 0; i < indicators.length; i++) {
        for (s = 0; s < series.length; s++) {
            var pt = pointOf(i, series[s].data[i]);
            var dist = Math.sqrt(Math.pow(pt[0] - x, 2) + Math.pow(pt[1] - y, 2));

            if (dist < bestDist) {
                bestDist = dist;
                best = { i: i, s: s, x: pt[0], y: pt[1] };
            }
        }
    }

    // 落在最新一年的多边形内部时，按最近轴显示该维度
    if (!best) {
        var poly = [], inside = false;

        for (k = 0; k < indicators.length; k++) {
            poly.push(pointOf(k, series[1].data[k]));
        }

        for (k = 0, i = indicators.length - 1; k < indicators.length; i = k++) {
            if ((poly[k][1] > y) !== (poly[i][1] > y)
                && x < (poly[i][0] - poly[k][0]) * (y - poly[k][1]) / (poly[i][1] - poly[k][1]) + poly[k][0]) {
                inside = !inside;
            }
        }

        if (inside) {
            var angle = Math.atan2(y - cy, x - cx) + Math.PI / 2;

            if (angle < 0) angle += Math.PI * 2;

            i = Math.round(angle / (Math.PI * 2 / indicators.length)) % indicators.length;

            best = {
                i: i,
                s: 1,
                x: pointOf(i, series[1].data[i])[0],
                y: pointOf(i, series[1].data[i])[1]
            };
        }
    }

    if (!best) return null;

    var rows = "";
    for (k = 0; k < series.length; k++) {
        rows += "<span><i style=\"background:" + series[k].color + "\"></i>"
            + series[k].name + "：" + series[k].data[best.i] + " 分</span>";
    }

    return {
        x: best.x,
        y: best.y,
        color: series[best.s].color,
        html: "<label>" + indicators[best.i] + "</label>" + rows
            + "<span>差距：" + (series[1].data[best.i] - series[0].data[best.i]) + " 分</span>"
    };
});
