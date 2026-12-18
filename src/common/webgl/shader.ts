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
    if (!painter.getShaderParameter(shader, painter.COMPILE_STATUS)) {
        const log = painter.getShaderInfoLog(shader)
        painter.deleteShader(shader)
        // 文案与旧版保持一致，避免影响依赖异常信息的调用方
        throw new Error('Failed to compile shader:' + log)
    }

    return shader
}

//  建立着色器
const useShader = (painter: WebGLRenderingContext, vshaderSource: string, fshaderSource: string) => {

    // 分别加载顶点着色器对象和片段着色器对象
    const vertexShader = loadShader(painter, painter.VERTEX_SHADER, vshaderSource)
    const fragmentShader = loadShader(painter, painter.FRAGMENT_SHADER, fshaderSource)

    // 创建一个着色器程序
    const glProgram = painter.createProgram()
    if (glProgram == null) {
        painter.deleteShader(vertexShader)
        painter.deleteShader(fragmentShader)
        throw new Error('Unable to create program!')
    }

    // 把前面创建的两个着色器对象添加到着色器程序中
    painter.attachShader(glProgram, vertexShader)
    painter.attachShader(glProgram, fragmentShader)

    // 把着色器程序链接成一个完整的程序
    painter.linkProgram(glProgram)

    // 检测着色器程序链接是否成功
    const linked = painter.getProgramParameter(glProgram, painter.LINK_STATUS)
    const log = linked ? '' : painter.getProgramInfoLog(glProgram)

    // 链接完成后着色器对象就不再被需要，立即释放，避免每次 compile 都泄漏两个 shader
    // （按规范，attach 且 link 之后再 delete 是安全的，程序仍然可用）
    painter.deleteShader(vertexShader)
    painter.deleteShader(fragmentShader)

    if (!linked) {
        painter.deleteProgram(glProgram)
        throw new Error('Failed to link program: ' + log)
    }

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

    // 当前程序是否已编译并链接成功
    check() {
        if (!this.program) return false
        return !!this.__painter.getProgramParameter(this.program, this.__painter.LINK_STATUS)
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

    // 设置mat3
    matrix3(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniformMatrix3fv(location, false, value)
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

    // 设置vec2
    vec2(name: string, x: number, y: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform2f(location, x, y)
        return this
    }

    // 设置vec3
    vec3(name: string, x: number, y: number, z: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform3f(location, x, y, z)
        return this
    }

    // 设置vec4
    vec4(name: string, x: number, y: number, z: number, w: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform4f(location, x, y, z, w)
        return this
    }

    // 设置采样器（sampler2D/samplerCube）使用的纹理单元编号
    texture(name: string, unit: number) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform1i(location, unit)
        return this
    }

    // 设置 float 数组（uniform float xxx[N]）
    floatv(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform1fv(location, value)
        return this
    }

    // 设置 vec2 数组（uniform vec2 xxx[N]）
    vec2v(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform2fv(location, value)
        return this
    }

    // 设置 vec3 数组（uniform vec3 xxx[N]）
    vec3v(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform3fv(location, value)
        return this
    }

    // 设置 vec4 数组（uniform vec4 xxx[N]）
    vec4v(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniform4fv(location, value)
        return this
    }

    // 设置 mat3 数组（uniform mat3 xxx[N]）
    matrix3v(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniformMatrix3fv(location, false, value)
        return this
    }

    // 设置 mat4 数组（uniform mat4 xxx[N]）
    matrix4v(name: string, value: Float32Array | number[]) {
        const location = this.uniform(name)
        if (location) this.__painter.uniformMatrix4fv(location, false, value)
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