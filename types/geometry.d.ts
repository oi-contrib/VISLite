/**
 * 几何生成类型定义
 * 所有生成函数统一返回分离的数组，方便按属性分别写入 WebGL 缓冲区
 */
export interface GeometryType {

    /** 顶点位置，每 3 个数一个顶点 */
    position: Float32Array

    /** 顶点法线，每 3 个数一个顶点，已归一化 */
    normal: Float32Array

    /** 纹理坐标，每 2 个数一个顶点 */
    uv: Float32Array

    /**
     * 顶点索引，用于 drawElements
     * 顶点数超过 65535 时会是 Uint32Array（需要 OES_element_index_uint）
     */
    index: Uint16Array | Uint32Array
}

export interface GeometryTransformType {
    /** 平移 [x, y, z]，默认 0 */
    position?: number[]
    /** 旋转弧度 [rx, ry, rz]，按 X→Y→Z 顺序，默认 0 */
    rotation?: number[]
    /** 缩放，单个数字或 [sx, sy, sz]，默认 1 */
    scale?: number | number[]
}

export interface GeometryBoundsType {
    min: number[]
    max: number[]
}

/**
 * 几何模块
 */
export interface GeometryModuleType {

    /**
     * 立方体（每面独立顶点，法线正确）
     * @param width 宽度，默认 1
     * @param height 高度，默认 1
     * @param depth 深度，默认 1
     */
    box(width?: number, height?: number, depth?: number): GeometryType

    /**
     * 球体（经纬细分）
     * @param radius 半径，默认 1
     * @param widthSegments 经度细分数，默认 32
     * @param heightSegments 纬度细分数，默认 16
     */
    sphere(radius?: number, widthSegments?: number, heightSegments?: number): GeometryType

    /**
     * 平面（位于 xoy 平面，朝 +z）
     * @param width 宽度，默认 1
     * @param height 高度，默认 1
     * @param widthSegments 横向细分数，默认 1
     * @param heightSegments 纵向细分数，默认 1
     */
    plane(width?: number, height?: number, widthSegments?: number, heightSegments?: number): GeometryType

    /**
     * 圆环（位于 xoy 平面）
     * @param radius 圆环中心半径，默认 1
     * @param tube 管半径，默认 0.4
     * @param radialSegments 管截面细分数，默认 16
     * @param tubularSegments 环向细分数，默认 64
     */
    torus(radius?: number, tube?: number, radialSegments?: number, tubularSegments?: number): GeometryType

    /**
     * 圆柱（含上下盖）
     * @param radiusTop 顶部半径，默认 1
     * @param radiusBottom 底部半径，默认 1
     * @param height 高度，默认 1
     * @param radialSegments 径向细分数，默认 32
     */
    cylinder(radiusTop?: number, radiusBottom?: number, height?: number, radialSegments?: number): GeometryType

    /**
     * 圆锥（含底面，轴向 y）
     * @param radius 底面半径，默认 1
     * @param height 高度，默认 1
     * @param radialSegments 径向细分数，默认 32
     */
    cone(radius?: number, height?: number, radialSegments?: number): GeometryType

    /**
     * 胶囊体（两端半球 + 中间圆柱，轴向 y，height 是总高）
     * @param radius 半径，默认 1
     * @param height 总高度，默认 1
     * @param capSegments 半球细分数，默认 8
     * @param radialSegments 环向细分数，默认 16
     */
    capsule(radius?: number, height?: number, capSegments?: number, radialSegments?: number): GeometryType

    /**
     * 扁平圆环带（位于 xoy 平面，朝 +z）
     * @param innerRadius 内半径，默认 0.5
     * @param outerRadius 外半径，默认 1
     * @param thetaSegments 环向细分数，默认 32
     */
    ring(innerRadius?: number, outerRadius?: number, thetaSegments?: number): GeometryType

    /**
     * 管道（沿三维折线扫掠）
     * @param points 控制点，至少两个 [[x,y,z], ...]
     * @param radius 管半径，默认 0.1
     * @param tubularSegments 沿路径的细分数，默认 64
     * @param radialSegments 截面细分数，默认 8
     * @param closed 是否首尾相接，默认 false
     * @param smooth 是否用 Catmull-Rom 平滑，默认 false
     */
    tube(points: number[][], radius?: number, tubularSegments?: number, radialSegments?: number, closed?: boolean, smooth?: boolean): GeometryType

    /**
     * 旋转体（剖面绕 y 轴旋转，剖面按从下往上给）
     * @param profile 剖面点 [[半径, 高度], ...]
     * @param segments 旋转细分数，默认 32
     */
    lathe(profile: number[][], segments?: number): GeometryType

    /**
     * 环面纽结
     * @param radius 主半径，默认 1
     * @param tube 管半径，默认 0.2
     * @param tubularSegments 沿曲线的细分数，默认 128
     * @param radialSegments 截面细分数，默认 16
     * @param p 缠绕参数，默认 2
     * @param q 缠绕参数，默认 3
     */
    torusKnot(radius?: number, tube?: number, tubularSegments?: number, radialSegments?: number, p?: number, q?: number): GeometryType

    /**
     * 高度场（地形网格）
     * @param x 横向坐标数组，至少两个
     * @param z 纵向坐标数组，至少两个
     * @param values 高度值，values[j][i] 对应 (x[i], z[j])
     */
    heightmap(x: number[], z: number[], values: number[][]): GeometryType

    /**
     * 合并多份几何，索引会自动加上顶点偏移
     * @param sources 待合并的几何
     */
    merge(...sources: GeometryType[]): GeometryType

    /**
     * 对几何做 TRS 变换，返回新对象，不修改输入
     * @param source 原始几何
     * @param transform 变换
     */
    transform(source: GeometryType, transform: GeometryTransformType): GeometryType

    /**
     * 根据索引三角形重新计算顶点法线
     * @param source 原始几何
     */
    computeNormals(source: GeometryType): GeometryType

    /**
     * 计算几何的轴对齐包围盒
     * @param source 几何
     */
    bounds(source: GeometryType): GeometryBoundsType
}

declare const geometry: GeometryModuleType

export default geometry
