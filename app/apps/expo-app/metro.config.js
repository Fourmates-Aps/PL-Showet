/* eslint-disable no-undef */
// https://github.com/supabase/supabase-js/issues/1400
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getSentryExpoConfig(__dirname);

/** Fixes "Cannot read property '__extends' of undefined"  */
const ALIASES = {
  tslib: require.resolve("tslib/tslib.es6.js"),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Ensure you call the default resolver.
  return context.resolveRequest(
    context,
    // Use an alias if one exists.
    ALIASES[moduleName] ?? moduleName,
    platform,
  );
};

module.exports = config;
