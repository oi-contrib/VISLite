import type { ProjectionInstance, ProjectionOptions, ProjectionType } from "./types"

import Eoap from "./azimuthal/eoap"
import Mercator from "./cylindrical/mercator"
import Orthographic from "./azimuthal/orthographic"
import Equirectangular from "./cylindrical/equirectangular"
import AlbersEqualArea from "./conic/albersEqualArea"

type ProjectionConstructor = new (options?: ProjectionOptions) => ProjectionInstance

/**
 * 已实现投影注册表。
 * 只保留数据可视化真正会用到的 5 个投影。
 */
const registry: Partial<Record<ProjectionType, ProjectionConstructor>> = {
    eoap: Eoap as unknown as ProjectionConstructor,
    mercator: Mercator as unknown as ProjectionConstructor,
    orthographic: Orthographic,
    equirectangular: Equirectangular,
    albersEqualArea: AlbersEqualArea
}

/** 创建投影实例 */
export function createProjection(
    type: ProjectionType | string | undefined,
    options: ProjectionOptions = {}
): ProjectionInstance {
    const Ctor = type ? registry[type as ProjectionType] : undefined
    if (!Ctor) {
        throw new Error(`暂未实现或未知的投影类型：${String(type)}`)
    }
    return new Ctor(options)
}

/** 该类型是否已实现 */
export function hasProjection(type: string): boolean {
    return Object.prototype.hasOwnProperty.call(registry, type)
}

/** 当前已实现的全部 type */
export const supportedProjectionTypes: ProjectionType[] =
    Object.keys(registry) as ProjectionType[]
