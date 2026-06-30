// eslint-disable-next-line no-undef
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      "add-react-displayname",
      [
        "react-native-unistyles/plugin",
        {
          root: "app",
          autoProcessImports: [
            "@/components/text/styles",
            "@/components/Pressable",
          ],
          autoProcessPaths: [
            "react-native-gesture-handler/src/component",
            "react-native-reanimated/src/component",
          ],
          // autoProcessPaths: [
          //   "react-native-reanimated/src/component",
          //   "theme",
          //   "components",
          // ],
          // debug: true,
        },
      ],
    ],
  };
};
