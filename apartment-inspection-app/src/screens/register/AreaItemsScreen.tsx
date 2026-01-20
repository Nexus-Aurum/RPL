import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, FlatList, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Input, ListItem, EmptyState, Loading, ConfirmDialog, Switch } from '../../components/ui';
import { RootStackParamList } from '../../types';
import { useArea } from '../../hooks/useTemplates';

type Props = NativeStackScreenProps<RootStackParamList, 'AreaItems'>;

export function AreaItemsScreen({ route, navigation }: Props) {
  const { areaId } = route.params;
  const { t } = useTranslation();
  const { area, isLoading, refresh, createItem, deleteItem } = useArea(areaId);
  const [newItemName, setNewItemName] = useState('');
  const [allowMultiplePhotos, setAllowMultiplePhotos] = useState(true);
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
      title: area?.area_name || t('item.title'),
    });
  }, [navigation, area, t]);

  const handleCreate = async () => {
    if (!newItemName.trim()) {
      setError(t('errors.nameRequired'));
      return;
    }

    setIsCreating(true);
    try {
      await createItem(newItemName.trim(), allowMultiplePhotos);
      setNewItemName('');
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
      await deleteItem(deleteId);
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
          label={t('item.name')}
          placeholder={t('item.namePlaceholder')}
          value={newItemName}
          onChangeText={(text) => {
            setNewItemName(text);
            setError('');
          }}
          error={error}
          required
        />
        <View style={styles.switchContainer}>
          <Switch
            label={t('item.allowMultiplePhotos')}
            value={allowMultiplePhotos}
            onValueChange={setAllowMultiplePhotos}
          />
        </View>
        <Button
          title={t('item.create')}
          onPress={handleCreate}
          loading={isCreating}
          disabled={!newItemName.trim()}
        />
      </View>

      {(!area?.items || area.items.length === 0) ? (
        <EmptyState title={t('item.empty')} />
      ) : (
        <FlatList
          data={area.items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ListItem
              title={item.item_name}
              subtitle={item.allow_multiple_photos ? t('item.allowMultiplePhotos') : undefined}
              onLongPress={() => setDeleteId(item.id)}
              showChevron={false}
            />
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={t('item.deleteConfirm')}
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
  switchContainer: {
    marginVertical: 8,
    backgroundColor: '#f8fafc',
    marginHorizontal: -16,
    paddingHorizontal: 0,
  },
  list: {
    paddingBottom: 20,
  },
});
