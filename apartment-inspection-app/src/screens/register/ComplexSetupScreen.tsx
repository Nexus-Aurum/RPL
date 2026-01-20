import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Text, FlatList, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useComplex } from '../../hooks/useComplexes';
import { useUnits } from '../../hooks/useUnits';
import { useTemplates } from '../../hooks/useTemplates';
import { Button, Card, ListItem, Loading, EmptyState, ConfirmDialog } from '../../components/ui';
import { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ComplexSetup'>;

export function ComplexSetupScreen({ route, navigation }: Props) {
  const { complexId } = route.params;
  const { t } = useTranslation();
  const { complex, isLoading: loadingComplex, refresh: refreshComplex } = useComplex(complexId);
  const { units, isLoading: loadingUnits, refresh: refreshUnits, remove: removeUnit } = useUnits(complexId);
  const { templates, isLoading: loadingTemplates, refresh: refreshTemplates, remove: removeTemplate } = useTemplates(complexId);

  const [activeTab, setActiveTab] = useState<'units' | 'templates'>('units');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'unit' | 'template' | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshComplex();
      refreshUnits();
      refreshTemplates();
    }, [refreshComplex, refreshUnits, refreshTemplates])
  );

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: complex?.name || t('register.title'),
    });
  }, [navigation, complex, t]);

  const handleDelete = async () => {
    if (!deleteId || !deleteType) return;
    setIsDeleting(true);
    try {
      if (deleteType === 'unit') {
        await removeUnit(deleteId);
      } else {
        await removeTemplate(deleteId);
      }
      setDeleteId(null);
      setDeleteType(null);
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.generic'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (loadingComplex || loadingUnits || loadingTemplates) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  return (
    <View style={styles.container}>
      {/* Tab Selector */}
      <View style={styles.tabs}>
        <Button
          title={`${t('complex.units')} (${units.length})`}
          onPress={() => setActiveTab('units')}
          variant={activeTab === 'units' ? 'primary' : 'ghost'}
          style={styles.tab}
        />
        <Button
          title={`${t('complex.templates')} (${templates.length})`}
          onPress={() => setActiveTab('templates')}
          variant={activeTab === 'templates' ? 'primary' : 'ghost'}
          style={styles.tab}
        />
      </View>

      {/* Units Tab */}
      {activeTab === 'units' && (
        <>
          {units.length === 0 ? (
            <EmptyState title={t('unit.empty')} />
          ) : (
            <FlatList
              data={units}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <ListItem
                  title={item.unit_label}
                  subtitle={item.tenant_full_name || undefined}
                  rightText={item.template_id ? undefined : t('unit.noTemplate')}
                  onPress={() => navigation.navigate('CreateUnit', { complexId, unitId: item.id })}
                  onLongPress={() => {
                    setDeleteId(item.id);
                    setDeleteType('unit');
                  }}
                />
              )}
              contentContainerStyle={styles.list}
            />
          )}

          <View style={styles.footer}>
            <Button
              title={t('unit.create')}
              onPress={() => navigation.navigate('CreateUnit', { complexId })}
              style={styles.footerButton}
            />
            <Button
              title={t('unit.bulkCreate')}
              onPress={() => navigation.navigate('CreateUnit', { complexId })}
              variant="secondary"
              style={styles.footerButton}
            />
          </View>
        </>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <>
          {templates.length === 0 ? (
            <EmptyState title={t('template.empty')} />
          ) : (
            <FlatList
              data={templates}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <ListItem
                  title={item.name}
                  onPress={() => navigation.navigate('TemplateAreas', { templateId: item.id })}
                  onLongPress={() => {
                    setDeleteId(item.id);
                    setDeleteType('template');
                  }}
                />
              )}
              contentContainerStyle={styles.list}
            />
          )}

          <View style={styles.footer}>
            <Button
              title={t('template.create')}
              onPress={() => navigation.navigate('CreateTemplate', { complexId })}
              style={styles.footerButton}
            />
            {templates.length > 0 && (
              <Button
                title={t('template.assign')}
                onPress={() => navigation.navigate('AssignTemplate', { complexId })}
                variant="secondary"
                style={styles.footerButton}
              />
            )}
          </View>
        </>
      )}

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={deleteType === 'unit' ? t('unit.deleteConfirm') : t('template.deleteConfirm')}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteId(null);
          setDeleteType(null);
        }}
        destructive
        loading={isDeleting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  tabs: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
  },
  list: {
    paddingBottom: 120,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  footerButton: {
    flex: 1,
  },
});
