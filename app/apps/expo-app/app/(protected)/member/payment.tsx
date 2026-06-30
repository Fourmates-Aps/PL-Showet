import { showToast } from "@/components/Toast";
import { queryClient } from "@/api/client";
/* eslint-disable no-restricted-imports */
import { supabase } from "@/supabase/client";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import WebView, { WebViewMessageEvent, WebViewNavigation } from "react-native-webview";

export default function BecomeMember() {
  const webViewRef = useRef<WebView>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setAccessToken(data.session?.access_token ?? null);
    });
  }, []);

  const { plan } = useExtractedLocalSearchParams();

  const handleNavigation = ({ url, loading }: WebViewNavigation) => {
    if (loading) return;

    if (url.match(/https:\/\/plshowet\.dk\/api\/membership\/subscribe/)) {
      webViewRef.current?.injectJavaScript(`
        window.ReactNativeWebView.postMessage(document.body.innerText);
        true;
      `);
      return;
    }

    if (url.match(/https:\/\/plshowet\.dk\/api\/membership\/subscribe\/complete/)) {
      handleSuccess();
    }

    if (url.match(/https:\/\/plshowet\.dk\/api\/membership\/subscribe\/cancel/)) {
      handleError();
    }
  };

  const handleError = () => {
    router.dismissAll();
    showToast({
      text: "Noget gik galt med betalingen. Prøv igen eller kontakt support.",
      status: "error",
      delay: 500,
      visibilityTime: 5000,
    });
  };

  const handleSuccess = async () => {
    router.push("/member/success");
  };

  const handleMessage = async (event: WebViewMessageEvent) => {
    const pageContent = event.nativeEvent.data;
    // onClose(pageContent);
    const data = await JSON.parse(pageContent);

    showToast({
      status: data?.success ? "success" : "error",
      text: data?.message ?? "Noget gik galt. Prøv igen eller kontakt support.",
    });

    queryClient.invalidateQueries({ queryKey: ["profile"] });
    queryClient.invalidateQueries({ queryKey: ["legacy_subscription"] });

    router.dismissAll();
    router.dismissAll();
  };

  if (!accessToken) {
    return null;
  }

  return (
    <WebView
      ref={webViewRef}
      source={{
        uri: `https://plshowet.dk/api/membership/subscribe/?plan=${plan}`,
        headers: {
          "Access-Token": accessToken,
        },
      }}
      style={{ flex: 1 }}
      onNavigationStateChange={handleNavigation}
      onMessage={handleMessage}
    />
  );
}
