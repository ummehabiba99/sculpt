const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The browser build of expo-sqlite ships SQLite as WebAssembly and runs it in a worker
// that needs SharedArrayBuffer, which browsers only allow on cross-origin isolated pages.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
