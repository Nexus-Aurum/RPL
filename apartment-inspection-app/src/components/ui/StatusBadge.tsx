import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

type Status = 'not_started' | 'in_progress' | 'completed';

interface StatusBadgeProps {
  status: Status;
  size?: 'small' | 'medium';
}

const STATUS_CONFIG: Record<Status, { key: string; color: string; bgColor: string }> = {
  not_started: {
    key: 'inspection.notStarted',
    color: '#64748b',
    bgColor: '#f1f5f9',
  },
  in_progress: {
    key: 'inspection.inProgress',
    color: '#d97706',
    bgColor: '#fef3c7',
  },
  completed: {
    key: 'inspection.completed',
    color: '#059669',
    bgColor: '#d1fae5',
  },
};

export function StatusBadge({ status, size = 'medium' }: StatusBadgeProps) {
  const { t } = useTranslation();
  const config = STATUS_CONFIG[status];

  return (
    <View
      style={[
        styles.badge,
        size === 'small' && styles.badgeSmall,
        { backgroundColor: config.bgColor },
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'small' && styles.textSmall,
          { color: config.color },
        ]}
      >
        {t(config.key)}
      </Text>
    </View>
  );
}

export function getInspectionStatus(completedAt: number | null, startedAt?: number): Status {
  if (completedAt) return 'completed';
  if (startedAt) return 'in_progress';
  return 'not_started';
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
  },
  textSmall: {
    fontSize: 11,
  },
});
