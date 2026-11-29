import { Platform } from 'react-native';

// react-native-gifted-charts reads Platform.constants.reactNativeVersion while it loads.
// The browser build of React Native has no Platform.constants, so the import would throw there.
const platform = Platform as { constants?: { reactNativeVersion: { major: number; minor: number; patch: number } } };
if (Platform.OS === 'web' && !platform.constants) {
  platform.constants = { reactNativeVersion: { major: 0, minor: 0, patch: 0 } };
}
