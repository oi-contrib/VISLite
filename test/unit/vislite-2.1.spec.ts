import geometry from "../../src/geometry/index"
import OrbitCamera from "../../src/camera/index"
import color from "../../src/color/index"
import pick from "../../src/pick/index"

/**
 * 2.1.0 新增能力：几何、相机扩展、颜色、拾取
 */
describe("vislite 2.1.0 新增能力", function () {

    function assertGeometry(g: { position: Float32Array, normal: Float32Array, uv: Float32Array, index: Uint16Array | Uint32Array }) {
        const vertexCount = g.position.length / 3

        expect(g.position.length % 3).toBe(0)
        expect(g.normal.length).toBe(g.position.length)
        expect(g.uv.length).toBe(vertexCount * 2)
        expect(g.index.length % 3).toBe(0)

        for (let i = 0; i < g.index.length; i++) {
            expect(g.index[i] < vertexCount).toBe(true)
        }
    }

    describe("geometry 新几何", function () {

        it("cone / capsule / ring 都有合法顶点与索引", function () {
            assertGeometry(geometry.cone())
            assertGeometry(geometry.capsule())
            assertGeometry(geometry.ring())
        })

        it("tube 沿折线扫掠并支持平滑", function () {
            const points = [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1]]
            assertGeometry(geometry.tube(points, 0.1, 16, 6))
            assertGeometry(geometry.tube(points, 0.1, 32, 8, true, true))

            // 闭合路径要把最后一圈接回第一圈：至少有一个三角形同时用到首圈和末圈顶点
            const open = geometry.tube(points, 0.1, 12, 4, false, false)
            const closed = geometry.tube(points, 0.1, 12, 4, true, false)
            assertGeometry(closed)
            const ringSize = 4 + 1
            const lastRingStart = (closed.position.length / 3 / ringSize - 1) * ringSize
            let wrapped = false
            for (let i = 0; i < closed.index.length; i += 3) {
                const a = closed.index[i]
                const b = closed.index[i + 1]
                const c = closed.index[i + 2]
                const hasFirst = a < ringSize || b < ringSize || c < ringSize
                const hasLast = a >= lastRingStart || b >= lastRingStart || c >= lastRingStart
                if (hasFirst && hasLast) {
                    wrapped = true
                    break
                }
            }
            expect(wrapped).toBe(true)
            expect(open.index.length > 0).toBe(true)
        })

        it("lathe 绕 y 轴旋转剖面", function () {
            assertGeometry(geometry.lathe([[0, 0], [0.6, 0.6], [0.2, 1.2]], 16))
        })

        it("torusKnot / heightmap 生成有效网格", function () {
            assertGeometry(geometry.torusKnot(1, 0.2, 64, 8, 2, 3))

            const x = [-1, 0, 1]
            const z = [-1, 0, 1]
            const values = [
                [0, 0.2, 0],
                [0.2, 1, 0.2],
                [0, 0.2, 0]
            ]
            const g = geometry.heightmap(x, z, values)
            assertGeometry(g)
            expect(g.position.length / 3).toBe(9)
        })
    })

    describe("camera 扩展", function () {

        it("默认仍是透视投影，matrixValues() 返回列主序扁平数组", function () {
            const camera = new OrbitCamera()
            const values = camera.matrixValues()

            expect(camera.projectionType).toBe("perspective")
            expect(values.length).toBe(16)
            // 透视投影矩阵第四行第三列恒为 -1
            expect((camera.projection().value() as number[])[11]).toBe(-1)
            // matrix() = 投影 × 视图，仍是 16 个值
            expect((camera.matrix().value() as number[]).length).toBe(16)
        })

        it("可切换正交投影，orthoSize 是半高", function () {
            const camera = new OrbitCamera({ distance: 5 })
            camera.setProjection("orthographic", 2)

            expect(camera.orthoSize).toBe(2)
            // 正交矩阵第四行第三列是 0，且 m[15] 为 1
            expect((camera.projection().value() as number[])[11]).toBe(0)
            expect((camera.projection().value() as number[])[15]).toBe(1)
        })

        it("project 在给了视口尺寸时返回像素坐标", function () {
            const camera = new OrbitCamera({ phi: Math.PI / 2 })
            const ndc = camera.project([0, 0, 0])
            const px = camera.project([0, 0, 0], 800, 600)

            expect(ndc.length).toBe(3)
            expect(px[0]).toBeCloseTo(400, 6)
            expect(px[1]).toBeCloseTo(300, 6)
        })
    })

    describe("color", function () {

        it("解析十六进制、rgb() 与关键字", function () {
            expect(color.parse("#f00")).toEqual([255, 0, 0, 255])
            expect(color.parse("#00ff0080")[3]).toBe(128)
            expect(color.parse("rgb(0, 128, 255)")).toEqual([0, 128, 255, 255])
            expect(color.parse("transparent")[3]).toBe(0)
        })

        it("shade 与 mix 输出 css 颜色", function () {
            expect(color.shade("#808080", 2)).toBe("rgb(255, 255, 255)")
            expect(color.mix("#000000", "#ffffff", 0.5)).toBe("rgba(128, 128, 128, 1)")
        })
    })

    describe("pick", function () {

        it("rayTriangle 命中与未命中", function () {
            const a = [0, 0, 0]
            const b = [1, 0, 0]
            const c = [0, 1, 0]

            expect(pick.rayTriangle([0.25, 0.25, 2], [0, 0, -1], a, b, c)).toBeCloseTo(2, 6)
            expect(pick.rayTriangle([2, 2, 2], [0, 0, -1], a, b, c)).toBe(null)
        })

        it("screenTriangle 按屏幕点判断命中", function () {
            // 直接把世界坐标线性映射到屏幕
            const project = (x: number, y: number) => [x, y, 0]
            const a = [0, 0, 0]
            const b = [100, 0, 0]
            const c = [0, 100, 0]

            const hit = pick.screenTriangle(project, a, b, c, 10, 10)
            expect(hit === null).toBe(false)
            expect(pick.screenTriangle(project, a, b, c, 90, 90)).toBe(null)
        })

        it("bounds 求包围盒", function () {
            const box = pick.bounds([[0, 1, 2], [-1, 5, 0], [3, -2, 1]])
            expect(box.min).toEqual([-1, -2, 0])
            expect(box.max).toEqual([3, 5, 2])
        })
    })
})
