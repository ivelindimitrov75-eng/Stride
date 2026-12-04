import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { theme } from '../constants/theme';

const metrics = [
  { label: 'Steps walked', unit: 'steps', icon: 'walk-outline' },
  { label: 'Calories burned', unit: 'kcal', icon: 'flame-outline' },
  { label: 'Eating calories', unit: 'kcal', icon: 'nutrition-outline' },
  { label: 'Workout calories', unit: 'kcal', icon: 'barbell-outline' },
];

export default function ActivityScreen({ email, onSignOut }) {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const signOut = async () => {
    setIsSigningOut(true);
    setErrorMessage('');

    try {
      await onSignOut();
    } catch (error) {
      setErrorMessage(error.message || 'Could not log out. Please try again.');
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>STRIDE</Text>
            <Text style={styles.title}>Your activity</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log out"
            disabled={isSigningOut}
            onPress={signOut}
            style={styles.signOutButton}
          >
            {isSigningOut ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <Ionicons name="log-out-outline" size={21} color={theme.accent} />
            )}
          </Pressable>
        </View>

        <Text style={styles.accountText}>{email}</Text>
        <Text style={styles.intro}>
          Your daily activity will appear here. Tracking is the next step.
        </Text>

        <View style={styles.metrics}>
          {metrics.map((metric) => (
            <View key={metric.label} style={styles.metricCard}>
              <Ionicons name={metric.icon} size={21} color={theme.accent} />
              <Text style={styles.metricValue}>0</Text>
              <Text style={styles.metricUnit}>{metric.unit}</Text>
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricNote}>No data yet</Text>
            </View>
          ))}
        </View>

        {errorMessage ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>
            {errorMessage}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: theme.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: {
    color: theme.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 6,
  },
  signOutButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  accountText: {
    color: theme.textMuted,
    fontSize: 13,
    marginTop: 8,
  },
  intro: {
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 28,
    marginBottom: 18,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    minHeight: 160,
    flexGrow: 1,
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  metricValue: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 12,
  },
  metricUnit: {
    color: theme.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  metricLabel: {
    color: theme.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  metricNote: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  errorMessage: {
    color: theme.error,
    fontSize: 13,
    marginTop: 18,
  },
});
