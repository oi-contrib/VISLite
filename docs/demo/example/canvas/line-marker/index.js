import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
var temps = [32, 48, 42, 28, 55, 44, 60];

function draw(ctx) {
    var p = ctx.p, h = ctx.h, state = ctx.state;
    var box = { left: 76, right: 42, top: 92, bottom: h - 48 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var scale = K.axis(p, box, labels, 20, 100, { ySteps: 4 });

    var xOf = function (i) { return box.left + box.width * i / (temps.length - 1); };

    // 折线下方一层很淡的渐变
    var grad = p.createLinearGradient(0, box.top, 0, box.bottom).setColor(0, "#5b8cff22").setColor(1, "#5b8cff00").value();
    p.beginPath();
    for (var i = 0; i < temps.length; i++) p.lineTo(xOf(i), scale(temps[i]));
    p.lineTo(box.left + box.width, box.bottom).lineTo(box.left, box.bottom).closePath();
    p.config({ fillStyle: grad }).fill();

    p.config({ strokeStyle: "#5b8cff", lineWidth: 2.4 }).beginPath();
    for (i = 0; i < temps.length; i++) {
        if (i === 0) p.moveTo(xOf(i), scale(temps[i])); else p.lineTo(xOf(i), scale(temps[i]));
    }
    p.stroke();

    for (i = 0; i < temps.length; i++) {
        var id = "pt-" + i;
        var hovered = state.hover === id;
        ctx.addRegion(id, "<label>温度 " + temps[i] + "°</label><span>" + labels[i] + "</span>");
        p.setRegion(id)
            .config({ fillStyle: "#ffffff", strokeStyle: "#5b8cff", lineWidth: 2 })
            .fullCircle(xOf(i), scale(temps[i]), hovered ? 7 : 5)
            .setRegion("");
    }
}

window.renderCanvasExample(content, Canvas, {
    title: "未来一周气温",
    subtitle: "VISLite Canvas · line",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});