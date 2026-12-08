import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "笛卡尔热力图",
    subtitle: "VISLite Canvas · heatmap",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.heatmap(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "cartesian");
    }
});
