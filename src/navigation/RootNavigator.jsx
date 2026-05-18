import React, { useEffect, useRef } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { createLogger } from '../utils/logger';

import RoleSelectorScreen from '../screens/RoleSelectorScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import CustomerNavigator from './CustomerNavigator';
import EngineerNavigator from './EngineerNavigator';

const Stack = createNativeStackNavigator();
const logger = createLogger('Navigation');

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg_primary },
};

export default function RootNavigator() {
  const navigationRef = useRef(null);
  const routeNameRef = useRef(null);

  useEffect(() => {
    logger.info('navigator_mounted');
  }, []);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      onReady={() => {
        const currentRoute = navigationRef.current?.getCurrentRoute()?.name;
        routeNameRef.current = currentRoute;
        logger.info('nav_ready', { route: currentRoute });
      }}
      onStateChange={() => {
        const previousRoute = routeNameRef.current;
        const currentRoute = navigationRef.current?.getCurrentRoute()?.name;

        if (currentRoute && currentRoute !== previousRoute) {
          logger.info('nav_state_change', { from: previousRoute, to: currentRoute });
          routeNameRef.current = currentRoute;
        }
      }}
    >
      <Stack.Navigator
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg_primary } }}
      >
        <Stack.Screen name="RoleSelector" component={RoleSelectorScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="CustomerApp" component={CustomerNavigator} />
        <Stack.Screen name="EngineerApp" component={EngineerNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
