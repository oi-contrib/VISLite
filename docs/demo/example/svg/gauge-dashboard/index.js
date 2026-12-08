import { SVG } from "vislite";

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var cx = width * 0.5;
var cy = height * 0.62;
var radius = Math.min(width * 0.27, height * 0.4);
var startDeg = 150;
var totalDeg = 240;
var value = 72;

var painter = new SVG(content);

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("服务健康度", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("实时综合评分 · 满分 100", 44, 60);

var angleOf = function (v) {
    return (startDeg + totalDeg * v / 100) * Math.PI / 180;
};

// 三段色带
var bands = [
    { from: 0, to: 60, color: "#3fbf8f" },
    { from: 60, to: 85, color: "#f5a623" },
    { from: 85, to: 100, color: "#e4635c" }
];

bands.forEach(function (band) {
    painter.config({ fillStyle: band.color })
        .appendBoard("arc")
        .fillArc(cx, cy, radius - 14, radius, startDeg + totalDeg * band.from / 100, totalDeg * (band.to - band.from) / 100);
});

// 刻度
for (var v = 0; v <= 100; v += 5) {
    var a = angleOf(v);
    var inner = radius - (v % 10 === 0 ? 30 : 24);
    var outer = radius - 18;

    painter.config({
        strokeStyle: v % 10 === 0 ? "#7d8ba1" : "#c3ccda",
        lineWidth: v % 10 === 0 ? 1.6 : 1
    }).appendBoard("path")
        .beginPath()
        .moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner)
        .lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer)
        .stroke();

    if (v % 20 === 0) {
        painter.config({
            fontSize: 11,
            fillStyle: "#8c98a8",
            textAlign: "center"
        }).appendEl("text").fillText(String(v), cx + Math.cos(a) * (radius + 16), cy + Math.sin(a) * (radius + 16));
    }
}

// 指针
var needleAngle = angleOf(value);
var needleLength = radius - 44;

painter.config({
    strokeStyle: "#1f2d3d",
    lineWidth: 4
}).appendBoard("path")
    .beginPath()
    .moveTo(cx - Math.cos(needleAngle) * 12, cy - Math.sin(needleAngle) * 12)
    .lineTo(cx + Math.cos(needleAngle) * needleLength, cy + Math.sin(needleAngle) * needleLength)
    .stroke();

painter.config({ fillStyle: "#1f2d3d" })
    .appendEl("circle").fillCircle(cx, cy, 11);
painter.config({ fillStyle: "#ffffff" })
    .appendEl("circle").fillCircle(cx, cy, 4);

// 中央读数
painter.config({
    fontSize: 42,
    fillStyle: "#1f2d3d",
    textAlign: "center"
}).appendEl("text").fillText(String(value), cx, cy + 66);

painter.config({
    fontSize: 12,
    fillStyle: "#8c98a8",
    textAlign: "center"
}).appendEl("text").fillText("当前评分 / 100", cx, cy + 96);

// 底部状态
painter.config({
    fontSize: 12,
    fillStyle: "#3fbf8f",
    textAlign: "center"
}).appendEl("text").fillText("● 运行正常 · 近 24 小时无异常", cx, cy + 126);

window.createChartHover(content, function (x, y) {
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < radius - 36 || dist > radius + 22) return null;

    var deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    var offset = deg >= startDeg ? deg - startDeg : deg + 360 - startDeg;

    if (offset < 0 || offset > totalDeg) return null;

    var read = offset / totalDeg * 100;
    var band = read < 60 ? "健康" : read < 85 ? "注意" : "告警";
    var color = read < 60 ? "#3fbf8f" : read < 85 ? "#f5a623" : "#e4635c";

    return {
        x: cx + Math.cos(deg * Math.PI / 180) * (radius - 24),
        y: cy + Math.sin(deg * Math.PI / 180) * (radius - 24),
        color: color,
        html: "<label>服务健康度</label>"
            + "<span>指针位置：" + read.toFixed(0) + " / 100</span>"
            + "<span>状态：" + band + "</span>"
    };
});
