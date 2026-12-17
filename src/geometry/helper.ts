import type { GeometryType } from "../../types/geometry"

/**
 * 组装几何数据
 * 所有生成器都先往普通数组里 push，最后统一转成 TypedArray：
 *   - 顶点数不超过 65535 用 Uint16Array（WebGL1 原生支持）；
 *   - 超过时改用 Uint32Array（需要 OES_element_index_uint 扩展）。
 * 这样高度细分的地形、环面纽结不会因为索引溢出而静默画错。
 */
export function toGeometry(position: number[], normal: number[], uv: number[], index: number[]): GeometryType {
    const vertexCount = position.length / 3

    let indexArray: Uint16Array | Uint32Array
    if (vertexCount > 65535) {
        indexArray = new Uint32Array(index)
    } else {
        indexArray = new Uint16Array(index)
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: indexArray
    }
}

/**
 * 归一化一个三维向量（零向量回退成 (0,1,0)，避免后续除 0）
 */
export function normalize3(vector: number[]): number[] {
    const length = Math.sqrt(vector[0] * vector[0] + vector[1] * vector[1] + vector[2] * vector[2])

    if (!length) return [0, 1, 0]

    return [vector[0] / length, vector[1] / length, vector[2] / length]
}

/**
 * 三维叉积
 */
export function cross3(a: number[], b: number[]): number[] {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ]
}
