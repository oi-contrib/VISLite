    import { Canvas, BarLayout, animation } from "vislite";

    var data = {
        category: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
        data: [26, 168, 142, 96, 88, 175, 210, 232, 186, 148, 268, 312]
    };

    var mycontent = document.getElementById("content");
    var tooltip = window.createChartTooltip();

    var painter, bar, box, deepValue = 1, hoverIndex = -1, stopAnimation = null;

    var sum = 0;
    for (var i = 0; i < data.data.length; i++) {
        sum += data.data[i];
    }
    var average = sum / data.data.length;

    // 计算绘图区并求解直方布局
    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 64,
            right: 28,
            top: 92,
            bottom: 52,
            width: width - 64 - 28,
            height: height - 92 - 52
        };

        bar = new BarLayout().setOption({
            x: box.left,
            y: height - box.bottom,
            width: box.width,
            height: box.height
        }).use(data);
    };

    // 绘制
    var render = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;
        var baseline = height - box.bottom;
        var i, barNode, barHeight, gradient, isHover;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("月度销售额", box.left, 30)
            .config({
                fontSize: 12,
                fontWeight: 400,
                fillStyle: "#9aa0ad"
            }).fillText("2026 年 · 单位：万元", box.left, 54);

        // 坐标系
        var scale = window.drawAxis(painter, {
            x: box.left,
            y: baseline,
            width: box.width,
            height: box.height,
            xAxis: bar.coordinate.xAxis,
            yAxis: bar.coordinate.yAxis,
            grid: { color: "#f0f3f9" }
        });

        // 平均值参考线
        var averageY = scale.y2px(average);
        painter.setRegion("").config({
            strokeStyle: "#f0b45f",
            lineWidth: 1,
            lineDash: [5, 5]
        }).beginPath().moveTo(box.left, averageY).lineTo(box.left + box.width, averageY).stroke()
            .config({ lineDash: [] })
            .config({
                fillStyle: "#e09a3e",
                fontSize: 11,
                textAlign: "left",
                textBaseline: "bottom"
            }).fillText("平均 " + average.toFixed(0), box.left + 6, averageY - 5);

        // 柱子
        var nodes = bar.node[0].bar;

        for (i = 0; i < nodes.length; i++) {
            barNode = nodes[i];
            isHover = hoverIndex === i;

            // BarLayout 给出的 height 是负值（以左下角为原点向上画），这里换成正值方便计算
            barHeight = -barNode.height * deepValue;

            if (barHeight <= 0) continue;

            // 每个柱子登记一个区域，名称里带上序号
            painter.setRegion("bar-" + i);

            gradient = painter.createLinearGradient(
                barNode.x, barNode.y - barHeight,
                barNode.x, barNode.y
            ).setColor(0, isHover ? "#8fb2ff" : "#a7c4ff")
                .setColor(1, isHover ? "#3357cf" : "#4a70d8")
                .value();

            painter.config({
                fillStyle: gradient,
                rectRadius: [5, 5, 0, 0],
                shadowColor: "rgba(74, 112, 216, 0.45)",
                shadowBlur: isHover ? 18 : 0
            }).fillRect(barNode.x, barNode.y - barHeight, barNode.width, barHeight);

            // 数值（动画结束后才显示，避免跳动）
            if (deepValue > 0.98) {
                painter.config({
                    fillStyle: isHover ? "#3357cf" : "#5b6573",
                    fontSize: 12,
                    fontWeight: isHover ? 700 : 400,
                    textAlign: "center",
                    textBaseline: "bottom",
                    shadowBlur: 0,
                    rectRadius: []
                }).fillText(data.data[i], barNode.x + barNode.width * 0.5, barNode.y - barHeight - 8);
            }
        }

        painter.setRegion("");
    };

    // 首次进入：柱子从 0 长出来
    var start = function () {
        if (stopAnimation) stopAnimation();

        deepValue = 0;
        stopAnimation = animation(function (deep) {
            deepValue = deep;
            render();
        }, 900, function () {
            deepValue = 1;
            render();
        });
    };

    // 首次进入才播"柱子长出来"，窗口改尺寸时直接出终态，
    // 否则每次拉伸都会重播一遍入场动画，看起来像闪了一下
    var firstRun = true;

    var doit = function () {
        layout();
        painter = new Canvas(mycontent);
        if (firstRun) {
            firstRun = false;
            start();
        } else {
            deepValue = 1;
            render();
        }
    };

    window.addEventListener("resize", doit);
    doit();

    // 交互
    mycontent.addEventListener("mousemove", function (event) {
        if (!painter) return;

        painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

            if (regionName) {
                var index = parseInt(regionName.replace("bar-", ""), 10);

                if (index !== hoverIndex) {
                    hoverIndex = index;
                    render();
                }

                tooltip.show(
                    "<label>" + data.category[index] + "</label>" +
                    "<span><i style='background:#4a70d8'></i>销售额：" + data.data[index] + " 万元</span>" +
                    "<span><i style='background:#f0b45f'></i>与平均相比：" + (data.data[index] >= average ? "+" : "") + (data.data[index] - average).toFixed(0) + "</span>",
                    event.offsetX, event.offsetY
                );
            } else if (hoverIndex >= 0) {
                hoverIndex = -1;
                render();
                tooltip.hide();
            } else {
                tooltip.hide();
            }
        });
    });

    mycontent.addEventListener("mouseleave", function () {
        if (hoverIndex >= 0) {
            hoverIndex = -1;
            render();
        }
        tooltip.hide();
    });
