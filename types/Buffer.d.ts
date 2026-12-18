/**
 * WebGL缓冲区类型定义
 * 用于管理WebGL中的顶点缓冲数据和元素缓冲数据
 */
export default interface BufferType {

    /**
     * 使用这个缓冲区对象
     * 必须先调用此方法，然后才能写入数据或分配使用
     * @returns 返回当前实例，支持链式调用
     */
    use(): this

    /**
     * 向缓冲区写入数据
     * @param data 具体的数据内容，支持多种类型数组
     * @param usage 缓冲区用途，可选，默认 STATIC_DRAW
     * @returns 返回当前实例，支持链式调用
     */
    write(data: Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array, usage?: number): this

    /**
     * 分配缓冲区数据到着色器变量
     * @param location 着色器变量位置
     * @param size 每个顶点的数据分量数
     * @param stride 每组数据的元素个数（内部会乘以 BYTES_PER_ELEMENT）
     * @param offset 数据偏移的元素个数（内部会乘以 BYTES_PER_ELEMENT）
     * @param type 数据类型，可选，默认 FLOAT
     * @param normalized 是否归一化，可选，默认 false
     * @returns 返回当前实例，支持链式调用
     */
    divide(location: number, size: number, stride: number, offset?: number, type?: number, normalized?: boolean): this

    /**
     * 分配缓冲区数据到着色器变量（字节版本）
     * 与 divide 的区别是 stride 和 offset 直接以字节为单位
     * @param location 着色器变量位置
     * @param size 每个顶点的数据分量数
     * @param strideBytes 相邻两个顶点数据项之间的字节数
     * @param offsetBytes 数据起点字节偏移，可选，默认 0
     * @param type 数据类型，可选，默认 FLOAT
     * @param normalized 是否归一化，可选，默认 false
     * @returns 返回当前实例，支持链式调用
     */
    divideBytes(location: number, size: number, strideBytes: number, offsetBytes?: number, type?: number, normalized?: boolean): this

    /**
     * 分配整数 attribute（WebGL2 vertexAttribIPointer）
     * @param location 着色器变量位置
     * @param size 每个顶点的数据分量数
     * @param stride 每组数据的元素个数
     * @param offset 数据偏移的元素个数，可选，默认 0
     * @param type 整数类型，可选，默认 INT
     * @returns 返回当前实例，支持链式调用
     */
    divideInteger(location: number, size: number, stride: number, offset?: number, type?: number): this

    /**
     * 设置实例化 attribute 的分频
     * @param location 着色器变量位置
     * @param divisor 每 divisor 个实例前进一次，默认 1
     * @returns 返回当前实例，支持链式调用
     */
    divisor(location: number, divisor?: number): this

    /**
     * 缓冲区中的数据量
     * 元素缓冲返回索引个数；顶点缓冲在分配过 divide/divideBytes 后返回顶点数，否则返回元素总数
     * @returns 数量
     */
    count(): number

    /**
     * 更新缓冲区部分数据
     * @param data 具体的数据内容
     * @param offset 字节偏移，可选，默认 0
     * @returns 返回当前实例，支持链式调用
     */
    update(data: Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array, offset?: number): this

    /**
     * 释放缓冲区
     * @returns 返回当前实例，支持链式调用
     */
    dispose(): this

}