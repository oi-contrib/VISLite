export default interface PieOptionType {

    /**
     * 圆心横坐标，默认 200
     */
    cx?: number

    /**
     * 圆心纵坐标，默认 200
     */
    cy?: number

    /**
     * 内外半径，默认 [50, 100]
     */
    radius?: Array<number>

    /**
     * 切换时长，默认 200ms
     */
    duration?: number
}