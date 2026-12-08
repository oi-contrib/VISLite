/**
 * 公共工具：直角坐标系（网格 / 轴线 / 刻度 / 轴名）
 * --------------------------------------------------------
 * 适用画笔：Canvas（含 RawCanvas 包装的 2D 上下文）。
 *
 * 注意：SVG 画笔不能直接复用本工具。SVG 的每个图元都要先用
 * appendBoard() / appendEl() 建节点，而且它没有 region、textWidth、
 * clearRect，绘制模型和 Canvas 不同，需要另写 tools/svg/ 下的版本。
 *
 * 用法：
 *   window.drawAxis(painter, {
 *       x: 60, y: 440, width: 640, height: 340,   // 绘图区：左下角坐标 + 宽高
 *       xAxis: { type: "category", data: ['1月', '2月'] },
 *       yAxis: { type: "value", data: [0, 50, 100] },
 *       grid: { color: "#eff3f9", dash: [] },      // 传 false 表示不画网格
 *       axisLine: { color: "#c9d0da" },            // 传 false 表示不画轴线
 *       label: { color: "#70727b", fontSize: 12, formatter: function(value){ return value } },
 *       xName: "月份", yName: "销售额（万元）"        // 可选，轴名
 *   })
 *
 * 返回：
 *   {
 *     x2px: function (valueOrIndex) { ... },  // 数值轴传值，分类轴传序号
 *     y2px: function (valueOrIndex) { ... }
 *   }
 *
 * 说明：分类轴的坐标取「每个分类的中间位置」，和 BarLayout 绘制小矩形的落点一致。
 */
(function () {

    var isValueAxis = function (axis) {
        return !!axis && axis.type === "value";
    };

    // 数值 -> 像素
    var value2px = function (value, data, begin, length) {
        var min = data[0], max = data[data.length - 1];

        if (max === min) return begin + length * 0.5;

        return begin + (value - min) / (max - min) * length;
    };

    // 刻度位置
    var tickPosition = function (axis, index, begin, length) {
        var data = axis.data || [];

        if (isValueAxis(axis)) return value2px(data[index], data, begin, length);

        var step = data.length <= 0 ? length : length / data.length;

        return begin + step * (index + 0.5);
    };

    // 坐标转换（对外）
    var makeScale = function (axis, begin, length) {
        var data = axis.data || [];

        return function (valueOrIndex) {
            if (isValueAxis(axis)) return value2px(valueOrIndex, data, begin, length);

            return tickPosition(axis, valueOrIndex, begin, length);
        };
    };

    window.drawAxis = function (painter, option) {

        var x = option.x, y = option.y, width = option.width, height = option.height;

        var left = x, right = x + width, bottom = y, top = y - height;

        var xAxis = option.xAxis || { type: "category", data: [] };
        var yAxis = option.yAxis || { type: "value", data: [] };

        var labelColor = (option.label && option.label.color) || "#70727b";
        var labelSize = (option.label && option.label.fontSize) || 12;
        var formatter = (option.label && option.label.formatter) || function (value) {
            return String(value);
        };

        var axisLineColor = (option.axisLine && option.axisLine.color) || "#c9d0da";
        var gridColor = (option.grid && option.grid.color) || "#eff3f9";
        var gridDash = (option.grid && option.grid.dash) || [];

        var i, position;

        // 网格（画在轴线下面）
        if (option.grid !== false) {

            painter.config({
                strokeStyle: gridColor,
                lineWidth: 1,
                lineDash: gridDash
            });

            // 分类轴在 x 上：横向网格线；分类轴在 y 上：纵向网格线
            if (!isValueAxis(xAxis)) {
                for (i = 0; i < (yAxis.data || []).length; i++) {
                    position = tickPosition(yAxis, i, bottom, -height);
                    painter.beginPath().moveTo(left, position).lineTo(right, position).stroke();
                }
            } else {
                for (i = 0; i < (xAxis.data || []).length; i++) {
                    position = tickPosition(xAxis, i, left, width);
                    painter.beginPath().moveTo(position, top).lineTo(position, bottom).stroke();
                }
            }

            painter.config({ lineDash: [] });
        }

        // 轴线
        if (option.axisLine !== false) {
            painter.config({
                strokeStyle: axisLineColor,
                lineWidth: 1
            });
            painter.beginPath().moveTo(left, bottom).lineTo(right, bottom).stroke();
            painter.beginPath().moveTo(left, top).lineTo(left, bottom).stroke();
        }

        // 刻度与文字
        painter.config({
            fillStyle: labelColor,
            strokeStyle: axisLineColor,
            fontSize: labelSize,
            textAlign: "center",
            textBaseline: "middle"
        });

        // x 轴
        for (i = 0; i < (xAxis.data || []).length; i++) {
            position = tickPosition(xAxis, i, left, width);

            painter.beginPath().moveTo(position, bottom).lineTo(position, bottom + 4).stroke();

            painter.fillText(formatter(xAxis.data[i]), position, bottom + 16);
        }

        // y 轴
        painter.config({ textAlign: "right" });

        for (i = 0; i < (yAxis.data || []).length; i++) {
            position = tickPosition(yAxis, i, bottom, -height);

            painter.beginPath().moveTo(left - 4, position).lineTo(left, position).stroke();

            painter.fillText(formatter(yAxis.data[i]), left - 9, position);
        }

        // 轴名
        if (option.xName) {
            painter.config({ textAlign: "right", fillStyle: (option.name && option.name.color) || "#9aa0ad" })
                .fillText(option.xName, right, bottom + 34);
        }

        if (option.yName) {
            painter.config({ textAlign: "left", fillStyle: (option.name && option.name.color) || "#9aa0ad" })
                .fillText(option.yName, left, top - 12);
        }

        return {
            x2px: makeScale(xAxis, left, width),
            y2px: makeScale(yAxis, bottom, -height)
        };
    };

})();
