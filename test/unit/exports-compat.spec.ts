import VISLite from "../../package/index"

/**
 * 主包导出兼容基线
 * 目的：锁定 2.0.0 的全部对外导出，任何后续改动都不能删除或重命名
 */
describe("主包导出兼容基线", function () {

    // 2.0.0 版本对外提供的全部模块
    const expected = [
        "Cardinal", "Hermite",
        "Matrix4", "rotate", "move", "scale",
        "getLoopColors", "animation", "ruler",
        "SVG", "Canvas", "RawCanvas",
        "getWebGLContext", "Shader", "Texture", "Buffer",
        "Eoap", "Mercator",
        "throttle", "assemble",
        "MapCoordinate",
        "TreeLayout", "PieLayout", "BarLayout",
        "initOption", "mergeOption"
    ]

    it("2.0.0 的全部导出仍然存在", function () {
        for (let i = 0; i < expected.length; i++) {
            expect((VISLite as any)[expected[i]]).toBeDefined()
        }
    })

    it("主包不额外引入 geometry / camera（它们是独立子路径）", function () {
        expect((VISLite as any).geometry).toBeUndefined()
        expect((VISLite as any).camera).toBeUndefined()
    })

    it("Matrix4 原有方法全部保留", function () {
        const matrix4 = new (VISLite as any).Matrix4()

        const methods = ["value", "multiply", "use", "setValue", "move", "scale", "rotate", "perspective", "lookAt"]
        for (let i = 0; i < methods.length; i++) {
            expect(typeof matrix4[methods[i]]).toBe("function")
        }
    })

    it("Shader / Buffer / Texture 原有方法全部保留", function () {
        const shaderMethods = ["use", "compile", "attribute", "uniform", "matrix4", "float", "int", "vec3", "destroy"]
        const bufferMethods = ["use", "write", "divide", "update", "dispose"]
        const textureMethods = ["useImage", "useCube"]

        const V: any = VISLite

        shaderMethods.forEach(function (name) {
            expect(typeof V.Shader.prototype[name]).toBe("function")
        })
        bufferMethods.forEach(function (name) {
            expect(typeof V.Buffer.prototype[name]).toBe("function")
        })
        textureMethods.forEach(function (name) {
            expect(typeof V.Texture.prototype[name]).toBe("function")
        })
    })
})