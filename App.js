import 'react-native-url-polyfill/auto';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { createLogger, installGlobalErrorHandlers } from './src/utils/logger';

const logger = createLogger('App');

export default function App() {
  useEffect(() => {
    installGlobalErrorHandlers();
    logger.info('app_mounted', { dev: __DEV__ });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
