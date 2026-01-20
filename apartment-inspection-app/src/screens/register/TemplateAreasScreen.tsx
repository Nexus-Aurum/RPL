import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, FlatList, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Input, ListItem, EmptyState, Loading, ConfirmDialog } from '../../components/ui';
import { RootStackParamList } from '../../types';
import { useTemplate } from '../../hooks/useTemplates';

type Props = NativeStackScreenProps<RootStackParamList, 'TemplateAreas'>;

export function TemplateAreasScreen({ route, navigation }: Props) {
  const { templateId } = route.params;
  const { t } = useTranslation();
  const { template, isLoading, refresh, createArea, deleteArea } = useTemplate(templateId);
  const [newAreaName, setNewAreaName] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: template?.name || t('template.areas'),
    });
  }, [navigation, template, t]);

  const handleCreate = async () => {
    if (!newAreaName.trim()) {
      setError(t('errors.nameRequired'));
      return;
    }

    setIsCreating(true);
    try {
      await createArea(newAreaName.trim());
      setNewAreaName('');
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.saveFailed'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await deleteArea(deleteId);
      setDeleteId(null);
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.generic'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.createForm}>
        <Input
          label={t('area.name')}
          placeholder={t('area.namePlaceholder')}
          value={newAreaName}
          onChangeText={(text) => {
            setNewAreaName(text);
            setError('');
          }}
          error={error}
          required
        />
        <Button
          title={t('area.create')}
          onPress={handleCreate}
          loading={isCreating}
          disabled={!newAreaName.trim()}
        />
      </View>

      {(!template?.areas || template.areas.length === 0) ? (
        <EmptyState title={t('area.empty')} />
      ) : (
        <FlatList
          data={template.areas}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ListItem
              title={item.area_name}
              subtitle={`${item.items.length} ${t('template.items').toLowerCase()}`}
              onPress={() => navigation.navigate('AreaItems', { areaId: item.id })}
              onLongPress={() => setDeleteId(item.id)}
            />
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={t('area.deleteConfirm')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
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
  createForm: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  list: {
    paddingBottom: 20,
  },
});
