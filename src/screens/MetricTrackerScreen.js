import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { theme } from '../constants/theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const dateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

function dateFromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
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
    label: selectedDate.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

function getMonthDays(year, month) {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
}

function estimateStepCalories(steps) {
  return Math.round((steps * 40) / 1000);
}

function metricValueForDate(entries, metricKey, date) {
  const dayEntries = entries.filter((entry) => entry.date === date);
  if (metricKey === 'total') {
    const steps = dayEntries
      .filter((entry) => entry.type === 'steps')
      .reduce((total, entry) => total + entry.amount, 0);
    const workoutCalories = dayEntries
      .filter((entry) => entry.type === 'workout')
      .reduce((total, entry) => total + entry.amount, 0);
    return estimateStepCalories(steps) + workoutCalories;
  }
  return dayEntries
    .filter((entry) => entry.type === metricKey)
    .reduce((total, entry) => total + entry.amount, 0);
}

function getDailyBreakdown(entries, metricKey, date) {
  const dayEntries = entries.filter((entry) => entry.date === date);
  if (metricKey === 'steps') {
    const steps = dayEntries
      .filter((entry) => entry.type === 'steps')
      .reduce((total, entry) => total + entry.amount, 0);
    return steps
      ? `${steps.toLocaleString()} steps · about ${estimateStepCalories(steps).toLocaleString()} kcal burned`
      : 'No steps recorded';
  }
  if (metricKey === 'total') {
    const steps = dayEntries
      .filter((entry) => entry.type === 'steps')
      .reduce((total, entry) => total + entry.amount, 0);
    const details = [];
    if (steps) {
      details.push(`Steps: about ${estimateStepCalories(steps).toLocaleString()} kcal`);
    }
    dayEntries
      .filter((entry) => entry.type === 'workout')
      .forEach((entry) => details.push(`${entry.name}: ${entry.amount.toLocaleString()} kcal`));
    return details.join(' · ') || 'No calories burned recorded';
  }

  const activityEntries = dayEntries.filter((entry) => entry.type === metricKey);
  return activityEntries.length
    ? activityEntries.map((entry) => `${entry.name}: ${entry.amount.toLocaleString()} kcal`).join(' · ')
    : metricKey === 'eating' ? 'No meals recorded' : 'No workouts recorded';
}

function entryId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function MetricTrackerScreen({
  metric,
  entries,
  exercises,
  onBack,
  onSaveEntry,
  onUpdateEntry,
  onDeleteEntry,
  onDeleteEntries,
  onAddExercise,
  onRemoveExercise,
  storageError,
}) {
  const today = useMemo(() => new Date(), []);
  const [scope, setScope] = useState('day');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [day, setDay] = useState(today.getDate());
  const [nameText, setNameText] = useState('');
  const [amountText, setAmountText] = useState('');
  const [exerciseText, setExerciseText] = useState('');
  const [editingId, setEditingId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const entrance = useRef(new Animated.Value(0)).current;

  const selectedDate = dateKey(new Date(year, month, day));
  const period = getPeriod(scope, year, month, day);
  const calendarDays = getMonthDays(year, month);
  const isTotal = metric.key === 'total';
  const dayEntries = entries.filter((entry) => entry.date === selectedDate);
  const metricEntries = entries.filter((entry) => entry.type === metric.key);
  const stepEntry = metric.key === 'steps'
    ? dayEntries.find((entry) => entry.type === 'steps')
    : null;
  const stepsForSelectedDay = dayEntries
    .filter((entry) => entry.type === 'steps')
    .reduce((total, entry) => total + entry.amount, 0);
  const estimatedStepCalories = estimateStepCalories(stepsForSelectedDay);

  const relevantEntries = isTotal
    ? entries.filter((entry) => entry.type === 'steps' || entry.type === 'workout')
    : metricEntries;
  const periodEntries = relevantEntries.filter((entry) => (
    dateFromKey(entry.date) >= period.start && dateFromKey(entry.date) < period.end
  ));
  const periodDates = [...new Set(periodEntries.map((entry) => entry.date))];
  const periodTotal = periodDates.reduce(
    (total, date) => total + metricValueForDate(entries, metric.key, date),
    0,
  );
  const activeDates = [...periodDates].sort((a, b) => b.localeCompare(a));
  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(period.start);
    date.setDate(date.getDate() + index);
    return dateKey(date);
  });

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  useEffect(() => {
    setNameText('');
    setErrorMessage('');
    setEditingId('');
    setAmountText(stepEntry ? String(stepEntry.amount) : '');
  }, [metric.key, selectedDate, entries]);

  const selectScope = (nextScope) => {
    setScope(nextScope);
    setErrorMessage('');
  };

  const selectMonth = (nextMonth) => {
    setMonth(nextMonth);
    setDay(1);
    setErrorMessage('');
  };

  const changeYear = (amount) => {
    const nextYear = year + amount;
    setYear(nextYear);
    setDay((currentDay) => Math.min(currentDay, new Date(nextYear, month + 1, 0).getDate()));
    setErrorMessage('');
  };

  const selectDay = (nextDay) => {
    setDay(nextDay);
    setErrorMessage('');
  };

  const editEntry = (entry) => {
    setEditingId(entry.id);
    setNameText(entry.name || '');
    setAmountText(String(entry.amount));
    setErrorMessage('');
  };

  const clearForm = () => {
    setEditingId('');
    setNameText('');
    setAmountText(metric.key === 'steps' && stepEntry ? String(stepEntry.amount) : '');
    setErrorMessage('');
  };

  const confirmDeletePeriod = () => {
    if (periodEntries.length === 0) {
      return;
    }

    Alert.alert(
      `Delete ${metric.label.toLowerCase()} entries?`,
      `This removes all ${periodEntries.length} entries in ${period.label}. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => onDeleteEntries(periodEntries.map((entry) => entry.id)),
        },
      ],
    );
  };

  const saveEntry = () => {
    const normalizedAmount = amountText.trim();
    if (!/^\d+$/.test(normalizedAmount)) {
      setErrorMessage(metric.key === 'steps'
        ? 'Enter a whole number of steps.'
        : 'Enter a whole number of calories.');
      return;
    }

    const amount = Number(normalizedAmount);
    const maximum = metric.key === 'steps' ? 1000000 : 20000;
    if (!Number.isSafeInteger(amount) || amount > maximum) {
      setErrorMessage(`Enter a number from 0 to ${maximum.toLocaleString()}.`);
      return;
    }

    const name = nameText.trim();
    if (metric.key !== 'steps' && !name) {
      setErrorMessage(metric.key === 'workout'
        ? 'Choose or enter an exercise.'
        : 'Enter a meal or food name.');
      return;
    }

    const existing = editingId
      ? entries.find((entry) => entry.id === editingId)
      : metric.key === 'steps' ? stepEntry : null;
    const record = {
      id: existing?.id || entryId(),
      type: metric.key,
      date: selectedDate,
      amount,
      ...(metric.key === 'steps' ? {} : { name }),
    };

    if (existing) {
      onUpdateEntry(record);
    } else {
      onSaveEntry(record);
    }
    setEditingId('');
    setNameText('');
    setAmountText(metric.key === 'steps' ? String(amount) : '');
    setErrorMessage('');
  };

  const addExercise = () => {
    const exercise = exerciseText.trim();
    if (!exercise) {
      setErrorMessage('Enter an exercise name to add it.');
      return;
    }
    if (exercises.some((item) => item.toLowerCase() === exercise.toLowerCase())) {
      setErrorMessage('That exercise is already in your list.');
      return;
    }
    onAddExercise(exercise);
    setNameText(exercise);
    setExerciseText('');
    setErrorMessage('');
  };

  const periodValueLabel = isTotal
    ? `${periodTotal.toLocaleString()} kcal`
    : `${periodTotal.toLocaleString()} ${metric.unit}`;

  const recordList = isTotal
    ? [
        ...(stepsForSelectedDay
          ? [{
              id: `steps-${selectedDate}`,
              type: 'steps',
              name: `Steps (${stepsForSelectedDay.toLocaleString()})`,
              amount: estimatedStepCalories,
            }]
          : []),
        ...dayEntries
          .filter((entry) => entry.type === 'workout')
          .map((entry) => ({ ...entry, displayAmount: entry.amount })),
      ]
    : dayEntries.filter((entry) => entry.type === metric.key);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <Animated.View
        style={[
          styles.screen,
          {
            opacity: entrance,
            transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          },
        ]}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={styles.backText}>Activity</Text>
          </Pressable>

          <Text style={styles.eyebrow}>{metric.eyebrow}</Text>
          <Text style={styles.title}>{metric.label}</Text>
          <Text style={styles.subtitle}>
            {isTotal
              ? 'Burned calories combine step estimates and logged workouts. Edit or remove those source entries in their trackers.'
              : 'Save your progress and review its history by day, week, or month.'}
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

          <View style={styles.calendarCard}>
            <View style={styles.yearHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                onPress={() => changeYear(-1)}
                style={styles.yearArrow}
              >
                <Ionicons name="chevron-back" size={20} color={theme.text} />
              </Pressable>
              <Text style={styles.yearText}>{year}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next year"
                onPress={() => changeYear(1)}
                style={styles.yearArrow}
              >
                <Ionicons name="chevron-forward" size={20} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.monthGrid}>
              {MONTHS.map((monthName, index) => (
                <Pressable
                  key={monthName}
                  accessibilityRole="button"
                  accessibilityState={{ selected: month === index }}
                  onPress={() => selectMonth(index)}
                  style={[styles.monthButton, month === index && styles.monthButtonSelected]}
                >
                  <Text style={[styles.monthText, month === index && styles.monthTextSelected]}>
                    {monthName.slice(0, 3)}
                  </Text>
                </Pressable>
              ))}
            </View>

            {scope !== 'month' ? (
              <View style={styles.dayCalendar}>
                <View style={styles.weekdayRow}>
                  {WEEKDAYS.map((weekday, index) => (
                    <Text key={`${weekday}-${index}`} style={styles.weekday}>{weekday}</Text>
                  ))}
                </View>
                <View style={styles.daysGrid}>
                  {calendarDays.map((calendarDay, index) => {
                    if (!calendarDay) {
                      return <View key={`empty-${index}`} style={styles.dayCell} />;
                    }
                    const selectedWeekStart = getWeekStart(new Date(year, month, day));
                    const currentDate = new Date(year, month, calendarDay);
                    const isSelected = scope === 'week'
                      ? currentDate >= selectedWeekStart &&
                        currentDate < new Date(
                          selectedWeekStart.getFullYear(),
                          selectedWeekStart.getMonth(),
                          selectedWeekStart.getDate() + 7,
                        )
                      : day === calendarDay;
                    return (
                      <Pressable
                        key={calendarDay}
                        accessibilityRole="button"
                        accessibilityLabel={`${MONTHS[month]} ${calendarDay}, ${year}`}
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => selectDay(calendarDay)}
                        style={[
                          styles.dayCell,
                          isSelected && (scope === 'week' ? styles.weekDaySelected : styles.daySelected),
                          scope === 'week' && day === calendarDay && styles.weekAnchorSelected,
                        ]}
                      >
                        <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                          {calendarDay}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.periodLabel}>{scope} total</Text>
            <Text style={styles.periodValue}>{period.label}</Text>
            <Text style={styles.summaryValue}>{periodValueLabel}</Text>
            {metric.key === 'steps' ? (
              <Text style={styles.calorieNote}>
                Estimated calories from steps: {estimateStepCalories(periodTotal).toLocaleString()} kcal.
              </Text>
            ) : null}
          </View>

          {scope === 'day' ? (
            <>
              {!isTotal ? (
                <View style={styles.entryCard}>
                <Text style={styles.sectionTitle}>
                  {editingId ? 'Edit entry' : metric.key === 'steps' && stepEntry ? 'Update steps' : 'Add entry'}
                </Text>
                <Text style={styles.selectedDateText}>{period.label}</Text>

                {metric.key === 'workout' ? (
                  <>
                    <Text style={styles.fieldLabel}>Common gym exercises</Text>
                    <View style={styles.exerciseList}>
                      {exercises.map((exercise) => (
                        <View key={exercise} style={styles.exerciseChip}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                              setNameText(exercise);
                              setErrorMessage('');
                            }}
                            style={styles.exerciseSelect}
                          >
                            <Text style={styles.exerciseText}>{exercise}</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${exercise} from exercise list`}
                            onPress={() => onRemoveExercise(exercise)}
                            style={styles.removeExerciseButton}
                          >
                            <Ionicons name="close" size={16} color={theme.textMuted} />
                          </Pressable>
                        </View>
                      ))}
                      {exercises.length === 0 ? (
                        <Text style={styles.emptyText}>Add an exercise below to build your list.</Text>
                      ) : null}
                    </View>
                    <View style={styles.addExerciseRow}>
                      <TextInput
                        accessibilityLabel="New exercise name"
                        onChangeText={setExerciseText}
                        placeholder="Add another exercise"
                        placeholderTextColor={theme.textMuted}
                        style={[styles.input, styles.exerciseInput]}
                        value={exerciseText}
                      />
                      <Pressable
                        accessibilityRole="button"
                        onPress={addExercise}
                        style={styles.addExerciseButton}
                      >
                        <Ionicons name="add" size={22} color={theme.background} />
                      </Pressable>
                    </View>
                  </>
                ) : null}

                {metric.key !== 'steps' ? (
                  <TextInput
                    accessibilityLabel={metric.key === 'workout' ? 'Exercise name' : 'Meal or food name'}
                    onChangeText={(value) => {
                      setNameText(value);
                      setErrorMessage('');
                    }}
                    placeholder={metric.key === 'workout' ? 'Exercise name' : 'Meal or food name'}
                    placeholderTextColor={theme.textMuted}
                    style={styles.input}
                    value={nameText}
                  />
                ) : null}

                <TextInput
                  accessibilityLabel={metric.key === 'steps' ? 'Steps walked' : 'Calories'}
                  keyboardType="number-pad"
                  onChangeText={(value) => {
                    setAmountText(value.replace(/[^\d]/g, ''));
                    setErrorMessage('');
                  }}
                  placeholder={metric.key === 'steps' ? 'Enter steps walked' : 'Enter calories'}
                  placeholderTextColor={theme.textMuted}
                  style={styles.input}
                  value={amountText}
                />
                {errorMessage ? (
                  <Text accessibilityRole="alert" style={styles.errorText}>{errorMessage}</Text>
                ) : null}
                <Pressable accessibilityRole="button" onPress={saveEntry} style={styles.saveButton}>
                  <Text style={styles.saveText}>
                    {editingId ? 'Save changes' : metric.key === 'steps' && stepEntry ? 'Update step count' : 'Save entry'}
                  </Text>
                </Pressable>
                {editingId ? (
                  <Pressable accessibilityRole="button" onPress={clearForm} style={styles.cancelButton}>
                    <Text style={styles.cancelText}>Cancel edit</Text>
                  </Pressable>
                ) : null}
                {metric.key === 'steps' ? (
                  <Text style={styles.calorieNote}>Calories are estimated at 40 kcal per 1,000 steps.</Text>
                ) : null}
                </View>
              ) : null}

              <View style={styles.historyCard}>
                <Text style={styles.sectionTitle}>Saved for this day</Text>
                {recordList.length === 0 ? (
                  <Text style={styles.emptyText}>No entries for this day yet.</Text>
                ) : recordList.map((entry) => {
                  const amount = entry.displayAmount ?? entry.amount;
                  const label = isTotal
                    ? entry.name
                    : metric.key === 'steps'
                      ? `${entry.amount.toLocaleString()} steps`
                      : entry.name;
                  return (
                    <View key={entry.id} style={styles.recordRow}>
                      <View style={styles.recordDetails}>
                        <Text style={styles.recordName}>{label}</Text>
                        <Text style={styles.recordAmount}>
                          {amount.toLocaleString()} {isTotal || metric.key !== 'steps' ? 'kcal' : 'steps'}
                        </Text>
                      </View>
                      {!isTotal ? (
                        <View style={styles.recordActions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${label}`}
                            onPress={() => editEntry(entry)}
                            style={styles.actionButton}
                          >
                            <Ionicons name="create-outline" size={18} color={theme.accent} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Delete ${label}`}
                            onPress={() => onDeleteEntry(entry.id)}
                            style={styles.actionButton}
                          >
                            <Ionicons name="trash-outline" size={18} color={theme.error} />
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <View style={styles.historyCard}>
              <Text style={styles.sectionTitle}>Daily history</Text>
              {(scope === 'week' ? weekDates : activeDates).length === 0 ? (
                <Text style={styles.emptyText}>No entries in this period yet.</Text>
              ) : (scope === 'week' ? weekDates : activeDates).map((date) => (
                <Pressable
                  key={date}
                  accessibilityRole="button"
                  accessibilityLabel={`View and edit entries for ${date}`}
                  onPress={() => {
                    const dateValue = dateFromKey(date);
                    setYear(dateValue.getFullYear());
                    setMonth(dateValue.getMonth());
                    setDay(dateValue.getDate());
                    setScope('day');
                  }}
                  style={styles.dailyRow}
                >
                  <View style={styles.dailyDetails}>
                    <Text style={styles.recordName}>
                      {dateFromKey(date).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </Text>
                    <Text style={styles.dailyBreakdown}>
                      {getDailyBreakdown(entries, metric.key, date)}
                    </Text>
                  </View>
                  <Text style={styles.dailyValue}>
                    {metricValueForDate(entries, metric.key, date).toLocaleString()} {metric.unit}
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
                </Pressable>
              ))}
              <Text style={styles.historyHint}>
                {isTotal
                  ? 'Total burned is calculated. Edit or remove its source entries in the Steps or Workout tracker.'
                  : 'Select a date to edit its entries or add more for that day.'}
              </Text>
              {!isTotal && periodEntries.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={confirmDeletePeriod}
                  style={styles.deletePeriodButton}
                >
                  <Ionicons name="trash-outline" size={17} color={theme.error} />
                  <Text style={styles.deletePeriodText}>
                    Delete all entries in this {scope}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  screen: {
    flex: 1,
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
  calendarCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  yearHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  yearArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.surfaceRaised,
  },
  yearText: {
    color: theme.text,
    fontSize: 19,
    fontWeight: '800',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginTop: 14,
  },
  monthButton: {
    width: '24%',
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  monthButtonSelected: {
    backgroundColor: theme.surfaceRaised,
  },
  monthText: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  monthTextSelected: {
    color: theme.accent,
  },
  dayCalendar: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 14,
    paddingTop: 12,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekday: {
    width: `${100 / 7}%`,
    color: theme.textMuted,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 7,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  daySelected: {
    backgroundColor: theme.accent,
  },
  weekDaySelected: {
    backgroundColor: theme.surfaceRaised,
  },
  weekAnchorSelected: {
    borderWidth: 1,
    borderColor: theme.accent,
  },
  dayText: {
    color: theme.text,
    fontSize: 13,
  },
  dayTextSelected: {
    color: theme.background,
    fontWeight: '800',
  },
  summaryCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surfaceRaised,
    borderWidth: 1,
    borderColor: theme.accent,
  },
  periodLabel: {
    color: theme.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  periodValue: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  summaryValue: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
  },
  entryCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  historyCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  sectionTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '800',
  },
  selectedDateText: {
    color: theme.textMuted,
    fontSize: 12,
    marginTop: 5,
    marginBottom: 8,
  },
  fieldLabel: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 8,
  },
  exerciseList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exerciseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: theme.surfaceRaised,
  },
  exerciseSelect: {
    paddingVertical: 9,
    paddingLeft: 11,
    paddingRight: 4,
  },
  exerciseText: {
    color: theme.text,
    fontSize: 11,
    fontWeight: '600',
  },
  removeExerciseButton: {
    padding: 7,
  },
  addExerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  exerciseInput: {
    flex: 1,
    marginTop: 0,
  },
  addExerciseButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: theme.accent,
  },
  input: {
    color: theme.text,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.border,
    marginTop: 12,
    fontSize: 15,
  },
  errorText: {
    color: theme.error,
    fontSize: 12,
    marginTop: 8,
  },
  saveButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
    marginTop: 12,
  },
  saveText: {
    color: theme.background,
    fontSize: 14,
    fontWeight: '800',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelText: {
    color: theme.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  calorieNote: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  emptyText: {
    color: theme.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 10,
  },
  recordDetails: {
    flex: 1,
  },
  recordName: {
    color: theme.text,
    fontSize: 13,
    fontWeight: '700',
  },
  recordAmount: {
    color: theme.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  recordActions: {
    flexDirection: 'row',
    gap: 6,
  },
  actionButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: theme.surfaceRaised,
  },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 8,
  },
  dailyDetails: {
    flex: 1,
  },
  dailyBreakdown: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  dailyValue: {
    color: theme.accent,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 'auto',
  },
  historyHint: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 12,
  },
  deletePeriodButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.error,
    marginTop: 14,
  },
  deletePeriodText: {
    color: theme.error,
    fontSize: 12,
    fontWeight: '800',
  },
});
