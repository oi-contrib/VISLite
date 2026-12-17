// 点（x,y）沿着向量（ax,ay）方向移动距离d
export default function (ax: number, ay: number, d: number, x: number, y: number): [number, number] {
    const sqrt = Math.sqrt(ax * ax + ay * ay)

    // 零向量没有方向，直接返回原点，避免除零得到 NaN
    if (sqrt === 0) return [x, y]

    return [
        ax * d / sqrt + x,
        ay * d / sqrt + y
    ]
}