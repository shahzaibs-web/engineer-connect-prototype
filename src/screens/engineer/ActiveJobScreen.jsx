import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import Avatar from '../../components/Avatar';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { job, triageBrief } from '../../mock/data';

const STAGES = [
  { key: 'arrive', label: "I've Arrived", variant: 'solid' },
  { key: 'start', label: 'Start Job', variant: 'solid' },
  { key: 'complete', label: 'Mark Complete', variant: 'success' },
];

export default function ActiveJobScreen({ navigation }) {
  const [stage, setStage] = useState(0);
  const [photos, setPhotos] = useState([false, false, false, false]);

  const current = STAGES[stage];
  const photoFilled = photos.some(Boolean);
  const isComplete = current.key === 'complete';
  const disabled = isComplete && !photoFilled;

  const handleCta = () => {
    if (stage < STAGES.length - 1) {
      setStage((s) => s + 1);
    } else if (!disabled) {
      navigation.navigate('EngineerTabs', { screen: 'Dashboard' });
    }
  };

  const fillPhoto = (i) =>
    setPhotos((p) => p.map((v, idx) => (idx === i ? true : v)));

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
            <Avatar name={job.customer} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.custName}>{job.customer}</Text>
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
          <Text style={styles.jobTitle}>{job.title}</Text>
          <Detail icon="alert-circle-outline" text={`${triageBrief.faultType} · ${triageBrief.severity}`} />
          <Detail icon="time-outline" text={`Est. ${triageBrief.estimatedDuration}`} />
          <Detail icon="cash-outline" text={`Quoted PKR ${job.quotedAmount.toLocaleString()}`} />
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
