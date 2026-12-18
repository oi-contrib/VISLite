/**
 * 着色器类型定义
 * 用于WebGL着色器的编译和使用
 */
export default interface ShaderType {

    /** 着色器程序对象 */
    program: WebGLProgram

    /**
     * 使用这个着色器程序
     * @returns 返回当前实例，支持链式调用
     */
    use(): this

    /**
     * 当前程序是否已编译并链接成功
     * @returns 链接成功返回 true
     */
    check(): boolean

    /**
     * 编译着色器程序
     * @param vshaderSource 顶点着色器源码
     * @param fshaderSource 片段着色器源码
     * @returns 返回当前实例，支持链式调用
     */
    compile(vshaderSource: string, fshaderSource: string): this

    /**
     * 获取 attribute 位置（带缓存）
     * @param name 变量名
     * @returns 位置，未找到时为 -1
     */
    attribute(name: string): number

    /**
     * 获取 uniform 位置（带缓存）
     * @param name 变量名
     * @returns 位置，未找到时为 null
     */
    uniform(name: string): WebGLUniformLocation | null

    /**
     * 设置 mat4 uniform
     * @param name 变量名
     * @param value 矩阵值
     * @returns 返回当前实例，支持链式调用
     */
    matrix4(name: string, value: Float32Array | number[]): this

    /**
     * 设置 mat3 uniform
     * @param name 变量名
     * @param value 矩阵值
     * @returns 返回当前实例，支持链式调用
     */
    matrix3(name: string, value: Float32Array | number[]): this

    /**
     * 设置 float uniform
     * @param name 变量名
     * @param value 值
     * @returns 返回当前实例，支持链式调用
     */
    float(name: string, value: number): this

    /**
     * 设置 int uniform
     * @param name 变量名
     * @param value 值
     * @returns 返回当前实例，支持链式调用
     */
    int(name: string, value: number): this

    /**
     * 设置 vec2 uniform
     * @param name 变量名
     * @param x x分量
     * @param y y分量
     * @returns 返回当前实例，支持链式调用
     */
    vec2(name: string, x: number, y: number): this

    /**
     * 设置 vec3 uniform
     * @param name 变量名
     * @param x x分量
     * @param y y分量
     * @param z z分量
     * @returns 返回当前实例，支持链式调用
     */
    vec3(name: string, x: number, y: number, z: number): this

    /**
     * 设置 vec4 uniform
     * @param name 变量名
     * @param x x分量
     * @param y y分量
     * @param z z分量
     * @param w w分量
     * @returns 返回当前实例，支持链式调用
     */
    vec4(name: string, x: number, y: number, z: number, w: number): this

    /**
     * 设置采样器（sampler2D / samplerCube）使用的纹理单元编号
     * @param name 变量名
     * @param unit 纹理单元编号
     * @returns 返回当前实例，支持链式调用
     */
    texture(name: string, unit: number): this

    /** 设置 float 数组 uniform（uniform float name[N]） */
    floatv(name: string, value: Float32Array | number[]): this

    /** 设置 vec2 数组 uniform（uniform vec2 name[N]） */
    vec2v(name: string, value: Float32Array | number[]): this

    /** 设置 vec3 数组 uniform（uniform vec3 name[N]） */
    vec3v(name: string, value: Float32Array | number[]): this

    /** 设置 vec4 数组 uniform（uniform vec4 name[N]） */
    vec4v(name: string, value: Float32Array | number[]): this

    /** 设置 mat3 数组 uniform（uniform mat3 name[N]） */
    matrix3v(name: string, value: Float32Array | number[]): this

    /** 设置 mat4 数组 uniform（uniform mat4 name[N]） */
    matrix4v(name: string, value: Float32Array | number[]): this

    /**
     * 释放着色器程序
     * @returns 返回当前实例，支持链式调用
     */
    destroy(): this

}