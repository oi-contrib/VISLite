import Buffer from "../../src/common/webgl/buffer"
import Shader from "../../src/common/webgl/shader"

/**
 * Shader/Buffer 增量能力
 * 只验证新增 API，旧默认行为由 webgl-compat.spec.ts 继续锁定。
 */
describe("Shader 增量能力", function () {

    function createGL() {
        let program = { id: "program" }
        let attribLookups: string[] = []
        let uniformLookups: string[] = []
        let calls = {
            uniformMatrix4fv: [] as any[],
            uniform1f: [] as any[],
            uniform1i: [] as any[],
            uniform3f: [] as any[],
            deleteProgram: [] as any[]
        }

        let gl: any = {
            VERTEX_SHADER: 35633,
            FRAGMENT_SHADER: 35632,
            COMPILE_STATUS: 35713,
            LINK_STATUS: 35714,
            createShader: function (type: number) {
                return { type: type }
            },
            shaderSource: function () { },
            compileShader: function () { },
            getShaderParameter: function () {
                return true
            },
            getShaderInfoLog: function () {
                return ""
            },
            createProgram: function () {
                return program
            },
            attachShader: function () { },
            linkProgram: function () { },
            getProgramParameter: function () {
                return true
            },
            getProgramInfoLog: function () {
                return ""
            },
            useProgram: function () { },
            deleteShader: function () { },
            getAttribLocation: function (programObject: any, name: string) {
                attribLookups.push(name)
                return name === "aPosition" ? 0 : 3
            },
            getUniformLocation: function (programObject: any, name: string) {
                uniformLookups.push(name)
                return { name: name }
            },
            uniformMatrix4fv: function (location: any, transpose: boolean, value: any) {
                calls.uniformMatrix4fv.push([location, transpose, value])
            },
            uniform1f: function (location: any, value: number) {
                calls.uniform1f.push([location, value])
            },
            uniform1i: function (location: any, value: number) {
                calls.uniform1i.push([location, value])
            },
            uniform3f: function (location: any, x: number, y: number, z: number) {
                calls.uniform3f.push([location, x, y, z])
            },
            deleteProgram: function (programObject: any) {
                calls.deleteProgram.push([programObject])
            }
        }

        return {
            gl: gl,
            program: program,
            attribLookups: attribLookups,
            uniformLookups: uniformLookups,
            calls: calls
        }
    }

    it("attribute 缓存位置，并正确缓存 0", function () {
        let env = createGL()
        let shader = new Shader(env.gl).compile("v", "f")

        expect(shader.attribute("aPosition")).toBe(0)
        expect(shader.attribute("aPosition")).toBe(0)
        expect(env.attribLookups).toEqual(["aPosition"])
    })

    it("uniform 缓存位置", function () {
        let env = createGL()
        let shader = new Shader(env.gl).compile("v", "f")

        expect(shader.uniform("uMvp")).toEqual({ name: "uMvp" })
        expect(shader.uniform("uMvp")).toEqual({ name: "uMvp" })
        expect(env.uniformLookups).toEqual(["uMvp"])
    })

    it("matrix4/float/int/vec3 调用对应 GL 方法", function () {
        let env = createGL()
        let shader = new Shader(env.gl).compile("v", "f")
        let matrix = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

        shader.matrix4("uMvp", matrix)
        shader.float("uAmbient", 0.5)
        shader.int("uSampler", 2)
        shader.vec3("uLight", 0.4, 0.75, 0.5)

        expect(env.calls.uniformMatrix4fv).toEqual([[{ name: "uMvp" }, false, matrix]])
        expect(env.calls.uniform1f).toEqual([[{ name: "uAmbient" }, 0.5]])
        expect(env.calls.uniform1i).toEqual([[{ name: "uSampler" }, 2]])
        expect(env.calls.uniform3f).toEqual([[{ name: "uLight" }, 0.4, 0.75, 0.5]])
        expect(env.uniformLookups).toEqual(["uMvp", "uAmbient", "uSampler", "uLight"])
    })

    it("重新 compile 后 location 缓存失效", function () {
        let env = createGL()
        let shader = new Shader(env.gl).compile("v1", "f1")

        shader.attribute("aPosition")
        shader.uniform("uMvp")

        shader.compile("v2", "f2")
        shader.attribute("aPosition")
        shader.uniform("uMvp")

        expect(env.attribLookups).toEqual(["aPosition", "aPosition"])
        expect(env.uniformLookups).toEqual(["uMvp", "uMvp"])
    })

    it("destroy 删除 program 并清空缓存", function () {
        let env = createGL()
        let shader = new Shader(env.gl).compile("v", "f")

        shader.attribute("aPosition")
        shader.uniform("uMvp")
        shader.destroy()

        expect(env.calls.deleteProgram).toEqual([[env.program]])

        shader.attribute("aPosition")
        expect(env.attribLookups).toEqual(["aPosition", "aPosition"])
    })

    it("未编译时访问 attribute/uniform 给出明确错误", function () {
        let env = createGL()
        let shader = new Shader(env.gl)

        expect(function () {
            shader.attribute("aPosition")
        }).toThrowError("Shader has not been compiled.")

        expect(function () {
            shader.uniform("uMvp")
        }).toThrowError("Shader has not been compiled.")
    })
})

describe("Buffer 增量能力", function () {

    function createGL() {
        let calls = {
            bindBuffer: [] as any[],
            bufferData: [] as any[],
            bufferSubData: [] as any[],
            vertexAttribPointer: [] as any[],
            enableVertexAttribArray: [] as any[],
            deleteBuffer: [] as any[]
        }

        let gl: any = {
            ARRAY_BUFFER: 34962,
            ELEMENT_ARRAY_BUFFER: 34963,
            STATIC_DRAW: 35044,
            DYNAMIC_DRAW: 35048,
            FLOAT: 5126,
            UNSIGNED_SHORT: 5123,
            createBuffer: function () {
                return { id: "buffer" }
            },
            bindBuffer: function (target: number, buffer: any) {
                calls.bindBuffer.push([target, buffer])
            },
            bufferData: function (target: number, data: any, usage: number) {
                calls.bufferData.push([target, data, usage])
            },
            bufferSubData: function (target: number, offset: number, data: any) {
                calls.bufferSubData.push([target, offset, data])
            },
            vertexAttribPointer: function (location: number, size: number, type: number, normalized: boolean, stride: number, offset: number) {
                calls.vertexAttribPointer.push([location, size, type, normalized, stride, offset])
            },
            enableVertexAttribArray: function (location: number) {
                calls.enableVertexAttribArray.push(location)
            },
            deleteBuffer: function (buffer: any) {
                calls.deleteBuffer.push([buffer])
            }
        }

        return { gl: gl, calls: calls }
    }

    it("write 支持显式 usage", function () {
        let env = createGL()
        let data = new Float32Array([1, 2, 3])

        new Buffer(env.gl).use().write(data, env.gl.DYNAMIC_DRAW)

        expect(env.calls.bufferData).toEqual([[env.gl.ARRAY_BUFFER, data, env.gl.DYNAMIC_DRAW]])
    })

    it("divide 支持 type 和 normalized", function () {
        let env = createGL()

        new Buffer(env.gl).use()
            .write(new Uint16Array([0, 1, 2]))
            .divide(0, 3, 4, 1, env.gl.UNSIGNED_SHORT, true)

        expect(env.calls.vertexAttribPointer).toEqual([[0, 3, env.gl.UNSIGNED_SHORT, true, 8, 2]])
        expect(env.calls.enableVertexAttribArray).toEqual([0])
    })

    it("update 先绑定再部分更新", function () {
        let env = createGL()
        let data = new Float32Array([4, 5])
        let buffer = new Buffer(env.gl).use().write(new Float32Array([1, 2, 3, 4]))

        buffer.update(data, 8)

        expect(env.calls.bindBuffer.length).toBe(2)
        expect(env.calls.bufferSubData).toEqual([[env.gl.ARRAY_BUFFER, 8, data]])
    })

    it("dispose 删除缓冲区", function () {
        let env = createGL()
        let buffer = new Buffer(env.gl).use().write(new Float32Array([1, 2, 3]))

        buffer.dispose()

        expect(env.calls.deleteBuffer).toEqual([[{ id: "buffer" }]])
    })
})
