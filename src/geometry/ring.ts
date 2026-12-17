import { toGeometry } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 圆环面（扁平环带）
 * 位于 xoy 平面、朝向 +z，与 plane / torus 保持同一朝向约定
 * 常用于地环、光环、环形进度这类装饰
 */
export default function ring(innerRadius: number = 0.5, outerRadius: number = 1, thetaSegments: number = 32): GeometryType {
    const seg = Math.max(3, Math.floor(thetaSegments))

    let inner = Math.max(0, innerRadius)
    let outer = Math.max(0, outerRadius)
    if (inner > outer) {
        const temp = inner
        inner = outer
        outer = temp
    }

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 两圈顶点：内圈 + 外圈，每段一个四边形
    for (let i = 0; i <= seg; i++) {
        const u = i / seg
        const theta = u * Math.PI * 2
        const cos = Math.cos(theta)
        const sin = Math.sin(theta)

        position.push(inner * cos, inner * sin, 0)
        normal.push(0, 0, 1)
        uv.push(u, 0)

        position.push(outer * cos, outer * sin, 0)
        normal.push(0, 0, 1)
        uv.push(u, 1)
    }

    for (let i = 0; i < seg; i++) {
        const a = i * 2
        const b = a + 1
        const c = a + 2
        const d = a + 3

        // 逆时针朝 +z
        index.push(a, b, c, b, d, c)
    }

    return toGeometry(position, normal, uv, index)
}
