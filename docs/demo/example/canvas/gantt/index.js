import { Canvas } from "vislite";

var tasks = [
    { name: "需求评审", start: 0, span: 2, color: "#3f6cf6" },
    { name: "视觉设计", start: 1, span: 2, color: "#3fbf8f" },
    { name: "前端开发", start: 3, span: 3, color: "#f5a623" },
    { name: "后端联调", start: 4, span: 2, color: "#e4635c" },
    { name: "测试验收", start: 6, span: 2, color: "#8b93a7" },
    { name: "上线发布", start: 8, span: 1, color: "#3f6cf6" }
];
var weeks = 9;

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, stepX, stepY;
var barH = 26;

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("项目排期", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("九周迭代计划", left, 62);

    for (var w = 0; w <= weeks; w++) {
        painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(left + w * stepX, top).lineTo(left + w * stepX, top + plotH).stroke();
        if (w < weeks) painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center", textBaseline: "bottom" })
            .fillText("W" + (w + 1), left + w * stepX + stepX / 2, top - 8);
    }

    // 今天
    var todayX = left + 4.6 * stepX;
    painter.config({ strokeStyle: "#e4635c", lineWidth: 1, lineDash: [4, 4] })
        .beginPath().moveTo(todayX, top).lineTo(todayX, top + plotH).stroke()
        .config({ lineDash: [] });
    painter.config({ fontSize: 10, fillStyle: "#e4635c", textAlign: "center", textBaseline: "bottom" })
        .fillText("今天", todayX, top + plotH + 18);

    for (var i = 0; i < tasks.length; i++) {
        var y = top + i * stepY + (stepY - barH) * 0.5;
        painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right", textBaseline: "middle" })
            .fillText(tasks[i].name, left - 16, y + barH / 2);

        var bx = left + tasks[i].start * stepX + 3, bw = tasks[i].span * stepX - 6;

        // 轨道
        painter.config({ fillStyle: tasks[i].color + "1f", rectRadius: 6 })
            .fillRect(bx, y, bw, barH);

        // 实心进度条
        painter.config({
            fillStyle: tasks[i].color,
            rectRadius: 6,
            shadowColor: tasks[i].color + "4d",
            shadowBlur: 10
        }).fillRect(bx, y, bw, barH).config({ shadowBlur: 0 });

        // 条内文字
        if (bw > 76) {
            painter.config({
                fontSize: 10,
                fontWeight: 600,
                fillStyle: "#ffffff",
                textAlign: "left",
                textBaseline: "middle"
            }).fillText("W" + (tasks[i].start + 1) + "–" + (tasks[i].start + tasks[i].span), bx + 9, y + barH / 2);
        }

        // 右侧周期
        if (bx + bw + 34 < width - 12) {
            painter.config({ fontSize: 10, fontWeight: 400, fillStyle: "#9aa6b5", textAlign: "left", textBaseline: "middle" })
                .fillText(tasks[i].span + " 周", bx + bw + 10, y + barH / 2);
        }
    }
}

// 按当前容器尺寸重新排版：每周列宽、每行高度全部重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.min(140, Math.max(84, width * 0.17));
    right = 60;
    top = 114;
    bottom = 60;
    plotW = width - left - right;
    plotH = height - top - bottom;
    stepX = plotW / weeks;
    stepY = plotH / tasks.length;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(tasks.length - 1, Math.floor((y - top) / stepY)));
    var t = tasks[i];
    var barX = left + t.start * stepX;

    if (x < left || x > left + plotW) return null;

    return {
        x: Math.max(barX + 8, Math.min(x, barX + t.span * stepX - 8)),
        y: top + i * stepY + (stepY - barH) * 0.5 + barH / 2,
        color: t.color,
        html: "<label>" + t.name + "</label>"
            + "<span>第 " + (t.start + 1) + "–" + (t.start + t.span) + " 周</span>"
            + "<span>周期：" + t.span + " 周</span>"
    };
});
