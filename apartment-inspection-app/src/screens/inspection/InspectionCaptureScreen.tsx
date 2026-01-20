import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  Alert,
  Image,
  TouchableOpacity,
  Modal,
  SafeAreaView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, Card, ConditionSelector, Input, Loading } from '../../components/ui';
import { useInspection } from '../../hooks/useInspection';
import { RootStackParamList, ConditionLevel, InspectionRecordWithPhotos } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'InspectionCapture'>;

export function InspectionCaptureScreen({ route, navigation }: Props) {
  const { inspectionId, recordIndex: initialIndex = 0 } = route.params;
  const { t } = useTranslation();
  const {
    inspection,
    isLoading,
    refresh,
    updateRecord,
    addPhoto,
    deletePhoto,
  } = useInspection(inspectionId);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showCamera, setShowCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<ConditionLevel | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showAreaList, setShowAreaList] = useState(false);

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();

  const currentRecord = inspection?.records[currentIndex];
  const totalRecords = inspection?.records.length || 0;

  // Group records by area for area list
  const recordsByArea = React.useMemo(() => {
    if (!inspection?.records) return new Map();
    const map = new Map<string, { areaName: string; startIndex: number; count: number }>();
    let currentArea = '';
    let startIndex = 0;

    inspection.records.forEach((record, index) => {
      const areaId = record.area?.id || 'unknown';
      if (areaId !== currentArea) {
        if (currentArea && map.has(currentArea)) {
          const entry = map.get(currentArea)!;
          entry.count = index - entry.startIndex;
        }
        currentArea = areaId;
        startIndex = index;
        map.set(areaId, {
          areaName: record.area?.area_name || 'Unknown',
          startIndex: index,
          count: 1,
        });
      }
    });
    // Set count for last area
    if (currentArea && map.has(currentArea)) {
      const entry = map.get(currentArea)!;
      entry.count = inspection.records.length - entry.startIndex;
    }
    return map;
  }, [inspection?.records]);

  useEffect(() => {
    if (currentRecord) {
      setComment(currentRecord.comment || '');
      setSelectedCondition(currentRecord.condition_level);
    }
  }, [currentRecord]);

  const handleTakePhoto = async () => {
    if (!selectedCondition) {
      Alert.alert(t('common.error'), t('capture.conditionRequired'));
      return;
    }

    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync();
      if (photo) {
        setCapturedPhoto(photo.uri);
      }
    }
  };

  const handleUsePhoto = async () => {
    if (!capturedPhoto || !currentRecord) return;

    setIsSaving(true);
    try {
      await addPhoto(currentRecord.id, capturedPhoto);
      await updateRecord(currentRecord.id, {
        condition_level: selectedCondition,
        comment: comment.trim() || null,
      });
      await refresh();
      setCapturedPhoto(null);
      setShowCamera(false);
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetakePhoto = () => {
    setCapturedPhoto(null);
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!currentRecord) return;
    try {
      await deletePhoto(currentRecord.id, photoId);
      await refresh();
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.generic'));
    }
  };

  const handleNextItem = async () => {
    // Save any changes to comment
    if (currentRecord && (comment !== currentRecord.comment || selectedCondition !== currentRecord.condition_level)) {
      await updateRecord(currentRecord.id, {
        condition_level: selectedCondition,
        comment: comment.trim() || null,
      });
    }

    if (currentIndex < totalRecords - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // All items complete
      navigation.replace('InspectionComplete', { inspectionId });
    }
  };

  const handlePreviousItem = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleJumpToArea = (startIndex: number) => {
    setCurrentIndex(startIndex);
    setShowAreaList(false);
  };

  const openCamera = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert(t('common.error'), t('errors.cameraPermission'));
        return;
      }
    }
    setShowCamera(true);
  };

  if (isLoading) {
    return <Loading fullScreen message={t('common.loading')} />;
  }

  if (!currentRecord) {
    return null;
  }

  const hasPhotos = currentRecord.photos.length > 0;
  const allowMultiple = currentRecord.item?.allow_multiple_photos;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with progress */}
      <View style={styles.header}>
        <Text style={styles.areaName}>{currentRecord.area?.area_name}</Text>
        <Text style={styles.progress}>
          {t('capture.itemOf', { current: currentIndex + 1, total: totalRecords })}
        </Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Item Name Card */}
        <Card style={styles.itemCard}>
          <Text style={styles.itemName}>{currentRecord.item?.item_name}</Text>
        </Card>

        {/* Condition Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('capture.selectCondition')}</Text>
          <ConditionSelector
            value={selectedCondition}
            onChange={setSelectedCondition}
          />
        </View>

        {/* Photos */}
        {hasPhotos && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('capture.photos')}</Text>
            <View style={styles.photosGrid}>
              {currentRecord.photos.map((photo) => (
                <TouchableOpacity
                  key={photo.id}
                  style={styles.photoContainer}
                  onLongPress={() => handleDeletePhoto(photo.id)}
                >
                  <Image source={{ uri: photo.uri }} style={styles.photo} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Camera Button */}
        {(!hasPhotos || allowMultiple) && (
          <Button
            title={hasPhotos ? t('capture.addPhoto') : t('capture.startCamera')}
            onPress={openCamera}
            fullWidth
            style={styles.cameraButton}
          />
        )}

        {/* Comment */}
        <View style={styles.section}>
          <Input
            label={t('capture.addComment')}
            placeholder={t('capture.commentPlaceholder')}
            value={comment}
            onChangeText={setComment}
            multiline
          />
        </View>
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        <Button
          title={t('common.previous')}
          onPress={handlePreviousItem}
          variant="ghost"
          disabled={currentIndex === 0}
          style={styles.navButton}
        />
        <Button
          title={t('capture.areaList')}
          onPress={() => setShowAreaList(true)}
          variant="secondary"
          size="small"
        />
        <Button
          title={hasPhotos ? t('common.next') : t('capture.doneWithItem')}
          onPress={handleNextItem}
          style={styles.navButton}
        />
      </View>

      {/* Camera Modal */}
      <Modal visible={showCamera} animationType="slide">
        <SafeAreaView style={styles.cameraContainer}>
          {capturedPhoto ? (
            // Photo Preview
            <View style={styles.previewContainer}>
              <Image source={{ uri: capturedPhoto }} style={styles.preview} />
              <View style={styles.previewButtons}>
                <Button
                  title={t('capture.retake')}
                  onPress={handleRetakePhoto}
                  variant="secondary"
                  style={styles.previewButton}
                />
                <Button
                  title={t('capture.use')}
                  onPress={handleUsePhoto}
                  loading={isSaving}
                  style={styles.previewButton}
                />
              </View>
            </View>
          ) : (
            // Camera View
            <View style={styles.cameraWrapper}>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="back"
              />
              <View style={styles.cameraOverlay}>
                <View style={styles.cameraHeader}>
                  <Text style={styles.cameraItemName}>{currentRecord.item?.item_name}</Text>
                </View>
                <View style={styles.cameraControls}>
                  <Button
                    title={t('common.cancel')}
                    onPress={() => setShowCamera(false)}
                    variant="ghost"
                    textStyle={styles.cameraButtonText}
                  />
                  <TouchableOpacity
                    style={styles.captureButton}
                    onPress={handleTakePhoto}
                  >
                    <View style={styles.captureButtonInner} />
                  </TouchableOpacity>
                  <View style={{ width: 80 }} />
                </View>
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      {/* Area List Modal */}
      <Modal visible={showAreaList} animationType="slide" transparent>
        <View style={styles.areaListOverlay}>
          <View style={styles.areaListContent}>
            <View style={styles.areaListHeader}>
              <Text style={styles.areaListTitle}>{t('capture.areaList')}</Text>
              <TouchableOpacity onPress={() => setShowAreaList(false)}>
                <Text style={styles.areaListClose}>{t('common.close')}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              {Array.from(recordsByArea.entries()).map(([areaId, area]) => (
                <TouchableOpacity
                  key={areaId}
                  style={[
                    styles.areaListItem,
                    currentRecord.area?.id === areaId && styles.areaListItemActive,
                  ]}
                  onPress={() => handleJumpToArea(area.startIndex)}
                >
                  <Text style={styles.areaListItemText}>{area.areaName}</Text>
                  <Text style={styles.areaListItemCount}>{area.count} items</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  areaName: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  progress: {
    fontSize: 12,
    color: '#94a3b8',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  itemCard: {
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 24,
  },
  itemName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoContainer: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  cameraButton: {
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navButton: {
    minWidth: 100,
  },
  // Camera styles
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraWrapper: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cameraItemName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cameraButtonText: {
    color: '#fff',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
  // Preview styles
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  preview: {
    flex: 1,
  },
  previewButtons: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    backgroundColor: '#000',
  },
  previewButton: {
    flex: 1,
  },
  // Area list styles
  areaListOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  areaListContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  areaListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  areaListTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  areaListClose: {
    fontSize: 16,
    color: '#2563eb',
  },
  areaListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  areaListItemActive: {
    backgroundColor: '#eff6ff',
  },
  areaListItemText: {
    fontSize: 16,
    color: '#1e293b',
  },
  areaListItemCount: {
    fontSize: 14,
    color: '#64748b',
  },
});
