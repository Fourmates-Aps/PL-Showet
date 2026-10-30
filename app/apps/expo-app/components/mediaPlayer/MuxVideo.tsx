import { forwardRef } from "react";
import Video from "react-native-video";
// @ts-expect-error - @mux/mux-data-react-native-video ships no type declarations
import muxReactNativeVideo from "@mux/mux-data-react-native-video";
import type { MuxDataFields } from "./muxData";

type VideoProps = React.ComponentProps<typeof Video>;
export type MuxVideoProps = VideoProps & { muxData?: MuxDataFields | null };

// The HOC wraps react-native-video and reports views/watch-time to Mux Data from
// its native events — no manual beacons. Created once at module scope.
const MuxWrapped = muxReactNativeVideo(Video) as React.ComponentType<VideoProps & { muxOptions?: unknown }>;

/* Native: render the Mux-instrumented Video when we have metadata for the
   episode (env key set); otherwise the plain Video. */
export const MuxVideo = forwardRef<React.ComponentRef<typeof Video>, MuxVideoProps>(({ muxData, ...props }, ref) => {
  if (muxData) {
    return <MuxWrapped ref={ref as never} muxOptions={{ application_name: "PL Showet", data: muxData }} {...props} />;
  }
  return <Video ref={ref} {...props} />;
});

MuxVideo.displayName = "MuxVideo";
