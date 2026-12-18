export default interface MapType {

    /**
     * 投影名称（可选，便于调试与识别）
     */
    readonly name?: string

    /**
     * 返回该点的绘图坐标（特别需要注意，计算出来的位置是偏离中心点的距离）
     * @param λ 经度（度）
     * @param φ 纬度（度）
     */
    use(λ: number, φ: number): [number, number, number]

    /**
     * 逆投影：屏幕像素坐标 -> [经度, 纬度]（度）。
     * 不支持逆变换的投影可不实现。
     */
    inverse?(x: number, y: number): [number, number]

    /** 设置像素半径（缩放） */
    setScale?(scale: number): this

    /** 设置投影中心 [经度, 纬度]（度） */
    setCenter?(center: [number, number]): this

}
