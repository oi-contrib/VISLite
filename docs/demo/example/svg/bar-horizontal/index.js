import { SVG } from "vislite";

var rows = [
    { name: "华东", value: 92 },
    { name: "华南", value: 84 },
    { name: "华北", value: 76 },
    { name: "华中", value: 69 },
    { name: "西南", value: 61 },
    { name: "西北", value: 52 },
    { name: "东北", value: 45 },
    { name: "海外", value: 38 }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var left = 130, right = 96, top = 112;
var plotW = width - left - right;
var barH = 24, gap = 22;
var maxV = 100;

var painter = new SVG(content);
var px = function (v) { return left + v / maxV * plotW; };
var rowY = function (i) { return top + i * (barH + gap); };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("区域销售排行", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("单位：百万元 · 按销售额降序", left, 60);

for (var v = 0; v <= maxV; v += 20) {
    painter.config({ strokeStyle: v === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(px(v), top - 8).lineTo(px(v), rowY(rows.length) - gap + 6).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
        .appendEl("text").fillText(String(v), px(v), rowY(rows.length) + 8);
}

for (var i = 0; i < rows.length; i++) {
    var y = rowY(i);
    var alpha = 0.92 - i * 0.06;

    painter.config({ fontSize: 11, fillStyle: "#a8b3c2", textAlign: "right" })
        .appendEl("text").fillText(String(i + 1).padStart(2, "0"), left - 82, y + barH / 2 + 4);

    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(rows[i].name, left - 18, y + barH / 2 + 4);

    var gradient = painter.createLinearGradient(px(0), 0, px(maxV), 0)
        .setColor(0, "rgba(63, 108, 246, " + alpha + ")")
        .setColor(1, "rgba(122, 162, 255, " + alpha + ")").value();

    painter.config({ fillStyle: gradient, rectRadius: [0, 4, 4, 0] })
        .appendBoard("rect").fillRect(left, y, rows[i].value / maxV * plotW, barH);

    painter.config({ fontSize: 12, fillStyle: "#1f2d3d", textAlign: "left" })
        .appendEl("text").fillText(String(rows[i].value), left + rows[i].value / maxV * plotW + 10, y + barH / 2 + 4);
}

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top - 8 || y > rowY(rows.length)) return null;

    var i = Math.floor((y - top) / (barH + gap));

    if (i < 0 || i >= rows.length || y > rowY(i) + barH) return null;

    return {
        x: px(rows[i].value),
        y: rowY(i) + barH / 2,
        guide: { x: px(rows[i].value), top: top - 8, height: rowY(rows.length) - top + 14 },
        html: "<label>" + rows[i].name + " · NO." + (i + 1) + "</label>"
            + "<span>销售额：" + rows[i].value + " 百万元</span>"
            + "<span>相对最高：" + Math.round(rows[i].value / 92 * 100) + "%</span>"
    };
});
