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
     * 设置 vec3 uniform
     * @param name 变量名
     * @param x x分量
     * @param y y分量
     * @param z z分量
     * @returns 返回当前实例，支持链式调用
     */
    vec3(name: string, x: number, y: number, z: number): this

    /**
     * 释放着色器程序
     * @returns 返回当前实例，支持链式调用
     */
    destroy(): this

}