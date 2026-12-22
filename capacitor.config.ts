import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cuteplants.nursery',
  appName: 'CutePlants',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F4EE',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
