import type { GeometryType } from "../../types/geometry"

/**
 * 平面
 * 位于 xoy 平面，法线朝 +z
 *
 * 默认 1×1 段（两个三角形），细分后可以用来做网格地面或波浪面：
 * 段数越多，顶点越多，每帧改动位置时开销也越大。
 * 想做「地面」请再乘一个绕 x 轴 -PI/2 的旋转矩阵，把它转到 xz 平面。
 */
export default function plane(width: number = 1, height: number = 1, widthSegments: number = 1, heightSegments: number = 1): GeometryType {
    const wSeg = Math.max(1, Math.floor(widthSegments))
    const hSeg = Math.max(1, Math.floor(heightSegments))

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    const halfW = width * 0.5
    const halfH = height * 0.5

    for (let y = 0; y <= hSeg; y++) {
        const v = y / hSeg
        const py = halfH - v * height

        for (let x = 0; x <= wSeg; x++) {
            const u = x / wSeg
            const px = -halfW + u * width

            position.push(px, py, 0)
            normal.push(0, 0, 1)
            uv.push(u, 1 - v)
        }
    }

    for (let y = 0; y < hSeg; y++) {
        for (let x = 0; x < wSeg; x++) {
            const a = y * (wSeg + 1) + x
            const b = a + wSeg + 1

            index.push(a, b, a + 1, b, b + 1, a + 1)
        }
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new Uint16Array(index)
    }
}