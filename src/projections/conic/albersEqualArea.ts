import { ConicProjection } from "../ConicBase"
import type { ProjectionOptions } from "../types"

/**
 * Albers 等积圆锥投影（Albers Equal-Area Conic，EPSG:9822）。
 *
 * 两条标准纬线之间面积保持不变，纬线为同心圆弧、经线为放射直线，
 * 适合中纬度东西延伸、且对面积量算有要求的区域（如中国行政区划、
 * 土地利用、人口/资源分布等专题图）。
 *
 * 适用：中纬度东西向区域的面积统计与专题制图；
 * 不适用：需要角度/形状准确的导航、地形量测（角度会有变形），
 * 以及低纬或跨赤道区域。
 *
 * 参数：
 * - standardParallels [φ1, φ2]：两条标准纬线（度），默认 [25, 47]；
 * - centralMeridian：中央经线（度），缺省取 center[0]；
 * - latitudeOfOrigin：原点纬度（度），缺省取 center[1]；
 * - center：[经度, 纬度]，同时作为中央经线/原点纬度的回退。
 *
 * 说明：标准纬线处局部比例尺为 1；原点纬度只影响整体平移与逆投影，
 * 不影响形状，fit 自适应时会自动居中。
 */
export default class AlbersEqualArea extends ConicProjection {
    private C: number

    constructor(options: ProjectionOptions = {}) {
        super("AlbersEqualArea", options)

        const n = (Math.sin(this.φ1) + Math.sin(this.φ2)) / 2

        if (!Number.isFinite(n) || Math.abs(n) < 1e-12) {
            throw new Error(
                "Albers 等积圆锥的标准纬线配置导致圆锥常数 n≈0（两标准纬线关于赤道对称或均为赤道），请改用其他投影"
            )
        }

        this.n = n
        this.C =
            Math.cos(this.φ1) * Math.cos(this.φ1) +
            2 * n * Math.sin(this.φ1)
    }

    protected rho(φ: number): number {
        return Math.sqrt(this.C - 2 * this.n * Math.sin(φ)) / this.n
    }

    protected inversePhi(ρ: number): number {
        const sinφ = (this.C - this.n * this.n * ρ * ρ) / (2 * this.n)
        // 数值误差可能让 sinφ 略微越界，裁剪到 [-1,1]
        return Math.asin(Math.max(-1, Math.min(1, sinφ)))
    }
}
