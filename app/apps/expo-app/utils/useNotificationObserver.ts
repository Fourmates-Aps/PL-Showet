import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { RelativePathString, router, useRootNavigationState } from 'expo-router';
import { AppState } from 'react-native';
import { isAndroid, isIOS } from './isIOS';

export function useNotificationObserver() {
  const rootNavigationState = useRootNavigationState();
  const hasHandledInitialNotification = useRef(false);

  // Wait for navigation to be ready before handling cold-start notification
  useEffect(() => {
    if (!rootNavigationState?.key || hasHandledInitialNotification.current) {
      return;
    }

    const response = Notifications.getLastNotificationResponse();
    
    if (response?.notification) {
      hasHandledInitialNotification.current = true;
      const url = response.notification.request.content.data?.url;

      if (typeof url === 'string') {
        setTimeout(() => {
          router.push(url as RelativePathString);
        }, 0);
      }
    }
  }, [rootNavigationState?.key]);

  // Handle notifications received while app is running
  useEffect(() => {
    function redirect(notification: Notifications.Notification) {
      const url = notification.request.content.data?.url;

      if (typeof url === 'string') {
        router.push(url as RelativePathString);
      }
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      redirect(response.notification);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        if (isIOS) {
          Notifications.setBadgeCountAsync(0);
        } else if (isAndroid) {
          Notifications.dismissAllNotificationsAsync()
        }
      }
    });
  
    return () => {
      subscription.remove();
    };
  }, []);  
}
