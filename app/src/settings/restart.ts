// Restarts the JavaScript app so a new layout direction (left-to-right / right-to-left) takes effect.
import * as Updates from 'expo-updates';
import { DevSettings } from 'react-native';

export async function restartApp() {
  try {
    await Updates.reloadAsync();
  } catch {
    // In some development setups reloadAsync isn't available; the dev reload does the same job.
    DevSettings.reload();
  }
}
