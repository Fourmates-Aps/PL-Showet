import Chromecast, {
  CastState,
  Device,
  MediaPlayerState,
  PlayServicesState,
  RemoteMediaClient,
  useCastDevice,
  useCastState,
  useDevices,
  useRemoteMediaClient,
} from "react-native-google-cast";

export const getSessionManager = () => Chromecast.getSessionManager();
export const getPlayServicesState = () => Chromecast.getPlayServicesState();
export const showPlayServicesErrorDialog = (state: PlayServicesState) => Chromecast.showPlayServicesErrorDialog(state);

export {
  CastState,
  Device,
  MediaPlayerState,
  PlayServicesState,
  RemoteMediaClient,
  useCastDevice,
  useCastState,
  useDevices,
  useRemoteMediaClient,
}