import type Matrix4Type from '../../types/Matrix4'

// 两个4x4矩阵相乘
// 或矩阵和齐次坐标相乘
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
import _rotate from './rotate'
import _scale from './scale'
import _transform from './transform'

// 透视投影矩阵（列主序）
// fovy 为垂直视场角，单位为弧度
const _perspective = function (fovy: number, aspect: number, near: number, far: number) {
    const f = 1 / Math.tan(fovy * 0.5)
    return [
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / (near - far), -1,
        0, 0, 2 * far * near / (near - far), 0
    ]
}

// 视图矩阵（列主序）
// 相机位于 eye，看向 center，up 为上方向
const _lookAt = function (eye: number[], center: number[], up: number[]) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2]
    let len = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1
    zx /= len; zy /= len; zz /= len

    let xx = up[1] * zz - up[2] * zy
    let xy = up[2] * zx - up[0] * zz
    let xz = up[0] * zy - up[1] * zx
    len = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1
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

    // 移动
    move(dis: number, a: number, b: number, c: number = 0) {
        this.__matrix4 = _multiply(_move(dis, a, b, c), this.__matrix4)
        return this
    }

    // 旋转
    rotate(deg: number, a1: number, b1: number, c1?: number, a2?: number, b2?: number, c2?: number) {
        const matrix4s = _transform(a1, b1, c1, a2, b2, c2)
        this.__matrix4 = _multiply(_multiply(_multiply(matrix4s[1], _rotate(deg)), matrix4s[0]), this.__matrix4)
        return this
    }

    // 缩放
    scale(xTimes: number, yTimes: number, zTimes: number, cx: number = 0, cy: number = 0, cz: number = 0) {
        this.__matrix4 = _multiply(_scale(xTimes, yTimes, zTimes, cx, cy, cz), this.__matrix4)
        return this
    }

    // 透视投影
    // 和 move/rotate/scale 一样，左乘到当前矩阵
    perspective(fovy: number, aspect: number, near: number, far: number) {
        this.__matrix4 = _multiply(_perspective(fovy, aspect, near, far), this.__matrix4)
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

    // 对一个坐标应用变换
    // 齐次坐标(x,y,z,w)
    use(x: number, y: number, z: number = 0, w: number = 1): [number, number, number, number] {
        // w为0表示点位于无穷远处，忽略
        return _multiply(this.__matrix4, [x, y, z, w]) as [number, number, number, number]
    }

    // 矩阵的值
    value() {
        return this.__matrix4
    }
}

export default Matrix4