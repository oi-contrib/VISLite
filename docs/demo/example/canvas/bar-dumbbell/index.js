import { Canvas } from "vislite";

var rows = [
    { name: "北京", a: 42, b: 86 }, { name: "上海", a: 51, b: 82 },
    { name: "深圳", a: 38, b: 74 }, { name: "杭州", a: 34, b: 68 },
    { name: "成都", a: 26, b: 58 }, { name: "武汉", a: 22, b: 49 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, step;
var maxV = 100;

var px = function (v) { return left + v / maxV * plotW; };
var rowY = function (i) { return top + step * (i + 0.5); };

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("改造前后对比", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("旧版 vs 新版满意度", left, 62);

    for (var g = 0; g <= maxV; g += 20) {
        painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(px(g), top - 6).lineTo(px(g), top + step * rows.length).stroke();
        painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
            .fillText(String(g), px(g), top + step * rows.length + 18);
    }

    for (var i = 0; i < rows.length; i++) {
        var y = rowY(i);
        painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right", textBaseline: "middle" })
            .fillText(rows[i].name, left - 18, y);

        painter.config({ strokeStyle: "#d6e0ef", lineWidth: 2 })
            .beginPath().moveTo(px(rows[i].a), y).lineTo(px(rows[i].b), y).stroke();

        painter.config({ fillStyle: "#a8b3c2" }).fillCircle(px(rows[i].a), y, 6);
        painter.config({ fillStyle: "#3f6cf6" }).fillCircle(px(rows[i].b), y, 6);

        painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "right", textBaseline: "middle" })
            .fillText(String(rows[i].a), px(rows[i].a) - 10, y);
        painter.config({ fillStyle: "#1f2d3d", textAlign: "left" })
            .fillText(String(rows[i].b), px(rows[i].b) + 10, y);
    }

    // 图例贴着标题右侧，随宽度自适应
    var lx = Math.max(left, width - right - 90);
    painter.config({ fillStyle: "#a8b3c2" }).fillCircle(lx, 58, 5);
    painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "left", textBaseline: "middle" }).fillText("旧版", lx + 12, 58);
    painter.config({ fillStyle: "#3f6cf6" }).fillCircle(lx + 70, 58, 5);
    painter.config({ fillStyle: "#6b7a8d" }).fillText("新版", lx + 82, 58);
}

// 按当前容器尺寸重新排版
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.min(120, Math.max(72, width * 0.16));
    right = 70;
    top = 116;
    bottom = 64;
    plotW = width - left - right;
    step = (height - top - bottom) / rows.length;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (x < left - 24 || x > left + plotW || y < top || y > top + step * rows.length) return null;

    var i = Math.max(0, Math.min(rows.length - 1, Math.floor((y - top) / step)));
    var diff = rows[i].b - rows[i].a;

    return {
        x: px(rows[i].b),
        y: rowY(i),
        html: "<label>" + rows[i].name + "</label>"
            + "<span><i style=\"background:#a8b3c2\"></i>旧版：" + rows[i].a + " 分</span>"
            + "<span><i style=\"background:#3f6cf6\"></i>新版：" + rows[i].b + " 分</span>"
            + "<span>提升 " + diff + " 分</span>"
    };
});
