import { ExpoConfig, ConfigContext } from "expo/config";

const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

const getIcon = () => {
  if (IS_DEV) {
    return "./assets/images/icon-dev.png";
  }

  return "./assets/images/icon.png";
};

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return 'com.kaltoft.plshowet.dev';
  }

  return 'com.kaltoft.plshowet';
};

// The development variant uses a separate package name that is not registered in
// the Firebase project, so the google-services config is skipped there. Without a
// googleServicesFile the com.google.gms.google-services Gradle plugin is not
// applied at all. Android push notifications are therefore inactive in dev builds.
const getGoogleServicesFile = () => {
  // Checked before GOOGLE_SERVICES_JSON on purpose: EAS always injects that
  // secret, and it holds the production-only config.
  if (IS_DEV) {
    return undefined;
  }

  return process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json";
};

const getRedirects = (): { source: string, destination: string }[] => ([
  {
    source: "/grupperejse",
    destination: "https://www.travelsense.dk/flere-kampe-en-weekend/3948-pl-showet-grupperejse-everton-liverpool.html"
  },
  {
    source: "/plklubben",
    destination: "/member"
  },
  {
    source: "/bliv-medlem",
    destination: "/member",
  },
  {
    source: "/butik",
    destination: "/shop",
  },
]);

export default ({ config: _config }: ConfigContext): ExpoConfig => ({
  name: "PL Showet",
  slug: "plshowet",
  version: "2.14.0",
  orientation: "portrait",
  icon: getIcon(),
  scheme: "plshowet",
  userInterfaceStyle: "dark",
  newArchEnabled: true,
  ios: {
    // icon: "./assets/icons/app.icon",
    supportsTablet: false,
    bundleIdentifier: getUniqueIdentifier(),
    infoPlist: {
      UIBackgroundModes: ["audio"],
      ITSAppUsesNonExemptEncryption: false,
      // SKExternalPurchase: ["dk", "fi", "fr", "de", "se"],
    },
    associatedDomains: ["applinks:plshowet.dk"],
    // entitlements: {
    //   "aps-environment": "development",
    //   "com.apple.developer.storekit.external-purchase": true,
    // },
  },
  android: {
    adaptiveIcon: {
      /* The foreground is the gold lion on a transparent ground, so Android
         composites it over the colour below — which is why only the colour
         changes here. #56026F was the old purple; this is the app's ink, the
         same ground `icon.png` and the splash now use. */
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#0E0A16",
    },
    permissions: ["WAKE_LOCK"],
    /* expo-image-picker's config plugin injects READ_MEDIA_IMAGES into the
       manifest, which makes Google Play demand a Photo and Video Permissions
       declaration justifying why the system photo picker is insufficient.
       It is not insufficient: the only use is useUploadAvatar picking one
       square avatar, and launchImageLibraryAsync goes through the system
       picker, which needs no permission. Nothing in the app ever calls
       requestMediaLibraryPermissionsAsync, so nothing gates on it. */
    blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"],
    package: getUniqueIdentifier(),
    edgeToEdgeEnabled: true,
    googleServicesFile: getGoogleServicesFile(),
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    [
      "expo-router",
      {
        redirects: getRedirects(),
      },
    ],
    [
      "expo-font",
      {
        fonts: [
          "assets/fonts/Gobold-Regular.ttf",
          "assets/fonts/Gobold-Bold.ttf",
          "assets/fonts/Lato-Regular.ttf",
          "assets/fonts/Lato-Bold.ttf",
          "assets/fonts/Lato-Black.ttf",
          "assets/fonts/Lato-BlackItalic.ttf",
        ],
      },
    ],
    [
      "@sentry/react-native/expo",
      {
        "url": "https://sentry.io/",
        "project": "react-native",
        "organization": "pl-showet"
      }
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 240,
        resizeMode: "contain",
        /* The app shell's ground (`DARK` in the tabs layout and the player), not
           the old purple-800. The splash is the first frame of the app, so it
           has to be the colour the first screen actually lands on. */
        backgroundColor: "#0E0A16",
      },
    ],
    [
      "expo-asset",
      {
        assets: ["./assets/images/profilepic/clark.jpg", "./assets/images/profilepic/jonatan.jpg", "./assets/images/profilepic/daniel.jpg"],
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "PL Showet giver dig mulighed for at uploade dit eget profilbillede.",
      },
    ],
    [
      "react-native-video",
      {
        enableAndroidPictureInPicture: true,
        enableNotificationControls: true,
        enableBackgroundAudio: true,
      },
    ],
    [
      "expo-notifications",
      {
        defaultChannel: "default",
      }
    ],
    [
      "react-native-google-cast",
    ],
    "expo-web-browser",
    // Pin androidx.mediarouter to a stable version (react-native-google-cast
    // otherwise pulls 1.9.0-beta01, which needs compileSdk 37 / AGP 9.1.0).
    "./plugins/withMediaRouterFix",
  ],
  experiments: {
    typedRoutes: true,
  },
  updates: {
    url: "https://u.expo.dev/44a9cf77-b546-4780-ac0f-c6a29040df9c",
  },
  runtimeVersion: {
    policy: "appVersion",
  },
  extra: {
    router: {
      origin: false,
    },
    eas: {
      projectId: "44a9cf77-b546-4780-ac0f-c6a29040df9c",
    },
  },
});
