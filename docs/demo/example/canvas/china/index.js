import { Canvas, MapCoordinate } from "vislite";

var mycontent = document.getElementById("content");
var tooltip = window.createChartTooltip();

// 由西向东的蓝色梯度，让整张图有层次
var ramp = ["#c9dbf8", "#b2cbef", "#99b9e6", "#7fa6dc", "#6792d2", "#5480c4"];

var painter = null, map = null;
var width = 0, height = 0;
var features = null;
var preRegionName;

// 数据实际经纬范围由 MapCoordinate 内部收集，这里不再手算比例

var t, p, i, j, k;

var centerLon = function (feature) {
    var ring = feature.geometry.type == "Polygon"
        ? feature.geometry.coordinates[0]
        : feature.geometry.coordinates[0][0];
    var sum = 0;
    for (var n = 0; n < ring.length; n++) sum += ring[n][0];
    return sum / ring.length;
};

var drawPolygon = function (data) {
    for (t = 0; t < data.length; t++) {
        painter.beginPath();
        for (p = 0; p < data[t].length; p++) {
            var point = map.use(data[t][p][0], data[t][p][1]);
            painter.lineTo(point[0], point[1]);
        }
        painter.closePath().full();
    }
};

var drawRegion = function (feature) {
    painter.setRegion(feature.properties.name);

    for (j = 0; j < feature.geometry.coordinates.length; j++) {
        if (feature.geometry.type == "Polygon") {
            drawPolygon(feature.geometry.coordinates);
        } else {
            for (k = 0; k < feature.geometry.coordinates.length; k++) {
                drawPolygon(feature.geometry.coordinates[k]);
            }
        }
    }
};

var updateView = function (regionName) {
    painter.config({
        fillStyle: '#ffffff'
    }).clearRect(0, 0, width, height);

    // 标题
    painter.config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700
    }).fillText("中国省级行政区", 32, 30)
        .config({
            fontSize: 12,
            fontWeight: 400,
            fillStyle: "#9aa0ad"
        }).fillText("Albers 等积圆锥 · 34 个省级行政区 · 悬停高亮", 32, 54);

    var currentIndex = -1;
    for (i = 0; i < features.length; i++) {
        if (features[i].properties.name == regionName) {
            currentIndex = i;
        } else {
            painter.config({
                fillStyle: features[i].__color || "#c9dbf8",
                strokeStyle: "#ffffff",
                lineWidth: 1,
                shadowBlur: 0
            });
            drawRegion(features[i]);
        }
    }

    if (currentIndex != -1) {
        painter.config({
            fillStyle: "#3b6cf6",
            strokeStyle: "#ffffff",
            lineWidth: 1.2,
            shadowColor: "rgba(59,108,246,0.30)",
            shadowBlur: 14
        });
        drawRegion(features[currentIndex]);
        painter.config({ shadowBlur: 0 });
    }
};

// 按当前容器尺寸重新铺一遍：投影和 bbox 自适应全部交给 MapCoordinate
var mount = function () {
    width = mycontent.clientWidth;
    height = mycontent.clientHeight;

    painter = new Canvas(mycontent);

    map = new MapCoordinate({
        width: width,
        height: height - 96,
        top: 96,
        projection: {
            type: "albersEqualArea",
            standardParallels: [25, 47],
            center: [105, 35]
        }
    });
    map.setGeos({ type: "FeatureCollection", features: features });

    updateView(preRegionName);
};

fetch('./data/china.json').then(function (res) {
    if (res.status === 200) {
        return res.json();
    }
}).then(function (res) {
    features = res.features.slice().sort(function (a, b) {
        return centerLon(a) - centerLon(b);
    });
    for (i = 0; i < features.length; i++) {
        features[i].__color = ramp[Math.min(ramp.length - 1, Math.floor(i / features.length * ramp.length))];
    }

    mount();
    window.onCanvasResize(mount);
});

// 交互只绑一次：painter 换了也只是闭包里的变量指向新画布
mycontent.addEventListener("mousemove", function (event) {
    if (!painter) return;
    painter.getRegion(event.offsetX, event.offsetY).then((regionName) => {
        if (preRegionName != regionName) {
            preRegionName = regionName;

            if (regionName) {
                tooltip.show("<label>" + regionName + "</label><span>省级行政区 · 面积与人口见统计年鉴</span>", event.offsetX, event.offsetY);
            } else {
                tooltip.hide();
            }
            updateView(regionName);
        } else if (regionName) {
            tooltip.show("<label>" + regionName + "</label><span>省级行政区 · 面积与人口见统计年鉴</span>", event.offsetX, event.offsetY);
        }
    });
});

mycontent.addEventListener("mouseleave", function () {
    tooltip.hide();
});
