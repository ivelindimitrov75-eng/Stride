import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { theme } from '../constants/theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const dateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return formatDate(new Date(year, month - 1, day));
}

function formatWeight(weight) {
  return `${weight.toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })} kg`;
}

function getWeekStart(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function getPeriod(scope, year, month, day) {
  const selectedDate = new Date(year, month, day);
  if (scope === 'month') {
    return {
      start: new Date(year, month, 1),
      end: new Date(year, month + 1, 1),
      label: `${MONTHS[month]} ${year}`,
    };
  }
  if (scope === 'week') {
    const start = getWeekStart(selectedDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const lastDay = new Date(end);
    lastDay.setDate(lastDay.getDate() - 1);
    return {
      start,
      end,
      label: `${dateKey(start)} – ${dateKey(lastDay)}`,
    };
  }
  return {
    start: selectedDate,
    end: new Date(year, month, day + 1),
    label: formatDate(selectedDate),
  };
}

function getPeriodDates(scope, period, year, month, day) {
  const count = scope === 'day'
    ? 1
    : scope === 'week'
      ? 7
      : new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(period.start);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(firstDay);
    date.setDate(date.getDate() + index);
    return dateKey(date);
  });
}

function getTrend(periodWeights, allWeights, goal) {
  if (!goal) {
    return { state: 'choose-goal' };
  }
  if (periodWeights.length === 0) {
    return { state: 'need-weigh-ins' };
  }

  const latest = periodWeights[periodWeights.length - 1];
  const previous = periodWeights.length > 1
    ? periodWeights[periodWeights.length - 2]
    : allWeights.filter((weight) => weight.date < latest.date).slice(-1)[0];
  if (!previous) {
    return { state: 'need-weigh-ins' };
  }

  const change = latest.amount - previous.amount;
  if (change === 0) {
    return { state: 'steady', previous, latest, change };
  }

  const isProgress = goal === 'gain' ? change > 0 : change < 0;
  return {
    state: isProgress ? 'progress' : 'regression',
    previous,
    latest,
    change,
  };
}

function createWeightId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function WeightTrackerScreen({
  initialScope,
  weightGoal,
  weights,
  onBack,
  onSaveWeight,
  onDeleteWeight,
  onDeleteWeights,
  storageError,
  disabled,
}) {
  const today = useMemo(() => new Date(), []);
  const todayKey = dateKey(today);
  const [scope, setScope] = useState(initialScope);
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [day, setDay] = useState(today.getDate());
  const [weightText, setWeightText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const selectedDate = dateKey(new Date(year, month, day));
  const period = getPeriod(scope, year, month, day);
  const periodStart = dateKey(period.start);
  const periodEnd = dateKey(period.end);
  const periodWeights = useMemo(
    () => weights
      .filter((weight) => weight.date >= periodStart && weight.date < periodEnd)
      .sort((a, b) => a.date.localeCompare(b.date)),
    [periodEnd, periodStart, weights],
  );
  const allWeights = useMemo(
    () => [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    [weights],
  );
  const selectedWeight = weights.find((weight) => weight.date === selectedDate);
  const periodDates = getPeriodDates(scope, period, year, month, day);
  const trend = getTrend(periodWeights, allWeights, weightGoal);
  const periodChange = periodWeights.length > 1
    ? periodWeights[periodWeights.length - 1].amount - periodWeights[0].amount
    : null;
  const isFutureDate = selectedDate > todayKey;

  useEffect(() => {
    setWeightText(selectedWeight ? String(selectedWeight.amount) : '');
    setErrorMessage('');
  }, [selectedDate, selectedWeight]);

  const changePeriod = (amount) => {
    let nextDate;
    if (scope === 'month') {
      nextDate = new Date(year, month + amount, 1);
    } else {
      nextDate = new Date(year, month, day);
      nextDate.setDate(nextDate.getDate() + amount * (scope === 'week' ? 7 : 1));
    }

    if (dateKey(nextDate) > todayKey) {
      return;
    }
    setYear(nextDate.getFullYear());
    setMonth(nextDate.getMonth());
    setDay(scope === 'month' ? 1 : nextDate.getDate());
    setErrorMessage('');
  };

  const selectScope = (nextScope) => {
    setScope(nextScope);
    setErrorMessage('');
  };

  const selectDate = (date) => {
    const [nextYear, nextMonth, nextDay] = date.split('-').map(Number);
    setYear(nextYear);
    setMonth(nextMonth - 1);
    setDay(nextDay);
    setErrorMessage('');
  };

  const saveWeight = () => {
    const normalized = weightText.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      setErrorMessage('Enter a weight in kilograms, for example 70.5.');
      return;
    }
    const amount = Number(normalized);
    if (!Number.isFinite(amount) || amount < 1 || amount > 500) {
      setErrorMessage('Enter a weight from 1 to 500 kg.');
      return;
    }
    if (isFutureDate) {
      setErrorMessage('Choose today or an earlier date.');
      return;
    }

    const record = {
      id: selectedWeight?.id || createWeightId(),
      date: selectedDate,
      amount,
    };
    const previous = allWeights.filter((weight) => weight.date < selectedDate).slice(-1)[0];
    onSaveWeight(record);
    setErrorMessage('');

    if (previous && weightGoal) {
      const change = amount - previous.amount;
      const isProgress = weightGoal === 'gain' ? change > 0 : change < 0;
      if (!isProgress && change !== 0) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const confirmDeleteWeight = () => {
    if (!selectedWeight) {
      return;
    }
    Alert.alert(
      'Delete weigh-in?',
      `Remove the ${formatWeight(selectedWeight.amount)} entry from ${formatDateKey(selectedDate)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteWeight(selectedWeight.id),
        },
      ],
    );
  };

  const confirmDeletePeriod = () => {
    if (periodWeights.length === 0) {
      return;
    }
    Alert.alert(
      `Delete weigh-ins for ${period.label}?`,
      `This removes all ${periodWeights.length} weigh-ins in this period. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => onDeleteWeights(periodWeights.map((weight) => weight.id)),
        },
      ],
    );
  };

  const trendColor = trend.state === 'regression'
    ? theme.error
    : trend.state === 'progress'
      ? theme.accent
      : theme.textMuted;
  const trendIcon = trend.state === 'regression'
    ? 'alert-circle'
    : trend.state === 'progress'
      ? weightGoal === 'gain' ? 'trending-up-outline' : 'trending-down-outline'
      : 'remove-circle-outline';
  const trendMessage = trend.state === 'choose-goal'
    ? 'Choose a gain or loss goal on the Calorie Balance card to see your trend.'
    : trend.state === 'need-weigh-ins'
      ? 'Add at least two weigh-ins to see progress or regression for this period.'
      : trend.state === 'steady'
        ? 'No change between the latest weigh-ins.'
        : trend.state === 'progress'
          ? `Progress: weight ${trend.change > 0 ? 'up' : 'down'} ${formatWeight(Math.abs(trend.change))} toward your goal to ${weightGoal} weight.`
          : `Regression: weight ${trend.change > 0 ? 'up' : 'down'} ${formatWeight(Math.abs(trend.change))}, against your goal to ${weightGoal} weight.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
          <Text style={styles.backText}>Activity</Text>
        </Pressable>

        <Text style={styles.eyebrow}>WEIGHT TRACKER</Text>
        <Text style={styles.title}>Weight history</Text>
        <Text style={styles.subtitle}>
          Record one weigh-in per day. Select a day, week, or month to update and review your history.
        </Text>

        {storageError ? (
          <Text accessibilityRole="alert" style={styles.errorBanner}>{storageError}</Text>
        ) : null}

        <View style={styles.scopeRow}>
          {['day', 'week', 'month'].map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: scope === option }}
              onPress={() => selectScope(option)}
              style={[styles.scopeButton, scope === option && styles.scopeButtonSelected]}
            >
              <Text style={[styles.scopeText, scope === option && styles.scopeTextSelected]}>
                {option[0].toUpperCase() + option.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.periodCard}>
          <View style={styles.periodHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Previous ${scope}`}
              onPress={() => changePeriod(-1)}
              style={styles.periodArrow}
            >
              <Ionicons name="chevron-back" size={20} color={theme.text} />
            </Pressable>
            <View style={styles.periodTitleWrap}>
              <Text style={styles.periodLabel}>{scope} selected</Text>
              <Text style={styles.periodTitle}>{period.label}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Next ${scope}`}
              disabled={periodEnd > todayKey && scope !== 'day'}
              onPress={() => changePeriod(1)}
              style={styles.periodArrow}
            >
              <Ionicons name="chevron-forward" size={20} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.trendCard}>
            <Text style={styles.trendLabel}>
              {periodWeights.length} weigh-in{periodWeights.length === 1 ? '' : 's'} in this period
            </Text>
            {periodChange !== null ? (
              <Text style={[styles.periodChange, { color: trendColor }]}>
                Period change: {periodChange > 0 ? '+' : ''}{formatWeight(periodChange)}
              </Text>
            ) : null}
            <Text style={[styles.trendMessage, { color: trendColor }]}>
              <Ionicons name={trendIcon} size={17} color={trendColor} /> {trendMessage}
            </Text>
            {trend.previous && trend.latest ? (
              <>
                <Text style={styles.trendDates}>
                  {formatDateKey(trend.previous.date)} → {formatDateKey(trend.latest.date)}
                </Text>
                <View style={styles.trendLine}>
                  <View style={[styles.trendLineFill, { backgroundColor: trendColor }]} />
                </View>
              </>
            ) : null}
          </View>

          {scope !== 'day' ? (
            <View style={styles.historySection}>
              <Text style={styles.sectionTitle}>Daily weigh-ins</Text>
              {periodDates.map((date) => {
                const weight = weights.find((entry) => entry.date === date);
                const futureDate = date > todayKey;
                const selected = date === selectedDate;
                return (
                  <Pressable
                    key={date}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${formatDateKey(date)}${weight ? `, ${formatWeight(weight.amount)}` : ', no weigh-in'}`}
                    accessibilityState={{ selected, disabled: futureDate }}
                    disabled={futureDate}
                    onPress={() => selectDate(date)}
                    style={[
                      styles.historyRow,
                      selected && styles.historyRowSelected,
                      futureDate && styles.futureDate,
                    ]}
                  >
                    <View style={styles.historyDetails}>
                      <Text style={styles.historyDate}>{formatDateKey(date)}</Text>
                      <Text style={styles.historyValue}>
                        {weight ? formatWeight(weight.amount) : 'No weigh-in'}
                      </Text>
                    </View>
                    {selected ? (
                      <Ionicons name="radio-button-on" size={18} color={theme.accent} />
                    ) : (
                      <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        <View style={styles.entryCard}>
          <Text style={styles.sectionTitle}>
            {selectedWeight ? `Update weigh-in · ${formatDateKey(selectedDate)}` : `Add weigh-in · ${formatDateKey(selectedDate)}`}
          </Text>
          <View style={styles.entryRow}>
            <TextInput
              accessibilityLabel="Weight in kilograms"
              editable={!disabled && !isFutureDate}
              keyboardType="decimal-pad"
              onChangeText={(value) => {
                setWeightText(value.replace(/[^\d.,]/g, ''));
                setErrorMessage('');
              }}
              placeholder="Weight in kg"
              placeholderTextColor={theme.textMuted}
              style={styles.input}
              value={weightText}
            />
            <Pressable
              accessibilityRole="button"
              disabled={disabled || isFutureDate}
              onPress={saveWeight}
              style={[styles.saveButton, (disabled || isFutureDate) && styles.disabled]}
            >
              <Text style={styles.saveText}>{selectedWeight ? 'Update' : 'Save'}</Text>
            </Pressable>
          </View>
          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.errorText}>{errorMessage}</Text>
          ) : null}
          {selectedWeight ? (
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              onPress={confirmDeleteWeight}
              style={[styles.deleteButton, disabled && styles.disabled]}
            >
              <Ionicons name="trash-outline" size={17} color={theme.error} />
              <Text style={styles.deleteText}>Delete this weigh-in</Text>
            </Pressable>
          ) : null}
        </View>

        {scope !== 'day' && periodWeights.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={confirmDeletePeriod}
            style={[styles.deletePeriodButton, disabled && styles.disabled]}
          >
            <Ionicons name="trash-outline" size={17} color={theme.error} />
            <Text style={styles.deleteText}>Delete all weigh-ins in this {scope}</Text>
          </Pressable>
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
    padding: 24,
    paddingBottom: 36,
  },
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    marginBottom: 22,
  },
  backText: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '700',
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
  subtitle: {
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  errorBanner: {
    color: theme.error,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 22,
    marginBottom: 14,
  },
  scopeButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  scopeButtonSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  scopeText: {
    color: theme.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  scopeTextSelected: {
    color: theme.background,
  },
  periodCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  periodArrow: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.surfaceRaised,
  },
  periodTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  periodLabel: {
    color: theme.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  periodTitle: {
    color: theme.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 5,
    textAlign: 'center',
  },
  trendCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: theme.surfaceRaised,
  },
  trendLabel: {
    color: theme.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  periodChange: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 8,
  },
  trendMessage: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginTop: 10,
  },
  trendDates: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 5,
  },
  trendLine: {
    height: 4,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: theme.border,
    marginTop: 10,
  },
  trendLineFill: {
    width: '100%',
    height: '100%',
  },
  historySection: {
    marginTop: 16,
  },
  sectionTitle: {
    color: theme.text,
    fontSize: 15,
    fontWeight: '800',
  },
  historyRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 6,
  },
  historyRowSelected: {
    borderRadius: 11,
    backgroundColor: theme.surfaceRaised,
  },
  futureDate: {
    opacity: 0.4,
  },
  historyDetails: {
    flex: 1,
  },
  historyDate: {
    color: theme.text,
    fontSize: 12,
    fontWeight: '700',
  },
  historyValue: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  entryCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  entryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  input: {
    flex: 1,
    minHeight: 50,
    color: theme.text,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.border,
    fontSize: 15,
  },
  saveButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 13,
    backgroundColor: theme.accent,
  },
  saveText: {
    color: theme.background,
    fontSize: 13,
    fontWeight: '800',
  },
  errorText: {
    color: theme.error,
    fontSize: 12,
    marginTop: 8,
  },
  deleteButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.error,
    marginTop: 10,
  },
  deletePeriodButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.error,
    marginTop: 14,
    marginBottom: 10,
  },
  deleteText: {
    color: theme.error,
    fontSize: 12,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.55,
  },
});
