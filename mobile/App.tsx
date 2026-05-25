import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator.jsx';
import { AcademyProvider } from './src/context/AcademyContext.js';
import { AuthProvider } from './src/context/AuthContext.js';
import { I18nProvider } from './src/context/I18nContext.js';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nProvider>
          <AuthProvider>
            <AcademyProvider>
              <StatusBar style="light" />
              <AppNavigator />
            </AcademyProvider>
          </AuthProvider>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
