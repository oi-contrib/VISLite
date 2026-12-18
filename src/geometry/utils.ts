import type { GeometryType } from "../../types/geometry"

export interface GeometryTransformType {
    position?: number[]
    /** 旋转弧度 [rx, ry, rz]，按 X→Y→Z 顺序 */
    rotation?: number[]
    scale?: number | number[]
}

export interface GeometryBoundsType {
    min: number[]
    max: number[]
}

function scaleOf(transform: GeometryTransformType): number[] {
    const scale = transform.scale
    if (scale === undefined) return [1, 1, 1]
    if (typeof scale === "number") return [scale, scale, scale]
    return [
        scale[0] === undefined ? 1 : scale[0],
        scale[1] === undefined ? 1 : scale[1],
        scale[2] === undefined ? 1 : scale[2]
    ]
}

function applyPoint(point: number[], transform: GeometryTransformType): number[] {
    const scale = scaleOf(transform)
    const rotation = transform.rotation || [0, 0, 0]
    const position = transform.position || [0, 0, 0]

    let x = point[0] * scale[0]
    let y = point[1] * scale[1]
    let z = point[2] * scale[2]

    if (rotation[0]) {
        const cos = Math.cos(rotation[0])
        const sin = Math.sin(rotation[0])
        const ny = y * cos - z * sin
        const nz = y * sin + z * cos
        y = ny
        z = nz
    }
    if (rotation[1]) {
        const cos = Math.cos(rotation[1])
        const sin = Math.sin(rotation[1])
        const nx = x * cos + z * sin
        const nz = -x * sin + z * cos
        x = nx
        z = nz
    }
    if (rotation[2]) {
        const cos = Math.cos(rotation[2])
        const sin = Math.sin(rotation[2])
        const nx = x * cos - y * sin
        const ny = x * sin + y * cos
        x = nx
        y = ny
    }

    return [x + (position[0] || 0), y + (position[1] || 0), z + (position[2] || 0)]
}

function applyNormal(normal: number[], transform: GeometryTransformType): number[] {
    const scale = scaleOf(transform)
    const rotation = transform.rotation || [0, 0, 0]

    let x = normal[0] / (scale[0] || 1)
    let y = normal[1] / (scale[1] || 1)
    let z = normal[2] / (scale[2] || 1)

    if (rotation[0]) {
        const cos = Math.cos(rotation[0])
        const sin = Math.sin(rotation[0])
        const ny = y * cos - z * sin
        const nz = y * sin + z * cos
        y = ny
        z = nz
    }
    if (rotation[1]) {
        const cos = Math.cos(rotation[1])
        const sin = Math.sin(rotation[1])
        const nx = x * cos + z * sin
        const nz = -x * sin + z * cos
        x = nx
        z = nz
    }
    if (rotation[2]) {
        const cos = Math.cos(rotation[2])
        const sin = Math.sin(rotation[2])
        const nx = x * cos - y * sin
        const ny = x * sin + y * cos
        x = nx
        y = ny
    }

    const length = Math.sqrt(x * x + y * y + z * z) || 1
    return [x / length, y / length, z / length]
}

/** 变换一份几何，返回新对象，不修改输入 */
export function transform(source: GeometryType, transform: GeometryTransformType): GeometryType {
    const position = new Float32Array(source.position.length)
    const normal = new Float32Array(source.normal.length)

    for (let i = 0; i < source.position.length; i += 3) {
        const point = applyPoint([
            source.position[i] || 0,
            source.position[i + 1] || 0,
            source.position[i + 2] || 0
        ], transform)
        position[i] = point[0]
        position[i + 1] = point[1]
        position[i + 2] = point[2]

        const direction = applyNormal([
            source.normal[i] || 0,
            source.normal[i + 1] || 0,
            source.normal[i + 2] || 0
        ], transform)
        normal[i] = direction[0]
        normal[i + 1] = direction[1]
        normal[i + 2] = direction[2]
    }

    return {
        position: position,
        normal: normal,
        uv: source.uv.slice(),
        index: source.index.slice()
    }
}

/** 合并多份几何，索引会自动加上顶点偏移 */
export function merge(...sources: GeometryType[]): GeometryType {
    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []
    let vertexOffset = 0

    for (let s = 0; s < sources.length; s++) {
        const source = sources[s]
        for (let i = 0; i < source.position.length; i++) position.push(source.position[i])
        for (let i = 0; i < source.normal.length; i++) normal.push(source.normal[i])
        for (let i = 0; i < source.uv.length; i++) uv.push(source.uv[i])
        for (let i = 0; i < source.index.length; i++) index.push(source.index[i] + vertexOffset)
        vertexOffset += source.position.length / 3
    }

    const IndexArray = vertexOffset > 65535 ? Uint32Array : Uint16Array
    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new IndexArray(index)
    }
}

/** 根据索引三角形重新计算顶点法线 */
export function computeNormals(source: GeometryType): GeometryType {
    const normal = new Float32Array(source.position.length)
    const index = source.index

    for (let i = 0; i + 2 < index.length; i += 3) {
        const a = index[i] * 3
        const b = index[i + 1] * 3
        const c = index[i + 2] * 3

        const ax = source.position[b] - source.position[a]
        const ay = source.position[b + 1] - source.position[a + 1]
        const az = source.position[b + 2] - source.position[a + 2]
        const bx = source.position[c] - source.position[a]
        const by = source.position[c + 1] - source.position[a + 1]
        const bz = source.position[c + 2] - source.position[a + 2]

        const nx = ay * bz - az * by
        const ny = az * bx - ax * bz
        const nz = ax * by - ay * bx

        normal[a] += nx; normal[a + 1] += ny; normal[a + 2] += nz
        normal[b] += nx; normal[b + 1] += ny; normal[b + 2] += nz
        normal[c] += nx; normal[c + 1] += ny; normal[c + 2] += nz
    }

    for (let i = 0; i < normal.length; i += 3) {
        const length = Math.sqrt(
            normal[i] * normal[i] +
            normal[i + 1] * normal[i + 1] +
            normal[i + 2] * normal[i + 2]
        )
        if (length > 1e-8) {
            normal[i] /= length
            normal[i + 1] /= length
            normal[i + 2] /= length
        } else {
            normal[i] = 0
            normal[i + 1] = 1
            normal[i + 2] = 0
        }
    }

    return {
        position: source.position.slice(),
        normal: normal,
        uv: source.uv.slice(),
        index: source.index.slice()
    }
}

/** 几何的世界轴对齐包围盒 */
export function bounds(source: GeometryType): GeometryBoundsType {
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]

    for (let i = 0; i < source.position.length; i += 3) {
        for (let c = 0; c < 3; c++) {
            const value = source.position[i + c]
            if (value < min[c]) min[c] = value
            if (value > max[c]) max[c] = value
        }
    }

    if (min[0] === Infinity) return { min: [0, 0, 0], max: [0, 0, 0] }
    return { min, max }
}
