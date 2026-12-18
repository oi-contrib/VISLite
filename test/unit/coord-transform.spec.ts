import coordTransform, {
    isOutOfChina,
    wgs84ToGcj02,
    gcj02ToWgs84,
    gcj02ToBd09,
    bd09ToGcj02,
    wgs84ToBd09,
    bd09ToWgs84,
    transformGeoJSON
} from "../../src/coordTransform"

const DEG = Math.PI / 180

// 独立参考实现 coordtransform@2.1.2 计算的公开样例（保留 8 位小数）
// [WGS84 经度, 纬度] -> [GCJ02 经度, 纬度] / [BD09 经度, 纬度]
const REFERENCE: Array<{
    name: string
    wgs: [number, number]
    gcj: [number, number]
    bd: [number, number]
}> = [
    {
        name: "北京",
        wgs: [116.404, 39.915],
        gcj: [116.4102445, 39.91640428],
        bd: [116.41662724, 39.92269955]
    },
    {
        name: "上海",
        wgs: [121.4737, 31.2304],
        gcj: [121.47822306, 31.22845774],
        bd: [121.48478147, 31.23431059]
    },
    {
        name: "广州",
        wgs: [113.2644, 23.1291],
        gcj: [113.26972959, 23.12642334],
        bd: [113.27615075, 23.13271126]
    },
    {
        name: "成都",
        wgs: [104.0668, 30.5728],
        gcj: [104.06930548, 30.57034614],
        bd: [104.07578296, 30.57635186]
    },
    {
        name: "武汉",
        wgs: [114.3055, 30.5928],
        gcj: [114.31094489, 30.59039056],
        bd: [114.31751268, 30.59609993]
    }
]

describe("CoordTransform 坐标加密转换", function () {

    it("WGS84→GCJ02 与独立参考实现一致（公开城市样例）", function () {
        for (const c of REFERENCE) {
            const [lng, lat] = wgs84ToGcj02(c.wgs[0], c.wgs[1])
            expect(lng).toBeCloseTo(c.gcj[0], 6)
            expect(lat).toBeCloseTo(c.gcj[1], 6)
        }
    })

    it("GCJ02→BD09 与独立参考实现一致", function () {
        for (const c of REFERENCE) {
            const [lng, lat] = gcj02ToBd09(c.gcj[0], c.gcj[1])
            expect(lng).toBeCloseTo(c.bd[0], 6)
            expect(lat).toBeCloseTo(c.bd[1], 6)
        }
    })

    it("中国大陆境内存在百米级偏移，且方向符合常见规律", function () {
        const [lng, lat] = wgs84ToGcj02(116.404, 39.915)
        const dLng = lng - 116.404
        const dLat = lat - 39.915
        // 约 0.001~0.02 度（百米到公里级），北京经度方向为正
        expect(Math.abs(dLng)).toBeGreaterThan(0.001)
        expect(Math.abs(dLng)).toBeLessThan(0.02)
        expect(Math.abs(dLat)).toBeGreaterThan(0.0005)
        expect(Math.abs(dLat)).toBeLessThan(0.02)
        expect(dLng).toBeGreaterThan(0)
    })

    it("GCJ02→WGS84 迭代反算：WGS→GCJ→WGS 往返误差 < 1e-9 度", function () {
        for (const c of REFERENCE) {
            const [gLng, gLat] = wgs84ToGcj02(c.wgs[0], c.wgs[1])
            const [wLng, wLat] = gcj02ToWgs84(gLng, gLat)
            expect(wLng).toBeCloseTo(c.wgs[0], 8)
            expect(wLat).toBeCloseTo(c.wgs[1], 8)
        }
    })

    it("GCJ02↔BD09 往返（BD 逆变换为亚米级近似，非严格互逆）", function () {
        for (const c of REFERENCE) {
            const [bLng, bLat] = gcj02ToBd09(c.gcj[0], c.gcj[1])
            const [gLng, gLat] = bd09ToGcj02(bLng, bLat)
            // 百度正逆公式中三角函数分别作用于加/减常数后的坐标，
            // 固有残差约 1e-6 度（~0.1m），精度 5（容差 5e-6 度）
            expect(gLng).toBeCloseTo(c.gcj[0], 5)
            expect(gLat).toBeCloseTo(c.gcj[1], 5)
        }
    })

    it("WGS84→BD09→WGS84 全链路往返（误差主要来自 BD 逆近似）", function () {
        for (const c of REFERENCE) {
            const [bLng, bLat] = wgs84ToBd09(c.wgs[0], c.wgs[1])
            const [wLng, wLat] = bd09ToWgs84(bLng, bLat)
            expect(wLng).toBeCloseTo(c.wgs[0], 5)
            expect(wLat).toBeCloseTo(c.wgs[1], 5)
        }
    })

    it("境外坐标不偏移（纽约/伦敦/东京）", function () {
        const abroad: Array<[number, number]> = [
            [-74.006, 40.7128],
            [-0.1276, 51.5074],
            [139.6917, 35.6895]
        ]
        for (const [lng, lat] of abroad) {
            expect(isOutOfChina(lng, lat)).toBe(true)
            const [gLng, gLat] = wgs84ToGcj02(lng, lat)
            expect(gLng).toBe(lng)
            expect(gLat).toBe(lat)
            const [wLng, wLat] = gcj02ToWgs84(lng, lat)
            expect(wLng).toBe(lng)
            expect(wLat).toBe(lat)
        }
    })

    it("isOutOfChina 边界按严格不等号判定", function () {
        // 恰好落在边界上视为境外（公式为开区间）
        expect(isOutOfChina(73.66, 39.9)).toBe(true)
        expect(isOutOfChina(135.05, 39.9)).toBe(true)
        expect(isOutOfChina(100, 3.86)).toBe(true)
        expect(isOutOfChina(100, 53.55)).toBe(true)
        // 境内
        expect(isOutOfChina(100, 30)).toBe(false)
    })

    it("transformGeoJSON 递归转换各类几何且不修改输入", function () {
        const input: any = {
            type: "FeatureCollection",
            features: [
                {
                    type: "Feature",
                    properties: { name: "point" },
                    geometry: { type: "Point", coordinates: [116.404, 39.915] }
                },
                {
                    type: "Feature",
                    properties: {},
                    geometry: {
                        type: "LineString",
                        coordinates: [
                            [116.4, 39.9],
                            [116.5, 39.95]
                        ]
                    }
                },
                {
                    type: "Feature",
                    properties: {},
                    geometry: {
                        type: "Polygon",
                        coordinates: [
                            [
                                [116.4, 39.9],
                                [116.5, 39.9],
                                [116.5, 40.0],
                                [116.4, 39.9]
                            ]
                        ]
                    }
                }
            ]
        }

        const output: any = transformGeoJSON(input, wgs84ToGcj02)

        // Point 被转换
        const point = output.features[0].geometry.coordinates
        expect(point[0]).toBeCloseTo(116.4102445, 5)
        expect(point[1]).toBeCloseTo(39.91640428, 5)

        // LineString / Polygon 嵌套坐标被递归转换
        const [lineLng] = wgs84ToGcj02(116.4, 39.9)
        const [ringLng] = wgs84ToGcj02(116.5, 39.9)
        const line = output.features[1].geometry.coordinates
        expect(line[0][0]).toBeCloseTo(lineLng, 5)
        const ring = output.features[2].geometry.coordinates[0]
        expect(ring[1][0]).toBeCloseTo(ringLng, 5)

        // 输入未被修改
        expect(input.features[0].geometry.coordinates[0]).toBe(116.404)
        expect(input.features[1].geometry.coordinates[0][0]).toBe(116.4)

        // 保留第三维高度
        const withZ = transformGeoJSON(
            { type: "Point", coordinates: [116.404, 39.915, 100] },
            wgs84ToGcj02
        )
        expect(withZ.coordinates[2]).toBe(100)
    })

    it("transformGeoJSON 支持 GeometryCollection 与裸坐标数组", function () {
        const gc = {
            type: "GeometryCollection",
            geometries: [
                { type: "Point", coordinates: [116.404, 39.915] },
                { type: "Point", coordinates: [121.4737, 31.2304] }
            ]
        }
        const out: any = transformGeoJSON(gc, wgs84ToGcj02)
        expect(out.geometries[0].coordinates[0]).toBeCloseTo(116.4102445, 5)
        expect(out.geometries[1].coordinates[0]).toBeCloseTo(121.47822306, 5)

        const bare: any = transformGeoJSON([116.404, 39.915], wgs84ToGcj02)
        expect(bare[0]).toBeCloseTo(116.4102445, 5)
    })

    it("默认导出对象包含全部方法", function () {
        const d = coordTransform
        expect(typeof d.wgs84ToGcj02).toBe("function")
        expect(typeof d.gcj02ToWgs84).toBe("function")
        expect(typeof d.gcj02ToBd09).toBe("function")
        expect(typeof d.bd09ToGcj02).toBe("function")
        expect(typeof d.wgs84ToBd09).toBe("function")
        expect(typeof d.bd09ToWgs84).toBe("function")
        expect(typeof d.transformGeoJSON).toBe("function")
        expect(typeof d.isOutOfChina).toBe("function")
    })
})
