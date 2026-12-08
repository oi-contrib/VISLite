import { Canvas } from "vislite";

var groups = [
    { name: "产品", value: 42, color: "rgba(63,108,246,0.82)", r: 96, dx: -120, dy: -64 },
    { name: "服务", value: 26, color: "rgba(63,191,143,0.82)", r: 78, dx: 110, dy: -76 },
    { name: "订阅", value: 18, color: "rgba(245,166,35,0.82)", r: 64, dx: -96, dy: 104 },
    { name: "其他", value: 14, color: "rgba(139,147,167,0.8)", r: 56, dx: 116, dy: 96 }
];

var content = document.getElementById("content");
var painter = new Canvas(content);
var width = content.clientWidth, height = content.clientHeight;
var cx = width * 0.44, cy = height * 0.57;

painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
    .fillText("圆形打包", 44, 38)
    .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
    .fillText("按业务规模聚合 · 面积表示收入", 44, 62);

for (var i = 0; i < groups.length; i++) {
    var gx = cx + groups[i].dx, gy = cy + groups[i].dy;

    painter.config({ fillStyle: groups[i].color })
        .fillCircle(gx, gy, groups[i].r);

    painter.config({ fontSize: 13, fillStyle: "#ffffff", textAlign: "center", textBaseline: "middle" })
        .fillText(groups[i].name, gx, gy - 8);
    painter.config({ fontSize: 16 }).fillText(groups[i].value + "%", gx, gy + 14);

    // 内部小气泡
    var count = 4 + i;
    for (var k = 0; k < count; k++) {
        var a = k / count * Math.PI * 2 + 0.6;
        var rr = groups[i].r * 0.62;
        painter.config({ fillStyle: "rgba(255,255,255,0.35)" })
            .fillCircle(gx + Math.cos(a) * rr, gy + Math.sin(a) * rr, 7 + (k % 3) * 2);
    }
}

window.createChartHover(content, function (x, y) {
    for (var i = 0; i < groups.length; i++) {
        var gx = cx + groups[i].dx, gy = cy + groups[i].dy;
        var dist = Math.sqrt(Math.pow(x - gx, 2) + Math.pow(y - gy, 2));

        if (dist <= groups[i].r) {
            return {
                x: x,
                y: y,
                color: groups[i].color.replace("0.82", "1").replace("0.8)", "1)"),
                html: "<label>" + groups[i].name + "业务</label>"
                    + "<span>收入占比：" + groups[i].value + "%</span>"
                    + "<span>气泡面积 " + groups[i].r + " px</span>"
            };
        }
    }

    return null;
});
