import { Canvas } from "vislite";

var rows = [
    { name: "自然搜索", a: 42, b: 68 }, { name: "信息流", a: 56, b: 52 },
    { name: "短视频", a: 28, b: 61 }, { name: "社群", a: 34, b: 30 },
    { name: "线下", a: 18, b: 24 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom;
var maxV = 80;

var py = function (v) { return top + (height - top - bottom) * (1 - v / maxV); };

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("渠道结构变化", left - 90, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("2025 → 2026 年流量占比（%）", left - 90, 62);

    painter.config({ fontSize: 13, fillStyle: "#5a6a7d", textAlign: "center", textBaseline: "middle" })
        .fillText("2025", left, 96).fillText("2026", right, 96);

    for (var i = 0; i < rows.length; i++) {
        var color = rows[i].b >= rows[i].a ? "#3fbf8f" : "#e4635c";
        painter.config({ strokeStyle: color, lineWidth: 2.5 })
            .beginPath().moveTo(left, py(rows[i].a)).lineTo(right, py(rows[i].b)).stroke();

        painter.config({ fillStyle: "#ffffff" }).fillCircle(left, py(rows[i].a), 5).fillCircle(right, py(rows[i].b), 5);
        painter.config({ fillStyle: color }).fillCircle(left, py(rows[i].a), 3.2).fillCircle(right, py(rows[i].b), 3.2);

        painter.config({ fontSize: 11, fillStyle: "#5a6a7d", textAlign: "right", textBaseline: "middle" })
            .fillText(rows[i].name, left - 14, py(rows[i].a));
        painter.config({ textAlign: "left" }).fillText(rows[i].name, right + 14, py(rows[i].b));

        painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "right" })
            .fillText(String(rows[i].a), left - 14, py(rows[i].a) + 18);
        painter.config({ textAlign: "left" }).fillText(String(rows[i].b), right + 14, py(rows[i].b) + 18);
    }
}

// 按当前容器尺寸重新排版：两列横坐标按宽度重新分布，留出左右标签位
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.max(110, width * 0.26);
    right = Math.min(width - 96, width * 0.66);
    top = 116;
    bottom = 76;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    var best = null, bestDist = 99999;

    for (var i = 0; i < rows.length; i++) {
        var d1 = Math.abs(x - left) + Math.abs(y - py(rows[i].a)) * 0.5;
        var d2 = Math.abs(x - right) + Math.abs(y - py(rows[i].b)) * 0.5;

        if (d1 < bestDist) { bestDist = d1; best = { i: i, side: "a" }; }
        if (d2 < bestDist) { bestDist = d2; best = { i: i, side: "b" }; }
    }

    if (!best || bestDist > 46) return null;

    var row = rows[best.i];
    var up = row.b >= row.a;

    return {
        x: best.side === "a" ? left : right,
        y: py(row[best.side]),
        color: up ? "#3fbf8f" : "#e4635c",
        html: "<label>" + row.name + "</label>"
            + "<span>2025：" + row.a + "% → 2026：" + row.b + "%</span>"
            + "<span>" + (up ? "上升 " : "下降 ") + Math.abs(row.b - row.a) + " 个百分点</span>"
    };
});
