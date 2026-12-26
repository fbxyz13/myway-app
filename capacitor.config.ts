import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "com.myway.app",
  appName: "My Way",
  webDir: "dist",
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: "#eaf8f2",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
    },
  },
  android: { backgroundColor: "#eaf8f2", adjustMarginsForEdgeToEdge: "auto" },
};
export default config;
