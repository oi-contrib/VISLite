import Matrix4 from "../Matrix4/index"
import type OrbitCameraType from "../../types/camera"
import type { OrbitCameraOptionsType, CameraProjectionType } from "../../types/camera"

const EPS = 0.001

/**
 * 轨道相机
 * 用球坐标（distance / theta / phi）围绕目标点定位，
 * 适合鼠标拖动旋转 + 滚轮缩放的常见 3D 浏览场景
 *
 * 角度约定（很重要，交互和示例都依赖它）：
 *   - theta 是水平角，绕 +y 轴、从 +z 方向量起，取值不限（可以一直转圈）；
 *   - phi 是垂直角，从 +y 轴往下量：phi = 0 在正上方，phi = PI/2 在水平面，
 *     phi = PI 在正下方。所以 phi 变大 = 相机向下移动。
 */
export default class OrbitCamera implements OrbitCameraType {

    target: number[]
    distance: number
    theta: number
    phi: number
    fov: number
    aspect: number
    near: number
    far: number

    /** 正交投影的半高（屏幕纵向装下多少个世界单位），默认 2.5 */
    orthoSize: number
    /** 当前投影方式，默认透视 */
    projectionType: CameraProjectionType

    constructor(options: OrbitCameraOptionsType = {}) {
        this.target = options.target ? options.target.slice() : [0, 0, 0]
        this.distance = options.distance !== undefined ? options.distance : 5
        this.theta = options.theta !== undefined ? options.theta : Math.PI / 4
        this.phi = options.phi !== undefined ? options.phi : Math.PI / 3
        this.fov = options.fov !== undefined ? options.fov : Math.PI / 4
        this.aspect = options.aspect !== undefined ? options.aspect : 1
        this.near = options.near !== undefined ? options.near : 0.1
        this.far = options.far !== undefined ? options.far : 1000
        this.orthoSize = options.orthoSize !== undefined ? options.orthoSize : 2.5
        this.projectionType = options.projection === "orthographic" ? "orthographic" : "perspective"
    }

    // 当前相机位置
    // 球坐标 → 直角坐标，以 target 为球心：
    //   x = distance · sin(phi) · sin(theta)
    //   y = distance · cos(phi)
    //   z = distance · sin(phi) · cos(theta)
    // sin(phi) 是「离开 y 轴的横向半径」，theta 再从 +z 轴往 +x 方向扫，
    // 于是 theta = 0 时相机在 +z 正前方，theta = PI/2 时转到 +x 一侧。
    eye() {
        const sinPhi = Math.sin(this.phi)
        return [
            this.target[0] + this.distance * sinPhi * Math.sin(this.theta),
            this.target[1] + this.distance * Math.cos(this.phi),
            this.target[2] + this.distance * sinPhi * Math.cos(this.theta)
        ]
    }

    // 设置视口尺寸：只影响 aspect，渲染器在 resize 时调用
    setSize(width: number, height: number) {
        const w = width > 0 ? width : 1
        const h = height > 0 ? height : 1
        this.aspect = w / h
        return this
    }

    // 切换投影方式（透视 / 正交）
    setProjection(kind: CameraProjectionType, orthoSize?: number) {
        this.projectionType = kind === "orthographic" ? "orthographic" : "perspective"
        if (orthoSize !== undefined && orthoSize > 0) this.orthoSize = orthoSize
        return this
    }

    // 旋转视角
    // dTheta > 0 相机绕 y 轴往 +x 方向转；dPhi > 0 相机往下走（phi 从 +y 量起）。
    // 拖拽绑定时注意方向：想让「画面跟着手指走」（下拖看到物体顶部），
    // 垂直分量应传 -dy，即 camera.rotate(-dx * k, -dy * k)。
    rotate(dTheta: number, dPhi: number = 0) {
        this.theta += dTheta
        this.phi += dPhi

        // 夹紧俯仰角，避免翻到背面导致视图矩阵退化
        if (this.phi < EPS) this.phi = EPS
        if (this.phi > Math.PI - EPS) this.phi = Math.PI - EPS

        return this
    }

    // 缩放
    zoom(scale: number) {
        if (this.projectionType === "orthographic") {
            this.orthoSize *= scale
            if (!(this.orthoSize > EPS)) this.orthoSize = EPS
            return this
        }

        this.distance *= scale
        if (this.distance < EPS) this.distance = EPS
        return this
    }

    // 缩放到指定距离
    zoomTo(distance: number) {
        this.distance = distance > EPS ? distance : EPS
        return this
    }

    // 平移目标点
    // 位移按「屏幕右方向」和「世界上方向」拆开：
    //   右方向 = (cos(theta), 0, -sin(theta))，正好与视线在水平面上的投影垂直；
    //   纵向直接改 target.y，因为相机始终绕世界 y 轴转，上下方向不会歪。
    // k 让平移速度与 distance 成正比，远近都跟手。
    pan(dx: number, dy: number) {
        // 水平面内的右方向
        const rx = Math.cos(this.theta)
        const rz = -Math.sin(this.theta)

        const k = this.projectionType === "orthographic"
            ? this.orthoSize * 0.002
            : this.distance * 0.001

        this.target[0] += (rx * dx) * k
        this.target[2] += (rz * dx) * k
        this.target[1] += dy * k

        return this
    }

    // 根据包围盒自动定位
    // 1) target 取包围盒中心；
    // 2) 半对角线长就是包围球半径（任何一个角点到中心都等距）；
    // 3) 让包围球刚好贴在竖直视锥上：半径 = distance · sin(fov / 2)，
    //    反解得 distance = radius / sin(fov / 2)，再乘 padding 留边距，物体不会顶到上下边缘。
    fit(min: number[], max: number[], padding: number = 1.2) {
        this.target = [
            (min[0] + max[0]) * 0.5,
            (min[1] + max[1]) * 0.5,
            (min[2] + max[2]) * 0.5
        ]

        const dx = max[0] - min[0]
        const dy = max[1] - min[1]
        const dz = max[2] - min[2]
        const radius = 0.5 * Math.sqrt(dx * dx + dy * dy + dz * dz)

        const safePadding = padding > 0 ? padding : 1.2

        if (this.projectionType === "orthographic") {
            // 正交投影下可见高度是 2 × orthoSize：纵向和横向都要装下包围球
            const safeAspect = this.aspect > 0 ? this.aspect : 1
            const halfHeight = radius * safePadding / Math.min(1, safeAspect)
            this.orthoSize = halfHeight > EPS ? halfHeight : 2.5

            // distance 只影响裁剪，放到包围球外侧即可
            this.distance = Math.max(radius * 3, 5)
            if (this.far < this.distance + radius * 2) {
                this.far = this.distance + radius * 2
            }
            return this
        }

        // 让包围球恰好落在视锥内，留出边距。
        // 水平方向的可视范围随 aspect 变化：窄视口（aspect < 1）时要按
        // 横向比例把相机再拉远，否则左右两侧会被裁掉。
        const safeAspect = this.aspect > 0 ? this.aspect : 1
        const fitFactor = Math.sin(this.fov * 0.5) * Math.min(1, safeAspect)
        this.distance = radius / fitFactor * safePadding
        if (!(this.distance > EPS)) this.distance = 5

        // 大场景 fit 后相机可能落到远裁剪面之外，顺带把 far 撑开
        if (this.far < this.distance + radius * 2) {
            this.far = this.distance + radius * 2
        }

        return this
    }

    // 视图矩阵
    view() {
        return new Matrix4().lookAt(this.eye(), this.target, [0, 1, 0])
    }

    // 投影矩阵
    // kind 缺省时用构造时指定的投影方式，也可以单次指定
    // 正交投影里 orthoSize 是「半高」，半宽由 aspect 推出来
    projection(kind?: CameraProjectionType, orthoSize?: number) {
        const type = kind || this.projectionType

        if (type === "orthographic") {
            const halfHeight = Math.max(0.0001, orthoSize !== undefined ? orthoSize : this.orthoSize)
            const halfWidth = Math.max(0.0001, halfHeight * this.aspect)

            return new Matrix4().ortho(-halfWidth, halfWidth, -halfHeight, halfHeight, this.near, this.far)
        }

        return new Matrix4().perspective(this.fov, this.aspect, this.near, this.far)
    }

    // 投影矩阵 × 视图矩阵
    matrix(kind?: CameraProjectionType, orthoSize?: number) {
        return this.projection(kind, orthoSize).multiply(this.view().value(), true)
    }

    // 投影矩阵 × 视图矩阵 的扁平数组（列主序），可直接交给 uniformMatrix4fv
    matrixValues(kind?: CameraProjectionType, orthoSize?: number) {
        return this.matrix(kind, orthoSize).value()
    }

    // 世界坐标 → 屏幕
    // 给了 width/height 就返回像素坐标（y 轴向下，与 DOM 一致），
    // 不给则返回 NDC（-1 ~ 1），第三项都是 NDC 深度。
    project(point: number[] | { x: number, y: number, z: number }, width?: number, height?: number) {
        const x = Array.isArray(point) ? point[0] : point.x
        const y = Array.isArray(point) ? point[1] : point.y
        const z = Array.isArray(point) ? point[2] : point.z

        const p = this.matrix().use(x || 0, y || 0, z || 0, 1)

        let w = p[3]
        if (w === 0) w = 1

        const ndcX = p[0] / w
        const ndcY = p[1] / w
        const depth = p[2] / w

        if (width === undefined || height === undefined) return [ndcX, ndcY, depth]

        return [
            (ndcX + 1) * 0.5 * width,
            (1 - (ndcY + 1) * 0.5) * height,
            depth
        ]
    }
}
