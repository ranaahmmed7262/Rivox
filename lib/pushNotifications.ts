import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let registeredToken: string | null = null;

export async function registerRivoxPushToken(userId: string): Promise<void> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;

  // Android 13+ requires a channel before the system notification permission prompt.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('incoming-calls', {
      name: 'Incoming calls',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') return;

  const projectId = Constants.easConfig?.projectId
    ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error('RIVOX push notification project ID is missing.');

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
  const token = tokenResult.data;
  const { error } = await supabase.from('device_push_tokens').upsert({
    user_id: userId,
    expo_push_token: token,
    platform: Platform.OS,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,expo_push_token' });
  if (error) throw error;
  registeredToken = token;
}

export async function unregisterRivoxPushToken(userId: string): Promise<void> {
  let token = registeredToken;
  if (!token) {
    const projectId = Constants.easConfig?.projectId
      ?? Constants.expoConfig?.extra?.eas?.projectId;
    if (projectId) {
      try {
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch {
        // A token may not be available when notification permission was denied.
      }
    }
  }
  if (!token) return;
  const { error } = await supabase.from('device_push_tokens')
    .delete().eq('user_id', userId).eq('expo_push_token', token);
  if (error) throw error;
  registeredToken = null;
}
