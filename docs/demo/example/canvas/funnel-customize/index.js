import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "定制漏斗",
    subtitle: "VISLite Canvas · funnel",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.funnel(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "custom");
    }
});
