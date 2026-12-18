// 初始化一个纹理对象
// type = gl.TEXTURE_2D 二维纹理
// type = gl.TEXTURE_CUBE_MAP 立方体纹理
// unit表示开启的纹理单元编号
const initTexture = (painter: WebGLRenderingContext, type: number, unit: number) => {

    // 创建纹理对象
    const texture = painter.createTexture()
    if (texture == null) throw new Error('Unable to create texture!')

    // 开启纹理单元，unit表示开启的编号
    painter.activeTexture((painter as any)['TEXTURE' + unit])

    // 绑定纹理对象到目标上
    painter.bindTexture(type, texture)

    return texture
}

// 链接资源图片
// level默认传入0即可，和金字塔纹理有关
// format表示图像的内部格式：
//      gl.RGB(红绿蓝)
//      gl.RGBA(红绿蓝透明度)
//      gl.ALPHA(0.0,0.0,0.0,透明度)
//      gl.LUMINANCE(L、L、L、1L:流明)
//      gl.LUMINANCE_ALPHA(L、L、L,透明度)
// textureType表示纹理数据的格式：
//      gl.UNSIGNED_BYTE: 表示无符号整形，每一个颜色分量占据1字节
//      gl.UNSIGNED_SHORT_5_6_5: 表示RGB，每一个分量分别占据占据5, 6, 5比特
//      gl.UNSIGNED_SHORT_4_4_4_4: 表示RGBA，每一个分量分别占据占据4, 4, 4, 4比特
//      gl.UNSIGNED_SHORT_5_5_5_1: 表示RGBA，每一个分量分别占据占据5比特，A分量占据1比特
const linkImage = (painter: WebGLRenderingContext, type: number, level: number, format: number, textureType: number, image: TexImageSource) => {
    painter.texImage2D(type, level, format, format, textureType, image)
}

const linkCube = (painter: WebGLRenderingContext, type: number, level: number, format: number, textureType: number, images: TexImageSource[], width: number, height: number, texture: WebGLTexture, mipmap: boolean) => {

    const types = [
        painter.TEXTURE_CUBE_MAP_POSITIVE_X, // 右
        painter.TEXTURE_CUBE_MAP_NEGATIVE_X, // 左
        painter.TEXTURE_CUBE_MAP_POSITIVE_Y, // 上
        painter.TEXTURE_CUBE_MAP_NEGATIVE_Y, // 下
        painter.TEXTURE_CUBE_MAP_POSITIVE_Z, // 后
        painter.TEXTURE_CUBE_MAP_NEGATIVE_Z // 前
    ]
    let target: number
    let complete = true

    for (let i = 0; i < types.length; i++) {
        if (images[i]) {
            target = types[i]
            painter.texImage2D(target, level, format, width, height, 0, format, textureType, null)
            painter.bindTexture(type, texture)
            painter.texImage2D(target, level, format, format, textureType, images[i])
        } else {
            complete = false
        }
    }

    // 缺面时立方体贴图不完整，生成 mipmap 会报错；只跳过 mipmap，不把非法输入升级成崩溃
    if (mipmap && complete) painter.generateMipmap(type)

    return complete
}

class TextureObject {

    private __painter: WebGLRenderingContext
    private __type: number
    private __unit: number

    private __texture: WebGLTexture

    // undefined：未显式设置，沿用旧版行为（立方体贴图生成 mipmap，二维纹理不生成）
    // true / false：显式开启或关闭
    private __mipmap: boolean | undefined = undefined

    constructor(painter: WebGLRenderingContext, type: string, unit = 0) {
        this.__painter = painter
        this.__unit = unit
        this.__type = {
            "2d": painter.TEXTURE_2D,
            "cube": painter.TEXTURE_CUBE_MAP
        }[type] as number

        // 创建纹理
        this.__texture = initTexture(painter, this.__type, unit) as WebGLTexture

        // 配置纹理
        // 默认值保持和旧版一致：最近邻采样 + 边缘钳制
        painter.texParameteri(this.__type, painter.TEXTURE_MIN_FILTER, painter.NEAREST)
        painter.texParameteri(this.__type, painter.TEXTURE_MAG_FILTER, painter.NEAREST)
        painter.texParameteri(this.__type, painter.TEXTURE_WRAP_S, painter.CLAMP_TO_EDGE)
        painter.texParameteri(this.__type, painter.TEXTURE_WRAP_T, painter.CLAMP_TO_EDGE)
    }

    // 设置包裹方式
    // s 为横向（S/T 轴），t 缺省时与 s 相同
    // 常见取值：gl.REPEAT / gl.CLAMP_TO_EDGE / gl.MIRRORED_REPEAT
    wrap(s: number, t?: number) {
        if (t === undefined) t = s
        this.__painter.texParameteri(this.__type, this.__painter.TEXTURE_WRAP_S, s)
        this.__painter.texParameteri(this.__type, this.__painter.TEXTURE_WRAP_T, t)
        return this
    }

    // 设置过滤方式
    // min 为缩小过滤，mag 缺省时与 min 相同
    // 常见取值：gl.NEAREST / gl.LINEAR / gl.NEAREST_MIPMAP_LINEAR / gl.LINEAR_MIPMAP_LINEAR
    filter(min: number, mag?: number) {
        if (mag === undefined) mag = min
        this.__painter.texParameteri(this.__type, this.__painter.TEXTURE_MIN_FILTER, min)
        this.__painter.texParameteri(this.__type, this.__painter.TEXTURE_MAG_FILTER, mag)
        return this
    }

    // 是否在贴图后生成 mipmap
    // 未调用过本方法时：立方体贴图生成、二维纹理不生成，与 2.0.0 行为完全一致
    // 只有 2 的幂尺寸纹理在 WebGL1 下可以开启
    mipmap(enable: boolean = true) {
        this.__mipmap = enable !== false
        return this
    }

    // 内部判定：forCube 表示当前调用来自立方体贴图
    private __shouldMipmap(forCube: boolean) {
        if (this.__mipmap === undefined) return forCube
        return this.__mipmap
    }

    // 上传图片时是否上下翻转
    // 注意：这是全局 pixelStore 状态，会影响之后所有纹理上传
    flipY(enable: boolean = true) {
        this.__painter.pixelStorei(this.__painter.UNPACK_FLIP_Y_WEBGL, enable !== false)
        return this
    }

    // 切换纹理单元并重新绑定当前纹理
    // 用于在同一帧里同时使用多张纹理
    unit(unit: number) {
        this.__unit = unit
        this.__painter.activeTexture((this.__painter as any)['TEXTURE' + unit])
        this.__painter.bindTexture(this.__type, this.__texture)
        return this
    }

    // 链接图片资源(单一)
    useImage(image: TexImageSource) {
        const previousFlipY = this.__painter.getParameter(this.__painter.UNPACK_FLIP_Y_WEBGL)
        linkImage(this.__painter, this.__type, 0, this.__painter.RGBA, this.__painter.UNSIGNED_BYTE, image)
        if (this.__shouldMipmap(false)) this.__painter.generateMipmap(this.__type)
        // pixelStore 是全局状态，上传后恢复，避免影响后续纹理
        this.__painter.pixelStorei(this.__painter.UNPACK_FLIP_Y_WEBGL, previousFlipY)
        return this
    }

    // 链接图片资源（多张）
    useCube(images: TexImageSource[], width: number, height: number) {
        const faces = images || []
        const missing = faces.length !== 6 || faces.some(function (image) { return !image })
        if (missing) {
            console.warn("Texture.useCube: expected 6 cube faces, missing faces will be skipped and mipmap disabled.")
        }

        const previousFlipY = this.__painter.getParameter(this.__painter.UNPACK_FLIP_Y_WEBGL)
        linkCube(this.__painter, this.__type, 0, this.__painter.RGBA, this.__painter.UNSIGNED_BYTE, faces, width, height, this.__texture, this.__shouldMipmap(true))
        this.__painter.pixelStorei(this.__painter.UNPACK_FLIP_Y_WEBGL, previousFlipY)
        return this
    }

    // 释放纹理
    dispose() {
        this.__painter.deleteTexture(this.__texture)
        return this
    }

}

export default TextureObject