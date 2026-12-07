module.exports = {
  transpileDependencies: [],
  configureWebpack: {
    resolve: {
      symlinks: false
    }
  },
  devServer: {
    historyApiFallback: true,
    allowedHosts: 'all',
  }
};
