import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, Linking } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import Avatar from '../../components/Avatar';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/ActiveJob');

const STAGES = [
  { key: 'arrive', label: "I've Arrived", variant: 'solid', status: 'en_route' },
  { key: 'start', label: 'Start Job', variant: 'solid', status: 'in_progress' },
  { key: 'complete', label: 'Mark Complete', variant: 'success', status: 'completed' },
];

const STATUS_TO_STAGE = {
  accepted: 0,
  en_route: 0,
  in_progress: 1,
  completed: 2,
};

export default function ActiveJobScreen({ navigation, route }) {
  const jobId = route?.params?.jobId;
  const [job, setJob] = useState(null);
  const [stage, setStage] = useState(0);
  const [photos, setPhotos] = useState([null, null, null, null]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [failedStage, setFailedStage] = useState(null);

  const loadJob = async () => {
    try {
      setLoading(true);
      logger.info('active_job_fetch_start', { jobId });
      if (!jobId) {
        logger.warn('active_job_missing_job_id');
        setLoading(false);
        return null;
      }

      const { data, error } = await supabase.from('jobs').select('*').eq('id', jobId).single();
      if (error) {
        logger.error('active_job_fetch_failed', { jobId, error });
      }

      if (data) {
        logger.info('active_job_fetch_success', { jobId: data.id, status: data.status, engineerId: data.engineer_id || null });
        setJob(data);
        setStage((current) => Math.max(current, STATUS_TO_STAGE[data.status] ?? 0));
        return data;
      }

      logger.warn('active_job_no_data', { jobId });
      return null;
    } catch (err) {
      logger.error('active_job_fetch_exception', { jobId, error: err });
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, [jobId]);

  const current = STAGES[stage];
  const photoFilled = photos.some(Boolean);
  const isComplete = current.key === 'complete';

  const handleCallCustomer = async () => {
    const phone = job?.customer_phone || job?.phone || null;
    if (!phone) {
      Alert.alert('Call', 'Customer phone not available.');
      return;
    }

    const telUrl = `tel:${phone}`;
    const canOpen = await Linking.canOpenURL(telUrl);
    if (!canOpen) {
      Alert.alert('Call', 'Unable to open phone dialer.');
      return;
    }

    await Linking.openURL(telUrl);
  };

  const handleOpenMaps = async () => {
    const address = job?.address;
    if (!address) {
      Alert.alert('Maps', 'Address not available.');
      return;
    }

    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    const canOpen = await Linking.canOpenURL(mapsUrl);
    if (!canOpen) {
      Alert.alert('Maps', 'Unable to open maps.');
      return;
    }

    await Linking.openURL(mapsUrl);
  };

  const pickPhoto = async (i) => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photos', 'Media permission required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (result.canceled || !result.assets?.length) return;

      const uri = result.assets[0].uri;
      setPhotos((p) => p.map((v, idx) => (idx === i ? uri : v)));
      logger.info('active_job_photo_selected', { jobId: job?.id || null, slot: i });
    } catch (err) {
      logger.error('active_job_photo_select_failed', { jobId: job?.id || null, slot: i, error: err });
      Alert.alert('Photos', 'Unable to select image.');
    }
  };

  const handleCta = async () => {
    if (!job?.id || saving) return;

    const currentStage = submissionError && failedStage ? failedStage : STAGES[stage];
    const nextStageIndex = Math.min(stage + 1, STAGES.length - 1);

    try {
      setSaving(true);
      setSubmissionError('');
      setFailedStage(null);
      setStage(nextStageIndex);
      setJob((prev) => (prev ? { ...prev, status: currentStage.status } : prev));

      logger.info('active_job_stage_submit', {
        jobId: job.id,
        stage: currentStage.key,
        targetStatus: currentStage.status,
      });

      const updatePayload = { status: currentStage.status };
      if (currentStage.status === 'completed' && photoFilled) {
        const firstPhoto = photos.find(Boolean);
        if (firstPhoto) {
          updatePayload.completion_photo_url = firstPhoto;
        }
      }
      const { error } = await supabase.from('jobs').update(updatePayload).eq('id', job.id);

      if (error) {
        logger.error('active_job_stage_submit_failed', { jobId: job.id, stage: currentStage.key, error });
        throw error;
      }

      logger.info('active_job_stage_submit_success', { jobId: job.id, stage: currentStage.key, targetStatus: currentStage.status });

      if (currentStage.status === 'completed') {
        navigation.navigate('EngineerTabs', { screen: 'Dashboard' });
      }
    } catch (err) {
      setSubmissionError(err?.message || 'Unable to update job status');
      setFailedStage(currentStage);
      logger.error('active_job_stage_submit_exception', { jobId: job?.id || null, stage: currentStage?.key || null, error: err });
      Alert.alert('Error', err.message || 'Unable to update job status');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      </Screen>
    );
  }

  if (!job) {
    return (
      <Screen>
        <View style={{ padding: spacing.lg }}>
          <Text style={{ color: colors.text_primary }}>Job not found.</Text>
          <PrimaryButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title="Active Job"
        subtitle={`#${job.id}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CUSTOMER</Text>
          <View style={styles.custRow}>
            <Avatar name={job.customer || job.customer_name || 'Customer'} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.custName}>{job.customer || job.customer_name || 'Customer'}</Text>
              <Text style={styles.custAddr}>{job.address}</Text>
            </View>
          </View>
          <View style={styles.custActions}>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Call" variant="outline" icon="call" height={44} onPress={handleCallCustomer} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Open in Maps" variant="solid" icon="map" height={44} onPress={handleOpenMaps} />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>JOB DETAILS</Text>
          <Text style={styles.jobTitle}>{job.title || job.service}</Text>
          <Detail icon="alert-circle-outline" text={`${job.triage_brief?.faultType || ''} · ${job.triage_brief?.severity || ''}`} />
          <Detail icon="time-outline" text={`Est. ${job.triage_brief?.estimatedDuration || '—'}`} />
          <Detail icon="cash-outline" text={`Quoted PKR ${Number(job.quoted_amount || job.quotedAmount || 0).toLocaleString()}`} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>COMPLETION PHOTOS</Text>
          <Text style={styles.photoHint}>Photos optional for now.</Text>
          <View style={styles.photoGrid}>
            {photos.map((filled, i) => (
              <Pressable key={i} style={styles.photoSlot} onPress={() => pickPhoto(i)}>
                {filled ? (
                  <View style={styles.photoFilled}>
                    <MaterialCommunityIcons name="image-check" size={26} color={colors.success} />
                  </View>
                ) : (
                  <Ionicons name="camera-outline" size={24} color={colors.text_muted} />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.progress}>
          {STAGES.map((s, i) => (
            <View key={s.key} style={styles.progressItem}>
              <View style={[styles.progressDot, i <= stage && styles.progressDotOn]} />
              <Text style={[styles.progressTxt, i === stage && { color: colors.purple_light, fontWeight: '800' }]}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {submissionError && failedStage && (
          <View style={styles.errorBanner}>
            <View style={styles.errorIcon}>
              <Ionicons name="warning" size={14} color={colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.errorTitle}>Save failed for {failedStage.label}</Text>
              <Text style={styles.errorText}>{submissionError}</Text>
            </View>
          </View>
        )}
        <PrimaryButton
          title={saving ? 'Saving...' : submissionError && failedStage ? `Retry ${failedStage.label}` : current.label}
          variant={submissionError && failedStage ? 'danger' : current.variant}
          icon={saving ? null : submissionError && failedStage ? 'refresh' : isComplete ? 'checkmark-done' : 'arrow-forward'}
          disabled={saving}
          onPress={handleCta}
        />
      </View>
    </Screen>
  );
}

function Detail({ icon, text }) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={colors.text_muted} />
      <Text style={styles.detailTxt}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  cardLabel: { color: colors.text_muted, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: spacing.md },
  custRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  custName: { color: colors.text_primary, fontSize: 16, fontWeight: '800' },
  custAddr: { color: colors.text_secondary, fontSize: 13, marginTop: 3, lineHeight: 18 },
  custActions: { flexDirection: 'row', gap: spacing.md },
  jobTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  detailTxt: { color: colors.text_secondary, fontSize: 13 },
  photoHint: { color: colors.text_muted, fontSize: 12, marginBottom: spacing.md },
  photoGrid: { flexDirection: 'row', gap: spacing.md },
  photoSlot: {
    width: 70, height: 70, borderRadius: radius.md,
    backgroundColor: colors.bg_input, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed',
  },
  photoFilled: {
    width: '100%', height: '100%', borderRadius: radius.md,
    backgroundColor: colors.success_dim, alignItems: 'center', justifyContent: 'center',
  },
  progress: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm, paddingHorizontal: spacing.sm },
  progressItem: { alignItems: 'center', gap: 6, flex: 1 },
  progressDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.border },
  progressDotOn: { backgroundColor: colors.purple_light },
  progressTxt: { color: colors.text_muted, fontSize: 12 },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg_primary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(220, 53, 69, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(220, 53, 69, 0.3)',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(220, 53, 69, 0.16)',
    marginTop: 1,
  },
  errorTitle: { color: colors.text_primary, fontSize: 13, fontWeight: '800' },
  errorText: { color: colors.text_secondary, fontSize: 12, marginTop: 2, lineHeight: 16 },
});
