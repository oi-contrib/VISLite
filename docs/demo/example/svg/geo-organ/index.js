import { SVG } from "vislite";

var K = window.SVGKit;
var content = document.getElementById("content");

var organs = [
    { n: "大脑", dx: 0, dy: -154, r: 18, v: 92, c: "#7c6cf6" },
    { n: "心脏", dx: -12, dy: -58, r: 17, v: 78, c: "#e4635c" },
    { n: "肺", dx: 22, dy: -56, r: 24, v: 64, c: "#2fa9c9" },
    { n: "肝脏", dx: 20, dy: 12, r: 22, v: 71, c: "#c48a5a" },
    { n: "胃", dx: -20, dy: 10, r: 18, v: 55, c: "#f5a623" },
    { n: "肾脏", dx: -36, dy: 42, r: 15, v: 48, c: "#8fbf4a" }
];

function render(kit) {
    var cx = kit.W * 0.42, cy = kit.H * 0.54;

    kit.title("器官数据 · SVG 人体", "用内联路径描绘器官位置与指标");

    // 人体轮廓
    kit.path("M" + (cx - 62) + "," + (cy - 132) + " C" + (cx - 96) + "," + (cy - 108) + " " + (cx - 98) + "," + (cy - 32) + " " + (cx - 62) + "," + (cy + 34) +
        " L" + (cx - 50) + "," + (cy + 112) + " L" + (cx + 52) + "," + (cy + 112) + " L" + (cx + 64) + "," + (cy + 34) +
        " C" + (cx + 104) + "," + (cy - 30) + " " + (cx + 98) + "," + (cy - 108) + " " + (cx + 62) + "," + (cy - 132) + " Z", "#f6dfcf", "#e7c5b1", 1);
    kit.circle(cx, cy - 154, 30, "#f6dfcf", "#e7c5b1", 1);

    organs.forEach(function (o, i) {
        var ox = cx + o.dx, oy = cy + o.dy;

        kit.circle(ox, oy, o.r + 7, K.rgba(o.c, 0.1));
        var disc = kit.circle(ox, oy, o.r, K.rgba(o.c, 0.78), "#fff", 1.4);
        kit.text(ox, oy - 1, String(o.v), 13, "#fff", "middle");
        kit.tip(disc, "<label>" + o.n + "</label><span>健康指数：" + o.v + " / 100</span>");

        // 右侧指标条
        var lx = kit.W - 230, ly = 100 + i * 38;
        kit.circle(lx, ly, 7, o.c);
        kit.text(lx + 15, ly, o.n, 12, "#1f2d3d");
        kit.line(lx + 82, ly, lx + 150, ly, "#dbe2ec", 3);
        kit.line(lx + 82, ly, lx + 82 + o.v * 0.68, ly, o.c, 3);
        kit.text(lx + 165, ly, o.v, 11, "#7d8998", "right");
    });

    kit.text(kit.W - 230, 68, "器官健康指数", 14, "#1f2d3d");
    kit.text(kit.W - 230, 88, "0 - 100", 10.5, "#98a3b1");
}

window.renderSVGExample(content, SVG, { render: render });