import { Canvas } from "vislite";

var groups = [
    { name: "产品", value: 42, color: "rgba(63,108,246,0.82)", r: 96, dx: -120, dy: -64 },
    { name: "服务", value: 26, color: "rgba(63,191,143,0.82)", r: 78, dx: 110, dy: -76 },
    { name: "订阅", value: 18, color: "rgba(245,166,35,0.82)", r: 64, dx: -96, dy: 104 },
    { name: "其他", value: 14, color: "rgba(139,147,167,0.8)", r: 56, dx: 116, dy: 96 }
];

var content = document.getElementById("content");

var painter, width, height, cx, cy, scale;

// 统一把「设计尺寸」换算成当前画布尺寸
var place = function (g) {
    return { x: cx + g.dx * scale, y: cy + g.dy * scale, r: g.r * scale };
};

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("圆形打包", 44, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("按业务规模聚合 · 面积表示收入", 44, 62);

    for (var i = 0; i < groups.length; i++) {
        var p = place(groups[i]);

        painter.config({ fillStyle: groups[i].color })
            .fillCircle(p.x, p.y, p.r);

        painter.config({ fontSize: 13 * scale, fillStyle: "#ffffff", textAlign: "center", textBaseline: "middle" })
            .fillText(groups[i].name, p.x, p.y - 8 * scale);
        painter.config({ fontSize: 16 * scale }).fillText(groups[i].value + "%", p.x, p.y + 14 * scale);

        // 内部小气泡
        var count = 4 + i;
        for (var k = 0; k < count; k++) {
            var a = k / count * Math.PI * 2 + 0.6;
            var rr = p.r * 0.62;
            painter.config({ fillStyle: "rgba(255,255,255,0.35)" })
                .fillCircle(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, (7 + (k % 3) * 2) * scale);
        }
    }
}

// 按当前容器尺寸重新排版：按气泡整体外框等比缩放并居中，既不会溢出也不会缩成小点
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < groups.length; i++) {
        minX = Math.min(minX, groups[i].dx - groups[i].r);
        maxX = Math.max(maxX, groups[i].dx + groups[i].r);
        minY = Math.min(minY, groups[i].dy - groups[i].r);
        maxY = Math.max(maxY, groups[i].dy + groups[i].r);
    }

    var boxW = maxX - minX, boxH = maxY - minY;

    scale = Math.max(0.5, Math.min(1.15, (width - 140) / boxW, (height - 190) / boxH));

    // 让整组气泡的视觉中心落在画布中心（标题下方）
    cx = width * 0.5 - (minX + maxX) * 0.5 * scale;
    cy = 96 + (height - 96) * 0.5 - (minY + maxY) * 0.5 * scale;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    for (var i = 0; i < groups.length; i++) {
        var p = place(groups[i]);
        var dist = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2));

        if (dist <= p.r) {
            return {
                x: x,
                y: y,
                color: groups[i].color.replace("0.82", "1").replace("0.8)", "1)"),
                html: "<label>" + groups[i].name + "业务</label>"
                    + "<span>收入占比：" + groups[i].value + "%</span>"
                    + "<span>气泡面积 " + Math.round(p.r) + " px</span>"
            };
        }
    }

    return null;
});
