import { toGeometry, normalize3, cross3 } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 环面纽结（Torus Knot）
 * p、q 是纽结的两个缠绕参数：(2, 3) 是最常见的三叶结，(3, 4)、(2, 5) 更细密。
 * 曲线点用参数方程直接求，截面方向用「二阶差分」当法线，比固定 up 向量稳。
 */
export default function torusKnot(
    radius: number = 1,
    tube: number = 0.2,
    tubularSegments: number = 128,
    radialSegments: number = 16,
    p: number = 2,
    q: number = 3
): GeometryType {
    const tubular = Math.max(8, Math.floor(tubularSegments))
    const radial = Math.max(3, Math.floor(radialSegments))
    const R = Math.max(0.0001, radius)
    const r = Math.max(0.00001, tube)

    const at = (u: number): number[] => {
        const quOverP = q / p * u
        const cs = Math.cos(quOverP)
        const cu = Math.cos(u)
        const su = Math.sin(u)

        return [
            R * (2 + cs) * 0.5 * cu,
            R * (2 + cs) * su * 0.5,
            R * Math.sin(quOverP) * 0.5
        ]
    }

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    const total = Math.PI * 2 * p
    const step = total / tubular
    const epsilon = step * 0.01

    for (let i = 0; i <= tubular; i++) {
        const u = i * step
        const center = at(u)

        // 切向用前向差分，截面法线用二阶差分（近似曲率方向）
        const ahead = at(u + epsilon)
        const behind = at(u - epsilon)
        const tangent = normalize3([ahead[0] - behind[0], ahead[1] - behind[1], ahead[2] - behind[2]])

        const curvature: number[] = [
            ahead[0] - 2 * center[0] + behind[0],
            ahead[1] - 2 * center[1] + behind[1],
            ahead[2] - 2 * center[2] + behind[2]
        ]

        let axis = normalize3(curvature)
        // 曲率方向和切向平行时（直线段）退化，换一个任意垂直向量
        if (Math.abs(axis[0] * tangent[0] + axis[1] * tangent[1] + axis[2] * tangent[2]) > 0.999) {
            axis = normalize3(cross3(tangent, [0, 1, 0]))
        }

        const binormal = normalize3(cross3(tangent, axis))

        for (let j = 0; j <= radial; j++) {
            const v = j / radial
            const theta = v * Math.PI * 2
            const cos = Math.cos(theta)
            const sin = Math.sin(theta)

            const nx = axis[0] * cos + binormal[0] * sin
            const ny = axis[1] * cos + binormal[1] * sin
            const nz = axis[2] * cos + binormal[2] * sin

            position.push(center[0] + nx * r, center[1] + ny * r, center[2] + nz * r)
            normal.push(nx, ny, nz)
            uv.push(i / tubular, v)
        }
    }

    const stride = radial + 1
    for (let i = 0; i < tubular; i++) {
        for (let j = 0; j < radial; j++) {
            const a = i * stride + j
            const b = a + 1
            const c = a + stride
            const d = c + 1

            // 逆时针朝外
            index.push(a, b, c, b, d, c)
        }
    }

    return toGeometry(position, normal, uv, index)
}
