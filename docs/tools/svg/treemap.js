/* 矩形树图通用布局（squarified 近似）：只做面积切分，不含任何业务数据 */
(function (global) {

    // items: [{ value }]，box: { x, y, w, h } → 原地写入每个 item 的 x / y / w / h
    function layout(items, box) {
        function split(list, area) {
            if (!list.length) return;
            if (list.length === 1) {
                list[0].x = area.x; list[0].y = area.y; list[0].w = area.w; list[0].h = area.h;
                return;
            }
            var sum = 0, half = 0, cut = 1;
            list.forEach(function (i) { sum += i.value; });
            for (var k = 0; k < list.length - 1; k++) {
                half += list[k].value;
                if (half >= sum / 2) { cut = k + 1; break; }
            }
            var a = list.slice(0, cut), b = list.slice(cut);
            var av = 0; a.forEach(function (i) { av += i.value; });
            if (area.w >= area.h) {
                var aw = area.w * av / sum;
                split(a, { x: area.x, y: area.y, w: aw, h: area.h });
                split(b, { x: area.x + aw, y: area.y, w: area.w - aw, h: area.h });
            } else {
                var ah = area.h * av / sum;
                split(a, { x: area.x, y: area.y, w: area.w, h: ah });
                split(b, { x: area.x, y: area.y + ah, w: area.w, h: area.h - ah });
            }
        }

        var sorted = items.slice().sort(function (a, b) { return b.value - a.value; });
        split(sorted, { x: box.x, y: box.y, w: box.w, h: box.h });
        items.forEach(function (i) {
            sorted.forEach(function (s) { if (s === i) { i.x = s.x; i.y = s.y; i.w = s.w; i.h = s.h; } });
        });
        return items;
    }

    global.SVGTreemap = { layout: layout };

})(window);
