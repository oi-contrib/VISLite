import Equirectangular from "../../src/projections/cylindrical/equirectangular"
import Mercator from "../../src/projections/cylindrical/mercator"
import Orthographic from "../../src/projections/azimuthal/orthographic"
import Eoap from "../../src/projections/azimuthal/eoap"
import AlbersEqualArea from "../../src/projections/conic/albersEqualArea"
import { createProjection, supportedProjectionTypes } from "../../src/projections/registry"

const DEG = Math.PI / 180

// 复刻旧 Eoap 的旋转链（含 z），用于验证 Orthographic 逐点一致
function rotateX(deg: number, x: number, y: number, z: number): [number, number, number] {
    const c = Math.cos(deg), s = Math.sin(deg)
    return [x, y * c - z * s, y * s + z * c]
}
function rotateY(deg: number, x: number, y: number, z: number): [number, number, number] {
    const c = Math.cos(deg), s = Math.sin(deg)
    return [z * s + x * c, y, z * c - x * s]
}
function rotateZ(deg: number, x: number, y: number, z: number): [number, number, number] {
    const c = Math.cos(deg), s = Math.sin(deg)
    return [x * c - y * s, x * s + y * c, z]
}
function oldEoap(lon: number, lat: number, scale = 7, center: [number, number] = [107, 36]) {
    let p = rotateY((360 - lat) / 180 * Math.PI, 100 * scale, 0, 0)
    p = rotateZ(lon / 180 * Math.PI, p[0], p[1], p[2])
    p = rotateZ((90 - center[0]) / 180 * Math.PI, p[0], p[1], p[2])
    p = rotateX((90 - center[1]) / 180 * Math.PI, p[0], p[1], p[2])
    return [-p[0], p[1], p[2]]
}

// 独立实现的球极公式（弧度），用于和 Eoap 对照
function stereographicReference(lon: number, lat: number, center: [number, number] = [107, 36]) {
    const λ = lon * DEG, φ = lat * DEG
    const λ0 = center[0] * DEG, φ0 = center[1] * DEG
    const Δλ = λ - λ0
    const cosc = Math.sin(φ0) * Math.sin(φ) + Math.cos(φ0) * Math.cos(φ) * Math.cos(Δλ)
    const k = 2 / (1 + cosc)
    return {
        x: k * Math.cos(φ) * Math.sin(Δλ),
        y: -k * (Math.cos(φ0) * Math.sin(φ) - Math.sin(φ0) * Math.cos(φ) * Math.cos(Δλ))
    }
}

describe("地图投影 P0 算法", function () {

    it("Equirectangular：中心归零、线性映射、逆投影往返", function () {
        const p = new Equirectangular({ earthRadius: 1, center: [107, 36] })

        expect(p.use(107, 36)[0]).toBeCloseTo(0, 10)
        expect(p.use(107, 36)[1]).toBeCloseTo(0, 10)
        expect(p.use(108, 36)[0]).toBeCloseTo(DEG, 10)
        expect(p.use(107, 37)[1]).toBeCloseTo(-DEG, 10)

        const [x, y] = p.use(116.4, 39.9)
        const [lon, lat] = p.inverse!(x, y)
        expect(lon).toBeCloseTo(116.4, 9)
        expect(lat).toBeCloseTo(39.9, 9)
    })

    it("Equirectangular：xCompression=0.8 可还原旧 Mercator 横向压缩", function () {
        const p = new Equirectangular({ earthRadius: 700, center: [107, 36], xCompression: 0.8 })
        expect(p.use(108, 36)[0]).toBeCloseTo(700 * DEG * 0.8, 6)
    })

    it("Mercator：北京坐标与标准米制一致，逆投影往返", function () {
        const R = 6378137
        const p = new Mercator({ earthRadius: R, center: [0, 0] })

        const [x, y] = p.use(116.4, 39.9)
        expect(Math.abs(x - 12958000)).toBeLessThan(1000)
        expect(Math.abs(y + 4852000)).toBeLessThan(1000)

        const [lon, lat] = p.inverse!(x, y)
        expect(lon).toBeCloseTo(116.4, 6)
        expect(lat).toBeCloseTo(39.9, 6)
    })

    it("Mercator：高纬 y 拉伸明显大于等距圆柱", function () {
        const merc = new Mercator({ earthRadius: 700, center: [107, 36] })
        const equi = new Equirectangular({ earthRadius: 700, center: [107, 36] })

        expect(Math.abs(merc.use(107, 60)[1]))
            .toBeGreaterThan(Math.abs(equi.use(107, 60)[1]) * 1.4)
    })

    it("Orthographic：与旧 Eoap 旋转法逐点一致（含 z）", function () {
        const p = new Orthographic({ earthRadius: 700, center: [107, 36] })

        for (let lon = 70; lon <= 140; lon += 10) {
            for (let lat = 10; lat <= 60; lat += 10) {
                const [x, y, z] = p.use(lon, lat)
                const [ox, oy, oz] = oldEoap(lon, lat)
                expect(x).toBeCloseTo(ox, 6)
                expect(y).toBeCloseTo(oy, 6)
                expect(z).toBeCloseTo(oz, 6)

                const [rlon, rlat] = p.inverse!(x, y)
                expect(rlon).toBeCloseTo(lon, 6)
                expect(rlat).toBeCloseTo(lat, 6)
            }
        }
    })

    it("Eoap：球极公式、中心归零、z=0、逆投影往返", function () {
        const p = new Eoap(7, [107, 36])

        expect(p.name).toBe("Eoap")
        expect(p.use(107, 36)[0]).toBeCloseTo(0, 10)
        expect(p.use(107, 36)[1]).toBeCloseTo(0, 10)
        expect(p.use(116.4, 39.9)[2]).toBe(0)

        const cases: Array<[number, number]> = [
            [107, 36], [116.4, 39.9], [90, 30], [130, 45], [100, 10], [120, 55]
        ]
        for (const [lon, lat] of cases) {
            const [x, y] = p.use(lon, lat)
            const ref = stereographicReference(lon, lat)
            expect(x / 700).toBeCloseTo(ref.x, 9)
            expect(y / 700).toBeCloseTo(ref.y, 9)

            const [rlon, rlat] = p.inverse!(x, y)
            expect(rlon).toBeCloseTo(lon, 7)
            expect(rlat).toBeCloseTo(lat, 7)
        }
    })

    it("AlbersEqualArea：中心与逆投影往返", function () {
        const p = new AlbersEqualArea({
            earthRadius: 1,
            center: [105, 35],
            standardParallels: [25, 47]
        })

        p.use(105, 35).forEach(v => expect(v).toBeCloseTo(0, 10))

        const [x, y] = p.use(116.4, 39.9)
        const [lon, lat] = p.inverse!(x, y)
        expect(lon).toBeCloseTo(116.4, 6)
        expect(lat).toBeCloseTo(39.9, 6)
    })

    it("setScale：统一为像素半径", function () {
        const p = new Equirectangular({ earthRadius: 1, center: [0, 0] })
        p.setScale(700)
        expect(p.use(1, 0)[0]).toBeCloseTo(700 * DEG, 10)
    })

    it("registry：只注册 5 个投影，未知类型明确报错", function () {
        expect(supportedProjectionTypes.sort()).toEqual(
            ["albersEqualArea", "eoap", "equirectangular", "mercator", "orthographic"]
        )
        expect(createProjection("eoap", { earthRadius: 1 })).toBeInstanceOf(Eoap)
        expect(createProjection("mercator", { earthRadius: 1 })).toBeInstanceOf(Mercator)
        expect(createProjection("equirectangular")).toBeInstanceOf(Equirectangular)

        let error: Error | null = null
        try {
            createProjection("not-a-projection")
        } catch (e) {
            error = e as Error
        }
        expect(error).not.toBeNull()
        expect(error!.message).toContain("not-a-projection")
    })
})
