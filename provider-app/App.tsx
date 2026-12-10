import React from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import store from '@/redux/store';
import { ConfirmProvider } from '@/components/ConfirmDialog';
import RootNavigator from '@/navigation/RootNavigator';
import { useSessionBootstrap } from '@/hooks/useSessionBootstrap';
import { AppSplash } from '@/components/AppSplash';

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

export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ConfirmProvider>
          <StatusBar barStyle="light-content" />
          <AppContent />
        </ConfirmProvider>
      </SafeAreaProvider>
    </Provider>
  );
}
