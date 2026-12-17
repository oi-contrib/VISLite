/* 数值与颜色小工具（业务无关）：夹取、插值、混色、色带 */
(function (global) {

    var TAU = Math.PI * 2;

    // 库里统一用的 8 色主色板（RGB 0~1）
    var PALETTE = [
        [0.23, 0.42, 0.96], [0.25, 0.75, 0.56], [0.96, 0.65, 0.14], [0.89, 0.39, 0.36],
        [0.49, 0.42, 0.96], [0.18, 0.66, 0.79], [0.90, 0.55, 0.74], [0.56, 0.75, 0.29]
    ];

    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

    function lerp(a, b, t) { return a + (b - a) * t; }

    function mixColor(a, b, t) {
        return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }

    // 冷暖五段色带：深蓝 → 蓝 → 青绿 → 黄 → 红
    var RAMP = [
        [0.10, 0.18, 0.52], [0.20, 0.50, 0.92], [0.25, 0.82, 0.72],
        [0.98, 0.80, 0.25], [0.86, 0.26, 0.20]
    ];

    function ramp(t) {
        t = clamp(t, 0, 1);
        var k = t * (RAMP.length - 1);
        var i = Math.min(RAMP.length - 2, Math.floor(k));
        return mixColor(RAMP[i], RAMP[i + 1], k - i);
    }

    global.WGColor = {
        TAU: TAU,
        PALETTE: PALETTE,
        clamp: clamp,
        lerp: lerp,
        mixColor: mixColor,
        ramp: ramp
    };
})(window);
