import type { GeometryType } from "../../types/geometry"

/**
 * 球体
 * 用经纬网格细分，法线与归一化位置同向
 *
 * 参数化（θ 为纬度角、φ 为经度角）：
 *   x = -cos(φ) · sin(θ)
 *   y =  cos(θ)
 *   z =  sin(φ) · sin(θ)
 * θ 从 0（北极，y = radius）走到 PI（南极），
 * 所以 v = 0 对应顶部；uv 里的 v 取 1 - v，让纹理原点落在左上角，
 * 这是纹理坐标的常规约定。
 * 法线就是归一化后的位置（球面法线必然沿半径向外），单位球不需要再除长度。
 */
export default function sphere(radius: number = 1, widthSegments: number = 32, heightSegments: number = 16): GeometryType {
    const wSeg = Math.max(3, Math.floor(widthSegments))
    const hSeg = Math.max(2, Math.floor(heightSegments))

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    for (let y = 0; y <= hSeg; y++) {
        const v = y / hSeg
        const theta = v * Math.PI
        const sinTheta = Math.sin(theta)
        const cosTheta = Math.cos(theta)

        for (let x = 0; x <= wSeg; x++) {
            const u = x / wSeg
            const phi = u * Math.PI * 2

            const nx = -Math.cos(phi) * sinTheta
            const ny = cosTheta
            const nz = Math.sin(phi) * sinTheta

            position.push(radius * nx, radius * ny, radius * nz)
            normal.push(nx, ny, nz)
            uv.push(u, 1 - v)
        }
    }

    for (let y = 0; y < hSeg; y++) {
        for (let x = 0; x < wSeg; x++) {
            const a = y * (wSeg + 1) + x
            const b = a + wSeg + 1

            // 两极附近退化的三角形跳过
            if (y !== 0) index.push(a, b, a + 1)
            if (y !== hSeg - 1) index.push(b, b + 1, a + 1)
        }
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new Uint16Array(index)
    }
}