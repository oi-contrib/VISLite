import { SVG } from "vislite";

var bins = [2, 5, 9, 14, 21, 28, 34, 37, 33, 26, 19, 13, 8, 5, 3, 2, 1, 1];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 70, right = 60, top = 116, bottom = 66;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotW / bins.length, maxV = 40;

var painter = new SVG(content);
var py = function (v) { return top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("响应时间分布", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("样本数 / 时间区间", left, 60);

for (var g = 0; g <= maxV; g += 10) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(left, py(g)).lineTo(left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(g), left - 10, py(g) + 4);
}

for (var i = 0; i < bins.length; i++) {
    var x = left + step * i;
    painter.config({ fillStyle: "rgba(63, 108, 246, 0.78)", rectRadius: [2, 2, 0, 0] })
        .appendBoard("rect").fillRect(x + 2, py(bins[i]), step - 4, plotH - (py(bins[i]) - top));
}

painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
    .appendEl("text").fillText("0 ms", left, top + plotH + 18)
    .appendEl("text").fillText("900 ms", left + plotW, top + plotH + 18);

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(bins.length - 1, Math.floor((x - left) / step)));

    return {
        x: left + step * (i + 0.5),
        y: py(bins[i]),
        guide: { x: left + step * (i + 0.5), top: top, height: plotH },
        html: "<label>" + (i * 50) + "–" + ((i + 1) * 50) + " ms</label>"
            + "<span>样本数：" + bins[i] + " 个</span>"
            + "<span>累计样本：" + bins.slice(0, i + 1).reduce(function (a, b) { return a + b; }, 0) + " 个</span>"
    };
});
