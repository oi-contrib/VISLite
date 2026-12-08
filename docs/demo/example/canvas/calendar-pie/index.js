import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "日历饼图",
    subtitle: "VISLite Canvas · pie",
    badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        window.__canvasChart.pie(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "calendar");
    }
});
