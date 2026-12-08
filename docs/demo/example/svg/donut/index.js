import { SVG } from "vislite";

var data = [
    { name: "产品", value: 42, color: "#3f6cf6" },
    { name: "服务", value: 26, color: "#3fbf8f" },
    { name: "订阅", value: 18, color: "#f5a623" },
    { name: "其他", value: 14, color: "#8b93a7" }
];
var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var cx = width * 0.4, cy = height * 0.55, outer = Math.min(width * 0.2, height * 0.34), inner = outer * 0.62;
var total = 0;
data.forEach(function (d) { total += d.value; });

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("收入结构", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年 · 环形占比", 44, 60);

var start = -90;
for (var i = 0; i < data.length; i++) {
    var sweep = data[i].value / total * 360;
    painter.config({ fillStyle: data[i].color })
        .appendBoard("arc").fillArc(cx, cy, inner, outer, start + 2, sweep - 4);
    start += sweep;
}

painter.config({ fontSize: 12, fillStyle: "#8c98a8", textAlign: "center" })
    .appendEl("text").fillText("总营收", cx, cy - 12);
painter.config({ fontSize: 34, fillStyle: "#1f2d3d" })
    .appendEl("text").fillText("1.86 亿", cx, cy + 24);

var lx = cx + outer + 80, ly = cy - 70;
for (var j = 0; j < data.length; j++) {
    painter.config({ fillStyle: data[j].color })
        .appendEl("circle").fillCircle(lx, ly + j * 38, 5);
    painter.config({ fontSize: 13, fillStyle: "#5a6a7d", textAlign: "left" })
        .appendEl("text").fillText(data[j].name, lx + 18, ly + j * 38);
    painter.config({ fontSize: 12, fillStyle: "#1f2d3d" })
        .appendEl("text").fillText(data[j].value + "%", lx + 92, ly + j * 38);
}

window.createChartHover(content, function (x, y) {
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < inner || dist > outer) return null;

    var rel = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    var acc = 0, item = null, mid = 0;

    for (var i = 0; i < data.length; i++) {
        var sweep = data[i].value / total * 360;
        if (rel >= acc && rel < acc + sweep) {
            item = data[i];
            mid = acc + sweep / 2;
            break;
        }
        acc += sweep;
    }

    if (!item) return null;

    var rad = (mid - 90) * Math.PI / 180;
    var radius = (inner + outer) / 2;

    return {
        x: cx + Math.cos(rad) * radius,
        y: cy + Math.sin(rad) * radius,
        color: item.color,
        html: "<label>" + item.name + "业务</label>"
            + "<span>占营收 " + item.value + "%</span>"
            + "<span>约 " + (1.86 * item.value / total).toFixed(2) + " 亿元</span>"
    };
});
