import { forwardRef } from "react";
import Video from "react-native-video";
import type { MuxDataFields } from "./muxData";

type VideoProps = React.ComponentProps<typeof Video>;
export type MuxVideoProps = VideoProps & { muxData?: MuxDataFields | null };

/* Web: Mux Data is handled by mux-embed inside useMediaPlayer.web.tsx, so this
   is a plain passthrough that drops the muxData prop — keeping the native-only
   @mux/mux-data-react-native-video SDK out of the web bundle. */
export const MuxVideo = forwardRef<React.ComponentRef<typeof Video>, MuxVideoProps>(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ({ muxData, ...props }, ref) => <Video ref={ref} {...props} />
);

MuxVideo.displayName = "MuxVideo";
