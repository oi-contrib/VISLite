import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

// 公共层通过 window 读取这三个构造器，避免在 classic script 里重复 import
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;

var content = document.getElementById("content");

window.renderWebGLExample(content, null, {
    mode: "globe-bars-population"
});
