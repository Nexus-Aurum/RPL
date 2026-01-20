import React, { useState, useCallback } from 'react';
import { View, FlatList, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useComplex } from '../../hooks/useComplexes';
import { useUnits } from '../../hooks/useUnits';
import { ListItem, Loading, EmptyState, SearchBar, ConfirmDialog } from '../../components/ui';
import { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ComplexDetail'>;

export function ComplexDetailScreen({ route, navigation }: Props) {
  const { complexId } = route.params;
  const { t } = useTranslation();
  const { complex, isLoading: loadingComplex, refresh: refreshComplex } = useComplex(complexId);
  const { units, isLoading: loadingUnits, refresh: refreshUnits, remove, search } = useUnits(complexId);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshComplex();
      refreshUnits();
    }, [refreshComplex, refreshUnits])
  );

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    search(query);
  }, [search]);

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

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: complex?.name || t('complex.title'),
    });
  }, [navigation, complex, t]);

  if (loadingComplex || loadingUnits) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  return (
    <View style={styles.container}>
      <SearchBar
        value={searchQuery}
        onChangeText={handleSearch}
        placeholder={t('unit.searchPlaceholder')}
      />

      {units.length === 0 ? (
        <EmptyState
          title={t('unit.empty')}
          actionLabel={t('unit.create')}
          onAction={() => navigation.navigate('CreateUnit', { complexId })}
        />
      ) : (
        <FlatList
          data={units}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ListItem
              title={item.unit_label}
              subtitle={item.tenant_full_name || undefined}
              onPress={() => navigation.navigate('UnitDetail', { unitId: item.id })}
              onLongPress={() => setDeleteId(item.id)}
            />
          )}
          contentContainerStyle={styles.list}
          refreshing={loadingUnits}
          onRefresh={refreshUnits}
        />
      )}

      <ConfirmDialog
        visible={!!deleteId}
        title={t('common.delete')}
        message={t('unit.deleteConfirm')}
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
    paddingBottom: 20,
  },
});
