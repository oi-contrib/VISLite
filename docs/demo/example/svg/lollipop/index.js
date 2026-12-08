import { SVG } from "vislite";

var rows = [
    { name: "内容", value: 92 }, { name: "搜索", value: 84 }, { name: "推荐", value: 78 },
    { name: "社交", value: 66 }, { name: "直播", value: 58 }, { name: "邮件", value: 46 },
    { name: "短信", value: 36 }, { name: "地推", value: 28 }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 132, right = 60, top = 118, bottom = 60;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotH / rows.length, maxV = 100;

var painter = new SVG(content);
var px = function (v) { return left + v / maxV * plotW; };
var rowY = function (i) { return top + step * (i + 0.5); };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("渠道拉新效率", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("单位：转化指数", left, 60);

for (var g = 0; g <= maxV; g += 25) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(px(g), top - 8).lineTo(px(g), top + plotH).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
        .appendEl("text").fillText(String(g), px(g), top + plotH + 18);
}

for (var i = 0; i < rows.length; i++) {
    var y = rowY(i);
    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(rows[i].name, left - 16, y + 4);

    painter.config({ strokeStyle: "#c9d5ea", lineWidth: 2 })
        .appendBoard("path").beginPath().moveTo(px(0), y).lineTo(px(rows[i].value), y).stroke();

    painter.config({ fillStyle: "#3f6cf6" })
        .appendEl("circle").fillCircle(px(rows[i].value), y, 8);
    painter.config({ fillStyle: "#ffffff" })
        .appendEl("circle").fillCircle(px(rows[i].value), y, 3);

    painter.config({ fontSize: 11, fillStyle: "#1f2d3d", textAlign: "left" })
        .appendEl("text").fillText(String(rows[i].value), px(rows[i].value) + 14, y + 4);
}

window.createChartHover(content, function (x, y) {
    if (x < left - 24 || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(rows.length - 1, Math.floor((y - top) / step)));

    return {
        x: px(rows[i].value),
        y: rowY(i),
        html: "<label>" + rows[i].name + "渠道</label>"
            + "<span>转化指数：" + rows[i].value + "</span>"
            + "<span>相对最高：" + Math.round(rows[i].value / 92 * 100) + "%</span>"
    };
});
