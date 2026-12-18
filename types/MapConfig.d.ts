import type { ProjectionConfig, CoordTransform, ProjectionType } from './Projection'

export default interface MapConfigType {

    /**
     * 投影类型（小写），默认 "equirectangular"。
     *
     * 可选：eoap（等角斜方位/球极）、mercator、orthographic、equirectangular、
     * albersEqualArea。也可以通过 projection.type 指定，projection 优先级更高。
     */
    api?: ProjectionType | (string & {})

    /**
     * 投影详细配置（类型、中心、标准纬线、横向压缩等）。
     * 优先级高于 api；未指定 type 时回退到 api。
     */
    projection?: ProjectionConfig

    /**
     * 坐标加密/纠偏预处理（如 WGS84 -> GCJ-02）。
     * 在投影前对每个经纬度点调用；不影响投影本身。
     */
    coordTransform?: CoordTransform

    /**
     * 坐标加密/纠偏的逆变换（如 GCJ-02 -> WGS84）。
     * 仅在使用 screenToLonlat 反算时调用；应与 coordTransform 互逆。
     */
    inverseCoordTransform?: CoordTransform

    /**
     * 是否按地理数据的投影包围盒自适应缩放并居中。
     * - true（默认）：自动 fit 到 width/height，可传对象指定 padding（像素）。
     * - false：不自动 fit，使用 projection.scale / center 直接绘制。
     */
    fit?: boolean | number | { padding?: number }

    /**
     * 地图宽
     */
    width?: number

    /**
     * 地图高
     */
    height?: number

    /**
     * 地图左上角横坐标
     */
    left?: number

    /**
     * 地图左上角纵坐标
     */
    top?: number

}
