import { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { theme } from '../constants/theme';

export default function MetricDetailScreen({ title, icon, value, unit, note, onBack }) {
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: entrance,
            transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          },
        ]}
      >
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
          <Text style={styles.backText}>Activity</Text>
        </Pressable>
        <View style={styles.detailCard}>
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={25} color={theme.accent} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.unit}>{unit}</Text>
          </View>
          <Text style={styles.note}>{note}</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  backText: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '700',
  },
  detailCard: {
    marginTop: 24,
    padding: 22,
    borderRadius: 22,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  iconWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: theme.surfaceRaised,
  },
  title: {
    color: theme.text,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 22,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 14,
  },
  value: {
    color: theme.text,
    fontSize: 42,
    fontWeight: '800',
  },
  unit: {
    color: theme.textMuted,
    fontSize: 14,
  },
  note: {
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
});
