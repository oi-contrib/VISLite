import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "未来一周气温",
    subtitle: "VISLite Canvas · line",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.line(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "marker");
    }
});
