import React, { useCallback, useState } from 'react';
import { View, ScrollView, StyleSheet, Text, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useUnit } from '../../hooks/useUnits';
import { useComplex } from '../../hooks/useComplexes';
import { templateRepository, inspectionRepository } from '../../db/repositories';
import { Button, Card, Loading, StatusBadge, getInspectionStatus, ConfirmDialog } from '../../components/ui';
import { RootStackParamList, InspectionType, InspectionWithRecords, Template } from '../../types';
import { useSettings } from '../../context';
import {
  generateEntryOrExitReport,
  generateComparativeReport,
  exportPdf,
  sharePdf,
} from '../../services/pdfService';

type Props = NativeStackScreenProps<RootStackParamList, 'UnitDetail'>;

export function UnitDetailScreen({ route, navigation }: Props) {
  const { unitId } = route.params;
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { unit, isLoading, refresh } = useUnit(unitId);
  const { complex } = useComplex(unit?.complex_id || '');
  const [template, setTemplate] = useState<Template | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [deleteInspectionId, setDeleteInspectionId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  React.useEffect(() => {
    if (unit?.template_id) {
      templateRepository.getById(unit.template_id).then(setTemplate);
    } else {
      setTemplate(null);
    }
  }, [unit?.template_id]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: unit?.unit_label || t('unit.title'),
    });
  }, [navigation, unit, t]);

  const handleStartInspection = (type: InspectionType) => {
    if (!unit?.template_id) {
      Alert.alert(t('common.error'), t('inspection.noTemplateError'));
      return;
    }
    navigation.navigate('PreInspection', { unitId, inspectionType: type });
  };

  const handleContinueInspection = async (type: InspectionType) => {
    const inspection = type === 'ENTRY' ? unit?.entryInspection : unit?.exitInspection;
    if (inspection) {
      const firstIncomplete = await inspectionRepository.getFirstIncompleteRecordIndex(inspection.id);
      navigation.navigate('InspectionCapture', { inspectionId: inspection.id, recordIndex: firstIncomplete });
    }
  };

  const handleExportReport = async (type: 'entry' | 'exit' | 'comparative') => {
    if (!unit || !complex) return;

    setIsExporting(true);
    try {
      let html: string;
      let filename: string;

      if (type === 'comparative') {
        if (!unit.entryInspection?.id || !unit.exitInspection?.id) return;

        const entryData = await inspectionRepository.getByIdWithRecords(unit.entryInspection.id);
        const exitData = await inspectionRepository.getByIdWithRecords(unit.exitInspection.id);

        if (!entryData || !exitData) return;

        html = await generateComparativeReport(entryData, exitData, complex, unit, settings);
        filename = `comparative_${unit.unit_label.replace(/\s+/g, '_')}_${Date.now()}`;
      } else {
        const inspectionId = type === 'entry' ? unit.entryInspection?.id : unit.exitInspection?.id;
        if (!inspectionId) return;

        const inspectionData = await inspectionRepository.getByIdWithRecords(inspectionId);
        if (!inspectionData) return;

        html = await generateEntryOrExitReport(inspectionData, complex, unit, settings);
        filename = `${type}_${unit.unit_label.replace(/\s+/g, '_')}_${Date.now()}`;
      }

      const pdfUri = await exportPdf(html, filename, settings.pageSize);
      await sharePdf(pdfUri);
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert(t('common.error'), t('errors.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteInspection = async () => {
    if (!deleteInspectionId) return;
    setIsDeleting(true);
    try {
      await inspectionRepository.delete(deleteInspectionId);
      setDeleteInspectionId(null);
      refresh();
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.generic'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  if (!unit) {
    return null;
  }

  const entryStatus = getInspectionStatus(
    unit.entryInspection?.completed_at || null,
    unit.entryInspection?.started_at
  );
  const exitStatus = getInspectionStatus(
    unit.exitInspection?.completed_at || null,
    unit.exitInspection?.started_at
  );

  const canExportEntry = entryStatus === 'completed';
  const canExportExit = exitStatus === 'completed';
  const canExportComparative = canExportEntry && canExportExit;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Unit Info */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>{t('unit.title')}</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>{t('unit.label')}:</Text>
          <Text style={styles.value}>{unit.unit_label}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>{t('unit.tenantName')}:</Text>
          <Text style={styles.value}>{unit.tenant_full_name || '-'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>{t('unit.template')}:</Text>
          <Text style={styles.value}>{template?.name || t('unit.noTemplate')}</Text>
        </View>
        {unit.notes && (
          <View style={styles.infoRow}>
            <Text style={styles.label}>{t('unit.notes')}:</Text>
            <Text style={styles.value}>{unit.notes}</Text>
          </View>
        )}
      </Card>

      {/* Entry Inspection */}
      <Card
        style={styles.card}
        onPress={unit.entryInspection ? () => setDeleteInspectionId(unit.entryInspection!.id) : undefined}
      >
        <View style={styles.inspectionHeader}>
          <Text style={styles.sectionTitle}>{t('inspection.entry')}</Text>
          <StatusBadge status={entryStatus} />
        </View>

        {entryStatus === 'not_started' && (
          <Button
            title={t('inspection.startEntry')}
            onPress={() => handleStartInspection('ENTRY')}
            fullWidth
            disabled={!unit.template_id}
          />
        )}
        {entryStatus === 'in_progress' && (
          <Button
            title={t('inspection.continueEntry')}
            onPress={() => handleContinueInspection('ENTRY')}
            fullWidth
          />
        )}
        {canExportEntry && (
          <Button
            title={t('inspection.exportEntry')}
            onPress={() => handleExportReport('entry')}
            variant="secondary"
            fullWidth
            loading={isExporting}
          />
        )}
      </Card>

      {/* Exit Inspection */}
      <Card
        style={styles.card}
        onPress={unit.exitInspection ? () => setDeleteInspectionId(unit.exitInspection!.id) : undefined}
      >
        <View style={styles.inspectionHeader}>
          <Text style={styles.sectionTitle}>{t('inspection.exit')}</Text>
          <StatusBadge status={exitStatus} />
        </View>

        {exitStatus === 'not_started' && (
          <Button
            title={t('inspection.startExit')}
            onPress={() => handleStartInspection('EXIT')}
            fullWidth
            disabled={!unit.template_id}
          />
        )}
        {exitStatus === 'in_progress' && (
          <Button
            title={t('inspection.continueExit')}
            onPress={() => handleContinueInspection('EXIT')}
            fullWidth
          />
        )}
        {canExportExit && (
          <Button
            title={t('inspection.exportExit')}
            onPress={() => handleExportReport('exit')}
            variant="secondary"
            fullWidth
            loading={isExporting}
          />
        )}
      </Card>

      {/* Comparative Report */}
      {canExportComparative && (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>{t('inspection.comparativeReport')}</Text>
          <Button
            title={t('inspection.exportComparative')}
            onPress={() => handleExportReport('comparative')}
            fullWidth
            loading={isExporting}
          />
        </Card>
      )}

      <ConfirmDialog
        visible={!!deleteInspectionId}
        title={t('common.delete')}
        message={t('inspection.deleteConfirm')}
        onConfirm={handleDeleteInspection}
        onCancel={() => setDeleteInspectionId(null)}
        destructive
        loading={isDeleting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  inspectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: '#64748b',
    width: 100,
  },
  value: {
    fontSize: 14,
    color: '#1e293b',
    flex: 1,
  },
});
