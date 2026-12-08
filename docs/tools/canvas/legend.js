/**
 * 公共工具：图例
 * --------------------------------------------------------
 * 适用画笔：Canvas。依赖 painter.textWidth() 计算文字宽度，
 * SVG 画笔没有这个方法，所以不能跨画笔复用。
 *
 * 用法：
 *   var rects = window.drawLegend(painter, {
 *       items: [{ name: "2025 年", color: "#5470c6" }, { name: "2026 年", color: "#91cc75" }],
 *       x: 60, y: 46,
 *       maxWidth: 640,          // 超宽自动换行，不传表示不换行
 *       active: [true, false],  // 可选，未选中的图例置灰
 *       fontSize: 12, gap: 18, iconSize: 10, color: "#4a4a4a"
 *   });
 *
 *   // 命中测试（mousemove / click 里使用）
 *   var index = window.hitLegend(rects, event.offsetX, event.offsetY);
 *
 * 说明：只有颜色块和文字，不注册区域，交互交给 hitLegend 完成，避免占用区域名额。
 */
(function () {

    window.drawLegend = function (painter, option) {

        var items = option.items || [], rects = [];

        var x = option.x || 0, y = option.y || 0;
        var maxWidth = option.maxWidth || 0;
        var fontSize = option.fontSize || 12;
        var gap = option.gap === void 0 ? 18 : option.gap;
        var iconSize = option.iconSize || 10;
        var color = option.color || "#4a4a4a";
        var active = option.active || [];

        var i, textWidth, itemWidth, isActive, cursorX = x, cursorY = y, lineStartX = x;

        painter.config({
            fontSize: fontSize,
            textBaseline: "middle",
            textAlign: "left"
        });

        for (i = 0; i < items.length; i++) {

            textWidth = painter.textWidth(items[i].name);
            itemWidth = iconSize + 6 + textWidth;

            // 换行
            if (maxWidth && cursorX > lineStartX && cursorX + itemWidth > lineStartX + maxWidth) {
                cursorX = lineStartX;
                cursorY += fontSize + 14;
            }

            isActive = active.length <= 0 || active[i];

            rects.push({
                index: i,
                name: items[i].name,
                x: cursorX - 2,
                y: cursorY - fontSize + 1,
                w: itemWidth + 6,
                h: fontSize + 4
            });

            painter.config({
                fillStyle: isActive ? items[i].color : "#d9dee8",
                rectRadius: [2]
            }).fillRect(cursorX, cursorY - iconSize / 2, iconSize, iconSize)
                .config({
                    fillStyle: isActive ? color : "#c3c9d4",
                    rectRadius: [],
                    textAlign: "left"
                }).fillText(items[i].name, cursorX + iconSize + 6, cursorY);

            cursorX += itemWidth + gap;
        }

        return rects;
    };

    window.hitLegend = function (rects, x, y) {
        for (var i = 0; i < rects.length; i++) {
            var rect = rects[i];
            if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
                return i;
            }
        }
        return -1;
    };

})();
