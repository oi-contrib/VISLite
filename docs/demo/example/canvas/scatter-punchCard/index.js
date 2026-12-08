import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "打卡散点",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.scatter(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "punchCard");
    }
});
