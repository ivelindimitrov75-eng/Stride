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
import CalorieBalanceCard from '../components/CalorieBalanceCard';
import MetricTrackerScreen from './MetricTrackerScreen';
import WeightTrackerScreen from './WeightTrackerScreen';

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
const summaryPeriods = [
  { key: 'day', label: 'Today', note: 'today' },
  { key: 'week', label: 'This week', note: 'this week' },
  { key: 'month', label: 'This month', note: 'this month' },
];

const dateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

function getDateRange(period, date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (period === 'week') {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (period === 'month') {
    start.setDate(1);
  }
  const end = new Date(start);
  if (period === 'month') {
    end.setMonth(end.getMonth() + 1);
  } else if (period === 'week') {
    end.setDate(end.getDate() + 7);
  } else {
    end.setDate(end.getDate() + 1);
  }
  return { start: dateKey(start), end: dateKey(end) };
}

function MetricCard({ metric, value, note, onPress, disabled = false, wide = false, badge }) {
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
          {wide ? <Text style={styles.totalBadge}>{badge}</Text> : null}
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
  const [isWeightTrackerOpen, setIsWeightTrackerOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('day');
  const [activityData, setActivityData] = useState({
    entries: [],
    exercises: DEFAULT_EXERCISES,
    weights: [],
    weightGoal: null,
  });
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
          setActivityData({
            entries: [],
            exercises: DEFAULT_EXERCISES,
            weights: [],
            weightGoal: null,
          });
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
      weights: activityData.weights,
      weightGoal: activityData.weightGoal,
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

  const dateRange = getDateRange(selectedPeriod, new Date());
  const periodSummary = useMemo(() => {
    const periodEntries = activityData.entries.filter(
      (entry) => entry.date >= dateRange.start && entry.date < dateRange.end,
    );
    const stepsPerDay = {};
    const totals = {
      steps: 0,
      eating: 0,
      workout: 0,
      mealEntries: 0,
      activityEntries: 0,
    };

    periodEntries.forEach((entry) => {
      if (entry.type === 'steps') {
        totals.steps += entry.amount;
        stepsPerDay[entry.date] = (stepsPerDay[entry.date] || 0) + entry.amount;
        totals.activityEntries += 1;
      } else if (entry.type === 'eating') {
        totals.eating += entry.amount;
        totals.mealEntries += 1;
      } else {
        totals.workout += entry.amount;
        totals.activityEntries += 1;
      }
    });

    const stepCalories = Object.values(stepsPerDay)
      .reduce((total, steps) => total + Math.round((steps * 40) / 1000), 0);
    return {
      ...totals,
      burned: stepCalories + totals.workout,
    };
  }, [activityData.entries, dateRange.start, dateRange.end]);
  const periodDescription = summaryPeriods.find((period) => period.key === selectedPeriod);
  const selectSummaryPeriod = (periodKey) => {
    if (periodKey === selectedPeriod) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSelectedPeriod(periodKey);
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

  const deleteEntries = (entryIds) => {
    const idsToDelete = new Set(entryIds);
    setActivityData((current) => ({
      ...current,
      entries: current.entries.filter((entry) => !idsToDelete.has(entry.id)),
    }));
  };

  const saveWeight = (weight) => {
    setActivityData((current) => ({
      ...current,
      weights: [
        weight,
        ...current.weights.filter(
          (existing) => existing.id !== weight.id && existing.date !== weight.date,
        ),
      ],
    }));
  };

  const deleteWeight = (weightId) => {
    setActivityData((current) => ({
      ...current,
      weights: current.weights.filter((weight) => weight.id !== weightId),
    }));
  };

  const deleteWeights = (weightIds) => {
    const idsToDelete = new Set(weightIds);
    setActivityData((current) => ({
      ...current,
      weights: current.weights.filter((weight) => !idsToDelete.has(weight.id)),
    }));
  };

  const changeWeightGoal = (weightGoal) => {
    setActivityData((current) => ({ ...current, weightGoal }));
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

  if (isWeightTrackerOpen) {
    return (
      <WeightTrackerScreen
        initialScope={selectedPeriod}
        weightGoal={activityData.weightGoal}
        weights={activityData.weights}
        onBack={() => setIsWeightTrackerOpen(false)}
        onSaveWeight={saveWeight}
        onDeleteWeight={deleteWeight}
        onDeleteWeights={deleteWeights}
        storageError={storageError}
        disabled={!canPersist}
      />
    );
  }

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
        onDeleteEntries={deleteEntries}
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
        <Text style={styles.intro}>Choose a period to see your recorded activity totals.</Text>

        {storageError ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>{storageError}</Text>
        ) : null}
        {errorMessage ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>{errorMessage}</Text>
        ) : null}

        <View accessibilityRole="tablist" style={styles.periodSelector}>
          {summaryPeriods.map((period) => (
            <Pressable
              key={period.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectedPeriod === period.key }}
              onPress={() => selectSummaryPeriod(period.key)}
              style={[
                styles.periodButton,
                selectedPeriod === period.key && styles.periodButtonSelected,
              ]}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  selectedPeriod === period.key && styles.periodButtonTextSelected,
                ]}
              >
                {period.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.metrics}>
          {metrics.map((metric) => (
            <MetricCard
              key={metric.key}
              metric={metric}
              value={periodSummary[metric.key].toLocaleString()}
              note={metric.key === 'steps'
                ? `Steps saved ${periodDescription.note}`
                : metric.key === 'eating'
                  ? `Calories consumed ${periodDescription.note}`
                  : `Calories burned ${periodDescription.note}`}
              onPress={() => openMetric(metric)}
              disabled={!canPersist}
            />
          ))}
        </View>

        <MetricCard
          metric={totalMetric}
          value={periodSummary.burned.toLocaleString()}
          note={`From steps + workouts ${periodDescription.note}`}
          onPress={() => openMetric(totalMetric)}
          disabled={!canPersist}
          wide
          badge={periodDescription.label.toUpperCase()}
        />

        <CalorieBalanceCard
          periodLabel={periodDescription.label}
          consumedCalories={periodSummary.eating}
          burnedCalories={periodSummary.burned}
          hasBalanceData={periodSummary.mealEntries > 0 && periodSummary.activityEntries > 0}
          weightGoal={activityData.weightGoal}
          weights={activityData.weights}
          weightRangeStart={dateRange.start}
          weightRangeEnd={dateRange.end}
          disabled={!canPersist}
          onGoalChange={changeWeightGoal}
          onOpenWeightTracker={() => setIsWeightTrackerOpen(true)}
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
  periodSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  periodButtonSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  periodButtonText: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  periodButtonTextSelected: {
    color: theme.background,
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
