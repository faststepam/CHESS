import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { LoadingState, ScreenShell } from '../components/PremiumUI.jsx';
import { colors } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { AcademyHomeScreen } from '../academy/screens/AcademyHomeScreen.jsx';
import { AcademyLessonScreen } from '../academy/screens/AcademyLessonScreen.jsx';
import { AcademyPracticeScreen } from '../academy/screens/AcademyPracticeScreen.jsx';
import { AcademyPuzzlesScreen } from '../academy/screens/AcademyPuzzlesScreen.jsx';
import { GameScreen } from '../screens/GameScreen.jsx';
import { HomeScreen } from '../screens/HomeScreen.jsx';
import { LobbyScreen } from '../screens/LobbyScreen.jsx';
import { LoginScreen } from '../screens/LoginScreen.jsx';
import { ProfileScreen } from '../screens/ProfileScreen.jsx';
import { RegisterScreen } from '../screens/RegisterScreen.jsx';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.midnight,
    card: '#07111b',
    text: colors.text,
    border: 'rgba(255,255,255,0.08)',
    primary: colors.gold,
  },
};

function TabLabel({ focused, children }) {
  return <Text style={{ color: focused ? colors.gold : colors.textMuted, fontSize: 12, fontWeight: '700' }}>{children}</Text>;
}

function MainTabs() {
  const { t, content } = useI18n();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#07111b',
          borderTopColor: 'rgba(255,255,255,0.08)',
          height: 74,
          paddingTop: 8,
          paddingBottom: 10,
        },
      }}
    >
      <Tab.Screen
        component={LobbyScreen}
        name="LobbyTab"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t('common.lobby')}</TabLabel>,
          title: t('common.lobby'),
        }}
      />
      <Tab.Screen
        component={AcademyHomeScreen}
        name="AcademyTab"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{content('Academy')}</TabLabel>,
          title: content('Academy'),
        }}
      />
      <Tab.Screen
        component={ProfileScreen}
        name="ProfileTab"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t('common.profile')}</TabLabel>,
          title: t('common.profile'),
        }}
      />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen component={HomeScreen} name="Home" />
      <Stack.Screen component={LoginScreen} name="Login" />
      <Stack.Screen component={RegisterScreen} name="Register" />
    </Stack.Navigator>
  );
}

function AppStack() {
  const { content } = useI18n();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen component={MainTabs} name="MainTabs" />
      <Stack.Screen component={GameScreen} name="Game" options={{ title: content('Game') }} />
      <Stack.Screen component={AcademyLessonScreen} name="AcademyLesson" options={{ title: content('Lesson') }} />
      <Stack.Screen component={AcademyPracticeScreen} name="AcademyPractice" options={{ title: content('Bot Practice') }} />
      <Stack.Screen component={AcademyPuzzlesScreen} name="AcademyPuzzles" options={{ title: content('Puzzles') }} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { loading, user } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label={t('common.loading')} />
      </ScreenShell>
    );
  }

  return <NavigationContainer theme={navigationTheme}>{user ? <AppStack /> : <AuthStack />}</NavigationContainer>;
}
