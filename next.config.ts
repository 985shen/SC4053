import type { NextConfig } from "next";
const config: NextConfig = {
  webpack(webpackConfig) {
    // pino-pretty is an optional Node-only formatter referenced by WalletConnect's logger.
    // React Native storage is referenced by the unused MetaMask SDK connector;
    // browser MetaMask support uses wagmi's injected connector instead.
    webpackConfig.resolve.alias = {
      ...webpackConfig.resolve.alias,
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
    };
    return webpackConfig;
  },
};
export default config;
