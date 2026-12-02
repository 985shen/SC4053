import type { NextConfig } from "next";
const config: NextConfig = {
  webpack(webpackConfig) {
    // pino-pretty is an optional Node-only formatter referenced by WalletConnect's logger.
    webpackConfig.resolve.alias = {
      ...webpackConfig.resolve.alias,
      "pino-pretty": false,
    };
    return webpackConfig;
  },
};
export default config;
