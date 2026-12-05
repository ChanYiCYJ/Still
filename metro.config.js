const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.transformer = {
  ...config.transformer,
  assetPlugins: [
    ...(config.transformer?.assetPlugins ?? []),
    require.resolve('./metro.assetPlugin.js'),
  ],
};

module.exports = config;
