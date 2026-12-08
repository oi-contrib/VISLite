export default interface CanvasOptionType {

    /**
     * 是否减少读取画布数据的频率，默认false
     */
    willReadFrequently?: boolean

    /**
     * 缩放倍率，默认2
     */
    scale?: number

    /**
     * 是否支持区域管理，默认true
     */
    region?: boolean
}