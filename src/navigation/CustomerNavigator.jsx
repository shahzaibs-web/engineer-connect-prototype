import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { createLogger } from '../utils/logger';

import HomeScreen from '../screens/customer/HomeScreen';
import MyJobsScreen from '../screens/customer/MyJobsScreen';
import AccountScreen from '../screens/customer/AccountScreen';
import TriageChatScreen from '../screens/customer/TriageChatScreen';
import JobTrackingScreen from '../screens/customer/JobTrackingScreen';
import EngineerProfileModal from '../screens/customer/EngineerProfileModal';
import PaymentScreen from '../screens/customer/PaymentScreen';
import RatingScreen from '../screens/customer/RatingScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const logger = createLogger('CustomerNavigator');

const ICONS = {
  Home: 'home',
  'My Jobs': 'briefcase',
  Account: 'person',
};

function CustomerTabs() {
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
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons
            name={focused ? ICONS[route.name] : `${ICONS[route.name]}-outline`}
            size={22}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="My Jobs" component={MyJobsScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

export default function CustomerNavigator() {
  logger.debug('navigator_render');

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg_primary } }}>
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen name="TriageChat" component={TriageChatScreen} />
      <Stack.Screen name="JobTracking" component={JobTrackingScreen} />
      <Stack.Screen
        name="EngineerProfile"
        component={EngineerProfileModal}
        options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
    </Stack.Navigator>
  );
}
