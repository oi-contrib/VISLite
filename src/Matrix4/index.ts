import type Matrix4Type from '../../types/Matrix4'

// 两个4x4矩阵相乘
// 或矩阵和齐次坐标相乘
//
// 矩阵统一按【列主序】存成 16 个数：m[i + 4 * j] 表示第 i 行、第 j 列，
// 也就是 m[0..3] 是第一列、m[4..7] 是第二列，依此类推。
// 这样存的好处是数组可以原样交给 WebGL 的 uniformMatrix4fv，
// 不需要先转置（第二个参数传 false 即可）。
//
// 计算上就是 C = A × B：
//   C[i][j] = Σ A[i][k] · B[k][j]
// 落进扁平数组后，C 的 (i, j) 在 newParam[j * 4 + i]，
// 而 A 的 (i, k) 在 matrix4[i + 4 * k]、B 的 (k, j) 在 param[j * 4 + k]。
// param 只有 4 个数时（length / 4 === 1）退化成矩阵乘向量，
// 即把齐次坐标当作 4×1 的列向量来处理。
const _multiply = function (matrix4: number[], param: number[]) {
    const newParam: number[] = []
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < param.length / 4; j++)
            newParam[j * 4 + i] =
                matrix4[i] * param[j * 4] +
                matrix4[i + 4] * param[j * 4 + 1] +
                matrix4[i + 8] * param[j * 4 + 2] +
                matrix4[i + 12] * param[j * 4 + 3]
    return newParam
}

import _move from './move'
import _scale from './scale'

// 透视投影矩阵（列主序）
// fovy 为垂直视场角，单位为弧度
//
// 推导：先算 f = 1 / tan(fovy / 2)，它把视锥的半高在近裁剪面上压成 1。
// 矩阵做的是「视锥 → 裁剪空间」的映射：
//   第 0 列对角线 f/aspect：横向再除以宽高比，保证视场角是「垂直」方向定义的；
//   第 2 列（第 3 行）放 -1：让 w 分量变成 -z_eye，
//       于是后面的透视除法 (x/w, y/w) 自动产生「近大远小」；
//   第 3 行、第 4 行的 z 项：把 z_eye ∈ [-near, -far] 线性映射到 NDC 的 z ∈ [-1, 1]
//       （OpenGL 约定，NDC 深度的可视范围就是 -1 ~ 1）。
// 输出的 w 不为 1，这是投影矩阵的正常结果，不是 bug。
const _perspective = function (fovy: number, aspect: number, near: number, far: number) {
    const f = 1 / Math.tan(fovy * 0.5)
    return [
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / (near - far), -1,
        0, 0, 2 * far * near / (near - far), 0
    ]
}

// 正交投影矩阵（列主序）
//
// 平行投影，没有近大远小。作用是把视景体
//   x ∈ [left, right]、y ∈ [bottom, top]、z ∈ [-near, -far]
// 线性拉伸到 NDC 的 [-1, 1]³。
// 2 / (right - left) 这类系数就是「区间长度映射到 2」的缩放，
// 平移项 -(right + left) / (right - left) 负责把中心对齐到 0。
// z 方向取负号，是因为相机看向 -z，而 NDC 里 -1 是近、+1 是远。
const _ortho = function (left: number, right: number, bottom: number, top: number, near: number, far: number) {
    return [
        2 / (right - left), 0, 0, 0,
        0, 2 / (top - bottom), 0, 0,
        0, 0, -2 / (far - near), 0,
        -(right + left) / (right - left),
        -(top + bottom) / (top - bottom),
        -(far + near) / (far - near),
        1
    ]
}

// 视图矩阵（列主序）
// 相机位于 eye，看向 center，up 为上方向
//
// 构造的是一组「相机坐标系」的基：
//   z = normalize(eye - center)   相机朝 -z 看，所以 z 轴由目标指向相机
//   x = normalize(up × z)         用 up 和 z 叉积得到右方向（右手系）
//   y = z × x                     最后补出真正的上方向
// 旋转部分把世界坐标变到相机坐标，平移部分是 -R·eye
// （等价于先把相机挪到原点，因为 R 是正交矩阵，逆变换就是它的转置）。
// 注意 up 与 z 平行时叉积会退化成零向量，这里用 `|| 1` 兜底避免出 NaN。
const _lookAt = function (eye: number[], center: number[], up: number[]) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2]
    let len = Math.sqrt(zx * zx + zy * zy + zz * zz)
    // eye 与 center 重合时没有视线方向，给一个稳定的默认朝向，避免整矩阵变成 0
    if (len < 1e-8) {
        zx = 0; zy = 0; zz = 1
    } else {
        zx /= len; zy /= len; zz /= len
    }

    let xx = up[1] * zz - up[2] * zy
    let xy = up[2] * zx - up[0] * zz
    let xz = up[0] * zy - up[1] * zx
    len = Math.sqrt(xx * xx + xy * xy + xz * xz)
    if (len < 1e-8) {
        // up 与视线平行时叉积退化，换一个不共线的备用上方向
        const fallback = Math.abs(zy) < 0.999 ? [0, 1, 0] : [0, 0, 1]
        xx = fallback[1] * zz - fallback[2] * zy
        xy = fallback[2] * zx - fallback[0] * zz
        xz = fallback[0] * zy - fallback[1] * zx
        len = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1
    }
    xx /= len; xy /= len; xz /= len

    const yx = zy * xz - zz * xy
    const yy = zz * xx - zx * xz
    const yz = zx * xy - zy * xx

    return [
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1
    ]
}

// 转置（列主序的转置）
const _transpose = function (m: number[]) {
    return [
        m[0], m[4], m[8], m[12],
        m[1], m[5], m[9], m[13],
        m[2], m[6], m[10], m[14],
        m[3], m[7], m[11], m[15]
    ]
}

// 求逆（列主序，返回 null 表示不可逆）
//
// 做法是标准的「代数余子式 + 行列式」展开：
//   b00..b11 是 2×2 子式的组合，用来拼出 4×4 的余子式；
//   det 由这些子式交叉相乘得到，det 为 0 说明矩阵把某个方向压扁了，没有逆；
//   每个输出元素 = 对应余子式 × 1/det。
// 返回值仍是列主序（与输入同布局），所以调用方可以直接相乘或交给 WebGL。
// 数值上它比高斯消元少一次循环，代价是写出来长一些。
const _invert = function (m: number[]) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3]
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7]
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11]
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15]

    const b00 = a00 * a11 - a01 * a10
    const b01 = a00 * a12 - a02 * a10
    const b02 = a00 * a13 - a03 * a10
    const b03 = a01 * a12 - a02 * a11
    const b04 = a01 * a13 - a03 * a11
    const b05 = a02 * a13 - a03 * a12
    const b06 = a20 * a31 - a21 * a30
    const b07 = a20 * a32 - a22 * a30
    const b08 = a20 * a33 - a23 * a30
    const b09 = a21 * a32 - a22 * a31
    const b10 = a21 * a33 - a23 * a31
    const b11 = a22 * a33 - a23 * a32

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06
    if (!det) return null
    det = 1 / det

    return [
        (a11 * b11 - a12 * b10 + a13 * b09) * det,
        (a02 * b10 - a01 * b11 - a03 * b09) * det,
        (a31 * b05 - a32 * b04 + a33 * b03) * det,
        (a22 * b04 - a21 * b05 - a23 * b03) * det,
        (a12 * b08 - a10 * b11 - a13 * b07) * det,
        (a00 * b11 - a02 * b08 + a03 * b07) * det,
        (a32 * b02 - a30 * b05 - a33 * b01) * det,
        (a20 * b05 - a22 * b02 + a23 * b01) * det,
        (a10 * b10 - a11 * b08 + a13 * b06) * det,
        (a01 * b08 - a00 * b10 - a03 * b06) * det,
        (a30 * b04 - a31 * b02 + a33 * b00) * det,
        (a21 * b02 - a20 * b04 - a23 * b00) * det,
        (a11 * b07 - a10 * b09 - a12 * b06) * det,
        (a00 * b09 - a01 * b07 + a02 * b06) * det,
        (a31 * b01 - a30 * b03 - a32 * b00) * det,
        (a20 * b03 - a21 * b01 + a22 * b00) * det
    ]
}

// 把 rotate 的三种参数写法归一化成"旋转中心 + 归一化轴"
// 和旧版 _transform 的分支判定完全一致，保证报错文案与几何语义不变
const _resolveAxis = function (a1: number, b1: number, c1?: number, a2?: number, b2?: number, c2?: number) {
    if (typeof a1 !== 'number' || typeof b1 !== 'number') {
        throw new Error('a1 and b1 is required!')
    }

    let px: number, py: number, pz: number
    let ax: number, ay: number, az: number

    if (typeof c1 !== 'number') {
        // 二维：围绕 (a1, b1) 在 xoy 平面内旋转
        px = a1; py = b1; pz = 0
        ax = 0; ay = 0; az = 1
    } else if (typeof a2 !== 'number' || typeof b2 !== 'number' || typeof c2 !== 'number') {
        // 三点：围绕从原点出发、方向为 (a1, b1, c1) 的射线旋转
        px = 0; py = 0; pz = 0
        ax = a1; ay = b1; az = c1
    } else {
        // 六点：围绕 (a1, b1, c1) -> (a2, b2, c2) 的射线旋转
        px = a1; py = b1; pz = c1
        ax = a2 - a1; ay = b2 - b1; az = c2 - c1
    }

    const len = Math.sqrt(ax * ax + ay * ay + az * az)
    if (len === 0) throw new Error('It\'s not a legitimate ray!')

    return [px, py, pz, ax / len, ay / len, az / len]
}

// 围绕过点 p、方向为 u（已归一化）的轴旋转 theta 弧度（右手法则）
// 用 Rodrigues 公式一次构造 T(p)·R·T(-p)，替代旧版三次矩阵乘法产生的 5 个中间数组
//
// 【Rodrigues 旋转公式】
// 把「绕单位轴 u 转 theta」写成不含三角展开的闭式解：
//
//     R = cosθ · I + sinθ · K + (1 - cosθ) · u·uᵀ
//
// 其中 K 是 u 的叉积矩阵（反对称矩阵），满足 K·v = u × v：
//
//     K = [ 0   -uz   uy ]
//         [ uz   0   -ux ]
//         [-uy   ux    0  ]
//
// 三项各管一件事：
//   cosθ·I        —— 沿旋转轴方向的分量保持不动（转轴上的点不动）；
//   sinθ·K        —— 把垂直于轴的分量往旋转方向「推」，决定转多少；
//   (1-cosθ)·uuᵀ  —— 把垂直分量拉回到轴附近，保证模长不变（不像剪切那样变形）。
// 写成代码时记 c = cosθ、s = sinθ、t = 1 - cosθ，逐项展开就是下面 9 个数。
// 例：R 的第 0 行第 1 列 = t·ux·uy + (-s·uz)，正是 (t·uuᵀ - s·K) 里
// uuᵀ 的 ux·uy 与 -s·K 的 -s·uz 相加，其余元素同理。
const _rotationAbout = function (theta: number, px: number, py: number, pz: number, ux: number, uy: number, uz: number) {
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    const t = 1 - cos

    // R 的九个元素（下标 r行 列），对应上面公式的展开结果
    const r00 = t * ux * ux + cos
    const r01 = t * ux * uy - sin * uz
    const r02 = t * ux * uz + sin * uy
    const r10 = t * ux * uy + sin * uz
    const r11 = t * uy * uy + cos
    const r12 = t * uy * uz - sin * ux
    const r20 = t * ux * uz - sin * uy
    const r21 = t * uy * uz + sin * ux
    const r22 = t * uz * uz + cos

    // T(p)·R·T(-p) 的平移分量
    // 先平移到旋转中心、转完再移回去，合成一个矩阵后平移量正好是 p - R·p
    const tx = px - (r00 * px + r01 * py + r02 * pz)
    const ty = py - (r10 * px + r11 * py + r12 * pz)
    const tz = pz - (r20 * px + r21 * py + r22 * pz)

    // 按【列】写出：第一列 R00,R10,R20，第二列 R01,R11,R21 ……最后是平移列
    return [
        r00, r10, r20, 0,
        r01, r11, r21, 0,
        r02, r12, r22, 0,
        tx, ty, tz, 1
    ]
}

// 组合 TRS：T(position) · Rz · Ry · Rx · S(scale)
// rotation 是弧度 [rx, ry, rz]，顺序与 applyTransform 的 X→Y→Z 一致。
const _compose = function (position: number[], rotation: number[], scale: number[]) {
    const px = position[0] || 0, py = position[1] || 0, pz = position[2] || 0
    const rx = rotation[0] || 0, ry = rotation[1] || 0, rz = rotation[2] || 0
    const sx = scale[0] === undefined ? 1 : scale[0]
    const sy = scale[1] === undefined ? 1 : scale[1]
    const sz = scale[2] === undefined ? 1 : scale[2]

    let matrix4 = _scale(sx, sy, sz, 0, 0, 0)
    matrix4 = _multiply(_rotationAbout(rx, 0, 0, 0, 1, 0, 0), matrix4)
    matrix4 = _multiply(_rotationAbout(ry, 0, 0, 0, 0, 1, 0), matrix4)
    matrix4 = _multiply(_rotationAbout(rz, 0, 0, 0, 0, 0, 1), matrix4)
    matrix4 = _multiply([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        px, py, pz, 1
    ], matrix4)

    return matrix4
}

// 分解 TRS，返回的 rotation 是弧度 [rx, ry, rz]
const _decompose = function (m: number[]) {
    const position = [m[12], m[13], m[14]]

    let sx = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2])
    const sy = Math.sqrt(m[4] * m[4] + m[5] * m[5] + m[6] * m[6])
    const sz = Math.sqrt(m[8] * m[8] + m[9] * m[9] + m[10] * m[10])

    // 行列式为负说明夹了一次镜像，把 x 轴取负，保证旋转矩阵行列式为 +1
    const determinant =
        m[0] * (m[5] * m[10] - m[6] * m[9]) -
        m[4] * (m[1] * m[10] - m[2] * m[9]) +
        m[8] * (m[1] * m[6] - m[2] * m[5])
    if (determinant < 0) sx = -sx

    const r00 = sx === 0 ? 0 : m[0] / sx
    const r10 = sx === 0 ? 0 : m[1] / sx
    const r20 = sx === 0 ? 0 : m[2] / sx
    const r11 = sy === 0 ? 0 : m[5] / sy
    const r21 = sy === 0 ? 0 : m[6] / sy
    const r12 = sz === 0 ? 0 : m[9] / sz
    const r22 = sz === 0 ? 0 : m[10] / sz

    const cy = Math.sqrt(r00 * r00 + r10 * r10)
    const ry = Math.atan2(-r20, cy)
    let rx: number
    let rz: number

    if (cy > 1e-6) {
        rx = Math.atan2(r21, r22)
        rz = Math.atan2(r10, r00)
    } else {
        // 万向锁：把 rz 归零，只保留 rx
        rx = Math.atan2(-r12, r11)
        rz = 0
    }

    return {
        position: position,
        rotation: [rx, ry, rz],
        scale: [sx, sy, sz]
    }
}

// 列主序存储的4x4矩阵
const __initMatrix4 = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
]

class Matrix4 implements Matrix4Type {
    readonly name: string = 'Matrix4'

    private __matrix4: number[]

    constructor(initMatrix4: number[] = __initMatrix4) {
        this.__matrix4 = initMatrix4
    }

    // 设置内置矩阵
    setValue(initMatrix4: number[] = __initMatrix4) {
        this.__matrix4 = initMatrix4
        return this
    }

    // 复制一份当前矩阵
    clone() {
        return new Matrix4(this.__matrix4.slice())
    }

    // 移动
    move(dis: number, a: number, b: number, c: number = 0) {
        // 零向量没有方向，直接返回，避免除以 0 得到 NaN 矩阵
        if (a === 0 && b === 0 && c === 0) return this
        this.__matrix4 = _multiply(_move(dis, a, b, c), this.__matrix4)
        return this
    }

    // 旋转
    rotate(deg: number, a1: number, b1: number, c1?: number, a2?: number, b2?: number, c2?: number) {
        const axis = _resolveAxis(a1, b1, c1, a2, b2, c2)
        this.__matrix4 = _multiply(_rotationAbout(deg, axis[0], axis[1], axis[2], axis[3], axis[4], axis[5]), this.__matrix4)
        return this
    }

    // 缩放
    scale(xTimes: number, yTimes: number, zTimes: number = 1, cx: number = 0, cy: number = 0, cz: number = 0) {
        this.__matrix4 = _multiply(_scale(xTimes, yTimes, zTimes, cx, cy, cz), this.__matrix4)
        return this
    }

    // 直接组合一组 TRS，覆盖当前矩阵
    compose(position: number[], rotation: number[], scale: number[]) {
        this.__matrix4 = _compose(position, rotation, scale)
        return this
    }

    // 分解当前矩阵的 TRS；rotation 为弧度 [rx, ry, rz]
    decompose() {
        return _decompose(this.__matrix4)
    }

    // 透视投影
    // 和 move/rotate/scale 一样，左乘到当前矩阵
    perspective(fovy: number, aspect: number, near: number, far: number) {
        if (!(fovy > 0 && fovy < Math.PI)) {
            throw new Error('Matrix4.perspective: fovy should be in (0, PI).')
        }
        if (!(aspect !== 0 && isFinite(aspect))) {
            throw new Error('Matrix4.perspective: aspect should be a finite non-zero number.')
        }
        if (!(near > 0 && far > near)) {
            throw new Error('Matrix4.perspective: near should be > 0 and far should be > near.')
        }
        this.__matrix4 = _multiply(_perspective(fovy, aspect, near, far), this.__matrix4)
        return this
    }

    // 正交投影
    // 和 perspective 一样，左乘到当前矩阵
    ortho(left: number, right: number, bottom: number, top: number, near: number, far: number) {
        if (left === right || bottom === top || near === far) {
            throw new Error('Matrix4.ortho: left/right, bottom/top, near/far should not be equal.')
        }
        this.__matrix4 = _multiply(_ortho(left, right, bottom, top, near, far), this.__matrix4)
        return this
    }

    // 视图变换
    // 和 move/rotate/scale 一样，左乘到当前矩阵
    lookAt(eye: number[], center: number[], up: number[]) {
        this.__matrix4 = _multiply(_lookAt(eye, center, up), this.__matrix4)
        return this
    }

    // 乘法
    // 可以传入一个矩阵(matrix4,flag)
    multiply(newMatrix4: number[], flag: boolean = false) {
        this.__matrix4 = flag ? _multiply(this.__matrix4, newMatrix4) : _multiply(newMatrix4, this.__matrix4)
        return this
    }

    // 转置
    transpose() {
        this.__matrix4 = _transpose(this.__matrix4)
        return this
    }

    // 求逆，不可逆时抛出错误（保证链式调用不产生静默的 NaN 矩阵）
    invert() {
        const result = _invert(this.__matrix4)
        if (!result) {
            throw new Error('Matrix4.invert: the matrix is not invertible.')
        }
        this.__matrix4 = result
        return this
    }

    // 对一个坐标应用变换
    // 齐次坐标(x,y,z,w)
    use(x: number, y: number, z: number = 0, w: number = 1): [number, number, number, number] {
        // w为0表示点位于无穷远处，忽略
        return _multiply(this.__matrix4, [x, y, z, w]) as [number, number, number, number]
    }

    // use 的无分配版本，适合每帧调用的热路径
    useArray(out: number[] = [0, 0, 0, 0], x: number, y: number, z: number = 0, w: number = 1): number[] {
        const m = this.__matrix4
        out[0] = m[0] * x + m[4] * y + m[8] * z + m[12] * w
        out[1] = m[1] * x + m[5] * y + m[9] * z + m[13] * w
        out[2] = m[2] * x + m[6] * y + m[10] * z + m[14] * w
        out[3] = m[3] * x + m[7] * y + m[11] * z + m[15] * w
        return out
    }

    // 矩阵的值
    // 返回内部数组本身（不是副本），列主序，长度 16：
    // 可直接传给 uniformMatrix4fv(location, false, value())，无需再转置。
    // 想改动它请先 clone()，否则会改到当前实例。
    value() {
        return this.__matrix4
    }

    // 导出为 Float32Array（WebGL uniform 直接可用）
    // 传入 out 时写入并返回 out，避免每帧分配
    toFloat32Array(out?: Float32Array) {
        const target = out || new Float32Array(16)
        const m = this.__matrix4
        for (let i = 0; i < 16; i++) target[i] = m[i]
        return target
    }
}

export default Matrix4