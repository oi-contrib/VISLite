import { Canvas } from "vislite";

var content = document.getElementById("content");

window.renderCanvasExample(content, Canvas, {
    title: "缓动函数",
    subtitle: "五种 easing · 同一时间轴对比",
    badge: "Canvas",
    duration: 1200,
    linear: true,
    draw: function (ctx) {
        window.__canvasChart.line(ctx.p, ctx.w, ctx.h, ctx.state, ctx.addRegion, "easing");
    }
});
