import { SVG } from "vislite";

var K = window.SVGKit;
var content = document.getElementById("content");

// 磁盘目录占用，单位：GB
var disk = [
    { name: "Applications", value: 42, c: "#3b6cf6" },
    { name: "Photos", value: 31, c: "#3fbf8f" },
    { name: "Documents", value: 24, c: "#f5a623" },
    { name: "Music", value: 18, c: "#e4635c" },
    { name: "Movies", value: 15, c: "#7c6cf6" },
    { name: "Downloads", value: 12, c: "#2fa9c9" },
    { name: "System", value: 11, c: "#8fbf4a" },
    { name: "Library", value: 9, c: "#e58bbd" },
    { name: "Caches", value: 7, c: "#c48a5a" },
    { name: "Other", value: 5, c: "#9aa6b8" }
];

var total = disk.reduce(function (s, d) { return s + d.value; }, 0);

function render(kit) {
    kit.title("磁盘占用", "按目录体积切分磁盘空间");

    var cx = kit.W / 2, cy = 212, r0 = 48, r1 = 136, a0 = -Math.PI / 2;

    disk.forEach(function (d) {
        var a1 = a0 + d.value / total * K.TAU;

        var seg = kit.ring(cx, cy, r0, r1, a0, a1, d.c, 1);
        kit.tip(seg, "<label>" + d.name + "</label>"
            + "<span>占用：" + d.value + " GB</span>"
            + "<span>占比：" + (d.value / total * 100).toFixed(1) + "%</span>");

        // 每段之间补一条白缝
        kit.line(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1, "#ffffff", 1.2, 1);

        var mid = (a0 + a1) / 2;
        var lx = cx + Math.cos(mid) * (r1 + 16), ly = cy + Math.sin(mid) * (r1 + 16);
        kit.text(lx, ly - 4, d.name, 9, d.c, "middle");
        kit.text(lx, ly + 10, d.value + " GB", 8, "#8c98a8", "middle");

        a0 = a1;
    });

    kit.circle(cx, cy, r0 - 2, "#ffffff");
    kit.text(cx, cy - 8, "已用空间", 10, "#8c98a8", "middle");
    kit.text(cx, cy + 12, total + " GB", 15, "#1f2d3d", "middle", 700);
}

window.renderSVGExample(content, SVG, { render: render });