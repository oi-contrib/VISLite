/* 3D 几何（业务无关）
 * 形状本身一律来自 vislite/geometry（见 lit-geometry.js 的 L.fromGeometry / lit-geometry 里的 VLGeometry 桥接），
 * 这里只留一件库里没有的事：把一条折线的每两相邻点写成一对线段顶点，供 GL_LINES 使用。
 */
(function (global) {

    /**
     * 折线 → 线段顶点（GL_LINES 用）
     * pos / col 是调用方的平铺数组，col 的 stride 为 4（rgba），alpha 默认 1。
     */
    function lineStrip(pos, col, points, color, alpha) {
        var a = alpha == null ? 1 : alpha;
        for (var i = 0; i < points.length - 1; i++) {
            var p = points[i], q = points[i + 1];
            pos.push(p[0], p[1], p[2], q[0], q[1], q[2]);
            col.push(color[0], color[1], color[2], a, color[0], color[1], color[2], a);
        }
    }

    global.WGGeometry = {
        lineStrip: lineStrip
    };
})(window);
