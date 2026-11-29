/** @type {import('expo/metro-config').MetroConfig} */
const config = require('expo/metro-config').getDefaultConfig(__dirname);

// expo-sqlite on web ships as WebAssembly and needs SharedArrayBuffer headers.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
