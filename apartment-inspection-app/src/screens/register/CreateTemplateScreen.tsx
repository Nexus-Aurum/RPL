import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform, FlatList } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Input, ListItem, EmptyState, Loading, ConfirmDialog } from '../../components/ui';
import { templateRepository } from '../../db/repositories';
import { RootStackParamList, Template } from '../../types';
import { useTemplates } from '../../hooks/useTemplates';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateTemplate'>;

export function CreateTemplateScreen({ route, navigation }: Props) {
  const { complexId, templateId } = route.params;
  const { t } = useTranslation();
  const { templates, isLoading, refresh, create, remove } = useTemplates(complexId);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleCreate = async () => {
    if (!newName.trim()) {
      setError(t('errors.nameRequired'));
      return;
    }

    setIsCreating(true);
    try {
      const template = await create(newName.trim());
      setNewName('');
      navigation.navigate('TemplateAreas', { templateId: template.id });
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
      await remove(deleteId);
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.createForm}>
        <Input
          label={t('template.name')}
          placeholder={t('template.namePlaceholder')}
          value={newName}
          onChangeText={(text) => {
            setNewName(text);
            setError('');
          }}
          error={error}
          required
        />
        <Button
          title={t('template.create')}
          onPress={handleCreate}
          loading={isCreating}
          disabled={!newName.trim()}
        />
      </View>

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
              onLongPress={() => setDeleteId(item.id)}
            />
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={t('template.deleteConfirm')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        destructive
        loading={isDeleting}
      />
    </KeyboardAvoidingView>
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
