import Matrix4 from "../../src/Matrix4/index"

/**
 * Matrix4 兼容基线
 * 目的：在新增 perspective/lookAt 之前，把现有仿射变换的数值行为固定下来。
 * 后续任何改动都必须让这些断言保持通过。
 */
describe("Matrix4 兼容基线", function () {

    it("setValue 默认单位矩阵", function () {
        expect(new Matrix4().value()).toEqual([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ])
    })

    it("setValue 使用传入矩阵并保持列主序存储", function () {
        let source = [
            2, 0, 0, 0,
            0, 3, 0, 0,
            0, 0, 4, 0,
            5, 6, 7, 1
        ]

        let matrix4 = new Matrix4(source)
        expect(matrix4.value()).toEqual(source)
        expect(matrix4.value()).toBe(source)

        matrix4.setValue()
        expect(matrix4.value()).toEqual([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ])
    })

    it("move 只改变平移分量", function () {
        expect(new Matrix4().move(3, 1, 0, 0).value()).toEqual([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            3, 0, 0, 1
        ])
    })

    it("scale 只改变缩放分量", function () {
        expect(new Matrix4().scale(2, 3, 4).value()).toEqual([
            2, 0, 0, 0,
            0, 3, 0, 0,
            0, 0, 4, 0,
            0, 0, 0, 1
        ])
    })

    it("multiply 单位矩阵不改变当前矩阵", function () {
        let source = [
            2, 0, 0, 0,
            0, 3, 0, 0,
            0, 0, 4, 0,
            5, 6, 7, 1
        ]

        expect(new Matrix4(source).multiply([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]).value()).toEqual(source)
    })

    it("use 按列主序完成齐次坐标变换", function () {
        expect(new Matrix4().move(3, 1, 0, 0).use(1, 2, 0)).toEqual([4, 2, 0, 1])
        expect(new Matrix4().scale(2, 2, 2, 1, 1, 1).use(2, 2, 2)).toEqual([3, 3, 3, 1])
    })

    it("rotate 仍按右手法则旋转", function () {
        expect(new Matrix4().rotate(Math.PI / 2, 2, 1).use(2, 0)).toEqual([3, 1, 0, 1])
    })
})
