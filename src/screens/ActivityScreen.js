import { useEffect, useMemo, useRef, useState } from 'react';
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
import { DEFAULT_EXERCISES, loadActivityData, saveActivityData } from '../lib/activityStorage';
import MetricTrackerScreen from './MetricTrackerScreen';

const metrics = [
  { label: 'Steps walked', unit: 'steps', icon: 'walk-outline', key: 'steps', eyebrow: 'STEP TRACKER' },
  { label: 'Eating calories', unit: 'kcal', icon: 'nutrition-outline', key: 'eating', eyebrow: 'FOOD TRACKER' },
  { label: 'Workout calories', unit: 'kcal', icon: 'barbell-outline', key: 'workout', eyebrow: 'WORKOUT TRACKER' },
];
const totalMetric = {
  label: 'Total calories burned',
  unit: 'kcal',
  icon: 'flame-outline',
  key: 'total',
  eyebrow: 'CALORIES BURNED',
};

const dateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

function MetricCard({ metric, value, note, onPress, disabled = false, wide = false }) {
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
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animatePress(0.97)}
        onPressOut={() => animatePress(1)}
        style={[styles.metricCard, wide && styles.totalCard, disabled && styles.disabledCard]}
      >
        <View style={styles.metricTop}>
          <Ionicons name={metric.icon} size={21} color={theme.accent} />
          {wide ? <Text style={styles.totalBadge}>TODAY</Text> : null}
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

export default function ActivityScreen({ email, userId, onSignOut }) {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [storageError, setStorageError] = useState('');
  const [activeMetric, setActiveMetric] = useState(null);
  const [activityData, setActivityData] = useState({ entries: [], exercises: DEFAULT_EXERCISES });
  const [loadedUserId, setLoadedUserId] = useState(null);
  const [canPersist, setCanPersist] = useState(false);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    let isMounted = true;
    setLoadedUserId(null);
    setCanPersist(false);
    setStorageError('');

    loadActivityData(userId)
      .then((data) => {
        if (isMounted) {
          setActivityData(data);
          setCanPersist(true);
          setLoadedUserId(userId);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setActivityData({ entries: [], exercises: DEFAULT_EXERCISES });
          setStorageError(error.message || 'Could not load saved activity data.');
          setLoadedUserId(userId);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!canPersist || loadedUserId !== userId) {
      return;
    }

    const snapshot = {
      entries: activityData.entries,
      exercises: activityData.exercises,
    };
    saveQueue.current = saveQueue.current
      .then(() => saveActivityData(userId, snapshot))
      .then(() => setStorageError(''))
      .catch((error) => {
        setStorageError(error.message || 'Your activity changes could not be saved.');
      });
  }, [activityData, canPersist, loadedUserId, userId]);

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

  const today = useMemo(() => dateKey(new Date()), []);
  const todayEntries = activityData.entries.filter((entry) => entry.date === today);
  const todaySteps = todayEntries
    .filter((entry) => entry.type === 'steps')
    .reduce((total, entry) => total + entry.amount, 0);
  const todayEating = todayEntries
    .filter((entry) => entry.type === 'eating')
    .reduce((total, entry) => total + entry.amount, 0);
  const todayWorkout = todayEntries
    .filter((entry) => entry.type === 'workout')
    .reduce((total, entry) => total + entry.amount, 0);
  const todayBurned = Math.round((todaySteps * 40) / 1000) + todayWorkout;
  const values = {
    steps: todaySteps,
    eating: todayEating,
    workout: todayWorkout,
  };

  const saveEntry = (entry) => {
    setActivityData((current) => ({
      ...current,
      entries: entry.type === 'steps'
        ? [
            entry,
            ...current.entries.filter(
              (existing) => !(existing.type === 'steps' && existing.date === entry.date),
            ),
          ]
        : [entry, ...current.entries],
    }));
  };

  const updateEntry = (entry) => {
    setActivityData((current) => ({
      ...current,
      entries: current.entries.map((existing) => (
        existing.id === entry.id ? entry : existing
      )),
    }));
  };

  const deleteEntry = (entryId) => {
    setActivityData((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== entryId),
    }));
  };

  const addExercise = (exercise) => {
    setActivityData((current) => ({
      ...current,
      exercises: [...current.exercises, exercise],
    }));
  };

  const removeExercise = (exercise) => {
    setActivityData((current) => ({
      ...current,
      exercises: current.exercises.filter((item) => item !== exercise),
    }));
  };

  if (activeMetric) {
    return (
      <MetricTrackerScreen
        metric={activeMetric}
        entries={activityData.entries}
        exercises={activityData.exercises}
        onBack={() => setActiveMetric(null)}
        onSaveEntry={saveEntry}
        onUpdateEntry={updateEntry}
        onDeleteEntry={deleteEntry}
        onAddExercise={addExercise}
        onRemoveExercise={removeExercise}
        storageError={storageError}
      />
    );
  }

  if (loadedUserId !== userId) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color={theme.accent} size="large" />
      </SafeAreaView>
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
        <Text style={styles.intro}>Today’s activity · tap any metric to add or review entries.</Text>

        {storageError ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>{storageError}</Text>
        ) : null}
        {errorMessage ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>{errorMessage}</Text>
        ) : null}

        <View style={styles.metrics}>
          {metrics.map((metric) => (
            <MetricCard
              key={metric.key}
              metric={metric}
              value={values[metric.key].toLocaleString()}
              note={metric.key === 'steps'
                ? 'Steps saved today'
                : metric.key === 'eating'
                  ? 'Calories consumed today'
                  : 'Calories burned today'}
              onPress={() => openMetric(metric)}
              disabled={!canPersist}
            />
          ))}
        </View>

        <MetricCard
          metric={totalMetric}
          value={todayBurned.toLocaleString()}
          note="Steps estimate + workout entries"
          onPress={() => openMetric(totalMetric)}
          disabled={!canPersist}
          wide
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  disabledCard: {
    opacity: 0.55,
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
    lineHeight: 19,
    marginBottom: 12,
  },
});
