import MapCoordinate from "../../src/coordinate/MapCoordinate"

const DEG = Math.PI / 180

// 经纬度矩形 [100,120] x [20,40] 的 FeatureCollection
function rectangleGeoJson() {
    return {
        type: "FeatureCollection",
        features: [{
            type: "Feature",
            properties: { name: "rect" },
            geometry: {
                type: "Polygon",
                coordinates: [[
                    [100, 20], [120, 20], [120, 40], [100, 40], [100, 20]
                ]]
            }
        }]
    }
}

function gridPoints(lon0: number, lon1: number, lat0: number, lat1: number, step = 2) {
    const pts: Array<[number, number]> = []
    for (let lon = lon0; lon <= lon1; lon += step) {
        for (let lat = lat0; lat <= lat1; lat += step) {
            pts.push([lon, lat])
        }
    }
    return pts
}

describe("MapCoordinate bbox 自适应 fit", function () {

    it("setConfig 早于 setGeos 不崩溃，未设数据时 use 抛错", function () {
        const mc = new MapCoordinate()

        expect(() => mc.setConfig({ width: 500, height: 400 })).not.toThrow()

        let error: Error | null = null
        try {
            mc.use(107, 36)
        } catch (e) {
            error = e as Error
        }
        expect(error).not.toBeNull()
        expect(error!.message).toContain("Geographic data not set")
    })

    it("setGeos 后所有点落在画布内，且 bbox 几何中心对齐画布中心", function () {
        const width = 400, height = 300
        const mc = new MapCoordinate({ width, height, left: 0, top: 0 })
        mc.setGeos(rectangleGeoJson())

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity

        for (const [lon, lat] of gridPoints(100, 120, 20, 40)) {
            const [x, y] = mc.use(lon, lat)
            expect(x).toBeGreaterThanOrEqual(-1e-4)
            expect(x).toBeLessThanOrEqual(width + 1e-4)
            expect(y).toBeGreaterThanOrEqual(-1e-4)
            expect(y).toBeLessThanOrEqual(height + 1e-4)

            minX = Math.min(minX, x); maxX = Math.max(maxX, x)
            minY = Math.min(minY, y); maxY = Math.max(maxY, y)
        }

        expect((minX + maxX) / 2).toBeCloseTo(width / 2, 4)
        expect((minY + maxY) / 2).toBeCloseTo(height / 2, 4)
    })

    it("left/top 偏移生效，输出仍是 [x,y] 二元组", function () {
        const mc = new MapCoordinate({ width: 400, height: 300, left: 80, top: 60 })
        mc.setGeos(rectangleGeoJson())

        const result = mc.use(110, 30)
        expect(result.length).toBe(2)
        const [x, y] = result
        expect(x).toBeGreaterThan(80)
        expect(y).toBeGreaterThan(60)
        expect(x).toBeLessThan(480)
        expect(y).toBeLessThan(360)
    })

    it("screenToLonlat 可把屏幕坐标反算回经纬度（默认 Equirectangular）", function () {
        const mc = new MapCoordinate({ width: 400, height: 300 })
        mc.setGeos(rectangleGeoJson())

        const cases: Array<[number, number]> = [[105, 25], [110, 30], [115, 35], [100, 20], [120, 40]]
        for (const [lon, lat] of cases) {
            const [x, y] = mc.use(lon, lat)
            const [rlon, rlat] = mc.screenToLonlat!(x, y)
            expect(rlon).toBeCloseTo(lon, 5)
            expect(rlat).toBeCloseTo(lat, 5)
        }
    })

    it("api=eoap 直接使用 Eoap（球极），同样支持逆投影", function () {
        const mc = new MapCoordinate({ width: 400, height: 300, api: "eoap" })
        mc.setGeos(rectangleGeoJson())

        const [x, y] = mc.use(110, 30)
        const [lon, lat] = mc.screenToLonlat!(x, y)
        expect(lon).toBeCloseTo(110, 4)
        expect(lat).toBeCloseTo(30, 4)
    })

    it("Albers：projection 配置透传、fit 居中与 screenToLonlat 往返", function () {
        const type = "albersEqualArea"
        {
            const mc = new MapCoordinate({
                width: 400,
                height: 300,
                projection: {
                    type,
                    standardParallels: [25, 47],
                    centralMeridian: 105,
                    latitudeOfOrigin: 0
                }
            })
            mc.setGeos(rectangleGeoJson())

            const cases: Array<[number, number]> = [
                [105, 25], [110, 30], [115, 35], [100, 20], [120, 40]
            ]
            for (const [lon, lat] of cases) {
                const [x, y] = mc.use(lon, lat)
                expect(x).toBeGreaterThanOrEqual(-1e-4)
                expect(x).toBeLessThanOrEqual(400 + 1e-4)
                expect(y).toBeGreaterThanOrEqual(-1e-4)
                expect(y).toBeLessThanOrEqual(300 + 1e-4)

                const [rlon, rlat] = mc.screenToLonlat!(x, y)
                expect(rlon).toBeCloseTo(lon, 4)
                expect(rlat).toBeCloseTo(lat, 4)
            }
        }
    })

    it("coordTransform 在收集与投影时都被调用", function () {
        const transform = jasmine.createSpy("transform")
            .and.callFake((lon: number, lat: number) => [lon + 1, lat])

        const mc = new MapCoordinate({ coordTransform: transform })
        mc.setGeos(rectangleGeoJson())

        const callsAfterGeos = transform.calls.count()
        expect(callsAfterGeos).toBeGreaterThan(0)

        mc.use(110, 30)
        expect(transform.calls.count()).toBeGreaterThan(callsAfterGeos)
    })

    it("支持 Point/LineString/Polygon/FeatureCollection/裸坐标等多种输入", function () {
        const inputs = [
            { type: "Point", coordinates: [105, 30] },
            { type: "LineString", coordinates: [[100, 20], [110, 30], [120, 40]] },
            {
                type: "Polygon",
                coordinates: [[[100, 20], [120, 20], [120, 40], [100, 40], [100, 20]]]
            },
            {
                type: "MultiPolygon",
                coordinates: [
                    [[[100, 20], [120, 20], [120, 40], [100, 40], [100, 20]]],
                    [[[121, 25], [122, 25], [122, 26], [121, 26], [121, 25]]]
                ]
            },
            {
                type: "FeatureCollection",
                features: [{
                    type: "Feature",
                    properties: {},
                    geometry: { type: "Point", coordinates: [105, 30] }
                }]
            },
            [[100, 20], [120, 40]]
        ]

        for (const geo of inputs) {
            const mc = new MapCoordinate({ width: 400, height: 300 })
            expect(() => mc.setGeos(geo)).not.toThrow()
            expect(() => mc.use(105, 30)).not.toThrow()
        }
    })

    it("fit:false 时不做自适应缩放，使用投影自身尺度", function () {
        const mc = new MapCoordinate({
            width: 400,
            height: 300,
            fit: false,
            projection: { type: "mercator", earthRadius: 1, center: [110, 30] }
        })
        mc.setGeos(rectangleGeoJson())

        // 不 fit 时投影中心落在画布中心 (200,150)；R=1 下 1° 经度约 0.01745 弧度，
        // 不会被放大成几百像素
        const [x] = mc.use(111, 30)
        expect(x).toBeCloseTo(200 + DEG, 4)
    })

    it("setConfig 改变 width 后按新尺寸重新 fit", function () {
        const mc = new MapCoordinate({ width: 400, height: 300 })
        mc.setGeos(rectangleGeoJson())

        const before = mc.use(110, 30)
        mc.setConfig({ width: 800, height: 600 })
        const after = mc.use(110, 30)

        // 画布中心从 (200,150) 变为 (400,300)，且缩放更大
        expect(after[0]).not.toBeCloseTo(before[0], 2)
        expect(after[1]).not.toBeCloseTo(before[1], 2)
    })
})
