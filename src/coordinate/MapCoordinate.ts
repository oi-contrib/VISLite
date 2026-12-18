import type MapConfigType from '../../types/MapConfig'
import type MapCoordinateType from '../../types/MapCoordinate'

import { initOption, mergeOption } from '../common/option'
import { collectCoordinates, getLonLatBounds } from '../common/map/collectCoordinates'
import type { LonLat } from '../common/map/collectCoordinates'
import { createProjection } from '../projections/registry'
import { DEG } from '../projections/BaseProjection'
import type { ProjectionInstance, ProjectionOptions } from '../projections/types'

/**
 * 投影配置：`api` 与 `projection.type` 直接使用注册表中的小写类型名
 * （eoap、mercator、orthographic、equirectangular、albersEqualArea）。
 */

class MapCoordinate implements MapCoordinateType {
    readonly name: string = 'MapCoordinate'

    private __config: MapConfigType
    private __projection?: ProjectionInstance

    /** 经过 coordTransform 处理后的全部坐标点 */
    private __points: LonLat[] = []
    /** 经纬度包围盒 [minLon, maxLon, minLat, maxLat] */
    private __bounds: [number, number, number, number] | null = null
    private __hasData = false

    /** fit 后的显示缩放（像素 / 单位半径） */
    private __displayScale = 1
    /** 投影单位坐标下的包围盒中心，用于把 bbox 几何中心对齐到画布中心 */
    private __unitCenter: [number, number] | null = null

    constructor(config: MapConfigType = {}) {
        this.__config = initOption(config, {
            api: 'equirectangular',
            width: 400,
            height: 300,
            left: 0,
            top: 0
        })

        // 允许 setConfig 早于 setGeos：此时只构建默认投影，不做 fit，也不抛错
        this.__buildProjection()
    }

    /** 是否启用 bbox 自适应 fit（默认启用） */
    private __isFit(): boolean {
        return this.__config.fit !== false
    }

    /** fit 内边距（像素） */
    private __padding(): number {
        const fit = this.__config.fit
        if (typeof fit === 'number') return fit
        if (fit && typeof fit === 'object') return fit.padding ?? 0
        return 0
    }

    /**
     * 依据当前 config 与已有数据构建投影实例。
     * fit 模式下先用单位半径（R=1）构建，便于计算包围盒；随后由 __fit 设置显示缩放。
     */
    private __buildProjection(): void {
        const cfg = this.__config
        const pc = cfg.projection ?? {}
        const api = (pc.type ?? cfg.api ?? 'equirectangular') as string
        const type = api

        // 用户显式指定 center 时优先；否则有数据时取经纬度 bbox 中点
        let center = pc.center
        if (!center && this.__bounds) {
            center = [
                (this.__bounds[0] + this.__bounds[1]) * 0.5,
                (this.__bounds[2] + this.__bounds[3]) * 0.5
            ]
        }

        const options: ProjectionOptions = { ...pc, center }

        if (this.__isFit()) {
            options.earthRadius = 1
            options.scale = 1
            this.__unitCenter = null
            this.__displayScale = 1
        }

        this.__projection = createProjection(type, options)
    }

    /** 用全部点的投影包围盒计算缩放与居中偏移 */
    private __fit(): void {
        const projection = this.__projection
        if (!projection || !this.__bounds || this.__points.length === 0) return

        let minX = Infinity
        let maxX = -Infinity
        let minY = Infinity
        let maxY = -Infinity

        // 此时 R=1，use 输出即单位投影坐标
        for (let i = 0; i < this.__points.length; i++) {
            const [x, y] = projection.use(this.__points[i][0], this.__points[i][1])
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
        }

        if (!isFinite(minX) || !isFinite(minY)) return

        const width = (this.__config.width as number) ?? 400
        const height = (this.__config.height as number) ?? 300
        const padding = this.__padding()
        const availableWidth = Math.max(width - padding * 2, 1)
        const availableHeight = Math.max(height - padding * 2, 1)

        // 单点/直线等退化包围盒：该维度用 2° 的参考跨度，避免除零导致缩放爆炸
        const fallbackSpan = 2 * DEG
        const bboxWidth = maxX - minX
        const bboxHeight = maxY - minY
        const effectiveWidth = bboxWidth > 1e-9 ? bboxWidth : fallbackSpan
        const effectiveHeight = bboxHeight > 1e-9 ? bboxHeight : fallbackSpan

        const scale = Math.min(availableWidth / effectiveWidth, availableHeight / effectiveHeight)

        projection.setScale?.(scale)
        this.__displayScale = scale
        this.__unitCenter = [(minX + maxX) * 0.5, (minY + maxY) * 0.5]
    }

    setConfig(config: MapConfigType) {
        mergeOption(this.__config, config)

        this.__buildProjection()

        // 已有数据时，配置（宽高/投影/变换/fit）变化后立即重新计算
        if (this.__hasData && this.__isFit()) {
            this.__fit()
        }

        return this
    }

    setGeos(...geos: any[]) {
        const rawPoints = collectCoordinates(...geos)

        const transform = this.__config.coordTransform
        this.__points = transform
            ? rawPoints.map(([lon, lat]) => transform(lon, lat))
            : rawPoints

        this.__bounds = getLonLatBounds(this.__points)
        this.__hasData = this.__bounds !== null

        this.__buildProjection()

        if (this.__hasData && this.__isFit()) {
            this.__fit()
        }

        return this
    }

    use(λ: number, φ: number): [number, number] {
        if (!this.__projection || !this.__hasData) {
            throw new Error('Geographic data not set')
        }

        const transform = this.__config.coordTransform
        const [lon, lat] = transform ? transform(λ, φ) : [λ, φ]

        const [x, y] = this.__projection.use(lon, lat)

        // 减去投影 bbox 中心的像素偏移，使数据包围盒几何中心对齐画布中心
        const centerX = this.__unitCenter ? this.__unitCenter[0] * this.__displayScale : 0
        const centerY = this.__unitCenter ? this.__unitCenter[1] * this.__displayScale : 0

        const left = (this.__config.left as number) ?? 0
        const top = (this.__config.top as number) ?? 0
        const width = (this.__config.width as number) ?? 400
        const height = (this.__config.height as number) ?? 300

        return [
            left + width * 0.5 + x - centerX,
            top + height * 0.5 + y - centerY
        ]
    }

    screenToLonlat(x: number, y: number): [number, number] {
        const projection = this.__projection
        if (!projection || !projection.inverse) {
            throw new Error('当前投影不支持逆变换（screenToLonlat）')
        }

        const centerX = this.__unitCenter ? this.__unitCenter[0] * this.__displayScale : 0
        const centerY = this.__unitCenter ? this.__unitCenter[1] * this.__displayScale : 0

        const left = (this.__config.left as number) ?? 0
        const top = (this.__config.top as number) ?? 0
        const width = (this.__config.width as number) ?? 400
        const height = (this.__config.height as number) ?? 300

        // 还原到「相对投影原点、已缩放」的投影坐标
        const px = x - left - width * 0.5 + centerX
        const py = y - top - height * 0.5 + centerY

        let [lon, lat] = projection.inverse(px, py)

        const inverseTransform = this.__config.inverseCoordTransform
        if (inverseTransform) {
            [lon, lat] = inverseTransform(lon, lat)
        }

        return [lon, lat]
    }
}

export default MapCoordinate
