import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ActivityScreen from './screens/ActivityScreen';
import AuthScreen from './screens/AuthScreen';
import { theme } from './constants/theme';
import { isSupabaseConfigured, supabase } from './lib/supabase';

export default function App() {
  const [session, setSession] = useState(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setIsLoadingSession(false);
      return undefined;
    }

    let isMounted = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoadingSession(false);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isMounted) {
          return;
        }

        if (error) {
          setSessionError(error.message);
        } else {
          setSession(data.session);
        }
        setIsLoadingSession(false);
      })
      .catch((error) => {
        if (isMounted) {
          setSessionError(error.message || 'Could not load your saved session.');
          setIsLoadingSession(false);
        }
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleAuthenticate = async (mode, values) => {
    if (!supabase) {
      throw new Error('Add your Supabase URL and key to .env, then restart the app.');
    }

    if (mode === 'register') {
      const email = values.email.trim();
      const { data, error } = await supabase.auth.signUp({
        email,
        password: values.password,
        options: {
          data: { full_name: values.fullName.trim() },
        },
      });

      if (error) {
        throw error;
      }

      if (data.user?.identities?.length === 0) {
        throw new Error('An account with this email already exists. Log in with that account instead.');
      }

      if (data.session) {
        return '';
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: values.password,
      });

      if (!signInError) {
        return '';
      }

      if (signInError.code === 'email_not_confirmed') {
        return 'Account created. Confirm your email before logging in.';
      }

      throw signInError;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      if (error.code === 'invalid_credentials') {
        throw new Error('Email or password did not match. Use the same password you registered with.');
      }
      throw error;
    }

    return '';
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {isLoadingSession ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
      ) : session ? (
        <ActivityScreen
          email={session.user.email}
          userId={session.user.id}
          onSignOut={handleSignOut}
        />
      ) : (
        <AuthScreen
          configurationMessage={
            sessionError ||
            (!isSupabaseConfigured
              ? 'Add your Supabase URL and key to .env to use authentication.'
              : '')
          }
          onAuthenticate={handleAuthenticate}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.background,
  },
});
