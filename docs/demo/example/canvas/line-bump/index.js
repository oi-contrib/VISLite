import { Canvas } from "vislite";

var periods = ["Q1", "Q2", "Q3", "Q4", "Q1", "Q2", "Q3"];
var brands = [
    { name: "品牌 A", color: "#3f6cf6", ranks: [1, 2, 2, 3, 3, 2, 1] },
    { name: "品牌 B", color: "#3fbf8f", ranks: [2, 1, 1, 2, 2, 1, 2] },
    { name: "品牌 C", color: "#f5a623", ranks: [3, 3, 4, 1, 1, 3, 3] },
    { name: "品牌 D", color: "#e4635c", ranks: [4, 4, 3, 4, 4, 4, 5] },
    { name: "品牌 E", color: "#8b93a7", ranks: [5, 5, 5, 5, 5, 5, 4] }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, stepX, stepY;

var px = function (i) { return left + stepX * i; };
var py = function (rank) { return top + (rank - 1) * stepY; };

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("品牌排名变化", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("连续七个季度 · 名次越靠上越高", left, 62);

    for (var r = 1; r <= 5; r++) {
        painter.config({ fontSize: 10, fillStyle: "#a8b3c2", textAlign: "right", textBaseline: "middle" })
            .fillText("NO." + r, left - 16, py(r));
    }
    for (var p = 0; p < periods.length; p++) {
        painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center", textBaseline: "top" })
            .fillText(periods[p], px(p), top + plotH + 12);
    }

    for (var b = 0; b < brands.length; b++) {
        painter.config({ strokeStyle: brands[b].color, lineWidth: 2 })
            .beginPath().moveTo(px(0), py(brands[b].ranks[0]));
        for (var i = 1; i < periods.length; i++) painter.lineTo(px(i), py(brands[b].ranks[i]));
        painter.stroke();

        for (i = 0; i < periods.length; i++) {
            painter.config({ fillStyle: brands[b].color }).fillCircle(px(i), py(brands[b].ranks[i]), 5);
        }

        painter.config({ fontSize: 11, fillStyle: brands[b].color, textAlign: "right", textBaseline: "middle" })
            .fillText(brands[b].name, left - 46, py(brands[b].ranks[0]));
        painter.config({ textAlign: "left" })
            .fillText(brands[b].name, px(periods.length - 1) + 14, py(brands[b].ranks[periods.length - 1]));
    }
}

// 按当前容器尺寸重新排版：季度列宽、名次行高、左右标注位全部重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.max(96, Math.min(120, width * 0.14));
    right = Math.max(70, Math.min(130, width * 0.15));
    top = 118;
    bottom = 64;
    plotW = width - left - right;
    plotH = height - top - bottom;
    stepX = plotW / (periods.length - 1);
    stepY = plotH / 4;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (y < top - 10 || y > top + plotH + 10) return null;

    var i = Math.max(0, Math.min(periods.length - 1, Math.round((x - left) / stepX)));
    if (Math.abs(x - px(i)) > stepX * 0.55) return null;

    var rows = "";
    for (var b = 0; b < brands.length; b++) {
        rows += "<span><i style=\"background:" + brands[b].color + "\"></i>"
            + brands[b].name + "：NO." + brands[b].ranks[i] + "</span>";
    }

    return {
        x: px(i),
        y: py(brands[0].ranks[i]),
        guide: { x: px(i), top: top, height: plotH },
        html: "<label>" + periods[i] + " 排名</label>" + rows
    };
});
