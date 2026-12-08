    import { Canvas, ruler, getLoopColors, animation } from "vislite";

    var category = ["Q1", "Q2", "Q3", "Q4"];

    var series = [
        { name: "手机", data: [620, 720, 780, 820] },
        { name: "平板", data: [420, 620, 720, 780] },
        { name: "配件", data: [160, 260, 300, 400] }
    ];

    var colors = getLoopColors(series.length);

    var mycontent = document.getElementById("content");
    var tooltip = window.createChartTooltip();

    var painter, box, rulerData, unitHeight, legendRects;

    var visible = [true, true, true];
    var factors = [1, 1, 1];
    var fromFactors = [1, 1, 1];
    var stopAnimation = null;

    var hoverKey = "";

    // 堆叠图的刻度尺要按「合计」求解，不能用单个系列的最大值
    var maxTotal = 0;
    for (var i = 0; i < category.length; i++) {
        var total = 0;
        for (var j = 0; j < series.length; j++) total += series[j].data[i];
        if (total > maxTotal) maxTotal = total;
    }

    rulerData = ruler(maxTotal, 0, 5);

    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 64,
            right: 28,
            top: 112,
            bottom: 52,
            width: width - 64 - 28,
            height: height - 112 - 52
        };

        unitHeight = box.height / (rulerData[rulerData.length - 1] - rulerData[0]);
    };

    var render = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;
        var baseline = height - box.bottom;
        var slot = box.width / category.length;
        var barWidth = slot * 0.5;
        var i, j, h, x, y, offset, total, topIndex, isHover, key;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("各产品线季度收入", box.left, 30)
            .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
            .fillText("单位：万元 · 点击图例可显示 / 隐藏系列", box.left, 54);

        // 坐标系
        window.drawAxis(painter, {
            x: box.left,
            y: baseline,
            width: box.width,
            height: box.height,
            xAxis: { type: "category", data: category },
            yAxis: { type: "value", data: rulerData },
            grid: { color: "#f0f3f9" }
        });

        // 图例
        legendRects = window.drawLegend(painter, {
            items: series.map(function (item, index) {
                return { name: item.name, color: colors[index] };
            }),
            x: box.left,
            y: 92,
            maxWidth: box.width,
            active: visible
        });

        // 柱子
        for (i = 0; i < category.length; i++) {

            // 悬浮整列时铺一层很淡的底色
            if (hoverKey && hoverKey.split("-")[1] === String(i)) {
                painter.setRegion("").config({
                    fillStyle: "rgba(84, 112, 198, 0.05)",
                    rectRadius: []
                }).fillRect(box.left + slot * i, baseline - box.height, slot, box.height);
            }

            // 找到当前最上面的可见系列，只有它需要圆角
            topIndex = -1;
            for (j = 0; j < series.length; j++) {
                if (factors[j] > 0.01) topIndex = j;
            }

            offset = 0;
            total = 0;

            for (j = 0; j < series.length; j++) {

                h = series[j].data[i] * unitHeight * factors[j];

                if (visible[j]) total += series[j].data[i];

                if (h <= 0) continue;

                x = box.left + slot * i + (slot - barWidth) * 0.5;
                y = baseline - offset - h;
                key = j + "-" + i;
                isHover = hoverKey === key;

                painter.setRegion("seg-" + key);

                painter.config({
                    fillStyle: isHover ? "#ffffff" : colors[j],
                    rectRadius: j === topIndex ? [4, 4, 0, 0] : [],
                    shadowColor: "rgba(31, 45, 61, 0.4)",
                    shadowBlur: isHover ? 14 : 0
                }).fillRect(x, y, barWidth, h);

                // 悬浮时把原来的颜色再盖一层，保留一点白色描边
                if (isHover) {
                    painter.config({
                        fillStyle: colors[j],
                        rectRadius: j === topIndex ? [4, 4, 0, 0] : [],
                        shadowBlur: 0
                    }).fillRect(x + 1, y + 1, barWidth - 2, h - 2);
                }

                offset += h;
            }

            // 合计
            if (total > 0) {
                painter.setRegion("").config({
                    fillStyle: "#5b6573",
                    fontSize: 12,
                    textAlign: "center",
                    textBaseline: "bottom",
                    shadowBlur: 0
                }).fillText(total, box.left + slot * (i + 0.5), baseline - offset - 9);
            }
        }

        painter.setRegion("");
    };

    var animateTo = function (targets, duration) {
        fromFactors = factors.slice();

        if (stopAnimation) stopAnimation();

        stopAnimation = animation(function (deep) {
            for (var k = 0; k < factors.length; k++) {
                factors[k] = fromFactors[k] + (targets[k] - fromFactors[k]) * deep;
            }
            render();
        }, duration, function () {
            factors = targets.slice();
            render();
        });
    };

    var toggle = function (index) {
        visible[index] = !visible[index];

        var targets = [];
        for (var k = 0; k < series.length; k++) targets[k] = visible[k] ? 1 : 0;

        animateTo(targets, 320);
    };

    var doit = function () {
        layout();
        painter = new Canvas(mycontent);

        visible = [true, true, true];
        factors = [0, 0, 0];
        fromFactors = [0, 0, 0];

        render();
        animateTo([1, 1, 1], 700);
    };

    window.addEventListener("resize", doit);
    doit();

    // 交互
    mycontent.addEventListener("mousemove", function (event) {
        if (!painter) return;

        var legendIndex = window.hitLegend(legendRects, event.offsetX, event.offsetY);
        mycontent.style.cursor = legendIndex >= 0 ? "pointer" : "default";

        painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

            var key = regionName ? regionName.replace("seg-", "") : "";

            if (key !== hoverKey) {
                hoverKey = key;
                render();
            }

            if (!key) {
                tooltip.hide();
                return;
            }

            var parts = key.split("-");
            var categoryIndex = parseInt(parts[1], 10);

            var html = "<label>" + category[categoryIndex] + "</label>";
            for (var j = 0; j < series.length; j++) {
                if (!visible[j]) continue;
                html += "<span><i style='background:" + colors[j] + "'></i>" + series[j].name + "：" + series[j].data[categoryIndex] + "</span>";
            }

            html += "<span><i style='background:#1f2d3d'></i>合计：" + (series[0].data[categoryIndex] + series[1].data[categoryIndex] + series[2].data[categoryIndex]) + "</span>";

            tooltip.show(html, event.offsetX, event.offsetY);
        });
    });

    mycontent.addEventListener("click", function (event) {
        var legendIndex = window.hitLegend(legendRects, event.offsetX, event.offsetY);
        if (legendIndex >= 0) toggle(legendIndex);
    });

    mycontent.addEventListener("mouseleave", function () {
        if (hoverKey) {
            hoverKey = "";
            render();
        }
        tooltip.hide();
    });
