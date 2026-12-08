export default interface BarOptionType {

    /**
     * 直方图左下角横坐标，默认 50
     */
    x?: number

    /**
     * 直方图左下角纵坐标，默认 350
     */
    y?: number

    /**
     * 直方图宽，默认 400
     */
    width?: number

    /**
     * 直方图高，默认 300
     */
    height?: number

    /**
     * 直方图分类刻度尺，默认 xAxis
     */
    category?: "xAxis" | "yAxis"

    /**
     * 切换时长，默认 200ms
     */
    duration?: number
}