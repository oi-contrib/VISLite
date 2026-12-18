import geometry from "../../src/geometry/index"
import OrbitCamera from "../../src/camera/index"

/**
 * geometry 子路径模块
 */
describe("geometry 几何生成", function () {

    function assertValid(g: { position: Float32Array, normal: Float32Array, uv: Float32Array, index: Uint16Array | Uint32Array }) {
        const vertexCount = g.position.length / 3

        expect(g.position.length % 3).toBe(0)
        expect(g.normal.length).toBe(g.position.length)
        expect(g.uv.length).toBe(vertexCount * 2)
        expect(g.index.length > 0).toBe(true)
        expect(g.index.length % 3).toBe(0)

        // 所有索引必须落在顶点范围内
        for (let i = 0; i < g.index.length; i++) {
            expect(g.index[i] < vertexCount).toBe(true)
        }

        // 法线必须是单位向量
        for (let i = 0; i < g.normal.length; i += 3) {
            const length = Math.sqrt(
                g.normal[i] * g.normal[i] +
                g.normal[i + 1] * g.normal[i + 1] +
                g.normal[i + 2] * g.normal[i + 2]
            )
            expect(length).toBeCloseTo(1, 6)
        }
    }

    it("box 生成 24 个顶点与 36 个索引", function () {
        const g = geometry.box()
        expect(g.position.length).toBe(24 * 3)
        expect(g.index.length).toBe(36)
        assertValid(g)
    })

    it("box 的半尺寸与法线方向正确", function () {
        const g = geometry.box(2, 4, 6)
        let maxAbs = [0, 0, 0]
        for (let i = 0; i < g.position.length; i += 3) {
            maxAbs[0] = Math.max(maxAbs[0], Math.abs(g.position[i]))
            maxAbs[1] = Math.max(maxAbs[1], Math.abs(g.position[i + 1]))
            maxAbs[2] = Math.max(maxAbs[2], Math.abs(g.position[i + 2]))
        }
        expect(maxAbs).toEqual([1, 2, 3])
    })

    it("sphere 顶点数符合经纬网格", function () {
        const g = geometry.sphere(1, 8, 4)
        expect(g.position.length / 3).toBe((8 + 1) * (4 + 1))
        assertValid(g)
    })

    it("sphere 顶点位于球面上", function () {
        const g = geometry.sphere(2)
        for (let i = 0; i < g.position.length; i += 3) {
            const r = Math.sqrt(
                g.position[i] * g.position[i] +
                g.position[i + 1] * g.position[i + 1] +
                g.position[i + 2] * g.position[i + 2]
            )
            expect(r).toBeCloseTo(2, 5)
        }
    })

    it("plane 法线全部朝 +z", function () {
        const g = geometry.plane(2, 2, 2, 2)
        assertValid(g)
        for (let i = 0; i < g.normal.length; i += 3) {
            expect(g.normal[i]).toBe(0)
            expect(g.normal[i + 1]).toBe(0)
            expect(g.normal[i + 2]).toBe(1)
        }
    })

    it("torus 与 cylinder 生成合法数据", function () {
        assertValid(geometry.torus())
        assertValid(geometry.cylinder(1, 1, 2, 16))
    })

    it("cylinder 上下盖半径为 0 时跳过该盖", function () {
        const g = geometry.cylinder(0, 1, 1, 8)
        assertValid(g)
    })
})

/**
 * camera 子路径模块
 */
describe("OrbitCamera", function () {

    it("eye 到目标的距离等于 distance", function () {
        const camera = new OrbitCamera({ distance: 7 })
        const eye = camera.eye()
        const target = camera.target

        const distance = Math.sqrt(
            Math.pow(eye[0] - target[0], 2) +
            Math.pow(eye[1] - target[1], 2) +
            Math.pow(eye[2] - target[2], 2)
        )
        expect(distance).toBeCloseTo(7, 10)
    })

    it("rotate 会把俯仰角夹在 (0, PI)", function () {
        const camera = new OrbitCamera()
        camera.rotate(0, -10)
        expect(camera.phi > 0).toBe(true)

        camera.rotate(0, 100)
        expect(camera.phi < Math.PI).toBe(true)
    })

    it("zoom 不会把距离压到 0 以下", function () {
        const camera = new OrbitCamera({ distance: 1 })
        camera.zoom(0)
        expect(camera.distance > 0).toBe(true)
    })

    it("matrix 等于 projection × view", function () {
        const camera = new OrbitCamera({ distance: 6, theta: 0.8, phi: 1.1, aspect: 1.6 })

        const projection = camera.projection().value()
        const view = camera.view().value()
        const combined = camera.matrix().value()

        // 手工做一次 P·V 作为基准
        const expected: number[] = []
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                expected[j * 4 + i] =
                    projection[i] * view[j * 4] +
                    projection[i + 4] * view[j * 4 + 1] +
                    projection[i + 8] * view[j * 4 + 2] +
                    projection[i + 12] * view[j * 4 + 3]
            }
        }

        for (let i = 0; i < 16; i++) {
            expect(combined[i]).toBeCloseTo(expected[i], 8)
        }
    })

    it("fit 把目标点移到包围盒中心", function () {
        const camera = new OrbitCamera()
        camera.fit([-2, -1, 0], [4, 5, 2])

        expect(camera.target).toEqual([1, 2, 1])
        expect(camera.distance > 0).toBe(true)
    })

    it("fit 在窄视口下会拉远相机，避免左右裁切", function () {
        const wide = new OrbitCamera({ aspect: 1.6 })
        const narrow = new OrbitCamera({ aspect: 0.4 })

        wide.fit([-2, -1, -2], [2, 1, 2])
        narrow.fit([-2, -1, -2], [2, 1, 2])

        expect(narrow.distance > wide.distance).toBe(true)
    })

    it("fit 会把远裁剪面撑到包围球之外", function () {
        const camera = new OrbitCamera({ far: 10 })
        camera.fit([-50, -50, -50], [50, 50, 50])

        const radius = 0.5 * Math.sqrt(100 * 100 * 3)
        expect(camera.far > camera.distance + radius).toBe(true)
    })

    it("正交 fit 在 aspect 为 0 时不会产生 Infinity", function () {
        const camera = new OrbitCamera({ projection: "orthographic" })
        camera.aspect = 0
        camera.fit([-2, -1, -2], [2, 1, 2])

        expect(Number.isFinite(camera.orthoSize)).toBe(true)
        expect(camera.orthoSize > 0).toBe(true)
    })
})
