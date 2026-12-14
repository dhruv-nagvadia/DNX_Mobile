import React from 'react';
import { KeyboardAvoidingView, StatusBar, StyleSheet } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import store from '@/redux/store';
import { ConfirmProvider } from '@/components/ConfirmDialog';
import RootNavigator from '@/navigation/RootNavigator';
import { useSessionBootstrap } from '@/hooks/useSessionBootstrap';
import { AppSplash } from '@/components/AppSplash';

/**
 * Pushes the whole app up when the keyboard opens. Android draws edge-to-edge
 * (targetSdk 36), so `adjustResize` no longer shrinks the window and any input
 * near the bottom would end up behind the keyboard. Padding the root shrinks every
 * screen's ScrollView, and Android then scrolls the focused field into view. A
 * screen that already avoids the keyboard itself is unaffected: by then its bottom
 * edge is above the keyboard, so it has nothing left to add.
 */
function KeyboardAware({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      {children}
    </KeyboardAvoidingView>
  );
}

/**
 * Shows the branded splash while the session is restored, then fades into the
 * app — so a reload never flashes the onboarding/login screen first.
 */
function AppContent() {
  const ready = useSessionBootstrap();
  return (
    <AppSplash ready={ready}>
      <RootNavigator />
    </AppSplash>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });

export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ConfirmProvider>
          <StatusBar barStyle="light-content" />
          <KeyboardAware>
            <AppContent />
          </KeyboardAware>
        </ConfirmProvider>
      </SafeAreaProvider>
    </Provider>
  );
}
