import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Alert, FlatList, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, Loading, EmptyState } from '../../components/ui';
import { RootStackParamList, Template, Unit } from '../../types';
import { useTemplates } from '../../hooks/useTemplates';
import { useUnits } from '../../hooks/useUnits';

type Props = NativeStackScreenProps<RootStackParamList, 'AssignTemplate'>;

export function AssignTemplateScreen({ route, navigation }: Props) {
  const { complexId } = route.params;
  const { t } = useTranslation();
  const { templates, isLoading: loadingTemplates, refresh: refreshTemplates } = useTemplates(complexId);
  const { units, isLoading: loadingUnits, refresh: refreshUnits, assignTemplate } = useUnits(complexId);

  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [selectedUnits, setSelectedUnits] = useState<Set<string>>(new Set());
  const [isAssigning, setIsAssigning] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshTemplates();
      refreshUnits();
    }, [refreshTemplates, refreshUnits])
  );

  const toggleUnit = (unitId: string) => {
    setSelectedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  const selectAll = () => {
    if (selectedUnits.size === units.length) {
      setSelectedUnits(new Set());
    } else {
      setSelectedUnits(new Set(units.map((u) => u.id)));
    }
  };

  const handleAssign = async () => {
    if (!selectedTemplate || selectedUnits.size === 0) return;

    setIsAssigning(true);
    try {
      await assignTemplate(Array.from(selectedUnits), selectedTemplate.id);
      Alert.alert(t('common.success'), t('template.assignSuccess'));
      navigation.goBack();
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.saveFailed'));
    } finally {
      setIsAssigning(false);
    }
  };

  if (loadingTemplates || loadingUnits) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  if (templates.length === 0) {
    return <EmptyState title={t('template.empty')} />;
  }

  return (
    <View style={styles.container}>
      {/* Template Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('template.title')}</Text>
        <FlatList
          horizontal
          data={templates}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.templateChip,
                selectedTemplate?.id === item.id && styles.templateChipSelected,
              ]}
              onPress={() => setSelectedTemplate(item)}
            >
              <Text
                style={[
                  styles.templateChipText,
                  selectedTemplate?.id === item.id && styles.templateChipTextSelected,
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.templateList}
        />
      </View>

      {/* Unit Selection */}
      {selectedTemplate && (
        <>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('template.assignDescription')}</Text>
              <TouchableOpacity onPress={selectAll}>
                <Text style={styles.selectAllText}>
                  {selectedUnits.size === units.length ? t('common.no') : t('common.yes')} all
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={units}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.unitItem,
                  selectedUnits.has(item.id) && styles.unitItemSelected,
                ]}
                onPress={() => toggleUnit(item.id)}
              >
                <View style={styles.checkbox}>
                  {selectedUnits.has(item.id) && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </View>
                <View style={styles.unitInfo}>
                  <Text style={styles.unitLabel}>{item.unit_label}</Text>
                  {item.tenant_full_name && (
                    <Text style={styles.tenantName}>{item.tenant_full_name}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.unitList}
          />
        </>
      )}

      {/* Footer */}
      {selectedTemplate && (
        <View style={styles.footer}>
          <Button
            title={`${t('template.assign')} (${selectedUnits.size})`}
            onPress={handleAssign}
            loading={isAssigning}
            disabled={selectedUnits.size === 0}
            fullWidth
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  section: {
    padding: 16,
    paddingBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  selectAllText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
  templateList: {
    paddingRight: 16,
  },
  templateChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 8,
  },
  templateChipSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  templateChipText: {
    fontSize: 14,
    color: '#374151',
  },
  templateChipTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
  unitList: {
    paddingBottom: 100,
  },
  unitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  unitItemSelected: {
    backgroundColor: '#eff6ff',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#d1d5db',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#2563eb',
    fontWeight: 'bold',
  },
  unitInfo: {
    flex: 1,
  },
  unitLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
  },
  tenantName: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
});
