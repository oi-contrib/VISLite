import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "定制雷达图",
    subtitle: "VISLite Canvas · radar",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.radar(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "custom");
    }
});
