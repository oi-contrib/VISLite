import { SVG } from "vislite";

var rows = [
    { name: "自然搜索", a: 42, b: 68 },
    { name: "信息流", a: 56, b: 52 },
    { name: "短视频", a: 28, b: 61 },
    { name: "社群", a: 34, b: 30 },
    { name: "线下", a: 18, b: 24 }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = width * 0.26, right = width * 0.66;
var top = 116, bottom = 76;
var maxV = 80;
var py = function (v) { return top + (height - top - bottom) * (1 - v / maxV); };

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("渠道结构变化", left - 90, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2025 → 2026 年流量占比（%）", left - 90, 60);

painter.config({ fontSize: 13, fillStyle: "#5a6a7d", textAlign: "center" })
    .appendEl("text").fillText("2025", left, 96)
    .appendEl("text").fillText("2026", right, 96);

for (var i = 0; i < rows.length; i++) {
    var up = rows[i].b >= rows[i].a;
    var color = up ? "#3fbf8f" : "#e4635c";
    var y1 = py(rows[i].a), y2 = py(rows[i].b);

    painter.config({ strokeStyle: color, lineWidth: 2.5 })
        .appendBoard("path").beginPath().moveTo(left, y1).lineTo(right, y2).stroke();

    painter.config({ fillStyle: "#ffffff" })
        .appendEl("circle").fillCircle(left, y1, 5)
        .appendEl("circle").fillCircle(right, y2, 5);
    painter.config({ fillStyle: color })
        .appendEl("circle").fillCircle(left, y1, 3.2)
        .appendEl("circle").fillCircle(right, y2, 3.2);

    painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "right" })
        .appendEl("text").fillText(rows[i].name, left - 14, y1 + 4);
    painter.config({ textAlign: "left" })
        .appendEl("text").fillText(rows[i].name, right + 14, y2 + 4);

    painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "right" })
        .appendEl("text").fillText(String(rows[i].a), left - 14, y1 + 22);
    painter.config({ textAlign: "left" })
        .appendEl("text").fillText(String(rows[i].b), right + 14, y2 + 22);
}

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 99999;

    for (var i = 0; i < rows.length; i++) {
        var d1 = Math.abs(x - left) + Math.abs(y - py(rows[i].a)) * 0.5;
        var d2 = Math.abs(x - right) + Math.abs(y - py(rows[i].b)) * 0.5;

        if (d1 < bestDist) { bestDist = d1; best = { i: i, side: "a" }; }
        if (d2 < bestDist) { bestDist = d2; best = { i: i, side: "b" }; }
    }

    if (!best || bestDist > 46) return null;

    var row = rows[best.i], up = row.b >= row.a;

    return {
        x: best.side === "a" ? left : right,
        y: py(row[best.side]),
        color: up ? "#3fbf8f" : "#e4635c",
        html: "<label>" + row.name + "</label>"
            + "<span>2025：" + row.a + "% → 2026：" + row.b + "%</span>"
            + "<span>" + (up ? "上升 " : "下降 ") + Math.abs(row.b - row.a) + " 个百分点</span>"
    };
});
