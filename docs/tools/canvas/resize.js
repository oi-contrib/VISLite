/**
 * 画布类示例的窗口自适应：尺寸变化后按新尺寸重画。
 *
 * 用法：
 *   window.onCanvasResize(function () {
 *       mount();   // 重新 new Canvas(...) + layout() + 画一帧终态
 *   });
 *
 * 说明：
 *   - 拖窗口边缘会连续触发 resize，这里统一去抖（默认 140ms），只在停下来后执行一次；
 *   - 连续多次触发只会执行最后一次，不会出现"每拖一下重画一次"的抖动；
 *   - 业务代码仍在各自的 index.js 里，这个文件只管"什么时候该重画"。
 */
(function (global) {
    function onCanvasResize(handler, delay) {
        var timer = 0;
        var wait = delay == null ? 140 : delay;

        global.addEventListener("resize", function () {
            clearTimeout(timer);
            timer = setTimeout(function () {
                timer = 0;
                handler();
            }, wait);
        });
    }

    global.onCanvasResize = onCanvasResize;
})(window);
