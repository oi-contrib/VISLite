# 测试工作区

除 `uniapp2` 和 `uniapp3` 外，此目录下的项目是根目录的 npm workspaces。在仓库根目录执行 `npm install` 安装这些项目的依赖。

## 单元测试

在仓库根目录运行单元测试：

```sh
npm run test:unit
```

## uni-app

`uniapp2`（Vue 2 / uni-app 2）和 `uniapp3`（Vue 3 / uni-app 3）是独立项目，不属于根目录 workspaces。分别安装依赖：

```sh
npm --prefix test/uniapp2 install
npm --prefix test/uniapp3 install
```

也可以在仓库根目录运行 `npm run install:all`，一次安装根项目、workspaces 和这两个 uni-app 项目的依赖。普通的 `npm install` 只安装根项目及 workspaces。

从仓库根目录运行开发或生产构建命令，例如：

```sh
npm run dev:uniapp2:mp-weixin
npm run build:uniapp2:mp-weixin
npm run dev:uniapp3:mp-weixin
npm run build:uniapp3:mp-weixin
```

两套 uni-app 依赖使用各自的 `package-lock.json` 锁定。不要统一 Vue 或 DCloud 插件版本：uniapp2 使用 Vue 2 / uni-app 2，uniapp3 使用 Vue 3 / uni-app 3。两个项目均支持 H5、支付宝、头条和微信小程序；对应平台的 `dev:*`、`build:*` 根命令见仓库根目录 `package.json`。

uniapp2 的 uni-app 2 编译器依赖 Vue CLI 4 / Webpack 4；其脚本会为较新 Node.js 的 OpenSSL 兼容性设置 `NODE_OPTIONS=--openssl-legacy-provider`。

## 原生小程序项目

使用微信开发者工具打开 `miniprogram`，使用支付宝小程序开发者工具打开 `alipay`。这两个项目分别由对应的 IDE 管理。

支付宝项目通过根目录的 `npm run install:alipay` 安装依赖并构建组件到 `test/alipay/components/vislite`。单独安装依赖后，也可以在项目目录运行 `npm run build`。

## Script 标签页面

独立 HTML 测试页面及其 Promise polyfill 位于 `scriptTag`。对应的 npm workspace 名称是 `@vislite/scripttag`；npm 包名必须使用小写字母。

## 示例与基准测试

在仓库根目录运行 `npm run dev`，即可启动现有的示例和基准测试开发服务器。