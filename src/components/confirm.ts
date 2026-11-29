import { Alert, Platform } from 'react-native';

interface ConfirmOptions {
  title: string;
  body?: string;
  confirm: string;
  cancel: string;
  destructive?: boolean;
}

/** Asks a yes/no question. Resolves true when the user confirms. */
export function confirm({ title, body, confirm: ok, cancel, destructive }: ConfirmOptions): Promise<boolean> {
  // Alert buttons are not implemented in the browser build.
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(body ? `${title}\n\n${body}` : title));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      body,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function notify(message: string): void {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(message);
}
