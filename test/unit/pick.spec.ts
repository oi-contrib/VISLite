import pick from "../../src/pick/index"

describe("pick 新增能力", function () {

    const a = [0, 0, 0]
    const b = [2, 0, 0]
    const c = [0, 2, 0]

    it("screenTriangleProjected 复用已投影三角形", function () {
        const project = function (x: number, y: number) {
            return [x * 10, y * 10, 0]
        }

        const hit = pick.screenTriangleProjected(
            project(0, 0), project(2, 0), project(0, 2),
            a, b, c,
            10, 10
        )

        expect(hit).not.toBeNull()
        expect(hit?.depth).toBe(0)
        expect(hit?.point[0]).toBeCloseTo(1, 6)
        expect(hit?.point[1]).toBeCloseTo(1, 6)
    })

    it("screenTriangleProjected 裁剪体外的三角形直接返回 null", function () {
        const project = function () { return [0, 0, 2] }

        expect(pick.screenTriangleProjected(
            project(), project(), project(), a, b, c, 0, 0
        )).toBeNull()
    })

    it("screenTriangle 与 screenTriangleProjected 结果一致", function () {
        const project = function (x: number, y: number) {
            return [x * 10, y * 10, 0]
        }

        const direct = pick.screenTriangle(project, a, b, c, 10, 10)
        const projected = pick.screenTriangleProjected(
            project(0, 0), project(2, 0), project(0, 2), a, b, c, 10, 10
        )

        expect(direct).toEqual(projected)
    })

    it("rayTriangle 命中与未命中", function () {
        expect(pick.rayTriangle([1, 1, 5], [0, 0, -1], a, b, c)).toBeCloseTo(5, 6)
        expect(pick.rayTriangle([5, 5, 5], [0, 0, -1], a, b, c)).toBeNull()
    })
})