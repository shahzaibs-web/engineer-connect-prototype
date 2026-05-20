import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { createLogger } from '../utils/logger';

import DashboardScreen from '../screens/engineer/DashboardScreen';
import EarningsScreen from '../screens/engineer/EarningsScreen';
import EngineerProfileScreen from '../screens/engineer/EngineerProfileScreen';
import EngineerInfoScreen from '../screens/engineer/EngineerInfoScreen';
import JobAlertScreen from '../screens/engineer/JobAlertScreen';
import ActiveJobScreen from '../screens/engineer/ActiveJobScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const logger = createLogger('EngineerNavigator');

const ICONS = {
  Dashboard: 'grid',
  Earnings: 'wallet',
  Profile: 'person',
};

function EngineerTabs() {
  return (
    <Tab.Navigator
      screenListeners={({ route }) => ({
        focus: () => logger.info('tab_focus', { tab: route.name }),
      })}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg_card,
          borderTopWidth: 0,
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.purple_light,
        tabBarInactiveTintColor: colors.text_muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? ICONS[route.name] : `${ICONS[route.name]}-outline`}
            size={22}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Earnings" component={EarningsScreen} />
      <Tab.Screen name="Profile" component={EngineerProfileScreen} />
    </Tab.Navigator>
  );
}

export default function EngineerNavigator() {
  logger.debug('navigator_render');

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg_primary } }}>
      <Stack.Screen name="EngineerTabs" component={EngineerTabs} />
      <Stack.Screen name="EngineerInfo" component={EngineerInfoScreen} />
      <Stack.Screen
        name="JobAlert"
        component={JobAlertScreen}
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen name="ActiveJob" component={ActiveJobScreen} />
    </Stack.Navigator>
  );
}
