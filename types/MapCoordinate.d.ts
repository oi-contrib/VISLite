import MapConfigType from './MapConfig'

export default interface MapCoordinateType {

    /**
     * 修改配置（width/height/api/projection/coordTransform/fit 等）。
     * 若此前已 setGeos，会立即按新配置重新计算 fit。
     * @param config
     */
    setConfig(config: MapConfigType): this

    /**
     * 地理数据（GeoJSON FeatureCollection / Feature / Geometry，或裸坐标数组）。
     * 可传多个参数，内部递归收集全部坐标点计算包围盒。
     * @param geos
     */
    setGeos(...geos: any[]): this

    /**
     * 返回该点相对画布左上角的绘图坐标 [x, y]。
     * 未设置地理数据时抛出错误。
     * @param λ 经度（度）
     * @param φ 纬度（度）
     */
    use(λ: number, φ: number): [number, number]

    /**
     * 屏幕坐标反算经纬度（度）。
     * 仅当当前投影实现了 inverse（如等距圆柱/Web Mercator/球极）时可用；
     * 若配置了 inverseCoordTransform，会在投影逆变换后再做纠偏还原。
     * @param x 相对画布左上角的横坐标
     * @param y 相对画布左上角的纵坐标
     */
    screenToLonlat?(x: number, y: number): [number, number]
}
