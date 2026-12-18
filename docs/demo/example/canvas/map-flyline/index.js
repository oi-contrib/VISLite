import { Canvas, MapCoordinate } from "vislite";

var cities = {
    "南京": [118.78, 32.04],
    "北京": [116.40, 39.90],
    "上海": [121.47, 31.23],
    "广州": [113.26, 23.13],
    "成都": [104.06, 30.67],
    "西安": [108.94, 34.34],
    "哈尔滨": [126.53, 45.80],
    "乌鲁木齐": [87.62, 43.82]
};

var routes = [
    { from: "南京", to: "北京" },
    { from: "南京", to: "上海" },
    { from: "南京", to: "广州" },
    { from: "南京", to: "成都" },
    { from: "南京", to: "西安" },
    { from: "南京", to: "哈尔滨" },
    { from: "南京", to: "乌鲁木齐" }
];

var content = document.getElementById("content");
var painter, width, height, map, geo, routesPixel = [];
var progress = 0;

var quadratic = function (p0, cp, p1, t) {
    var k = 1 - t;
    return [
        k * k * p0[0] + 2 * k * t * cp[0] + t * t * p1[0],
        k * k * p0[1] + 2 * k * t * cp[1] + t * t * p1[1]
    ];
};

var layout = function () {

    width = content.clientWidth;
    height = content.clientHeight;

    map = new MapCoordinate({
        width: width,
        height: height - 70,
        top: 70,
        projection: {
            type: "mercator",
            center: [105, 35]
        }
    });

    // 底图和中国范围内的城市一起参与 bbox 自适应，保证都在画布内
    var cityPoints = [];
    for (var name in cities) cityPoints.push(cities[name]);
    map.setGeos(geo, cityPoints);

    routesPixel = [];
    for (var i = 0; i < routes.length; i++) {

        var from = cities[routes[i].from], to = cities[routes[i].to];
        var p0 = map.use(from[0], from[1]);
        var p1 = map.use(to[0], to[1]);

        var x0 = p0[0], y0 = p0[1];
        var x1 = p1[0], y1 = p1[1];

        var mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
        var dx = x1 - x0, dy = y1 - y0;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;

        // 垂直于连线方向偏移，让弧线向上拱起
        var offset = len * 0.24;
        var cpx = mx - dy / len * offset;
        var cpy = my + dx / len * offset;

        if (cpy > my) {
            cpx = mx + dy / len * offset;
            cpy = my - dx / len * offset;
        }

        routesPixel.push({
            p0: [x0, y0],
            cp: [cpx, cpy],
            p1: [x1, y1],
            name: routes[i].from + " → " + routes[i].to
        });
    }
};

var drawPolygon = function (points) {
    painter.beginPath();
    for (var p = 0; p < points.length; p++) {
        var point = map.use(points[p][0], points[p][1]);
        painter.lineTo(point[0], point[1]);
    }
    painter.closePath().full();
};

var drawMap = function () {

    painter.setRegion("");

    for (var i = 0; i < geo.features.length; i++) {

        var feature = geo.features[i], j, k;

        for (j = 0; j < feature.geometry.coordinates.length; j++) {
            if (feature.geometry.type === "Polygon") {
                drawPolygon(feature.geometry.coordinates[j]);
            } else {
                for (k = 0; k < feature.geometry.coordinates[j].length; k++) {
                    drawPolygon(feature.geometry.coordinates[j][k]);
                }
            }
        }
    }
};

var render = function () {

    var i, t, dot, radius;

    painter.clearRect(0, 0, width, height);

    // 底图
    painter.config({
        fillStyle: "#eef4fd",
        strokeStyle: "#d3e2f6",
        lineWidth: 1
    });
    drawMap();

    // 标题
    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("航线网络", 44, 36)
        .config({ fontWeight: 400, fontSize: 12, fillStyle: "#8c98a8" })
        .fillText("以南京为枢纽 · 光线沿弧线飞行", 44, 60);

    // 弧线
    for (i = 0; i < routesPixel.length; i++) {

        var route = routesPixel[i];

        painter.config({
            strokeStyle: "rgba(255, 159, 67, 0.45)",
            lineWidth: 1.6
        }).beginPath()
            .moveTo(route.p0[0], route.p0[1])
            .quadraticCurveTo(route.cp[0], route.cp[1], route.p1[0], route.p1[1])
            .stroke();

        // 飞行的光点
        t = (progress + i * 0.13) % 1;
        dot = quadratic(route.p0, route.cp, route.p1, t);

        painter.config({
            fillStyle: "rgba(255, 159, 67, 0.9)",
            shadowColor: "rgba(255, 159, 67, 0.9)",
            shadowBlur: 10
        }).beginPath()
            .arc(dot[0], dot[1], 2.6, 0, Math.PI * 2)
            .fill();

        painter.config({ shadowBlur: 0 });
    }

    // 起点与终点
    for (i = 0; i < routesPixel.length; i++) {

        var end = routesPixel[i].p1;
        radius = 3 + 6 * ((progress * 2 + i * 0.1) % 1);

        painter.config({
            fillStyle: "#ffffff",
            strokeStyle: "#ff9f43",
            lineWidth: 1
        }).beginPath().arc(end[0], end[1], 3.2, 0, Math.PI * 2).full();

        painter.config({
            strokeStyle: "rgba(255, 159, 67, " + (0.5 - radius * 0.04) + ")",
            lineWidth: 1
        }).beginPath().arc(end[0], end[1], radius, 0, Math.PI * 2).stroke();
    }

    // 枢纽
    var hub = routesPixel[0].p0;
    painter.config({
        fillStyle: "#ff9f43",
        shadowColor: "rgba(255, 159, 67, 0.8)",
        shadowBlur: 12
    }).beginPath().arc(hub[0], hub[1], 4.5, 0, Math.PI * 2).fill();

    painter.config({
        shadowBlur: 0,
        fillStyle: "#1f2d3d",
        fontSize: 12,
        textAlign: "right",
        textBaseline: "middle"
    }).fillText("南京 · 枢纽", hub[0] - 8, hub[1] + 14);
};

fetch("./data/china.json").then(function (res) {
    if (res.status === 200) return res.json();
}).then(function (res) {

    if (!res) return;

    geo = res;
    layout();
    painter = new Canvas(content);
    render();

    var tick = function () {
        progress += 0.006;
        if (progress > 1) progress -= 1;
        render();
        requestAnimationFrame(tick);
    };
    tick();

    window.addEventListener("resize", function () {
        // 重建画布，避免新坐标画到旧尺寸的缓冲区外
        layout();
        painter = new Canvas(content);
        render();
    });

    window.createChartHover(content, function (x, y) {
        var best = null, bestDist = 12, bestPoint = null;

        for (var i = 0; i < routesPixel.length; i++) {
            var route = routesPixel[i];

            // 沿二次贝塞尔曲线采样，鼠标靠近航线本身即可命中
            for (var s = 0; s <= 28; s++) {
                var p = quadratic(route.p0, route.cp, route.p1, s / 28);
                var dist = Math.sqrt(Math.pow(p[0] - x, 2) + Math.pow(p[1] - y, 2));

                if (dist < bestDist) {
                    bestDist = dist;
                    best = i;
                    bestPoint = p;
                }
            }
        }

        if (best === null) return null;

        var target = routes[best].to;

        return {
            x: bestPoint[0],
            y: bestPoint[1],
            color: "#ff9f43",
            html: "<label>" + routesPixel[best].name + "</label>"
                + "<span>目的地：" + target + "</span>"
                + "<span>经度 " + cities[target][0] + "° / 纬度 " + cities[target][1] + "°</span>"
        };
    });
});
