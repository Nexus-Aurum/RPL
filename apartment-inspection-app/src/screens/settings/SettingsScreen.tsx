import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../context';
import { Switch, Card } from '../../components/ui';
import { Language } from '../../types';

export function SettingsScreen() {
  const { t } = useTranslation();
  const {
    settings,
    setUiLanguage,
    setReportLanguage,
    setIncludeComments,
    setPageSize,
  } = useSettings();

  const languages: { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'pt-BR', label: 'Português (Brasil)' },
  ];

  const pageSizes: { value: 'A4' | 'LETTER'; label: string }[] = [
    { value: 'A4', label: t('settings.a4') },
    { value: 'LETTER', label: t('settings.letter') },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* UI Language */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.language')}</Text>
        <Card padded={false}>
          {languages.map((lang) => (
            <TouchableOpacity
              key={lang.value}
              style={styles.optionRow}
              onPress={() => setUiLanguage(lang.value)}
            >
              <Text style={styles.optionLabel}>{lang.label}</Text>
              {settings.uiLanguage === lang.value && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </Card>
      </View>

      {/* Report Language */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.reportLanguage')}</Text>
        <Card padded={false}>
          {languages.map((lang) => (
            <TouchableOpacity
              key={lang.value}
              style={styles.optionRow}
              onPress={() => setReportLanguage(lang.value)}
            >
              <Text style={styles.optionLabel}>{lang.label}</Text>
              {settings.reportLanguage === lang.value && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </Card>
      </View>

      {/* Report Options */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('common.export')}</Text>
        <Card padded={false}>
          <Switch
            label={t('settings.includeComments')}
            value={settings.includeComments}
            onValueChange={setIncludeComments}
          />
        </Card>
      </View>

      {/* Page Size */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.pageSize')}</Text>
        <Card padded={false}>
          {pageSizes.map((size) => (
            <TouchableOpacity
              key={size.value}
              style={styles.optionRow}
              onPress={() => setPageSize(size.value)}
            >
              <Text style={styles.optionLabel}>{size.label}</Text>
              {settings.pageSize === size.value && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </Card>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.about')}</Text>
        <Card>
          <Text style={styles.aboutTitle}>Apartment Inspection App</Text>
          <Text style={styles.aboutText}>{t('settings.version')} 1.0.0</Text>
        </Card>
      </View>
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  optionLabel: {
    fontSize: 16,
    color: '#1e293b',
  },
  checkmark: {
    fontSize: 18,
    color: '#2563eb',
    fontWeight: 'bold',
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  aboutText: {
    fontSize: 14,
    color: '#64748b',
  },
});
