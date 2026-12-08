import { SVG } from "vislite";

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var cx = width * 0.5, cy = height * 0.56;
var r0 = 52, r1 = 110, r2 = 190;
var groups = [
    { name: "产品", color: "#3f6cf6", parts: [["硬件", 58, "#6f90ff"], ["软件", 42, "#9db6ff"]] },
    { name: "服务", color: "#3fbf8f", parts: [["运维", 55, "#6fd6b2"], ["咨询", 45, "#9fe4c9"]] },
    { name: "渠道", color: "#f5a623", parts: [["直营", 62, "#f7b95a"], ["分销", 38, "#facd88"]] },
    { name: "其他", color: "#8b93a7", parts: [["生态", 48, "#a8b0c0"], ["投资", 52, "#c7cdd9"]] }
];
var start = -90;

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("两层旭日图", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("一级业务 / 二级构成", 44, 60);

var innerSweep = 360 / groups.length;
for (var i = 0; i < groups.length; i++) {
    painter.config({ fillStyle: groups[i].color })
        .appendBoard("arc").fillArc(cx, cy, r0, r1, start + 2, innerSweep - 4);

    var subStart = start;
    for (var j = 0; j < groups[i].parts.length; j++) {
        var sweep = innerSweep * groups[i].parts[j][1] / 100;
        painter.config({ fillStyle: groups[i].parts[j][2] })
            .appendBoard("arc").fillArc(cx, cy, r1 + 3, r2, subStart + 2, sweep - 4);
        subStart += sweep;
    }
    start += innerSweep;
}

painter.config({ fillStyle: "#ffffff" }).appendEl("circle").fillCircle(cx, cy, r0 - 1);

var lx = width - 210, ly = cy - 58;
groups.forEach(function (g, k) {
    painter.config({ fillStyle: g.color }).appendEl("circle").fillCircle(lx, ly + k * 30, 5);
    painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "left" })
        .appendEl("text").fillText(g.name, lx + 16, ly + k * 30 + 4);
});

window.createChartHover(content, function (x, y) {
    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < r0 || dist > r2) return null;

    var rel = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    var gi = Math.floor(rel / innerSweep);
    var group = groups[gi];
    var base = gi * innerSweep;
    var anchorR, anchorDeg, label, detail, color;

    if (dist <= r1) {
        anchorR = (r0 + r1) / 2;
        anchorDeg = base + innerSweep / 2;
        label = group.name + "业务";
        detail = "占全部 25%";
        color = group.color;
    } else {
        var sub = rel - base;
        var acc = 0, part = null, subMid = 0;

        for (var j = 0; j < group.parts.length; j++) {
            var sweep = innerSweep * group.parts[j][1] / 100;
            if (sub >= acc && sub < acc + sweep) {
                part = group.parts[j];
                subMid = acc + sweep / 2;
                break;
            }
            acc += sweep;
        }

        if (!part) return null;

        anchorR = (r1 + r2) / 2;
        anchorDeg = base + subMid;
        label = group.name + " · " + part[0];
        detail = "占本组 " + part[1] + "%";
        color = part[2];
    }

    var rad = (anchorDeg - 90) * Math.PI / 180;

    return {
        x: cx + Math.cos(rad) * anchorR,
        y: cy + Math.sin(rad) * anchorR,
        color: color,
        html: "<label>" + label + "</label>"
            + "<span>" + detail + "</span>"
            + "<span>约占全部 " + Math.round((dist <= r1 ? 25 : 25 * parseInt(detail.match(/\d+/)[0]) / 100)) + "%</span>"
    };
});

