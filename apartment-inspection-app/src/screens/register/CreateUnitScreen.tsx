import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Input, Card, Switch } from '../../components/ui';
import { unitRepository, templateRepository } from '../../db/repositories';
import { RootStackParamList, Template } from '../../types';
import { Picker } from '@react-native-picker/picker';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateUnit'>;

export function CreateUnitScreen({ route, navigation }: Props) {
  const { complexId, unitId } = route.params;
  const { t } = useTranslation();

  const [unitLabel, setUnitLabel] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [notes, setNotes] = useState('');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Bulk create state
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [bulkPrefix, setBulkPrefix] = useState('Apt ');
  const [bulkStart, setBulkStart] = useState('1');
  const [bulkCount, setBulkCount] = useState('10');

  const isEditing = !!unitId;

  useEffect(() => {
    templateRepository.getByComplexId(complexId).then(setTemplates);

    if (unitId) {
      unitRepository.getById(unitId).then((unit) => {
        if (unit) {
          setUnitLabel(unit.unit_label);
          setTenantName(unit.tenant_full_name || '');
          setNotes(unit.notes || '');
          setTemplateId(unit.template_id);
        }
      });
    }
  }, [complexId, unitId]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: isEditing ? t('unit.edit') : t('unit.create'),
    });
  }, [navigation, isEditing, t]);

  const handleSave = async () => {
    if (isBulkMode) {
      const start = parseInt(bulkStart, 10);
      const count = parseInt(bulkCount, 10);
      if (isNaN(start) || isNaN(count) || count < 1) {
        setError(t('errors.generic'));
        return;
      }

      setIsLoading(true);
      try {
        await unitRepository.createBulk(complexId, bulkPrefix, start, count, templateId || undefined);
        navigation.goBack();
      } catch (error) {
        Alert.alert(t('common.error'), t('errors.saveFailed'));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!unitLabel.trim()) {
      setError(t('errors.labelRequired'));
      return;
    }

    setIsLoading(true);
    try {
      if (isEditing && unitId) {
        await unitRepository.update(unitId, {
          unit_label: unitLabel.trim(),
          tenant_full_name: tenantName.trim() || null,
          notes: notes.trim() || null,
          template_id: templateId,
        });
      } else {
        await unitRepository.create({
          complex_id: complexId,
          unit_label: unitLabel.trim(),
          tenant_full_name: tenantName.trim() || undefined,
          notes: notes.trim() || undefined,
          template_id: templateId || undefined,
        });
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.saveFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        {!isEditing && (
          <Card style={styles.modeCard}>
            <Switch
              label={t('unit.bulkCreate')}
              value={isBulkMode}
              onValueChange={setIsBulkMode}
            />
          </Card>
        )}

        {isBulkMode ? (
          <>
            <Input
              label={t('unit.bulkCreatePrefix')}
              placeholder={t('unit.bulkCreatePrefixPlaceholder')}
              value={bulkPrefix}
              onChangeText={setBulkPrefix}
            />
            <Input
              label={t('unit.bulkCreateStart')}
              value={bulkStart}
              onChangeText={setBulkStart}
              keyboardType="numeric"
            />
            <Input
              label={t('unit.bulkCreateCount')}
              value={bulkCount}
              onChangeText={setBulkCount}
              keyboardType="numeric"
            />
          </>
        ) : (
          <>
            <Input
              label={t('unit.label')}
              placeholder={t('unit.labelPlaceholder')}
              value={unitLabel}
              onChangeText={(text) => {
                setUnitLabel(text);
                setError('');
              }}
              error={error}
              required
              autoFocus
            />

            <Input
              label={t('unit.tenantName')}
              placeholder={t('unit.tenantNamePlaceholder')}
              value={tenantName}
              onChangeText={setTenantName}
            />

            <Input
              label={t('unit.notes')}
              placeholder={t('unit.notesPlaceholder')}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </>
        )}

        {templates.length > 0 && (
          <View style={styles.pickerContainer}>
            <Text style={styles.label}>{t('unit.template')}</Text>
            <View style={styles.picker}>
              <Picker
                selectedValue={templateId || ''}
                onValueChange={(value) => setTemplateId(value || null)}
              >
                <Picker.Item label={t('unit.noTemplate')} value="" />
                {templates.map((template) => (
                  <Picker.Item
                    key={template.id}
                    label={template.name}
                    value={template.id}
                  />
                ))}
              </Picker>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={t('common.cancel')}
          onPress={() => navigation.goBack()}
          variant="secondary"
          style={styles.button}
        />
        <Button
          title={t('common.save')}
          onPress={handleSave}
          loading={isLoading}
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
  form: {
    flex: 1,
  },
  formContent: {
    padding: 16,
  },
  modeCard: {
    marginBottom: 16,
    padding: 0,
  },
  pickerContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  picker: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    overflow: 'hidden',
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
