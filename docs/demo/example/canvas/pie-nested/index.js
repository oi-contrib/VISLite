import { Canvas } from "vislite";

var outer = [
    { name: "产品", value: 42, color: "#3f6cf6" },
    { name: "服务", value: 26, color: "#3fbf8f" },
    { name: "订阅", value: 18, color: "#f5a623" },
    { name: "其他", value: 14, color: "#8b93a7" }
];
var inner = [
    { value: 24, color: "#6f90ff" }, { value: 18, color: "#3f6cf6" },
    { value: 14, color: "#6fd6b2" }, { value: 12, color: "#3fbf8f" },
    { value: 10, color: "#f7b95a" }, { value: 8, color: "#f5a623" },
    { value: 8, color: "#a8b0c0" }, { value: 6, color: "#8b93a7" }
];

var content = document.getElementById("content");
var painter = new Canvas(content);
var width = content.clientWidth, height = content.clientHeight;
var cx = width * 0.4, cy = height * 0.56, r1 = 66, r2 = 118;

painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
    .fillText("嵌套饼图", 44, 38)
    .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
    .fillText("内圈明细 / 外圈汇总", 44, 62);

var start = -Math.PI / 2;
for (var i = 0; i < outer.length; i++) {
    var sweep = outer[i].value / 100 * Math.PI * 2;
    painter.config({ fillStyle: outer[i].color }).fillArc(cx, cy, r2, r2 + 34, start + 0.025, sweep - 0.05);
    start += sweep;
}

start = -Math.PI / 2;
for (var j = 0; j < inner.length; j++) {
    var sweep2 = inner[j].value / 100 * Math.PI * 2;
    painter.config({ fillStyle: inner[j].color }).fillArc(cx, cy, r1, r2 - 6, start + 0.015, sweep2 - 0.03);
    start += sweep2;
}

painter.config({ fontSize: 12, fillStyle: "#8c98a8", textAlign: "center", textBaseline: "middle" })
    .fillText("总营收", cx, cy - 8);
painter.config({ fontSize: 24, fillStyle: "#1f2d3d" }).fillText("1.86 亿", cx, cy + 20);

var lx = width * 0.66, ly = cy - 60;
for (var k = 0; k < outer.length; k++) {
    painter.config({ fillStyle: outer[k].color }).fillRect(lx, ly + k * 34 - 5, 10, 10);
    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "left", textBaseline: "middle" })
        .fillText(outer[k].name, lx + 18, ly + k * 34);
    painter.config({ fillStyle: "#1f2d3d" }).fillText(outer[k].value + "%", lx + 92, ly + k * 34);
}

window.createChartHover(content, function (x, y) {
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var rel = Math.atan2(dy, dx) + Math.PI / 2;
    if (rel < 0) rel += Math.PI * 2;

    var ring = null, item = null, acc = 0, mid = 0;

    if (dist >= r2 && dist <= r2 + 36) {
        ring = "outer";
        for (var i = 0; i < outer.length; i++) {
            var sweep = outer[i].value / 100 * Math.PI * 2;
            if (rel >= acc && rel < acc + sweep) {
                item = outer[i];
                mid = acc + sweep / 2;
                break;
            }
            acc += sweep;
        }
    } else if (dist >= r1 && dist <= r2 - 4) {
        ring = "inner";
        for (var j = 0; j < inner.length; j++) {
            var sweep2 = inner[j].value / 100 * Math.PI * 2;
            if (rel >= acc && rel < acc + sweep2) {
                item = inner[j];
                mid = acc + sweep2 / 2;
                break;
            }
            acc += sweep2;
        }
    }

    if (!item) return null;

    var radius = ring === "outer" ? (r2 + 18) : (r1 + r2) / 2;
    var ax = cx + Math.sin(mid) * radius;
    var ay = cy - Math.cos(mid) * radius;

    return {
        x: ax,
        y: ay,
        color: item.color,
        html: ring === "outer"
            ? "<label>" + item.name + "业务</label><span>占营收 " + item.value + "%</span><span>约 " + (1.86 * item.value / 100).toFixed(2) + " 亿元</span>"
            : "<label>明细分组</label><span>占营收 " + item.value + "%</span><span>约 " + (1.86 * item.value / 100).toFixed(2) + " 亿元</span>"
    };
});
