import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.burnoutcare.app',
  appName: 'Burnout Emotional Management',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      // Edge-to-edge WebView; the UI pads itself with env(safe-area-inset-*).
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'LIGHT',
    },
    SplashScreen: {
      // The app hides the splash itself once the first screen has rendered.
      launchAutoHide: false,
      backgroundColor: '#F6F5F1',
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_leaf',
      iconColor: '#4F7A63',
    },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
