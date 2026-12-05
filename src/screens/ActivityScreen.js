import { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { theme } from '../constants/theme';
import MetricDetailScreen from './MetricDetailScreen';
import StepsScreen from './StepsScreen';

const metrics = [
  { label: 'Steps walked', unit: 'steps', icon: 'walk-outline', key: 'steps' },
  { label: 'Eating calories', unit: 'kcal', icon: 'nutrition-outline', key: 'eating' },
  { label: 'Workout calories', unit: 'kcal', icon: 'barbell-outline', key: 'workout' },
];

const calculateCalories = (steps) => Math.round((steps * 40) / 1000);

function MetricCard({ metric, value, note, onPress, wide = false }) {
  const scale = useState(() => new Animated.Value(1))[0];

  const animatePress = (toValue) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 35,
      bounciness: 5,
    }).start();
  };

  return (
    <Animated.View style={[wide ? styles.totalCardWrap : styles.metricCardWrap, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${metric.label}`}
        onPress={onPress}
        onPressIn={() => animatePress(0.97)}
        onPressOut={() => animatePress(1)}
        style={[styles.metricCard, wide && styles.totalCard]}
      >
        <View style={styles.metricTop}>
          <Ionicons name={metric.icon} size={21} color={theme.accent} />
          {wide ? <Text style={styles.totalBadge}>ALL ACTIVITY</Text> : null}
        </View>
        <View style={styles.metricValueRow}>
          <Text style={[styles.metricValue, wide && styles.totalValue]}>{value}</Text>
          <Text style={styles.metricUnit}>{metric.unit}</Text>
        </View>
        <Text style={styles.metricLabel}>{metric.label}</Text>
        <Text style={styles.metricNote}>{note}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function ActivityScreen({ email, onSignOut }) {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeMetric, setActiveMetric] = useState(null);
  const [stepEntries, setStepEntries] = useState({});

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

  const openMetric = (metric) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveMetric(metric);
  };

  const stepTotal = Object.values(stepEntries).reduce((total, entry) => total + entry, 0);
  const calorieTotal = calculateCalories(stepTotal);

  if (activeMetric) {
    const onBack = () => setActiveMetric(null);
    if (activeMetric.key === 'steps') {
      return (
        <StepsScreen
          entries={stepEntries}
          onBack={onBack}
          onSave={(periodKey, steps) => {
            setStepEntries((currentEntries) => ({ ...currentEntries, [periodKey]: steps }));
          }}
        />
      );
    }

    if (activeMetric.key === 'total') {
      return (
        <MetricDetailScreen
          title={activeMetric.label}
          icon={activeMetric.icon}
          value={calorieTotal}
          unit="kcal"
          note="Estimated calories from your saved step entries."
          onBack={onBack}
        />
      );
    }

    return (
      <MetricDetailScreen
        title={activeMetric.label}
        icon={activeMetric.icon}
        value="0"
        unit="kcal"
        note="No data yet"
        onBack={onBack}
      />
    );
  }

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
        <Text style={styles.intro}>Choose a metric to view or add activity.</Text>

        <View style={styles.metrics}>
          {metrics.map((metric) => {
            const value = metric.key === 'steps' ? stepTotal.toLocaleString() : '0';
            const note = metric.key === 'steps' && stepTotal ? 'Saved step entries' : 'No data yet';
            return (
              <MetricCard
                key={metric.key}
                metric={metric}
                value={value}
                note={note}
                onPress={() => openMetric(metric)}
              />
            );
          })}
        </View>

        <MetricCard
          metric={{ label: 'Total calories burned', unit: 'kcal', icon: 'flame-outline', key: 'total' }}
          value={calorieTotal.toLocaleString()}
          note={stepTotal ? 'Estimated from steps walked' : 'Add steps to see an estimate'}
          onPress={() => openMetric({ label: 'Total calories burned', icon: 'flame-outline', key: 'total' })}
          wide
        />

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
  metricCardWrap: {
    width: '48%',
    flexGrow: 1,
  },
  totalCardWrap: {
    width: '100%',
    marginTop: 12,
  },
  metricCard: {
    minHeight: 160,
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  totalCard: {
    minHeight: 130,
    paddingHorizontal: 20,
    backgroundColor: theme.surfaceRaised,
    borderColor: theme.accent,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalBadge: {
    color: theme.accent,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 12,
  },
  metricValue: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '800',
  },
  totalValue: {
    fontSize: 30,
  },
  metricUnit: {
    color: theme.textMuted,
    fontSize: 12,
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
