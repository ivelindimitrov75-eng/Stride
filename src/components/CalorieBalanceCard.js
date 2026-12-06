import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { theme } from '../constants/theme';

function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatWeight(value) {
  return `${value.toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })} kg`;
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

export default function CalorieBalanceCard({
  periodLabel,
  consumedCalories,
  burnedCalories,
  hasBalanceData,
  weightGoal,
  weights,
  weightRangeStart,
  weightRangeEnd,
  disabled,
  onGoalChange,
  onOpenWeightTracker,
}) {
  const sortedWeights = useMemo(
    () => [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    [weights],
  );
  const periodWeights = sortedWeights.filter(
    (weight) => weight.date >= weightRangeStart && weight.date < weightRangeEnd,
  );
  const trend = getTrend(periodWeights, sortedWeights, weightGoal);
  const calorieDifference = consumedCalories - burnedCalories;
  const calorieSignalAligned = weightGoal === 'gain'
    ? calorieDifference > 0
    : weightGoal === 'lose' && calorieDifference < 0;
  const calorieSignalOpposesGoal = weightGoal
    ? calorieDifference !== 0 && !calorieSignalAligned
    : false;
  const calorieBalanceMessage = !hasBalanceData
    ? 'Log at least one meal and one activity entry to compare this period.'
    : calorieDifference > 0
      ? weightGoal === 'gain'
        ? `${calorieDifference.toLocaleString()} kcal more consumed than activity burned; this activity-only signal aligns with your gain goal.`
        : weightGoal === 'lose'
          ? `${calorieDifference.toLocaleString()} kcal more consumed than activity burned; this activity-only signal is opposite to your loss goal.`
          : `${calorieDifference.toLocaleString()} kcal more consumed than recorded activity burn.`
      : calorieDifference < 0
        ? weightGoal === 'lose'
          ? `${Math.abs(calorieDifference).toLocaleString()} kcal more recorded activity burn than consumed; this activity-only signal aligns with your loss goal.`
          : weightGoal === 'gain'
            ? `${Math.abs(calorieDifference).toLocaleString()} kcal more recorded activity burn than consumed; this activity-only signal is opposite to your gain goal.`
            : `${Math.abs(calorieDifference).toLocaleString()} kcal more recorded activity burn than consumed.`
        : 'Your logged intake matches your recorded activity calories for this period.';
  const calorieBalanceTitle = !hasBalanceData
    ? 'Log meals and activity'
    : calorieDifference === 0
      ? 'Logged intake matches recorded activity burn'
      : calorieSignalOpposesGoal
        ? 'Recorded calorie signal is opposite to your goal'
        : weightGoal
          ? 'Recorded calorie signal aligns with your goal'
          : calorieDifference > 0
            ? 'Calories consumed exceed recorded activity burn'
            : 'Recorded activity burn exceeds calories consumed';
  const calorieBalanceIcon = !hasBalanceData
    ? 'alert-circle-outline'
    : calorieDifference > 0
      ? 'trending-up-outline'
      : calorieDifference < 0
        ? 'trending-down-outline'
        : 'checkmark-circle-outline';
  const calorieBalanceColor = !hasBalanceData || calorieDifference === 0
    ? theme.textMuted
    : calorieSignalOpposesGoal
      ? theme.error
      : weightGoal
        ? theme.accent
        : theme.text;

  const chooseGoal = (goal) => {
    if (goal === weightGoal) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onGoalChange(goal);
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
  const changedWeightText = trend.change > 0
    ? `gained ${formatWeight(trend.change)}`
    : trend.change < 0
      ? `lost ${formatWeight(Math.abs(trend.change))}`
      : '';
  const trendMessage = trend.state === 'choose-goal'
    ? 'Choose a weight goal to see progress or regression.'
    : trend.state === 'need-weigh-ins'
      ? 'Add another weigh-in on a later date to see your trend.'
      : trend.state === 'steady'
        ? 'No change between the latest weigh-ins.'
        : trend.state === 'progress'
          ? `Progress: you've ${changedWeightText} toward your goal to ${weightGoal} weight.`
          : `Regression: you've ${changedWeightText}, but your goal is to ${weightGoal} weight.`;
  const periodWeightChange = periodWeights.length > 1
    ? periodWeights[periodWeights.length - 1].amount - periodWeights[0].amount
    : null;

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.header}>
        <Ionicons name={calorieBalanceIcon} size={22} color={calorieBalanceColor} />
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>CALORIE BALANCE</Text>
          <Text style={styles.period}>{periodLabel}</Text>
        </View>
      </View>

      <Text style={[styles.balanceTitle, { color: calorieBalanceColor }]}>{calorieBalanceTitle}</Text>
      <View style={styles.calorieTotals}>
        <Text style={styles.totalPill}>Consumed {consumedCalories.toLocaleString()} kcal</Text>
        <Text style={styles.totalPill}>Burned {burnedCalories.toLocaleString()} kcal</Text>
      </View>
      <Text style={[styles.balanceMessage, { color: calorieBalanceColor }]}>
        {calorieBalanceMessage}
      </Text>
      <Text style={styles.caveat}>
        Activity burn excludes calories your body uses at rest. This comparison alone cannot predict
        weight change; weight depends on intake versus total daily energy needs over time.
      </Text>

      <View style={styles.divider} />

      <Text style={styles.sectionTitle}>Weight goal</Text>
      <View style={styles.goalRow}>
        {[
          { key: 'gain', label: 'Gain weight', icon: 'trending-up-outline' },
          { key: 'lose', label: 'Lose weight', icon: 'trending-down-outline' },
        ].map((goal) => (
          <Pressable
            key={goal.key}
            accessibilityRole="button"
            accessibilityState={{ selected: weightGoal === goal.key }}
            disabled={disabled}
            onPress={() => chooseGoal(goal.key)}
            style={[
              styles.goalButton,
              weightGoal === goal.key && styles.goalButtonSelected,
              disabled && styles.disabled,
            ]}
          >
            <Ionicons
              name={goal.icon}
              size={17}
              color={weightGoal === goal.key ? theme.background : theme.textMuted}
            />
            <Text
              style={[
                styles.goalButtonText,
                weightGoal === goal.key && styles.goalButtonTextSelected,
              ]}
            >
              {goal.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.trendMessage, { color: trendColor }]}>
        <Ionicons name={trendIcon} size={17} color={trendColor} /> {trendMessage}
      </Text>
      {trend.previous && trend.latest ? (
        <>
          <Text style={styles.trendDates}>
            {formatDate(trend.previous.date)} → {formatDate(trend.latest.date)}
          </Text>
          <View style={styles.trendLine} accessibilityLabel="Weight trend between the latest two weigh-ins">
            <View
              style={[
                styles.trendLineFill,
                { backgroundColor: trendColor },
              ]}
            />
          </View>
        </>
      ) : null}

      <Text style={styles.periodWeightSummary}>
        {periodWeights.length === 0
          ? `No weigh-ins recorded for ${periodLabel.toLowerCase()} yet.`
          : periodWeightChange === null
            ? `${periodWeights.length} weigh-in${periodWeights.length === 1 ? '' : 's'} recorded for ${periodLabel.toLowerCase()}.`
            : `${periodWeights.length} weigh-ins · ${periodWeightChange > 0 ? '+' : ''}${formatWeight(periodWeightChange)} during the selected period.`}
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onOpenWeightTracker}
        style={[styles.weightTrackerButton, disabled && styles.disabled]}
      >
        <Ionicons name="calendar-outline" size={17} color={theme.background} />
        <Text style={styles.weightTrackerButtonText}>Open weight history</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surfaceRaised,
    borderWidth: 1,
    borderColor: theme.accent,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: theme.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  period: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  balanceTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
    marginTop: 16,
  },
  calorieTotals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  totalPill: {
    color: theme.text,
    fontSize: 12,
    fontWeight: '700',
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: theme.surface,
  },
  balanceMessage: {
    color: theme.accent,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
    marginTop: 12,
  },
  caveat: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  divider: {
    height: 1,
    backgroundColor: theme.border,
    marginVertical: 18,
  },
  sectionTitle: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 14,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  goalButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  goalButtonSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  goalButtonText: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  goalButtonTextSelected: {
    color: theme.background,
  },
  trendMessage: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginTop: 16,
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
  periodWeightSummary: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  weightTrackerButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: theme.accent,
    marginTop: 14,
  },
  weightTrackerButtonText: {
    color: theme.background,
    fontSize: 12,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.55,
  },
});
