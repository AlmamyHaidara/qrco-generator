import * as SecureStore from 'expo-secure-store';
import { v4 as uuidv4 } from 'uuid';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'app_unique_device_id';

export const getUniqueDeviceId = async (): Promise<string> => {
  // Sur Android, on utilise l'ID standard, qui est stable sauf après un reset usine.
  if (Platform.OS === 'android') {
    return Application.getAndroidId() || `android-fallback-${uuidv4()}`;
  }

  // Sur iOS, nous stockons un UUID dans le keychain, il persiste même après désinstallation.
  let deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);

  if (!deviceId) {
    deviceId = uuidv4();
    await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
  }

  return deviceId;
};

