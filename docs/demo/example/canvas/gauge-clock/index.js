import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "时钟仪表盘",
    subtitle: "VISLite Canvas · gauge",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.gauge(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "clock");
    }
});
