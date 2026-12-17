import Buffer from "../../src/common/webgl/buffer"
import Shader from "../../src/common/webgl/shader"

/**
 * WebGL 底层兼容基线
 * 不依赖真实 GPU：用 mock GL 固定 Buffer/Shader 的调用参数和异常文案。
 */
describe("WebGL Buffer 兼容基线", function () {

    function createGL() {
        let calls = {
            bindBuffer: [] as any[],
            bufferData: [] as any[],
            vertexAttribPointer: [] as any[],
            enableVertexAttribArray: [] as any[]
        }

        let gl: any = {
            ARRAY_BUFFER: 34962,
            ELEMENT_ARRAY_BUFFER: 34963,
            STATIC_DRAW: 35044,
            FLOAT: 5126,
            createBuffer: function () {
                return { id: "buffer" }
            },
            bindBuffer: function (target: number, buffer: any) {
                calls.bindBuffer.push([target, buffer])
            },
            bufferData: function (target: number, data: any, usage: number) {
                calls.bufferData.push([target, data, usage])
            },
            vertexAttribPointer: function (location: number, size: number, type: number, normalized: boolean, stride: number, offset: number) {
                calls.vertexAttribPointer.push([location, size, type, normalized, stride, offset])
            },
            enableVertexAttribArray: function (location: number) {
                calls.enableVertexAttribArray.push(location)
            }
        }

        return { gl: gl, calls: calls }
    }

    it("write 默认使用 STATIC_DRAW 写入 ARRAY_BUFFER", function () {
        let env = createGL()
        let data = new Float32Array([1, 2, 3])

        new Buffer(env.gl).use().write(data)

        expect(env.calls.bindBuffer).toEqual([[env.gl.ARRAY_BUFFER, { id: "buffer" }]])
        expect(env.calls.bufferData).toEqual([[env.gl.ARRAY_BUFFER, data, env.gl.STATIC_DRAW]])
    })

    it("元素缓冲区使用 ELEMENT_ARRAY_BUFFER", function () {
        let env = createGL()
        let data = new Uint16Array([0, 1, 2])

        new Buffer(env.gl, true).use().write(data)

        expect(env.calls.bindBuffer).toEqual([[env.gl.ELEMENT_ARRAY_BUFFER, { id: "buffer" }]])
        expect(env.calls.bufferData).toEqual([[env.gl.ELEMENT_ARRAY_BUFFER, data, env.gl.STATIC_DRAW]])
    })

    it("divide 默认按 FLOAT、元素数换算 stride/offset", function () {
        let env = createGL()

        new Buffer(env.gl).use()
            .write(new Float32Array([1, 2, 3, 4, 5, 6]))
            .divide(3, 3, 2, 1)

        expect(env.calls.vertexAttribPointer).toEqual([[3, 3, env.gl.FLOAT, false, 8, 4]])
        expect(env.calls.enableVertexAttribArray).toEqual([3])
    })
})

describe("WebGL Shader 兼容基线", function () {

    function createGL(options?: { compileOk?: boolean, linkOk?: boolean }) {
        let compileOk = options && options.compileOk !== undefined ? options.compileOk : true
        let linkOk = options && options.linkOk !== undefined ? options.linkOk : true
        let program = { id: "program" }
        let calls = {
            shaderSource: [] as any[],
            attachShader: [] as any[],
            linkProgram: [] as any[],
            useProgram: [] as any[],
            deleteShader: [] as any[],
            deleteProgram: [] as any[]
        }
        let shaderIndex = 0

        let gl: any = {
            VERTEX_SHADER: 35633,
            FRAGMENT_SHADER: 35632,
            COMPILE_STATUS: 35713,
            LINK_STATUS: 35714,
            createShader: function (type: number) {
                return { id: "shader-" + (++shaderIndex), type: type }
            },
            shaderSource: function (shader: any, source: string) {
                calls.shaderSource.push([shader, source])
            },
            compileShader: function () { },
            getShaderParameter: function () {
                return compileOk
            },
            getShaderInfoLog: function () {
                return "compile failed"
            },
            createProgram: function () {
                return program
            },
            attachShader: function (programObject: any, shader: any) {
                calls.attachShader.push([programObject, shader])
            },
            linkProgram: function (programObject: any) {
                calls.linkProgram.push([programObject])
            },
            getProgramParameter: function () {
                return linkOk
            },
            getProgramInfoLog: function () {
                return "link failed"
            },
            useProgram: function (programObject: any) {
                calls.useProgram.push([programObject])
            },
            deleteShader: function (shader: any) {
                calls.deleteShader.push([shader])
            },
            deleteProgram: function (programObject: any) {
                calls.deleteProgram.push([programObject])
            },
            getAttribLocation: function () {
                return 0
            },
            getUniformLocation: function () {
                return {}
            },
            uniformMatrix4fv: function () { },
            uniform1f: function () { },
            uniform1i: function () { },
            uniform2f: function () { },
            uniform3f: function () { },
            uniform4f: function () { },
            uniformMatrix3fv: function () { }
        }

        return { gl: gl, calls: calls, program: program }
    }

    it("compile 编译并链接两个着色器，use 使用当前 program", function () {
        let env = createGL()
        let shader = new Shader(env.gl)

        shader.compile("vertex source", "fragment source").use()

        expect(env.calls.shaderSource).toEqual([
            [{ id: "shader-1", type: env.gl.VERTEX_SHADER }, "vertex source"],
            [{ id: "shader-2", type: env.gl.FRAGMENT_SHADER }, "fragment source"]
        ])
        expect(env.calls.attachShader.length).toBe(2)
        expect(env.calls.linkProgram).toEqual([[env.program]])
        expect(env.calls.useProgram).toEqual([[env.program]])
        expect(shader.program).toBe(env.program)

        // 链接完成后两个着色器对象都应被释放
        expect(env.calls.deleteShader.length).toBe(2)
        expect(env.calls.deleteProgram.length).toBe(0)
    })

    it("着色器编译失败保持原有异常文案", function () {
        let env = createGL({ compileOk: false })

        expect(function () {
            new Shader(env.gl).compile("v", "f")
        }).toThrowError("Failed to compile shader:compile failed")
    })

    it("着色器链接失败保持原有异常文案", function () {
        let env = createGL({ linkOk: false })

        expect(function () {
            new Shader(env.gl).compile("v", "f")
        }).toThrowError("Failed to link program: link failed")
    })
})
