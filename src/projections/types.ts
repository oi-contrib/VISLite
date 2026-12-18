import type MapType from "../../types/Map"

// 公共类型统一定义在 types/Projection.d.ts（随 npm 发布，不依赖 src）
export type {
    ProjectionType,
    ProjectionOptions,
    ProjectionConfig,
    CoordTransform
} from "../../types/Projection"

/**
 * 投影实例：在旧 MapType（use）基础上，MapType 已声明可选的
 * inverse / setScale / setCenter，这里保留语义化别名。
 */
export type ProjectionInstance = MapType
