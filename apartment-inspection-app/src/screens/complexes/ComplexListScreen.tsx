import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useComplexes } from '../../hooks';
import { Button, EmptyState, ListItem, Loading, ConfirmDialog } from '../../components/ui';
import { RootStackParamList } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function ComplexListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const { complexes, isLoading, refresh, remove } = useComplexes();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
    <View style={styles.container}>
      {complexes.length === 0 ? (
        <EmptyState
          title={t('complex.empty')}
          actionLabel={t('complex.create')}
          onAction={() => navigation.navigate('CreateComplex', {})}
        />
      ) : (
        <FlatList
          data={complexes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ListItem
              title={item.name}
              onPress={() => navigation.navigate('ComplexDetail', { complexId: item.id })}
              onLongPress={() => setDeleteId(item.id)}
            />
          )}
          contentContainerStyle={styles.list}
          refreshing={isLoading}
          onRefresh={refresh}
        />
      )}

      <View style={styles.footer}>
        <Button
          title={t('complex.create')}
          onPress={() => navigation.navigate('CreateComplex', {})}
          fullWidth
        />
      </View>

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={t('complex.deleteConfirm')}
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
  list: {
    paddingTop: 8,
    paddingBottom: 100,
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
