const CompressionPlugin = require("compression-webpack-plugin");
const socials = require("./src/data/socials.json");

module.exports = {
  assetsDir: "pao-assets",
  productionSourceMap: false, // 在生產環境禁用 source map

  chainWebpack(config) {
    config.plugin("copy").tap((args) => {
      args[0].patterns[0].globOptions.ignore.push("**/TATA_*.jpg");
      return args;
    });
    config.plugin("html").tap(([options]) => {
      const defaultParameters = options.templateParameters;
      options.templateParameters = (...args) => ({
        ...defaultParameters(...args),
        socials: socials.filter(({ url }) => url?.trim()),
      });
      return [options];
    });
  },

  // 開發伺服器配置
  devServer: {
    hot: true, // 啟用熱重載
    liveReload: true, // 啟用即時重載
    historyApiFallback: true, // 處理 history 模式的路由
    host: "127.0.0.1",
    static: false,
    client: {
      overlay: true, // 顯示錯誤覆蓋層
      logging: "warn", // 減少日誌輸出
    },
  },

  // 生產環境配置
  configureWebpack: (config) => {
    if (process.env.NODE_ENV === "production") {
      // GZIP 壓縮
      config.plugins.push(
        new CompressionPlugin({
          test: /\.js$|\.html$|\.css$|\.svg$/,
          threshold: 10240,
          deleteOriginalAssets: false,
        })
      );
    }
  },

  // chainWebpack: (config) => {
  //   if (process.env.NODE_ENV === "production") {
  // 壓縮圖片
  /*
      config.module
        .rule("images")
        .use("image-webpack-loader")
        .loader("image-webpack-loader")
        .options({
          bypassOnDebug: true,
        })
        .end();
      */ //

  // PWA 配置
  pwa: {
    name: process.env.VUE_APP_TITLE,
    themeColor: "#4a6cf7",
    msTileColor: "#4a6cf7",
    appleMobileWebAppCapable: "yes",
    appleMobileWebAppStatusBarStyle: "black-translucent",
    workboxOptions: {
      skipWaiting: true,
    },
  },
};
