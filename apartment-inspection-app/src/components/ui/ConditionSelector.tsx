import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ConditionLevel } from '../../types';

interface ConditionSelectorProps {
  value: ConditionLevel | null;
  onChange: (level: ConditionLevel) => void;
  compact?: boolean;
}

const CONDITIONS: { level: ConditionLevel; key: string; color: string; bgColor: string }[] = [
  { level: ConditionLevel.NEW, key: 'condition.new', color: '#166534', bgColor: '#dcfce7' },
  { level: ConditionLevel.GOOD, key: 'condition.good', color: '#1e40af', bgColor: '#dbeafe' },
  { level: ConditionLevel.FAIR, key: 'condition.fair', color: '#92400e', bgColor: '#fef3c7' },
  { level: ConditionLevel.WORN, key: 'condition.worn', color: '#9a3412', bgColor: '#fed7aa' },
  { level: ConditionLevel.DAMAGED, key: 'condition.damaged', color: '#991b1b', bgColor: '#fecaca' },
];

export function ConditionSelector({ value, onChange, compact = false }: ConditionSelectorProps) {
  const { t } = useTranslation();

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {CONDITIONS.map((condition) => {
        const isSelected = value === condition.level;
        return (
          <TouchableOpacity
            key={condition.level}
            style={[
              styles.option,
              compact && styles.optionCompact,
              { backgroundColor: isSelected ? condition.bgColor : '#f8fafc' },
              isSelected && { borderColor: condition.color },
            ]}
            onPress={() => onChange(condition.level)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.optionText,
                compact && styles.optionTextCompact,
                { color: isSelected ? condition.color : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {t(condition.key)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  containerCompact: {
    gap: 6,
  },
  option: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 80,
    alignItems: 'center',
  },
  optionCompact: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 60,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionTextCompact: {
    fontSize: 12,
  },
});
