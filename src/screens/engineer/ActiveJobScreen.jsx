import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import Avatar from '../../components/Avatar';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/ActiveJob');

const STAGES = [
  { key: 'arrive', label: "I've Arrived", variant: 'solid' },
  { key: 'start', label: 'Start Job', variant: 'solid' },
  { key: 'complete', label: 'Mark Complete', variant: 'success' },
];

export default function ActiveJobScreen({ navigation, route }) {
  const jobId = route?.params?.jobId;
  const [job, setJob] = useState(null);
  const [stage, setStage] = useState(0);
  const [photos, setPhotos] = useState([false, false, false, false]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        setLoading(true);
        logger.info('active_job_fetch_start', { jobId });
        if (!jobId) {
          logger.warn('active_job_missing_job_id');
          setLoading(false);
          return;
        }
        const { data, error } = await supabase.from('jobs').select('*').eq('id', jobId).single();
        if (error) {
          logger.error('active_job_fetch_failed', { jobId, error });
        }
        if (data) {
          logger.info('active_job_fetch_success', { jobId: data.id, status: data.status, engineerId: data.engineer_id || null });
          setJob(data);
        } else {
          logger.warn('active_job_no_data', { jobId });
        }
      } catch (err) {
        logger.error('active_job_fetch_exception', { jobId, error: err });
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [jobId]);

  const current = STAGES[stage];
  const photoFilled = photos.some(Boolean);
  const isComplete = current.key === 'complete';
  const disabled = isComplete && !photoFilled;

  const handleCta = async () => {
    if (stage < STAGES.length - 1) {
      logger.debug('active_job_stage_advance', { jobId: job?.id || jobId || null, fromStage: stage, toStage: stage + 1 });
      setStage((s) => s + 1);
      return;
    }

    if (disabled) return;

    // finalise job
    try {
      setSaving(true);
      const jobIdToUpdate = job?.id;
      if (!jobIdToUpdate) {
        logger.warn('active_job_update_missing_job');
        Alert.alert('Error', 'No job loaded');
        return;
      }
      logger.info('active_job_complete_start', { jobId: jobIdToUpdate });
      const { error } = await supabase.from('jobs').update({ status: 'completed' }).eq('id', jobIdToUpdate);
      if (error) {
        logger.error('active_job_complete_failed', { jobId: jobIdToUpdate, error });
        throw error;
      }
      logger.info('active_job_complete_success', { jobId: jobIdToUpdate });
      navigation.navigate('EngineerTabs', { screen: 'Dashboard' });
    } catch (err) {
      logger.error('active_job_complete_exception', { jobId: job?.id || null, error: err });
      Alert.alert('Error', err.message || 'Unable to update job');
    } finally {
      setSaving(false);
    }
  };

  const fillPhoto = (i) =>
    setPhotos((p) => p.map((v, idx) => (idx === i ? true : v)));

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
              <PrimaryButton title="Call" variant="outline" icon="call" height={44} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Open in Maps" variant="solid" icon="map" height={44} />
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
          <Text style={styles.photoHint}>Add at least one photo to mark the job complete.</Text>
          <View style={styles.photoGrid}>
            {photos.map((filled, i) => (
              <Pressable key={i} style={styles.photoSlot} onPress={() => fillPhoto(i)}>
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
        <PrimaryButton
          title={current.label}
          variant={current.variant}
          icon={isComplete ? 'checkmark-done' : 'arrow-forward'}
          disabled={disabled}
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
});
