import type { ProjectionInstance, ProjectionOptions } from "./types"

export const DEG = Math.PI / 180

/**
 * 投影基类。
 *
 * 约定：
 * - 内部角度一律使用弧度，center 以弧度保存；
 * - 子类实现 project(λ, φ)，输入弧度经纬度，返回「单位半径、屏幕坐标系」的 [x, y]，
 *   其中 y 向下为正（即北纬在屏幕上方，y 更小）；
 * - use() 负责乘以半径 R 并补 z=0，输出与旧版一致的 [x, y, 0]；
 * - 逆投影 inverse() 输入与 use() 同尺度的像素坐标，返回度。
 */
export abstract class BaseProjection implements ProjectionInstance {
    readonly name: string

    protected options: ProjectionOptions
    protected R: number
    protected λ0: number
    protected φ0: number

    constructor(name: string, options: ProjectionOptions = {}) {
        this.name = name
        this.options = options
        this.R = (options.earthRadius ?? 1) * (options.scale ?? 1)

        const center = options.center ?? [107, 36]
        this.λ0 = center[0] * DEG
        this.φ0 = center[1] * DEG
    }

    /** 子类实现：弧度经纬度 -> 单位屏幕坐标 [x, y]（y 向下为正） */
    protected abstract project(λ: number, φ: number): [number, number]

    /** 正投影：度经纬度 -> 像素屏幕坐标 [x, y, z] */
    use(lon: number, lat: number): [number, number, number] {
        const [x, y] = this.project(lon * DEG, lat * DEG)
        return [this.R * x, this.R * y, 0]
    }

    /** 像素坐标 -> 单位坐标（供 inverse 实现使用） */
    protected toUnit(x: number, y: number): [number, number] {
        return [x / this.R, y / this.R]
    }

    /** 设置像素半径 */
    setScale(scale: number): this {
        this.R = scale
        return this
    }

    /** 设置投影中心（度） */
    setCenter(center: [number, number]): this {
        this.λ0 = center[0] * DEG
        this.φ0 = center[1] * DEG
        return this
    }

    /**
     * 逆投影：像素屏幕坐标 -> [经度, 纬度]（度）。
     * 子类按需覆盖；默认不支持。
     */
    inverse?(x: number, y: number): [number, number]
}
