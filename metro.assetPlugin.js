module.exports = function vendorAssetPaths(assetData) {
  return {
    ...assetData,
    httpServerLocation: assetData.httpServerLocation.replace(/(^|\/)node_modules(?=\/|$)/g, '$1vendor'),
  };
};
