// 着色器分为两类：顶点着色器 + 片段着色器
// 前者用于定义一个点的特性，比如位置，大小，颜色等
// 后者用于针对每个片段（可以理解为像素）进行处理

// 着色器采用的语言是：GLSL ES语言

// 把着色器字符串加载成着色器对象
const loadShader = (painter: WebGLRenderingContext, type: number, source: string) => {

    // 创建着色器对象
    const shader = painter.createShader(type)
    if (shader == null) throw new Error('Unable to create shader!')

    // 绑定资源
    painter.shaderSource(shader, source)

    // 编译着色器
    painter.compileShader(shader)

    // 检测着色器编译是否成功
    if (!painter.getShaderParameter(shader, painter.COMPILE_STATUS))
        throw new Error('Failed to compile shader:' + painter.getShaderInfoLog(shader))

    return shader
}

//  建立着色器
const useShader = (painter: WebGLRenderingContext, vshaderSource: string, fshaderSource: string) => {

    // 分别加载顶点着色器对象和片段着色器对象
    const vertexShader = loadShader(painter, painter.VERTEX_SHADER, vshaderSource)
    const fragmentShader = loadShader(painter, painter.FRAGMENT_SHADER, fshaderSource)

    // 创建一个着色器程序
    const glProgram = painter.createProgram() as WebGLProgram

    // 把前面创建的两个着色器对象添加到着色器程序中
    painter.attachShader(glProgram, vertexShader)
    painter.attachShader(glProgram, fragmentShader)

    // 把着色器程序链接成一个完整的程序
    painter.linkProgram(glProgram)

    // 检测着色器程序链接是否成功
    if (!painter.getProgramParameter(glProgram, painter.LINK_STATUS))
        throw new Error('Failed to link program: ' + painter.getProgramInfoLog(glProgram))

    return glProgram
}

class ShaderObject {

    private __painter: WebGLRenderingContext

    private __attribLocations: { [key: string]: number } = Object.create(null)
    private __uniformLocations: { [key: string]: WebGLUniformLocation | null } = Object.create(null)

    program: WebGLProgram

    constructor(painter: WebGLRenderingContext) {
        this.__painter = painter
    }

    // 使用这个程序
    // （后于编译）
    use() {
        this.__painter.useProgram(this.program)
        return this
    }

    // 编译着色器程序
    compile(vshaderSource: string, fshaderSource: string) {
        this.program = useShader(this.__painter, vshaderSource, fshaderSource) as WebGLProgram

        // 程序变了，旧的location缓存必须失效
        this.__attribLocations = Object.create(null)
        this.__uniformLocations = Object.create(null)

        return this
    }

    // 获取attribute位置（带缓存）
    attribute(name: string) {
        if (!this.program) throw new Error('Shader has not been compiled.')

        if (this.__attribLocations[name] === undefined) {
            this.__attribLocations[name] = this.__painter.getAttribLocation(this.program, name)
        }

        return this.__attribLocations[name]
    }

    // 获取uniform位置（带缓存）
    uniform(name: string) {
        if (!this.program) throw new Error('Shader has not been compiled.')

        if (!(name in this.__uniformLocations)) {
            this.__uniformLocations[name] = this.__painter.getUniformLocation(this.program, name)
        }

        return this.__uniformLocations[name]
    }

    // 设置mat4
    matrix4(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniformMatrix4fv(location, false, value)
        return this
    }

    // 设置float
    float(name: string, value: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform1f(location, value)
        return this
    }

    // 设置int
    int(name: string, value: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform1i(location, value)
        return this
    }

    // 设置vec3
    vec3(name: string, x: number, y: number, z: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform3f(location, x, y, z)
        return this
    }

    // 释放着色器程序
    destroy() {
        if (this.program) this.__painter.deleteProgram(this.program)

        this.__attribLocations = Object.create(null)
        this.__uniformLocations = Object.create(null)

        return this
    }
}

export default ShaderObject