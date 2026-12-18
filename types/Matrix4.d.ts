/**
 * 4x4矩阵类型定义
 * 用于实现3D变换矩阵的各种操作，包括平移、旋转、缩放等
 */
export interface Matrix4DecomposeType {
    /** 平移 [x, y, z] */
    position: number[]
    /** 旋转弧度 [rx, ry, rz]，按 X→Y→Z 顺序 */
    rotation: number[]
    /** 缩放 [sx, sy, sz] */
    scale: number[]
}

export default interface Matrix4Type {

    /**
     * 获取当前矩阵的内部数值表示
     * @returns 返回4x4矩阵的16个元素，按列优先顺序排列
     */
    value(): number[]

    /**
     * 复制一份当前矩阵
     * @returns 返回新的矩阵实例（与原矩阵互不影响）
     */
    clone(): Matrix4Type

    /**
     * 矩阵乘法运算
     * @param newMatrix4 要相乘的矩阵
     * @param flag 可选参数，表示相乘位置。默认为false，表示左乘（newMatrix4 * this）；为true时表示右乘（this * newMatrix4）
     * @returns 返回当前实例，支持链式调用
     */
    multiply(newMatrix4: number[], flag?: boolean): this

    /**
     * 将变换矩阵应用于指定坐标点
     * @param x x坐标
     * @param y y坐标
     * @param z z坐标，可选，默认为0
     * @param w w坐标，可选，默认为1
     * @returns 变换后的四维坐标 [x', y', z', w']
     */
    use(x: number, y: number, z?: number, w?: number): [number, number, number, number]

    /**
     * 将变换矩阵应用于指定坐标点，结果写入可复用的数组（避免每帧分配）
     * @param out 结果数组，长度至少为4；不传则内部新建
     * @param x x坐标
     * @param y y坐标
     * @param z z坐标，可选，默认为0
     * @param w w坐标，可选，默认为1
     * @returns 传入的 out 数组，内容为 [x', y', z', w']
     */
    useArray(out: number[] | undefined, x: number, y: number, z?: number, w?: number): number[]

    /**
     * 设置矩阵的初始值
     * @param initMatrix4 可选的初始矩阵值，如果不提供则使用单位矩阵
     * @returns 返回当前实例，支持链式调用
     */
    setValue(initMatrix4?: number[]): this

    /**
     * 沿指定向量方向平移
     * 向量为零向量时不产生位移（不会得到 NaN 矩阵）
     * @param dis 平移距离
     * @param a 向量x分量
     * @param b 向量y分量
     * @param c 向量z分量，可选，默认为0
     * @returns 返回当前实例，支持链式调用
     */
    move(dis: number, a: number, b: number, c?: number): this

    /**
     * 以指定点为中心进行缩放
     * @param xTimes x方向缩放倍数
     * @param yTimes y方向缩放倍数
     * @param zTimes z方向缩放倍数，可选，默认为1（仅做二维缩放时可以不传）
     * @param cx 中心点x坐标，可选，默认为0
     * @param cy 中心点y坐标，可选，默认为0
     * @param cz 中心点z坐标，可选，默认为0
     * @returns 返回当前实例，支持链式调用
     */
    scale(xTimes: number, yTimes: number, zTimes?: number, cx?: number, cy?: number, cz?: number): this

    /**
     * 围绕指定射线旋转
     * @param deg 旋转角度（弧度）
     * @param a1 射线起点x坐标
     * @param b1 射线起点y坐标
     * @param c1 射线起点z坐标，可选
     * @param a2 射线终点x坐标，可选
     * @param b2 射线终点y坐标，可选
     * @param c2 射线终点z坐标，可选
     *
     * 参数说明：
     * 1）只设置a1和b1：表示在xoy平面围绕点(a1, b1)旋转
     * 2）设置三个点（不足六个点）：表示围绕从原点出发的射线旋转
     * 3）设置六个点：表示围绕指定射线旋转
     *
     * 旋转方向由右手法则确定
     * @returns 返回当前实例，支持链式调用
     */
    rotate(deg: number, a1: number, b1: number, c1?: number, a2?: number, b2?: number, c2?: number): this

    /**
     * 直接组合一组 TRS，覆盖当前矩阵
     * @param position 平移 [x, y, z]
     * @param rotation 旋转弧度 [rx, ry, rz]，按 X→Y→Z 顺序
     * @param scale 缩放 [sx, sy, sz]
     * @returns 返回当前实例，支持链式调用
     */
    compose(position: number[], rotation: number[], scale: number[]): this

    /**
     * 分解当前矩阵的 TRS
     * @returns 平移、旋转弧度、缩放
     */
    decompose(): Matrix4DecomposeType

    /**
     * 透视投影变换
     * 和 move/rotate/scale 一样，左乘到当前矩阵
     * @param fovy 垂直视场角，单位为弧度，取值需在 (0, PI)
     * @param aspect 宽高比，需为非零有限数
     * @param near 近裁剪面，需大于0
     * @param far 远裁剪面，需大于 near
     * @returns 返回当前实例，支持链式调用
     */
    perspective(fovy: number, aspect: number, near: number, far: number): this

    /**
     * 正交投影变换
     * 和 perspective 一样，左乘到当前矩阵
     * @param left 左裁剪面
     * @param right 右裁剪面
     * @param bottom 下裁剪面
     * @param top 上裁剪面
     * @param near 近裁剪面
     * @param far 远裁剪面
     * @returns 返回当前实例，支持链式调用
     */
    ortho(left: number, right: number, bottom: number, top: number, near: number, far: number): this

    /**
     * 视图变换
     * 和 move/rotate/scale 一样，左乘到当前矩阵
     * @param eye 相机位置
     * @param center 观察中心
     * @param up 上方向
     * @returns 返回当前实例，支持链式调用
     */
    lookAt(eye: number[], center: number[], up: number[]): this

    /**
     * 转置当前矩阵（列主序存储下的转置）
     * @returns 返回当前实例，支持链式调用
     */
    transpose(): this

    /**
     * 求逆矩阵
     * 矩阵不可逆时抛出错误
     * @returns 返回当前实例，支持链式调用
     */
    invert(): this

    /**
     * 导出为 Float32Array，可直接用于 WebGL 的 uniformMatrix4fv
     * @param out 可选的目标数组（长度16）；传入时写入并返回它，避免每帧分配
     * @returns Float32Array
     */
    toFloat32Array(out?: Float32Array): Float32Array

}