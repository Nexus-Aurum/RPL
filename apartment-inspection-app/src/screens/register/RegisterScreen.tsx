import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Text, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useComplexes } from '../../hooks';
import { Button, Card, EmptyState, Loading } from '../../components/ui';
import { RootStackParamList, Complex } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function RegisterScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const { complexes, isLoading, refresh } = useComplexes();
  const [selectedComplex, setSelectedComplex] = useState<Complex | null>(null);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  if (isLoading) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  if (complexes.length === 0) {
    return (
      <EmptyState
        title={t('register.noComplexes')}
      />
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{t('register.selectComplex')}</Text>

      {complexes.map((complex) => (
        <Card
          key={complex.id}
          style={selectedComplex?.id === complex.id ? { ...styles.complexCard, ...styles.selectedCard } : styles.complexCard}
          onPress={() => setSelectedComplex(complex)}
        >
          <Text style={styles.complexName}>{complex.name}</Text>
        </Card>
      ))}

      {selectedComplex && (
        <View style={styles.actions}>
          <Text style={styles.subtitle}>{selectedComplex.name}</Text>

          <Button
            title={t('register.manageUnits')}
            onPress={() => navigation.navigate('ComplexSetup', { complexId: selectedComplex.id })}
            fullWidth
            style={styles.actionButton}
          />

          <Button
            title={t('register.manageTemplates')}
            onPress={() => navigation.navigate('CreateTemplate', { complexId: selectedComplex.id })}
            variant="secondary"
            fullWidth
            style={styles.actionButton}
          />
        </View>
      )}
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
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
    textAlign: 'center',
  },
  complexCard: {
    marginBottom: 12,
  },
  selectedCard: {
    borderColor: '#2563eb',
    borderWidth: 2,
  },
  complexName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
  },
  actions: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  actionButton: {
    marginBottom: 12,
  },
});
