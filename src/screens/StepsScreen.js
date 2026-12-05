import { useEffect, useMemo, useRef, useState } from 'react';
import {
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

const dateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const monthKey = (year, month) => `${year}-${String(month + 1).padStart(2, '0')}`;

function getWeekStart(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - weekday);
  return start;
}

function getPeriodKey(scope, year, month, day) {
  if (scope === 'month') {
    return `month:${monthKey(year, month)}`;
  }
  const selectedDate = new Date(year, month, day);
  if (scope === 'week') {
    return `week:${dateKey(getWeekStart(selectedDate))}`;
  }
  return `day:${dateKey(selectedDate)}`;
}

function formatPeriod(scope, year, month, day) {
  if (scope === 'month') {
    return `${MONTHS[month]} ${year}`;
  }
  const selectedDate = new Date(year, month, day);
  if (scope === 'week') {
    const start = getWeekStart(selectedDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return `${dateKey(start)} – ${dateKey(end)}`;
  }
  return selectedDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getMonthDays(year, month) {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
}

export default function StepsScreen({ entries, onBack, onSave }) {
  const today = useMemo(() => new Date(), []);
  const [scope, setScope] = useState('day');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [day, setDay] = useState(today.getDate());
  const [stepsText, setStepsText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const periodKey = getPeriodKey(scope, year, month, day);
  const savedSteps = entries[periodKey] || 0;
  const estimatedCalories = Math.round((savedSteps * 40) / 1000);
  const calendarDays = getMonthDays(year, month);

  const selectScope = (nextScope) => {
    setScope(nextScope);
    setStepsText('');
    setErrorMessage('');
  };

  const selectMonth = (nextMonth) => {
    setMonth(nextMonth);
    setDay(1);
    setStepsText('');
    setErrorMessage('');
  };

  const changeYear = (amount) => {
    const nextYear = year + amount;
    setYear(nextYear);
    setDay((currentDay) => Math.min(currentDay, new Date(nextYear, month + 1, 0).getDate()));
    setStepsText('');
    setErrorMessage('');
  };

  const selectDay = (nextDay) => {
    setDay(nextDay);
    setStepsText('');
    setErrorMessage('');
  };

  const saveSteps = () => {
    const normalized = stepsText.trim();
    if (!/^\d+$/.test(normalized)) {
      setErrorMessage('Enter a whole number of steps.');
      return;
    }

    const count = Number(normalized);
    if (!Number.isSafeInteger(count) || count > 1000000) {
      setErrorMessage('Enter a number from 0 to 1,000,000.');
      return;
    }

    onSave(periodKey, count);
    setStepsText('');
    setErrorMessage('');
  };

  const periodLabel = formatPeriod(scope, year, month, day);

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

          <Text style={styles.eyebrow}>STEP TRACKER</Text>
          <Text style={styles.title}>Steps walked</Text>
          <Text style={styles.subtitle}>Choose a day, week, or month and save your step count.</Text>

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
                    <Text key={`${weekday}-${index}`} style={styles.weekday}>
                      {weekday}
                    </Text>
                  ))}
                </View>
                <View style={styles.daysGrid}>
                  {calendarDays.map((calendarDay, index) => {
                    if (!calendarDay) {
                      return <View key={`empty-${index}`} style={styles.dayCell} />;
                    }
                    const selectedDate = new Date(year, month, day);
                    const weekStart = getWeekStart(selectedDate);
                    const currentDate = new Date(year, month, calendarDay);
                    const selected = scope === 'week'
                      ? currentDate >= weekStart && currentDate < new Date(
                          weekStart.getFullYear(),
                          weekStart.getMonth(),
                          weekStart.getDate() + 7,
                        )
                      : day === calendarDay;
                    return (
                      <Pressable
                        key={calendarDay}
                        accessibilityRole="button"
                        accessibilityLabel={`${MONTHS[month]} ${calendarDay}, ${year}`}
                        accessibilityState={{ selected }}
                        onPress={() => selectDay(calendarDay)}
                        style={[
                          styles.dayCell,
                          selected && (scope === 'week' ? styles.weekDaySelected : styles.daySelected),
                          scope === 'week' && day === calendarDay && styles.weekAnchorSelected,
                        ]}
                      >
                        <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{calendarDay}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.entryCard}>
            <Text style={styles.periodLabel}>{scope[0].toUpperCase() + scope.slice(1)} selected</Text>
            <Text style={styles.periodValue}>{periodLabel}</Text>
            <Text style={styles.savedText}>
              Saved: {savedSteps.toLocaleString()} steps · {estimatedCalories.toLocaleString()} kcal estimated
            </Text>
            <TextInput
              accessibilityLabel={`Steps for ${periodLabel}`}
              keyboardType="number-pad"
              onChangeText={(value) => {
                setStepsText(value.replace(/[^\d]/g, ''));
                setErrorMessage('');
              }}
              placeholder="Enter steps walked"
              placeholderTextColor={theme.textMuted}
              style={styles.input}
              value={stepsText}
            />
            {errorMessage ? (
              <Text accessibilityRole="alert" style={styles.errorText}>{errorMessage}</Text>
            ) : null}
            <Pressable accessibilityRole="button" onPress={saveSteps} style={styles.saveButton}>
              <Text style={styles.saveText}>Save step count</Text>
            </Pressable>
            <Text style={styles.calorieNote}>
              Calories are an estimate based on 40 kcal per 1,000 steps.
            </Text>
          </View>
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
  entryCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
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
    fontSize: 17,
    fontWeight: '700',
    marginTop: 6,
  },
  savedText: {
    color: theme.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  input: {
    color: theme.text,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.border,
    marginTop: 15,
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
  calorieNote: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
});
