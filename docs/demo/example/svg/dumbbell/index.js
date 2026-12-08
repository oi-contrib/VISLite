import { SVG } from "vislite";

var rows = [
    { name: "北京", a: 42, b: 86 },
    { name: "上海", a: 51, b: 82 },
    { name: "深圳", a: 38, b: 74 },
    { name: "杭州", a: 34, b: 68 },
    { name: "成都", a: 26, b: 58 },
    { name: "武汉", a: 22, b: 49 }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 120, right = 70, top = 116, bottom = 64;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotH / rows.length, maxV = 100;

var painter = new SVG(content);
var px = function (v) { return left + v / maxV * plotW; };
var rowY = function (i) { return top + step * (i + 0.5); };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("改造前后对比", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("旧版 vs 新版满意度", left, 60);

for (var g = 0; g <= maxV; g += 20) {
    painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(px(g), top - 6).lineTo(px(g), top + plotH).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
        .appendEl("text").fillText(String(g), px(g), top + plotH + 18);
}

for (var i = 0; i < rows.length; i++) {
    var y = rowY(i);
    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(rows[i].name, left - 18, y + 4);

    painter.config({ strokeStyle: "#d6e0ef", lineWidth: 2 })
        .appendBoard("path").beginPath().moveTo(px(rows[i].a), y).lineTo(px(rows[i].b), y).stroke();

    painter.config({ fillStyle: "#a8b3c2" })
        .appendEl("circle").fillCircle(px(rows[i].a), y, 6);
    painter.config({ fillStyle: "#3f6cf6" })
        .appendEl("circle").fillCircle(px(rows[i].b), y, 6);

    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "right" })
        .appendEl("text").fillText(String(rows[i].a), px(rows[i].a) - 10, y + 4);
    painter.config({ fillStyle: "#1f2d3d", textAlign: "left" })
        .appendEl("text").fillText(String(rows[i].b), px(rows[i].b) + 10, y + 4);
}

var lx = width - 220;
painter.config({ fillStyle: "#a8b3c2" }).appendEl("circle").fillCircle(lx, 58, 5);
painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "left" })
    .appendEl("text").fillText("旧版", lx + 12, 62);
painter.config({ fillStyle: "#3f6cf6" }).appendEl("circle").fillCircle(lx + 70, 58, 5);
painter.config({ fillStyle: "#6b7a8d" }).appendEl("text").fillText("新版", lx + 82, 62);

window.createChartHover(content, function (x, y) {
    if (x < left - 24 || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(rows.length - 1, Math.floor((y - top) / step)));

    return {
        x: px(rows[i].b),
        y: rowY(i),
        html: "<label>" + rows[i].name + "</label>"
            + "<span><i style=\"background:#a8b3c2\"></i>旧版：" + rows[i].a + " 分</span>"
            + "<span><i style=\"background:#3f6cf6\"></i>新版：" + rows[i].b + " 分</span>"
            + "<span>提升 " + (rows[i].b - rows[i].a) + " 分</span>"
    };
});
