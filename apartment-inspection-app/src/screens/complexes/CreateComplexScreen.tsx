import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Input } from '../../components/ui';
import { complexRepository } from '../../db/repositories';
import { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateComplex'>;

export function CreateComplexScreen({ route, navigation }: Props) {
  const { complexId } = route.params || {};
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const isEditing = !!complexId;

  useEffect(() => {
    if (complexId) {
      complexRepository.getById(complexId).then((complex) => {
        if (complex) {
          setName(complex.name);
        }
      });
    }
  }, [complexId]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: isEditing ? t('complex.edit') : t('complex.create'),
    });
  }, [navigation, isEditing, t]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError(t('errors.nameRequired'));
      return;
    }

    setIsLoading(true);
    try {
      if (isEditing && complexId) {
        await complexRepository.update(complexId, name.trim());
      } else {
        await complexRepository.create(name.trim());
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
      <View style={styles.form}>
        <Input
          label={t('complex.name')}
          placeholder={t('complex.namePlaceholder')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError('');
          }}
          error={error}
          required
          autoFocus
        />
      </View>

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
    padding: 16,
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
