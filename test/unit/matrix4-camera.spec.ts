import Matrix4 from "../../src/Matrix4/index"

/**
 * Matrix4 相机数学
 * 透视矩阵 / 视图矩阵用于 3D 相机与投影场景。
 */
describe("Matrix4 相机数学", function () {

    function expectMatrixClose(actual: number[], expected: number[], precision: number = 6) {
        expect(actual.length).toBe(16)
        for (let index = 0; index < 16; index++) {
            expect(actual[index]).toBeCloseTo(expected[index], precision)
        }
    }

    it("perspective 生成标准透视矩阵", function () {
        let matrix4 = new Matrix4().perspective(Math.PI / 2, 1, 1, 10)

        // f = 1 / tan(45°) = 1
        // (far + near) / (near - far) = 11 / -9
        // 2 * far * near / (near - far) = 20 / -9
        expectMatrixClose(matrix4.value(), [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, -11 / 9, -1,
            0, 0, -20 / 9, 0
        ])
    })

    it("perspective 的 aspect 只影响 x 方向", function () {
        let matrix4 = new Matrix4().perspective(Math.PI / 2, 2, 1, 10)

        expect(matrix4.value()[0]).toBeCloseTo(0.5, 6)
        expect(matrix4.value()[5]).toBeCloseTo(1, 6)
    })

    it("lookAt 在相机正前方生成单位旋转和负向平移", function () {
        let matrix4 = new Matrix4().lookAt([0, 0, 5], [0, 0, 0], [0, 1, 0])

        expectMatrixClose(matrix4.value(), [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, -5, 1
        ])
    })

    it("lookAt 支持非归一化 up 向量", function () {
        let normalized = new Matrix4().lookAt([0, 0, 5], [0, 0, 0], [0, 1, 0]).value()
        let unnormalized = new Matrix4().lookAt([0, 0, 5], [0, 0, 0], [0, 2, 0]).value()

        expectMatrixClose(unnormalized, normalized)
    })

    it("lookAt + perspective 按 P * V 链式相乘，并正确投影屏幕坐标", function () {
        let matrix4 = new Matrix4()
            .lookAt([0, 0, 5], [0, 0, 0], [0, 1, 0])
            .perspective(Math.PI / 2, 1, 1, 10)

        // 点 (1, 0, 0)：视图坐标 (1, 0, -5)
        // x_ndc = 1 / 5 = 0.2
        // z_ndc = (A * -5 + B) / 5 = ((-11/9) * -5 + (-20/9)) / 5 = 35 / 45
        let point = matrix4.use(1, 0, 0)
        expect(point[0] / point[3]).toBeCloseTo(0.2, 6)
        expect(point[1] / point[3]).toBeCloseTo(0, 6)
        expect(point[2] / point[3]).toBeCloseTo(35 / 45, 6)
    })

    it("链式调用仍返回当前实例", function () {
        let matrix4 = new Matrix4()

        expect(matrix4.lookAt([0, 0, 5], [0, 0, 0], [0, 1, 0])).toBe(matrix4)
        expect(matrix4.perspective(Math.PI / 2, 1, 1, 10)).toBe(matrix4)
    })
})
