import { BaseProjection, DEG } from "./BaseProjection"
import type { ProjectionOptions } from "./types"

/**
 * 圆锥投影公共基类（Lambert 等角圆锥 / Albers 等积圆锥）。
 *
 * 球形 Snyder 公式约定：
 * - 两条标准纬线 φ1/φ2（度），默认 25°N / 47°N（中国常用双标准纬线）；
 * - 中央经线 λ0：优先 centralMeridian，缺省回退 center[0]；
 * - 原点纬度 φ0：优先 latitudeOfOrigin，缺省回退 center[1]；
 * - 平面极角 θ = n·(λ−λ0)，n 为圆锥常数（不是直接用经度差）；
 * - 屏幕 y 向下为正，数学平面 Y 向上，因此屏幕坐标 y = ρ·cosθ − ρ0。
 *
 * 子类只需提供：圆锥常数 n、给定纬度的极半径 rho(φ)、由 ρ 反算纬度 inversePhi(ρ)。
 * ρ0 采用惰性计算，避免子类字段（n/F/C）在 super() 构造期尚未初始化。
 */
export abstract class ConicProjection extends BaseProjection {
    protected φ1: number
    protected φ2: number
    protected n: number = 0

    private _rho0: number | null = null

    constructor(name: string, options: ProjectionOptions = {}) {
        super(name, options)

        // centralMeridian / latitudeOfOrigin 显式优先，否则沿用 center
        this.λ0 = (options.centralMeridian ?? options.center?.[0] ?? 107) * DEG
        this.φ0 = (options.latitudeOfOrigin ?? options.center?.[1] ?? 36) * DEG

        const parallels = options.standardParallels ?? [25, 47]
        this.φ1 = parallels[0] * DEG
        this.φ2 = parallels[1] * DEG

        if (
            !Number.isFinite(this.φ1) || !Number.isFinite(this.φ2) ||
            Math.abs(this.φ1) >= Math.PI / 2 || Math.abs(this.φ2) >= Math.PI / 2
        ) {
            throw new Error("圆锥投影的标准纬线必须是 (-90°, 90°) 内的有效纬度")
        }
    }

    /** 原点纬度处的极半径（惰性，待子类 n/F/C 就绪） */
    protected get rho0(): number {
        if (this._rho0 === null) {
            this._rho0 = this.rho(this.φ0)
        }
        return this._rho0
    }

    /** 给定纬度（弧度）的极半径（单位球，use 时再乘 R） */
    protected abstract rho(φ: number): number

    /** 由极半径反算纬度（弧度） */
    protected abstract inversePhi(ρ: number): number

    protected project(λ: number, φ: number): [number, number] {
        const ρ = this.rho(φ)
        const θ = this.n * (λ - this.λ0)
        return [
            ρ * Math.sin(θ),
            ρ * Math.cos(θ) - this.rho0
        ]
    }

    inverse(x: number, y: number): [number, number] {
        const [ux, uy] = this.toUnit(x, y)

        // 屏幕 y 向下：数学 Y = -uy，故 ρ0 - Y = ρ0 + uy
        const radial = Math.sqrt(ux * ux + (this.rho0 + uy) * (this.rho0 + uy))
        const θ = Math.atan2(ux, this.rho0 + uy)

        const φ = this.inversePhi(radial)
        const λ = this.λ0 + θ / this.n

        return [λ / DEG, φ / DEG]
    }
}
