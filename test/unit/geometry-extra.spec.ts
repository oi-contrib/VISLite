import geometry from "../../src/geometry/index"

describe("geometry 通用工具", function () {

    it("merge 会自动偏移索引", function () {
        const a = geometry.box(1, 1, 1)
        const b = geometry.box(1, 1, 1)
        const merged = geometry.merge(a, b)

        expect(merged.position.length).toBe(a.position.length + b.position.length)
        expect(merged.index.length).toBe(a.index.length + b.index.length)
        expect(merged.index[a.index.length]).toBe(a.position.length / 3)
    })

    it("transform 平移、旋转、缩放位置和法线", function () {
        const source = geometry.box(2, 2, 2)
        const result = geometry.transform(source, {
            position: [1, 2, 3],
            rotation: [0, 0, 0],
            scale: [2, 2, 2]
        })

        expect(result.position[0]).toBe(source.position[0] * 2 + 1)
        expect(result.position[1]).toBe(source.position[1] * 2 + 2)
        expect(result.position[2]).toBe(source.position[2] * 2 + 3)
        expect(source.position[0]).not.toBe(result.position[0])
    })

    it("transform 用逆缩放修正法线并保持归一化", function () {
        const source = geometry.box(1, 1, 1)
        const result = geometry.transform(source, { scale: [2, 1, 1] })

        for (let i = 0; i < result.normal.length; i += 3) {
            const length = Math.sqrt(
                result.normal[i] * result.normal[i] +
                result.normal[i + 1] * result.normal[i + 1] +
                result.normal[i + 2] * result.normal[i + 2]
            )
            expect(length).toBeCloseTo(1, 6)
        }
    })

    it("computeNormals 对平面给出朝上的法线", function () {
        const source = geometry.plane(2, 2)
        const result = geometry.computeNormals(source)

        for (let i = 0; i < result.normal.length; i += 3) {
            expect(result.normal[i]).toBeCloseTo(0, 6)
            expect(result.normal[i + 1]).toBeCloseTo(0, 6)
            expect(result.normal[i + 2]).toBeCloseTo(1, 6)
        }
    })

    it("bounds 返回轴对齐包围盒", function () {
        const result = geometry.bounds(geometry.box(2, 4, 6))

        expect(result.min).toEqual([-1, -2, -3])
        expect(result.max).toEqual([1, 2, 3])
    })
})