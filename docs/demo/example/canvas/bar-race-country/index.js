import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "动态排名柱",
    subtitle: "VISLite Canvas · bar",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.bar(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "race");
    }
});
