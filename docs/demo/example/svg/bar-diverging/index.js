import { SVG } from "vislite";

var rows = ["华东", "华南", "华北", "华中", "西南", "西北", "海外"];
var pos = [56, 48, 46, 38, 32, 24, 20];
var neg = [16, 20, 13, 21, 25, 20, 28];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var box = { left: 64, top: 112, right: 46, bottom: 62 };
var plotW = width - box.left - box.right, plotH = height - box.top - box.bottom;
var step = plotW / rows.length, maxV = 60, zeroY = box.top + plotH / 2;

var painter = new SVG(content);
var py = function (v) { return zeroY - v / maxV * plotH / 2; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("收支差对比", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("零线上下分别为收入与支出", box.left, 60);

for (var g = -60; g <= 60; g += 20) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(box.left, py(g)).lineTo(box.left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(g), box.left - 10, py(g) + 4);
}

for (var i = 0; i < rows.length; i++) {
    var x = box.left + step * i + step * 0.24, w = step * 0.52;

    painter.config({ fillStyle: "#3f6cf6", rectRadius: [3, 3, 0, 0] })
        .appendBoard("rect").fillRect(x, py(pos[i]), w, zeroY - py(pos[i]));
    painter.config({ fillStyle: "#e4635c", rectRadius: [0, 0, 3, 3] })
        .appendBoard("rect").fillRect(x, zeroY, w, py(-neg[i]) - zeroY);

    painter.config({ fontSize: 10, fillStyle: "#2f8f6b", textAlign: "center" })
        .appendEl("text").fillText("+" + pos[i], x + w / 2, py(pos[i]) - 8);
    painter.config({ fillStyle: "#c5463f" })
        .appendEl("text").fillText("-" + neg[i], x + w / 2, py(-neg[i]) + 16);
    painter.config({ fontSize: 11, fillStyle: "#6b7a8d" })
        .appendEl("text").fillText(rows[i], x + w / 2, box.top + plotH + 20);
}

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + plotW || y < box.top || y > box.top + plotH) return null;

    var i = Math.max(0, Math.min(rows.length - 1, Math.floor((x - box.left) / step)));
    var positive = y <= zeroY;
    var value = positive ? pos[i] : neg[i];
    var color = positive ? "#3f6cf6" : "#e4635c";

    return {
        x: box.left + step * (i + 0.5),
        y: positive ? py(value) : py(-value),
        color: color,
        guide: { x: box.left + step * (i + 0.5), top: box.top, height: plotH },
        html: "<label>" + rows[i] + "</label>"
            + "<span>" + (positive ? "收入：" : "支出：") + value + " 万元</span>"
            + "<span>净额：" + (pos[i] - neg[i]) + " 万元</span>"
    };
});
