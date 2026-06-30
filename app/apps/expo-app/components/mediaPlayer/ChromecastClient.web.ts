export const getSessionManager = () => ({
  startSession: () => Promise.resolve(null),
  endCurrentSession: () => Promise.resolve(null),
  onSessionStarted: () => Promise.resolve(null),
});

export const getPlayServicesState = () => Promise.resolve(null);
export const showPlayServicesErrorDialog = () => Promise.resolve(null);
export const useCastDevice = () => null;
export const useCastState = () => null;
export const useDevices = () => [];

export const useRemoteMediaClient = () => ({
  play: () => Promise.resolve(null),
  pause: () => Promise.resolve(null),
  stop: () => Promise.resolve(null),
  seek: () => Promise.resolve(null),
  getMediaStatus: () => Promise.resolve(null),
  onMediaProgressUpdated: () => Promise.resolve(null),
  onMediaStatusUpdated: () => Promise.resolve(null),
});

export enum CastState {
  /** No cast devices are available. */
  NO_DEVICES_AVAILABLE = "noDevicesAvailable",
  /** Cast devices are available, but a cast session is not established. */
  NOT_CONNECTED = "notConnected",
  /** Cast session is being established. */
  CONNECTING = "connecting",
  /** Cast session is established. */
  CONNECTED = "connected"
}

export const Device = null;
export const MediaPlayerState = null;
export const PlayServicesState = null;
export const RemoteMediaClient = null