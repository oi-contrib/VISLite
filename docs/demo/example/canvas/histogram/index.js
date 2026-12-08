import { Canvas } from "vislite";

var bins = [2, 5, 9, 14, 21, 28, 34, 37, 33, 26, 19, 13, 8, 5, 3, 2, 1, 1];

var content = document.getElementById("content");
var painter = new Canvas(content);
var width = content.clientWidth, height = content.clientHeight;
var left = 70, right = 60, top = 116, bottom = 66;
var plotW = width - left - right, plotH = height - top - bottom;
var step = plotW / bins.length, maxV = 40;

var py = function (v) { return top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
    .fillText("响应时间分布", left, 38)
    .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
    .fillText("样本数 / 时间区间", left, 62);

for (var g = 0; g <= maxV; g += 10) {
    painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
        .beginPath().moveTo(left, py(g)).lineTo(left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right", textBaseline: "middle" })
        .fillText(String(g), left - 10, py(g));
}

for (var i = 0; i < bins.length; i++) {
    painter.config({ fillStyle: "rgba(63, 108, 246, 0.78)", rectRadius: [2, 2, 0, 0] })
        .fillRect(left + step * i + 2, py(bins[i]), step - 4, plotH - (py(bins[i]) - top));
}

painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "left", textBaseline: "top" })
    .fillText("0 ms", left, top + plotH + 12)
    .fillText("900 ms", left + plotW - 40, top + plotH + 12);

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(bins.length - 1, Math.floor((x - left) / step)));
    var from = i * 50, to = (i + 1) * 50;

    return {
        x: left + step * (i + 0.5),
        y: py(bins[i]),
        guide: { x: left + step * (i + 0.5), top: top, height: plotH },
        html: "<label>" + from + "–" + to + " ms</label>"
            + "<span>样本数：" + bins[i] + " 个</span>"
            + "<span>占全部约 " + Math.round(bins[i] / 299 * 100) + "%</span>"
    };
});
