// Condition levels for inspection items
export enum ConditionLevel {
  NEW = 1,
  GOOD = 2,
  FAIR = 3,
  WORN = 4,
  DAMAGED = 5,
}

export const CONDITION_LABELS: Record<ConditionLevel, { en: string; 'pt-BR': string }> = {
  [ConditionLevel.NEW]: { en: 'New', 'pt-BR': 'Novo' },
  [ConditionLevel.GOOD]: { en: 'Good', 'pt-BR': 'Bom' },
  [ConditionLevel.FAIR]: { en: 'Fair', 'pt-BR': 'Regular' },
  [ConditionLevel.WORN]: { en: 'Worn', 'pt-BR': 'Desgastado' },
  [ConditionLevel.DAMAGED]: { en: 'Damaged/Broken', 'pt-BR': 'Danificado/Quebrado' },
};

export type InspectionType = 'ENTRY' | 'EXIT';

export type Language = 'en' | 'pt-BR';

// Database models
export interface Complex {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
}

export interface Unit {
  id: string;
  complex_id: string;
  unit_label: string;
  tenant_full_name: string | null;
  notes: string | null;
  template_id: string | null;
  created_at: number;
  updated_at: number;
}

export interface Template {
  id: string;
  complex_id: string;
  name: string;
  created_at: number;
  updated_at: number;
}

export interface TemplateArea {
  id: string;
  template_id: string;
  area_name: string;
  sort_order: number;
}

export interface TemplateItem {
  id: string;
  area_id: string;
  item_name: string;
  allow_multiple_photos: boolean;
  sort_order: number;
}

export interface Inspection {
  id: string;
  unit_id: string;
  template_id: string;
  inspection_type: InspectionType;
  inspector_full_name: string;
  tenant_confirmed_name: string;
  started_at: number;
  completed_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface InspectionRecord {
  id: string;
  inspection_id: string;
  template_item_id: string;
  condition_level: ConditionLevel | null;
  comment: string | null;
  created_at: number;
  updated_at: number;
}

export interface Photo {
  id: string;
  inspection_record_id: string;
  uri: string;
  created_at: number;
}

// Extended types with relations
export interface TemplateAreaWithItems extends TemplateArea {
  items: TemplateItem[];
}

export interface TemplateWithAreas extends Template {
  areas: TemplateAreaWithItems[];
}

export interface InspectionRecordWithPhotos extends InspectionRecord {
  photos: Photo[];
  item?: TemplateItem;
  area?: TemplateArea;
}

export interface InspectionWithRecords extends Inspection {
  records: InspectionRecordWithPhotos[];
}

export interface UnitWithInspections extends Unit {
  complex?: Complex;
  template?: Template;
  entryInspection?: Inspection;
  exitInspection?: Inspection;
}

// Settings
export interface AppSettings {
  uiLanguage: Language;
  reportLanguage: Language;
  includeComments: boolean;
  pageSize: 'A4' | 'LETTER';
}

// Navigation params
export type RootStackParamList = {
  MainTabs: undefined;
  ComplexDetail: { complexId: string };
  UnitDetail: { unitId: string };
  CreateComplex: { complexId?: string };
  ComplexSetup: { complexId: string };
  CreateUnit: { complexId: string; unitId?: string };
  CreateTemplate: { complexId: string; templateId?: string };
  TemplateAreas: { templateId: string };
  CreateArea: { templateId: string; areaId?: string };
  AreaItems: { areaId: string };
  CreateItem: { areaId: string; itemId?: string };
  AssignTemplate: { complexId: string };
  PreInspection: { unitId: string; inspectionType: InspectionType };
  InspectionInstructions: { inspectionId: string };
  InspectionCapture: { inspectionId: string; recordIndex?: number };
  InspectionComplete: { inspectionId: string };
  CameraCapture: { recordId: string; onPhotoTaken?: () => void };
};

export type MainTabsParamList = {
  ComplexesTab: undefined;
  RegisterTab: undefined;
  SettingsTab: undefined;
};
