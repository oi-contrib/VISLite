import { toGeometry } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 高度场（地形网格）
 *
 * x / z 是两个方向上的坐标数组，values[j][i] 是 (x[i], z[j]) 处的高度。
 * 生成的三角形绕序与「左上 → 右下」一致，法线用中心差分估算，
 * 与渲染器里原先把曲面直接拼成网格的算法逐点一致，方便替换过去复用。
 */
export default function heightmap(x: number[], z: number[], values: number[][]): GeometryType {
    if (!x || !z || !values || x.length < 2 || z.length < 2) {
        throw new Error("geometry.heightmap: x and z need at least two coordinates.")
    }
    if (values.length !== z.length) {
        throw new Error("geometry.heightmap: values rows must match z.")
    }
    for (let j = 0; j < values.length; j++) {
        if (!values[j] || values[j].length !== x.length) {
            throw new Error("geometry.heightmap: values columns must match x.")
        }
    }

    const nx = x.length
    const nz = z.length

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []

    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const y = values[j][i]
            position.push(x[i], y, z[j])
            uv.push(i / (nx - 1), j / (nz - 1))

            // 中心差分：x 方向切线 tx，z 方向切线 tz，叉乘得到法线
            const x0 = x[Math.max(0, i - 1)]
            const x1 = x[Math.min(nx - 1, i + 1)]
            const z0 = z[Math.max(0, j - 1)]
            const z1 = z[Math.min(nz - 1, j + 1)]
            const yLeft = values[j][Math.max(0, i - 1)]
            const yRight = values[j][Math.min(nx - 1, i + 1)]
            const yPrev = values[Math.max(0, j - 1)][i]
            const yNext = values[Math.min(nz - 1, j + 1)][i]

            const tx = [x1 - x0, yRight - yLeft, 0]
            const tz = [0, yNext - yPrev, z1 - z0]

            const cx = tz[1] * tx[2] - tz[2] * tx[1]
            const cy = tz[2] * tx[0] - tz[0] * tx[2]
            const cz = tz[0] * tx[1] - tz[1] * tx[0]
            const length = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1

            normal.push(cx / length, cy / length, cz / length)
        }
    }

    const index: number[] = []
    for (let j = 0; j < nz - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
            const a = j * nx + i
            const b = a + 1
            const c = a + nx
            const d = c + 1

            index.push(a, c, b, b, c, d)
        }
    }

    return toGeometry(position, normal, uv, index)
}
