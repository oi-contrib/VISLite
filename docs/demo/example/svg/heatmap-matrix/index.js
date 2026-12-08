import { SVG } from "vislite";

var channels = ["搜索", "推荐", "直播", "短视频", "社交", "邮件", "线下"];
var hours = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"];
var colors = ["#eef3fb", "#d3e3f8", "#a8c6f0", "#6f9ee6", "#3a72d6"];

var content = document.getElementById("content");
var width = content.clientWidth;
var cellW = 46, cellH = 36, gap = 3;
var gridW = hours.length * (cellW + gap) - gap;
var left = (width - gridW) / 2 + 26;
var top = 128;

var painter = new SVG(content);

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("渠道 × 时段流量", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("颜色越深表示同时段访问越集中", 44, 60);

for (var h = 0; h < hours.length; h++) {
    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
        .appendEl("text").fillText(hours[h] + ":00", left + h * (cellW + gap) + cellW / 2, top - 12);
}

for (var r = 0; r < channels.length; r++) {
    painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(channels[r], left - 14, top + r * (cellH + gap) + cellH / 2 + 4);

    for (var c = 0; c < hours.length; c++) {
        var score = 0.5 + 0.5 * Math.sin(r * 0.8 + c * 0.55 + 1.2);
        score = Math.max(0.06, Math.min(0.98, score * (0.75 + (r === 2 ? 0.3 : 0))));
        var level = Math.min(4, Math.floor(score * 5));

        painter.config({ fillStyle: colors[level] })
            .appendBoard("rect")
            .fillRect(left + c * (cellW + gap), top + r * (cellH + gap), cellW, cellH);
    }
}

var legendX = left + gridW - 5 * 30;
var legendY = top + channels.length * (cellH + gap) + 18;

painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "left" })
    .appendEl("text").fillText("低", legendX - 20, legendY + 12)
    .appendEl("text").fillText("高", legendX + 5 * 30 + 6, legendY + 12);

for (var l = 0; l < 5; l++) {
    painter.config({ fillStyle: colors[l] })
        .appendBoard("rect").fillRect(legendX + l * 30, legendY, 22, 16);
}

window.createChartHover(content, function (x, y) {
    var c = Math.floor((x - left) / (cellW + gap));
    var r = Math.floor((y - top) / (cellH + gap));

    if (c < 0 || c >= hours.length || r < 0 || r >= channels.length) return null;
    if (x > left + c * (cellW + gap) + cellW || y > top + r * (cellH + gap) + cellH) return null;

    var score = 0.5 + 0.5 * Math.sin(r * 0.8 + c * 0.55 + 1.2);
    score = Math.max(0.06, Math.min(0.98, score * (0.75 + (r === 2 ? 0.3 : 0))));

    return {
        x: left + c * (cellW + gap) + cellW / 2,
        y: top + r * (cellH + gap) + cellH / 2,
        color: colors[Math.min(4, Math.floor(score * 5))],
        html: "<label>" + channels[r] + " · " + hours[c] + ":00</label>"
            + "<span>流量指数：" + (score * 100).toFixed(0) + "</span>"
            + "<span>热度等级：" + Math.min(5, 1 + Math.floor(score * 5)) + " / 5</span>"
    };
});
