import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_EXERCISES = [
  'Running',
  'Cycling',
  'Elliptical',
  'Rowing',
  'Weight training',
  'Squats',
  'Bench press',
  'Deadlift',
  'Lat pulldown',
  'Leg press',
  'Shoulder press',
  'Push-ups',
];

const STORAGE_PREFIX = '@stride/activity/v1/';
const ACTIVITY_TYPES = ['steps', 'eating', 'workout'];

export async function loadActivityData(userId) {
  const storedValue = await AsyncStorage.getItem(`${STORAGE_PREFIX}${userId}`);
  if (storedValue === null) {
    return {
      entries: [],
      exercises: DEFAULT_EXERCISES,
      weights: [],
      weightGoal: null,
    };
  }

  let data;
  try {
    data = JSON.parse(storedValue);
  } catch {
    throw new Error('Your saved activity data could not be read. It has not been overwritten.');
  }

  const validEntry = (entry) => (
    entry &&
    typeof entry.id === 'string' &&
    ACTIVITY_TYPES.includes(entry.type) &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
    Number.isSafeInteger(entry.amount) &&
    entry.amount >= 0 &&
    (entry.type === 'steps' || typeof entry.name === 'string')
  );
  const weights = data && data.weights !== undefined ? data.weights : [];
  const weightGoal = data && data.weightGoal !== undefined ? data.weightGoal : null;
  const validWeight = (weight) => (
    weight &&
    typeof weight.id === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(weight.date) &&
    typeof weight.amount === 'number' &&
    Number.isFinite(weight.amount) &&
    weight.amount >= 1 &&
    weight.amount <= 500
  );

  if (
    !data ||
    !Array.isArray(data.entries) ||
    !data.entries.every(validEntry) ||
    !Array.isArray(data.exercises) ||
    !data.exercises.every((exercise) => typeof exercise === 'string') ||
    !Array.isArray(weights) ||
    !weights.every(validWeight) ||
    ![null, 'gain', 'lose'].includes(weightGoal)
  ) {
    throw new Error('Your saved activity data has an unexpected format. It has not been overwritten.');
  }

  return {
    ...data,
    exercises: data.exercises.filter((exercise) => exercise.toLowerCase() !== 'walking'),
    weights,
    weightGoal,
  };
}

export async function saveActivityData(userId, data) {
  await AsyncStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(data));
}
