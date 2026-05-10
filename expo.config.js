const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = {
  ...config,
  resolver: {
    ...config.resolver,
    sourceExts: [...config.resolver.sourceExts, 'mjs'],
  },
  server: {
    port: 8081,
    host: '0.0.0.0',
  },
  expo: {
    extra: {
      eas: {
        projectId: "your-project-id"
      }
    }
  }
};
