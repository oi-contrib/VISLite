/**
 * WebGL纹理类型定义
 * 用于管理WebGL中的纹理资源
 */
export default interface TextureType {

    /**
     * 绑定单一图片作为纹理
     * @param image 纹理图片资源
     * @returns 返回当前实例，支持链式调用
     */
    useImage(image: TexImageSource): this

    /**
     * 绑定立方体贴图纹理
     * @param images 纹理图片数组（6张图片）
     * @param width 图片宽度
     * @param height 图片高度
     * @returns 返回当前实例，支持链式调用
     */
    useCube(images: TexImageSource[], width: number, height: number): this

    /**
     * 设置包裹方式
     * @param s 横向包裹方式（gl.REPEAT / gl.CLAMP_TO_EDGE / gl.MIRRORED_REPEAT）
     * @param t 纵向包裹方式，可选，不传时与 s 相同
     * @returns 返回当前实例，支持链式调用
     */
    wrap(s: number, t?: number): this

    /**
     * 设置过滤方式
     * @param min 缩小过滤（gl.NEAREST / gl.LINEAR / gl.LINEAR_MIPMAP_LINEAR 等）
     * @param mag 放大过滤，可选，不传时与 min 相同
     * @returns 返回当前实例，支持链式调用
     */
    filter(min: number, mag?: number): this

    /**
     * 是否在贴图后生成 mipmap（只有 2 的幂尺寸纹理在 WebGL1 下可开启）
     * @param enable 是否开启，默认 true
     * @returns 返回当前实例，支持链式调用
     */
    mipmap(enable?: boolean): this

    /**
     * 上传图片时是否上下翻转（全局 pixelStore 状态）
     * @param enable 是否翻转，默认 true
     * @returns 返回当前实例，支持链式调用
     */
    flipY(enable?: boolean): this

    /**
     * 切换纹理单元并重新绑定当前纹理
     * @param unit 纹理单元编号
     * @returns 返回当前实例，支持链式调用
     */
    unit(unit: number): this

    /**
     * 释放纹理
     * @returns 返回当前实例，支持链式调用
     */
    dispose(): this

}