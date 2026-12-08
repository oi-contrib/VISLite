import { SVG } from "vislite";

var tasks = [
    { name: "需求评审", start: 0, span: 2, color: "#3f6cf6" },
    { name: "视觉设计", start: 1, span: 2, color: "#3fbf8f" },
    { name: "前端开发", start: 3, span: 3, color: "#f5a623" },
    { name: "后端联调", start: 4, span: 2, color: "#e4635c" },
    { name: "测试验收", start: 6, span: 2, color: "#8b93a7" },
    { name: "上线发布", start: 8, span: 1, color: "#3f6cf6" }
];
var weeks = 9;

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 140, right = 60, top = 114, bottom = 60;
var plotW = width - left - right, plotH = height - top - bottom;
var stepX = plotW / weeks, stepY = plotH / tasks.length;

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("项目排期", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("九周迭代计划", left, 60);

for (var w = 0; w <= weeks; w++) {
    painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(left + w * stepX, top).lineTo(left + w * stepX, top + plotH).stroke();
    if (w < weeks) painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
        .appendEl("text").fillText("W" + (w + 1), left + w * stepX + stepX / 2, top - 10);
}

for (var i = 0; i < tasks.length; i++) {
    var y = top + i * stepY + stepY * 0.2;
    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(tasks[i].name, left - 16, y + 16);

    painter.config({ fillStyle: tasks[i].color, rectRadius: [4, 4, 4, 4] })
        .appendBoard("rect").fillRect(left + tasks[i].start * stepX + 3, y, tasks[i].span * stepX - 6, 22);
}

window.createChartHover(content, function (x, y) {
    if (y < top || y > top + plotH || x < left || x > left + plotW) return null;

    var i = Math.max(0, Math.min(tasks.length - 1, Math.floor((y - top) / stepY)));
    var t = tasks[i];
    var barX = left + t.start * stepX;

    return {
        x: Math.max(barX + 8, Math.min(x, barX + t.span * stepX - 8)),
        y: top + i * stepY + stepY * 0.2 + 11,
        color: t.color,
        html: "<label>" + t.name + "</label>"
            + "<span>第 " + (t.start + 1) + "–" + (t.start + t.span) + " 周</span>"
            + "<span>周期：" + t.span + " 周</span>"
    };
});
