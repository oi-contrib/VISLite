import { SVG } from "vislite";

var data = [
    { name: "华东", value: 86, color: "#3f6cf6" },
    { name: "华南", value: 78, color: "#3b83f6" },
    { name: "华北", value: 71, color: "#3f9bf6" },
    { name: "华中", value: 64, color: "#3fb3e8" },
    { name: "西南", value: 56, color: "#3fbfbf" },
    { name: "西北", value: 47, color: "#3fbf8f" },
    { name: "东北", value: 39, color: "#7bc96f" },
    { name: "海外", value: 31, color: "#a8d05c" }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var cx = width * 0.46, cy = height * 0.56;
var r0 = 58, maxLen = 104, gap = 5;
var sweep = 360 / data.length;
var gap = 2;

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("区域销售极坐标", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("环形条形 · 长度表示销售额", 44, 60);

for (var i = 0; i < data.length; i++) {
    var begin = -90 + i * sweep;
    var len = data[i].value / 100 * maxLen;

    painter.config({ fillStyle: "#f0f3f9" })
        .appendBoard("arc").fillArc(cx, cy, r0, r0 + maxLen, begin + gap / 2, sweep - gap);
    painter.config({ fillStyle: data[i].color })
        .appendBoard("arc").fillArc(cx, cy, r0, r0 + len, begin + gap / 2, sweep - gap);

    var mid = (begin + sweep / 2) * Math.PI / 180;
    painter.config({ fontSize: 10, fillStyle: "#6b7a8d", textAlign: "center" })
        .appendEl("text").fillText(data[i].name, cx + Math.cos(mid) * (r0 + maxLen + 18), cy + Math.sin(mid) * (r0 + maxLen + 18) + 3);
}

painter.config({ fontSize: 16, fillStyle: "#1f2d3d", textAlign: "center" })
    .appendEl("text").fillText("8 个区域", cx, cy - 4);
painter.config({ fontSize: 11, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("销售额分布", cx, cy + 18);

window.createChartHover(content, function (x, y) {
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < r0 || dist > r0 + maxLen) return null;

    var rel = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    var i = Math.floor(rel / sweep);
    var d = data[i];
    var mid = (-90 + i * sweep + sweep / 2) * Math.PI / 180;
    var len = d.value / 100 * maxLen;

    return {
        x: cx + Math.cos(mid) * (r0 + Math.max(6, len / 2)),
        y: cy + Math.sin(mid) * (r0 + Math.max(6, len / 2)),
        color: d.color,
        html: "<label>" + d.name + "</label>"
            + "<span>销售额指数：" + d.value + "</span>"
            + "<span>相对最高：" + Math.round(d.value / 86 * 100) + "%</span>"
    };
});

