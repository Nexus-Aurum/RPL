import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Loading } from '../../components/ui';
import { useInspection } from '../../hooks/useInspection';
import { inspectionRepository, unitRepository, complexRepository } from '../../db/repositories';
import { useSettings } from '../../context';
import {
  generateEntryOrExitReport,
  exportPdf,
  sharePdf,
} from '../../services/pdfService';
import { RootStackParamList, Unit, Complex } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'InspectionComplete'>;

export function InspectionCompleteScreen({ route, navigation }: Props) {
  const { inspectionId } = route.params;
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { inspection, complete } = useInspection(inspectionId);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [complex, setComplex] = useState<Complex | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(true);

  useEffect(() => {
    const finalize = async () => {
      try {
        // Mark inspection as complete
        await complete();

        // Load unit and complex for export
        if (inspection?.unit_id) {
          const u = await unitRepository.getById(inspection.unit_id);
          setUnit(u);
          if (u?.complex_id) {
            const c = await complexRepository.getById(u.complex_id);
            setComplex(c);
          }
        }
      } catch (error) {
        console.error('Failed to complete inspection:', error);
      } finally {
        setIsCompleting(false);
      }
    };

    finalize();
  }, [inspection?.unit_id]);

  const handleExport = async () => {
    if (!inspection || !unit || !complex) return;

    setIsExporting(true);
    try {
      const inspectionData = await inspectionRepository.getByIdWithRecords(inspectionId);
      if (!inspectionData) return;

      const html = await generateEntryOrExitReport(inspectionData, complex, unit, settings);
      const filename = `${inspection.inspection_type.toLowerCase()}_${unit.unit_label.replace(/\s+/g, '_')}_${Date.now()}`;
      const pdfUri = await exportPdf(html, filename, settings.pageSize);
      await sharePdf(pdfUri);
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert(t('common.error'), t('errors.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleBackToUnit = () => {
    if (unit) {
      // Navigate back to unit detail, clearing the inspection screens from stack
      navigation.reset({
        index: 1,
        routes: [
          { name: 'MainTabs' },
          { name: 'UnitDetail', params: { unitId: unit.id } },
        ],
      });
    } else {
      navigation.navigate('MainTabs');
    }
  };

  if (isCompleting) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>✓</Text>
        </View>

        <Text style={styles.title}>{t('complete.title')}</Text>
        <Text style={styles.message}>{t('complete.message')}</Text>

        <Card style={styles.card}>
          <Button
            title={t('complete.exportNow')}
            onPress={handleExport}
            loading={isExporting}
            fullWidth
            style={styles.button}
          />

          <Button
            title={t('complete.backToUnit')}
            onPress={handleBackToUnit}
            variant="secondary"
            fullWidth
          />
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  icon: {
    fontSize: 48,
    color: '#16a34a',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  card: {
    width: '100%',
    maxWidth: 320,
  },
  button: {
    marginBottom: 12,
  },
});
