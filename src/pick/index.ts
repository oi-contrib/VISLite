/**
 * 屏幕拾取与射线求交（纯数学，不依赖 DOM，也不依赖任何具体渲染器）
 *
 * 屏幕空间函数统一接收一个「投影函数」：
 *   project(x, y, z) → [屏幕 x, 屏幕 y, NDC 深度]
 * 相机怎么实现都行，只要能给出这个结果；这样可以同时适配
 * vislite/camera 的 OrbitCamera 和任何自建相机。
 */

/** 屏幕空间的点 */
export interface ScreenPoint {
    x: number
    y: number
}

/** 屏幕命中结果：NDC 深度 + 命中处的世界坐标 */
export interface ScreenHit {
    depth: number
    point: number[]
}

/** 折线命中结果 */
export interface PolylineHit extends ScreenHit {
    segmentIndex: number
}

/** 包围盒 */
export interface BoundsType {
    min: number[]
    max: number[]
}

/** 投影函数类型 */
export type Projector = (x: number, y: number, z: number) => number[]

const TRIANGLE_EPSILON = 1e-4
const RAY_EPSILON = 1e-7

/** 兼容 [x, y] 与 { x, y } 两种屏幕点写法 */
function toPoint(point: ScreenPoint | number[]): number[] {
    return Array.isArray(point) ? point : [point.x, point.y]
}

/**
 * 用相机生成投影函数
 * 相机需要提供 project(point, width, height)（vislite/camera 就是这种签名）
 */
export function projector(camera: { project(point: number[], width?: number, height?: number): number[] }, width?: number, height?: number): Projector {
    return function (x: number, y: number, z: number) {
        return camera.project([x, y, z], width, height)
    }
}

/**
 * 已经投影过的屏幕三角形命中。
 * 渲染器通常先投影一遍做裁剪，再逐个三角形求交；这个入口避免第二次投影。
 */
export function screenTriangleProjected(
    pa: number[],
    pb: number[],
    pc: number[],
    a: number[],
    b: number[],
    c: number[],
    x: number,
    y: number
): ScreenHit | null {
    if (!pa || !pb || !pc) return null

    // 落在裁剪体之外（深度超出 -1 ~ 1）直接跳过
    if (pa[2] < -1 || pa[2] > 1 || pb[2] < -1 || pb[2] > 1 || pc[2] < -1 || pc[2] > 1) return null

    const denominator = (pb[1] - pc[1]) * (pa[0] - pc[0]) + (pc[0] - pb[0]) * (pa[1] - pc[1])
    if (Math.abs(denominator) < 1e-9) return null

    const u = ((pb[1] - pc[1]) * (x - pc[0]) + (pc[0] - pb[0]) * (y - pc[1])) / denominator
    const v = ((pc[1] - pa[1]) * (x - pc[0]) + (pa[0] - pc[0]) * (y - pc[1])) / denominator
    const w = 1 - u - v

    if (u < -TRIANGLE_EPSILON || v < -TRIANGLE_EPSILON || w < -TRIANGLE_EPSILON) return null

    const depth = u * pa[2] + v * pb[2] + w * pc[2]
    if (depth < -1 || depth > 1) return null

    return {
        depth: depth,
        point: [
            u * a[0] + v * b[0] + w * c[0],
            u * a[1] + v * b[1] + w * c[1],
            u * a[2] + v * b[2] + w * c[2]
        ]
    }
}

/**
 * 屏幕空间三角形命中
 * 返回命中处的 NDC 深度与世界坐标（用重心坐标插值），未命中返回 null
 */
export function screenTriangle(
    project: Projector,
    a: number[],
    b: number[],
    c: number[],
    x: number,
    y: number
): ScreenHit | null {
    const pa = project(a[0], a[1], a[2])
    const pb = project(b[0], b[1], b[2])
    const pc = project(c[0], c[1], c[2])

    return screenTriangleProjected(pa, pb, pc, a, b, c, x, y)
}

/**
 * 折线命中：按屏幕距离判断，tolerance 单位是像素
 * screenPoints 与 worldPoints 一一对应，depths 是每个点的 NDC 深度
 */
export function screenPolyline(
    screenPoints: ScreenPoint[] | number[][],
    worldPoints: number[][],
    depths: number[],
    x: number,
    y: number,
    tolerance: number = 5
): PolylineHit | null {
    const tolerance2 = tolerance * tolerance
    let best: PolylineHit | null = null

    for (let i = 0; i + 1 < screenPoints.length; i++) {
        const a = toPoint(screenPoints[i])
        const b = toPoint(screenPoints[i + 1])
        const ax = a[0]
        const ay = a[1]
        const bx = b[0]
        const by = b[1]

        const dx = bx - ax
        const dy = by - ay
        const length2 = dx * dx + dy * dy
        if (length2 === 0) continue

        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length2))
        const px = ax + dx * t
        const py = ay + dy * t
        const distance2 = (x - px) * (x - px) + (y - py) * (y - py)
        if (distance2 > tolerance2) continue

        const wa = worldPoints[i]
        const wb = worldPoints[i + 1]
        const depth = depths[i] + (depths[i + 1] - depths[i]) * t

        if (best === null || depth < best.depth) {
            best = {
                depth: depth,
                segmentIndex: i,
                point: [
                    wa[0] + (wb[0] - wa[0]) * t,
                    wa[1] + (wb[1] - wa[1]) * t,
                    wa[2] + (wb[2] - wa[2]) * t
                ]
            }
        }
    }

    return best
}

/** 屏幕点集的凸包（Andrew 单调链），用于把投影后的包围盒收紧成多边形 */
export function hull(points: ScreenPoint[] | number[][]): number[][] {
    const list: number[][] = points.map(p => Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y])
    if (list.length <= 3) return list

    const sorted = list.slice().sort(function (a, b) {
        return a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]
    })

    const cross = function (o: number[], a: number[], b: number[]) {
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    }

    const lower: number[][] = []
    for (let i = 0; i < sorted.length; i++) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], sorted[i]) <= 0) {
            lower.pop()
        }
        lower.push(sorted[i])
    }

    const upper: number[][] = []
    for (let i = sorted.length - 1; i >= 0; i--) {
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], sorted[i]) <= 0) {
            upper.pop()
        }
        upper.push(sorted[i])
    }

    upper.pop()
    lower.pop()

    return lower.concat(upper)
}

/** 点是否在多边形内（射线法，边界算命中） */
export function insidePolygon(points: ScreenPoint[] | number[][], x: number, y: number): boolean {
    let inside = false

    const at = function (index: number) {
        const point = points[index]
        return Array.isArray(point) ? [point[0], point[1]] : [point.x, point.y]
    }

    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const current = at(i)
        const previous = at(j)
        const xi = current[0], yi = current[1]
        const xj = previous[0], yj = previous[1]

        // 边界单独判断，避免射线法在边上的抖动
        if ((x - xi) * (yj - yi) === (y - yi) * (xj - xi) &&
            x >= Math.min(xi, xj) && x <= Math.max(xi, xj) &&
            y >= Math.min(yi, yj) && y <= Math.max(yi, yj)) {
            return true
        }

        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) {
            inside = !inside
        }
    }

    return inside
}

function subtract(a: number[], b: number[]) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function cross(a: number[], b: number[]) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ]
}

function dot(a: number[], b: number[]) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/**
 * 射线与三角形求交（Möller–Trumbore）
 * 命中返回 t（沿 direction 的距离倍率），未命中返回 null
 */
export function rayTriangle(origin: number[], direction: number[], a: number[], b: number[], c: number[]): number | null {
    const edge1 = subtract(b, a)
    const edge2 = subtract(c, a)
    const pvec = cross(direction, edge2)
    const det = dot(edge1, pvec)

    if (Math.abs(det) < RAY_EPSILON) return null

    const inverseDet = 1 / det
    const tvec = subtract(origin, a)
    const u = dot(tvec, pvec) * inverseDet
    if (u < 0 || u > 1) return null

    const qvec = cross(tvec, edge1)
    const v = dot(direction, qvec) * inverseDet
    if (v < 0 || u + v > 1) return null

    const t = dot(edge2, qvec) * inverseDet
    return t > RAY_EPSILON ? t : null
}

/**
 * 线段 eye → target 是否被三角形挡住
 * t 小于 1 表示交点在目标之前；目标本身贴在表面时不算遮挡，避免文字闪烁
 */
export function segmentTriangle(eye: number[], target: number[], a: number[], b: number[], c: number[]): boolean {
    const direction = subtract(target, eye)
    const t = rayTriangle(eye, direction, a, b, c)

    return t !== null && t < 1 - 1e-5
}

/** 线段是否与轴对齐包围盒相交（先做粗筛，省掉大量逐三角形测试） */
export function segmentBox(eye: number[], target: number[], min: number[], max: number[]): boolean {
    const direction = subtract(target, eye)
    let tMin = 0
    let tMax = 1

    for (let axis = 0; axis < 3; axis++) {
        const origin = eye[axis]
        const delta = direction[axis]

        if (Math.abs(delta) < RAY_EPSILON) {
            if (origin < min[axis] || origin > max[axis]) return false
            continue
        }

        let t1 = (min[axis] - origin) / delta
        let t2 = (max[axis] - origin) / delta
        if (t1 > t2) {
            const swap = t1
            t1 = t2
            t2 = swap
        }

        if (t1 > tMin) tMin = t1
        if (t2 < tMax) tMax = t2
        if (tMin > tMax) return false
    }

    return true
}

/** 一组点的轴对齐包围盒 */
export function bounds(points: number[][]): BoundsType {
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]

    for (let i = 0; i < points.length; i++) {
        const point = points[i]
        for (let c = 0; c < 3; c++) {
            const value = point[c]
            if (value < min[c]) min[c] = value
            if (value > max[c]) max[c] = value
        }
    }

    return { min: min, max: max }
}

export default {
    projector,
    screenTriangle,
    screenTriangleProjected,
    screenPolyline,
    hull,
    insidePolygon,
    rayTriangle,
    segmentTriangle,
    segmentBox,
    bounds
}

