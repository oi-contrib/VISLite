    import { Canvas, BarLayout, getLoopColors, animation } from "vislite";

    var colors = getLoopColors(10);

    // 原始数据（顺序会被重新排序，颜色跟随数据项，不跟随名次）
    var source = [
        { name: "华为", value: 1280, color: colors[0] },
        { name: "苹果", value: 1160, color: colors[1] },
        { name: "小米", value: 980, color: colors[2] },
        { name: "OPPO", value: 860, color: colors[3] },
        { name: "vivo", value: 780, color: colors[4] },
        { name: "荣耀", value: 640, color: colors[5] },
        { name: "一加", value: 420, color: colors[6] },
        { name: "魅族", value: 320, color: colors[7] },
        { name: "努比亚", value: 160, color: colors[8] },
        { name: "realme", value: 40, color: colors[9] }
    ];

    var mycontent = document.getElementById("content");
    var tooltip = window.createChartTooltip();

    var painter, bar, box, items;

    var fromRects = {}, toRects = {}, rendered = {};
    var deep = 0, stopAnimation = null;

    var hoverName = "";

    // 排序：值大的在上面
    var sortItems = function () {
        items = source.slice().sort(function (a, b) {
            return b.value - a.value;
        });
    };

    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 168,
            right: 76,
            top: 112,
            bottom: 54,
            width: width - 168 - 76,
            height: height - 112 - 54
        };

        var rects = {};

        bar = new BarLayout().setOption({
            x: box.left,
            y: height - box.bottom,
            width: box.width,
            height: box.height,
            category: "yAxis"
        }).use({
            category: items.map(function (item) {
                return item.name;
            }),
            data: items.map(function (item) {
                return item.value;
            })
        });

        for (var i = 0; i < items.length; i++) {
            var node = bar.node[0].bar[i];

            rects[items[i].name] = {
                x: node.x,
                y: node.y,
                width: node.width,
                height: node.height,
                value: node.value,
                rank: i + 1
            };
        }

        return rects;
    };

    var render = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;
        var i, item, to, from, rect, valueText;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("品牌销量排行", box.left, 30)
            .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
            .fillText("单位：万台 · 点击任意柱子可以 +1 并重新排名", box.left, 54);

        // 数值轴（分类轴的字我们自己画，所以不传 data）
        window.drawAxis(painter, {
            x: box.left,
            y: height - box.bottom,
            width: box.width,
            height: box.height,
            xAxis: bar.coordinate.xAxis,
            yAxis: { type: "category", data: [] },
            grid: { color: "#f0f3f9" }
        });

        // 柱子
        for (i = 0; i < items.length; i++) {

            item = items[i];
            to = toRects[item.name];
            from = fromRects[item.name] || { x: to.x, y: to.y, width: 0, height: to.height };

            rect = {
                x: from.x + (to.x - from.x) * deep,
                y: from.y + (to.y - from.y) * deep,
                width: from.width + (to.width - from.width) * deep,
                height: to.height
            };

            rendered[item.name] = rect;

            var isHover = hoverName === item.name;

            painter.setRegion("rank-" + item.name);

            var gradient = painter.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.height)
                .setColor(0, "rgba(255, 255, 255, 0.68)")
                .setColor(1, item.color)
                .value();

            painter.config({
                fillStyle: gradient,
                rectRadius: [3, 3, 3, 3],
                shadowColor: "rgba(31, 45, 61, 0.35)",
                shadowBlur: isHover ? 12 : 0
            }).fillRect(rect.x, rect.y, Math.max(rect.width, 1), rect.height);

            // 名次
            painter.setRegion("").config({
                fillStyle: to.rank <= 3 ? ["#e0a13c", "#8399ae", "#b98b62"][to.rank - 1] : "#b6bfcc",
                fontSize: to.rank <= 3 ? 15 : 13,
                fontWeight: to.rank <= 3 ? 700 : 400,
                textAlign: "center",
                textBaseline: "middle",
                shadowBlur: 0
            }).fillText(to.rank, box.left - 116, rect.y + rect.height * 0.5);

            // 名称
            painter.config({
                fillStyle: "#1f2d3d",
                fontSize: 13,
                fontWeight: 400,
                textAlign: "right"
            }).fillText(item.name, box.left - 16, rect.y + rect.height * 0.5);

            // 数值统一放在柱子右侧，避免浅色柱子上看不清
            valueText = item.value;

            painter.config({
                fillStyle: "#5b6573",
                fontSize: 12,
                fontWeight: 600,
                textAlign: "left"
            }).fillText(valueText, rect.x + rect.width + 10, rect.y + rect.height * 0.5);
        }

        painter.setRegion("");
    };

    var animateTo = function (rects, duration) {
        fromRects = {};
        for (var name in rendered) {
            fromRects[name] = {
                x: rendered[name].x,
                y: rendered[name].y,
                width: rendered[name].width,
                height: rendered[name].height
            };
        }

        toRects = rects;
        deep = 0;

        if (stopAnimation) stopAnimation();

        stopAnimation = animation(function (value) {
            deep = value;
            render();
        }, duration, function () {
            deep = 1;
            render();
        });
    };

    var doit = function () {
        sortItems();

        var rects = layout();
        toRects = rects;

        // 首次进入：从 0 宽度长出来
        fromRects = {};
        for (var name in rects) {
            fromRects[name] = { x: rects[name].x, y: rects[name].y, width: 0, height: rects[name].height };
        }

        painter = new Canvas(mycontent);
        rendered = {};
        deep = 0;

        if (stopAnimation) stopAnimation();

        stopAnimation = animation(function (value) {
            deep = value;
            render();
        }, 700, function () {
            deep = 1;
            render();
        });
    };

    window.addEventListener("resize", doit);
    doit();

    // 交互
    mycontent.addEventListener("mousemove", function (event) {
        if (!painter) return;

        painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

            var name = regionName ? regionName.replace("rank-", "") : "";

            mycontent.style.cursor = name ? "pointer" : "default";

            if (name !== hoverName) {
                hoverName = name;
                render();
            }

            if (!name) {
                tooltip.hide();
                return;
            }

            var item = source.filter(function (dataItem) {
                return dataItem.name === name;
            })[0];

            var rank = 0;
            for (var i = 0; i < items.length; i++) {
                if (items[i].name === name) rank = i + 1;
            }

            tooltip.show(
                "<label>" + name + "</label>" +
                "<span><i style='background:" + item.color + "'></i>销量：" + item.value + " 万台</span>" +
                "<span>当前排名：第 " + rank + " 名</span>",
                event.offsetX, event.offsetY
            );
        });
    });

    mycontent.addEventListener("click", function (event) {
        painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

            var name = regionName ? regionName.replace("rank-", "") : "";
            if (!name) return;

            for (var i = 0; i < source.length; i++) {
                if (source[i].name === name) source[i].value += 1;
            }

            sortItems();

            animateTo(layout(), 480);
        });
    });

    mycontent.addEventListener("mouseleave", function () {
        if (hoverName) {
            hoverName = "";
            render();
        }
        tooltip.hide();
    });
