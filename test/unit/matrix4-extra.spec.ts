import Matrix4 from "../../src/Matrix4/index"

/**
 * Matrix4 2.1.0 新增能力
 */
describe("Matrix4 新增能力", function () {

    const identity = [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]

    function expectClose(actual: number[], expected: number[], digits: number = 10) {
        expect(actual.length).toBe(expected.length)
        for (let i = 0; i < expected.length; i++) {
            expect(actual[i]).toBeCloseTo(expected[i], digits)
        }
    }

    it("transpose 行列互换", function () {
        const source = [
            1, 2, 3, 4,
            5, 6, 7, 8,
            9, 10, 11, 12,
            13, 14, 15, 16
        ]

        expect(new Matrix4(source).transpose().value()).toEqual([
            1, 5, 9, 13,
            2, 6, 10, 14,
            3, 7, 11, 15,
            4, 8, 12, 16
        ])
    })

    it("invert 后与原矩阵相乘得到单位矩阵", function () {
        const m = new Matrix4()
            .move(3, 1, 2, 1)
            .rotate(Math.PI / 5, 0, 1, 1)
            .scale(2, 0.5, 3)
            .value()

        const inv = new Matrix4(m.slice()).invert().value()

        expectClose(new Matrix4(m.slice()).multiply(inv).value(), identity)
    })

    it("invert 对奇异矩阵抛错", function () {
        expect(function () {
            new Matrix4([
                1, 2, 3, 4,
                2, 4, 6, 8,
                1, 1, 1, 1,
                0, 0, 0, 1
            ]).invert()
        }).toThrowError("Matrix4.invert: the matrix is not invertible.")
    })

    it("ortho 把包围盒边界映射到 NDC 边界", function () {
        const m = new Matrix4().ortho(-2, 6, -4, 4, 1, 11)

        expectClose(m.use(6, 4, -1), [1, 1, -1, 1])
        expectClose(m.use(-2, -4, -11), [-1, -1, 1, 1])
    })

    it("perspective 把近远平面映射到 NDC 的 -1 和 1", function () {
        const m = new Matrix4().perspective(Math.PI / 3, 1.5, 0.5, 100)

        const near = m.use(0, 0, -0.5)
        const far = m.use(0, 0, -100)

        expect(near[2] / near[3]).toBeCloseTo(-1, 10)
        expect(far[2] / far[3]).toBeCloseTo(1, 10)
    })

    it("perspective 对非法参数抛错", function () {
        expect(function () {
            new Matrix4().perspective(Math.PI / 3, 1, 0, 100)
        }).toThrowError(/near should be > 0/)

        expect(function () {
            new Matrix4().perspective(Math.PI / 3, 1, 10, 1)
        }).toThrowError(/far should be > near/)
    })

    it("useArray 与 use 结果一致且复用传入数组", function () {
        const m = new Matrix4().move(3, 1, 0, 0).scale(2, 2, 2)

        const out = [0, 0, 0, 0]
        const result = m.useArray(out, 1, 2, 0)

        expect(result).toBe(out)
        expectClose(result, m.use(1, 2, 0))
    })

    it("toFloat32Array 与 value 一致，并支持复用目标数组", function () {
        const m = new Matrix4().move(1, 0, 1, 0)

        const array = m.toFloat32Array()
        expect(array.length).toBe(16)
        for (let i = 0; i < 16; i++) expect(array[i]).toBe(m.value()[i])

        const reuse = new Float32Array(16)
        expect(m.toFloat32Array(reuse)).toBe(reuse)
        expect(reuse[13]).toBe(1)
    })

    it("clone 与原矩阵互不影响", function () {
        const source = new Matrix4().move(2, 1, 0, 0)
        const copy = source.clone()

        copy.move(1, 0, 1, 0)

        expect(source.value()[12]).toBe(2)
        expect(copy.value()[12]).toBe(2)
        expect(copy.value()[13]).toBe(1)
    })

    it("move 零向量不产生 NaN", function () {
        const m = new Matrix4().move(5, 0, 0, 0)

        expect(m.value()).toEqual(identity)
        for (let i = 0; i < 16; i++) expect(isNaN(m.value()[i])).toBe(false)
    })

    it("scale 省略 zTimes 时按 1 处理", function () {
        expect(new Matrix4().scale(2, 3).value()).toEqual([
            2, 0, 0, 0,
            0, 3, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ])
    })

    it("rotate 围绕坐标轴旋转符合右手法则", function () {
        const m = new Matrix4().rotate(Math.PI / 2, 0, 1, 0)
        expectClose(m.use(1, 0, 0), [0, 0, -1, 1])
    })

    it("rotate 轴上点保持不动", function () {
        const m = new Matrix4().rotate(Math.PI / 3, 1, 0, 0, 1, 1, 0)
        expectClose(m.use(1, 0, 0), [1, 0, 0, 1])
    })

    it("rotate 非法射线保持原有报错", function () {
        expect(function () {
            new Matrix4().rotate(1, 0, 0, 0)
        }).toThrowError("It's not a legitimate ray!")
    })

    it("compose 与连续 move/rotate/scale 的结果一致", function () {
        const position = [2, 3, 4]
        const rotation = [0.1, 0.2, 0.3]
        const scale = [2, 3, 4]

        const composed = new Matrix4().compose(position, rotation, scale)
        const chained = new Matrix4()
            .scale(scale[0], scale[1], scale[2])
            .rotate(rotation[0], 1, 0, 0)
            .rotate(rotation[1], 0, 1, 0)
            .rotate(rotation[2], 0, 0, 1)
            .move(position[0], 1, 0, 0)
            .move(position[1], 0, 1, 0)
            .move(position[2], 0, 0, 1)

        expectClose(composed.value(), chained.value())
    })

    it("decompose 能还原 compose 的 TRS", function () {
        const position = [2, -3, 4]
        const rotation = [0.1, -0.2, 0.3]
        const scale = [2, 3, 4]

        const result = new Matrix4().compose(position, rotation, scale).decompose()

        expectClose(result.position, position)
        expectClose(result.rotation, rotation)
        expectClose(result.scale, scale)
    })

    it("decompose 处理负缩放", function () {
        const result = new Matrix4()
            .compose([1, 2, 3], [0, 0, 0], [-2, 3, 4])
            .decompose()

        expectClose(result.position, [1, 2, 3])
        expectClose(result.rotation, [0, 0, 0])
        expectClose(result.scale, [-2, 3, 4])
    })

    it("lookAt 的 eye 与 center 重合时不产生 NaN", function () {
        const m = new Matrix4().lookAt([1, 2, 3], [1, 2, 3], [0, 1, 0])

        for (let i = 0; i < 16; i++) expect(isNaN(m.value()[i])).toBe(false)
    })

    it("lookAt 的 up 与视线平行时仍得到有效矩阵", function () {
        const m = new Matrix4().lookAt([0, 0, 5], [0, 0, 0], [0, 0, 1])

        for (let i = 0; i < 16; i++) expect(isNaN(m.value()[i])).toBe(false)
    })
})