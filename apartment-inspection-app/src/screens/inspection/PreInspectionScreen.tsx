import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Input, Card } from '../../components/ui';
import { unitRepository } from '../../db/repositories';
import { useCreateInspection } from '../../hooks/useInspection';
import { RootStackParamList, Unit } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'PreInspection'>;

export function PreInspectionScreen({ route, navigation }: Props) {
  const { unitId, inspectionType } = route.params;
  const { t } = useTranslation();
  const { create, isCreating } = useCreateInspection();

  const [unit, setUnit] = useState<Unit | null>(null);
  const [tenantName, setTenantName] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [tenantError, setTenantError] = useState('');
  const [inspectorError, setInspectorError] = useState('');

  useEffect(() => {
    unitRepository.getById(unitId).then((u) => {
      if (u) {
        setUnit(u);
        setTenantName(u.tenant_full_name || '');
      }
    });
  }, [unitId]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: inspectionType === 'ENTRY' ? t('inspection.entry') : t('inspection.exit'),
    });
  }, [navigation, inspectionType, t]);

  const handleStart = async () => {
    let hasError = false;

    if (!tenantName.trim()) {
      setTenantError(t('errors.tenantRequired'));
      hasError = true;
    }
    if (!inspectorName.trim()) {
      setInspectorError(t('errors.inspectorRequired'));
      hasError = true;
    }
    if (!unit?.template_id) {
      Alert.alert(t('common.error'), t('errors.templateRequired'));
      return;
    }

    if (hasError) return;

    try {
      const inspection = await create({
        unit_id: unitId,
        template_id: unit.template_id,
        inspection_type: inspectionType,
        inspector_full_name: inspectorName.trim(),
        tenant_confirmed_name: tenantName.trim(),
      });

      // Navigate to instructions screen
      navigation.replace('InspectionInstructions', { inspectionId: inspection.id });
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.saveFailed'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        <Card style={styles.card}>
          <Input
            label={t('preInspection.tenantName')}
            placeholder={t('preInspection.tenantNamePlaceholder')}
            value={tenantName}
            onChangeText={(text) => {
              setTenantName(text);
              setTenantError('');
            }}
            error={tenantError}
            required
          />

          <Input
            label={t('preInspection.inspectorName')}
            placeholder={t('preInspection.inspectorNamePlaceholder')}
            value={inspectorName}
            onChangeText={(text) => {
              setInspectorName(text);
              setInspectorError('');
            }}
            error={inspectorError}
            required
          />
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={t('common.cancel')}
          onPress={() => navigation.goBack()}
          variant="secondary"
          style={styles.button}
        />
        <Button
          title={t('preInspection.startInspection')}
          onPress={handleStart}
          loading={isCreating}
          style={styles.button}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  button: {
    flex: 1,
  },
});
