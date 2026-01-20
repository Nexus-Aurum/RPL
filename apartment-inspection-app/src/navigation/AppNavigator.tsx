import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { MainTabs } from './MainTabs';
import {
  ComplexDetailScreen,
  UnitDetailScreen,
  CreateComplexScreen,
} from '../screens/complexes';
import {
  ComplexSetupScreen,
  CreateUnitScreen,
  CreateTemplateScreen,
  TemplateAreasScreen,
  AreaItemsScreen,
  AssignTemplateScreen,
} from '../screens/register';
import {
  PreInspectionScreen,
  InspectionInstructionsScreen,
  InspectionCaptureScreen,
  InspectionCompleteScreen,
} from '../screens/inspection';
import { RootStackParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { t } = useTranslation();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTitleStyle: {
            fontSize: 18,
            fontWeight: '600',
            color: '#1e293b',
          },
          headerTintColor: '#2563eb',
          contentStyle: {
            backgroundColor: '#f8fafc',
          },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />

        {/* Complex screens */}
        <Stack.Screen
          name="ComplexDetail"
          component={ComplexDetailScreen}
          options={{ title: t('complex.title') }}
        />
        <Stack.Screen
          name="UnitDetail"
          component={UnitDetailScreen}
          options={{ title: t('unit.title') }}
        />
        <Stack.Screen
          name="CreateComplex"
          component={CreateComplexScreen}
          options={{ title: t('complex.create') }}
        />

        {/* Register screens */}
        <Stack.Screen
          name="ComplexSetup"
          component={ComplexSetupScreen}
          options={{ title: t('register.title') }}
        />
        <Stack.Screen
          name="CreateUnit"
          component={CreateUnitScreen}
          options={{ title: t('unit.create') }}
        />
        <Stack.Screen
          name="CreateTemplate"
          component={CreateTemplateScreen}
          options={{ title: t('template.title') }}
        />
        <Stack.Screen
          name="TemplateAreas"
          component={TemplateAreasScreen}
          options={{ title: t('area.title') }}
        />
        <Stack.Screen
          name="AreaItems"
          component={AreaItemsScreen}
          options={{ title: t('item.title') }}
        />
        <Stack.Screen
          name="AssignTemplate"
          component={AssignTemplateScreen}
          options={{ title: t('template.assign') }}
        />

        {/* Inspection screens */}
        <Stack.Screen
          name="PreInspection"
          component={PreInspectionScreen}
          options={{ title: t('preInspection.title') }}
        />
        <Stack.Screen
          name="InspectionInstructions"
          component={InspectionInstructionsScreen}
          options={{ title: t('instructions.title'), headerShown: false }}
        />
        <Stack.Screen
          name="InspectionCapture"
          component={InspectionCaptureScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="InspectionComplete"
          component={InspectionCompleteScreen}
          options={{ title: t('complete.title'), headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
