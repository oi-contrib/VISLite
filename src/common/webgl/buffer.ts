// 缓冲区分为两种：
// 1.缓冲区中保存了包含顶点的数据
// 2.缓冲区保存了包含顶点的索引值

// 获取一个新的缓冲区
// isElement默认false，创建第一种缓冲区，为true创建第二种
const newBuffer = (painter: WebGLRenderingContext) => {
    const buffer = painter.createBuffer()
    if (buffer == null) throw new Error('Unable to create buffer!')
    return buffer
}

// 数据写入缓冲区
// data是一个类型化数组，表示写入的数据
// usage表示程序如何使用存储在缓冲区的数据
const writeBuffer = (painter: WebGLRenderingContext, data: ArrayBuffer, isElement: boolean, usage: number) => {
    const TYPE = isElement ? painter.ELEMENT_ARRAY_BUFFER : painter.ARRAY_BUFFER
    painter.bufferData(TYPE, data, usage)
}

// 使用缓冲区数据
// location指定待分配的attribute变量的存储位置
// size每个分量个数
// type数据类型，应该是以下的某个：
//      gl.UNSIGNED_BYTE    Uint8Array
//      gl.SHORT            Int16Array
//      gl.UNSIGNED_SHORT   Uint16Array
//      gl.INT              Int32Array
//      gl.UNSIGNED_INT     Uint32Array
//      gl.FLOAT            Float32Array
// stride相邻两个数据项的字节数
// offset数据的起点字节位置
// normalized是否把非浮点型的数据归一化到[0,1]或[-1,1]区间
const useBuffer = (painter: WebGLRenderingContext, location: number, size: number, type: number, stride: number, offset: number, normalized: boolean) => {

    // 把缓冲区对象分配给目标变量
    painter.vertexAttribPointer(location, size, type, normalized, stride, offset)

    // 连接目标对象和缓冲区对象
    painter.enableVertexAttribArray(location)
}

class BufferObject {

    private __painter: WebGLRenderingContext
    private __isElement: boolean

    private __buffer: WebGLBuffer
    private __type: number
    private __fsize: number
    private __length: number = 0
    private __size: number = 0

    constructor(painter: WebGLRenderingContext, isElement: boolean = false) {
        this.__painter = painter
        this.__isElement = isElement

        this.__buffer = newBuffer(painter) as WebGLBuffer
        this.__type = isElement ? painter.ELEMENT_ARRAY_BUFFER : painter.ARRAY_BUFFER
    }

    // 使用这个缓冲区对象
    // （先于写入和分配）
    use() {
        this.__painter.bindBuffer(this.__type, this.__buffer) // 绑定到目标
        return this
    }

    // 写入数据
    // usage默认STATIC_DRAW，动态数据可传DYNAMIC_DRAW
    write(data: Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array, usage: number = this.__painter.STATIC_DRAW) {
        writeBuffer(this.__painter, data, this.__isElement, usage)
        this.__fsize = data.BYTES_PER_ELEMENT
        this.__length = data.length
        return this
    }

    // 分配使用
    // 第2～4位参数分别表示：一个完整数据的长度、一组数据的长度、读取位置偏移
    // 这里的 stride 与 offset 都按"元素个数"计，内部乘以 BYTES_PER_ELEMENT
    // type默认FLOAT，normalized默认false
    divide(location: number, size: number, stride: number, offset: number = 0, type: number = this.__painter.FLOAT, normalized: boolean = false) {
        useBuffer(this.__painter, location, size, type, stride * this.__fsize, offset * this.__fsize, normalized)
        this.__size = size
        return this
    }

    // 分配使用（字节版本）
    // 和 divide 的区别是 stride 与 offset 直接就是字节数，不再乘以 BYTES_PER_ELEMENT
    // 适合交错顶点数据里已经算好字节偏移的场景
    divideBytes(location: number, size: number, strideBytes: number, offsetBytes: number = 0, type: number = this.__painter.FLOAT, normalized: boolean = false) {
        useBuffer(this.__painter, location, size, type, strideBytes, offsetBytes, normalized)
        this.__size = size
        return this
    }

    // 整数 attribute（WebGL2 的 vertexAttribIPointer）
    // WebGL1 没有这个能力，会明确报错，避免静默画错
    divideInteger(location: number, size: number, stride: number, offset: number = 0, type: number = this.__painter.INT) {
        const gl = this.__painter as any
        if (typeof gl.vertexAttribIPointer !== "function") {
            throw new Error("Buffer.divideInteger: vertexAttribIPointer is not available in this WebGL context.")
        }

        gl.vertexAttribIPointer(location, size, type, stride * this.__fsize, offset * this.__fsize)
        gl.enableVertexAttribArray(location)
        this.__size = size
        return this
    }

    // 设置实例化 attribute 的分频（每 divisor 个实例前进一次）
    // WebGL2 用 vertexAttribDivisor，WebGL1 回退到 ANGLE_instanced_arrays
    divisor(location: number, divisor: number = 1) {
        const gl = this.__painter as any
        const value = divisor > 0 ? divisor : 0

        if (typeof gl.vertexAttribDivisor === "function") {
            gl.vertexAttribDivisor(location, value)
            return this
        }

        const ext = gl.getExtension && gl.getExtension("ANGLE_instanced_arrays")
        if (ext && typeof ext.vertexAttribDivisorANGLE === "function") {
            ext.vertexAttribDivisorANGLE(location, value)
            return this
        }

        throw new Error("Buffer.divisor: instanced arrays are not available in this WebGL context.")
    }

    // 缓冲区中的数据量
    // 元素缓冲返回索引个数；顶点缓冲在调用过 divide/divideBytes 后返回顶点数，否则返回元素总数
    count() {
        if (this.__isElement || this.__size === 0) return this.__length
        return this.__length / this.__size
    }

    // 更新缓冲区部分数据
    // offset为字节偏移
    update(data: Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array, offset: number = 0) {
        this.use()
        this.__painter.bufferSubData(this.__type, offset, data)
        return this
    }

    // 释放缓冲区
    dispose() {
        this.__painter.deleteBuffer(this.__buffer)
        return this
    }
}

export default BufferObject