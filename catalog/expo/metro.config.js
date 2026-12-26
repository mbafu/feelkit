const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const library = path.resolve(__dirname, '../../react-native');
const escape = (text) => text.replace(/[/\\^$*+?.()|[\]{}]/g, '\\$&');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...config.watchFolders, library, path.resolve(__dirname, '../shared')];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
// The library keeps its own React for its tests. Two copies in one app crash it, so hide that one.
config.resolver.blockList = [config.resolver.blockList, new RegExp(`^${escape(library)}/node_modules/.*`)].flat();

module.exports = config;
