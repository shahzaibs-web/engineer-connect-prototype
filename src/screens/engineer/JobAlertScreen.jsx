import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CountdownCircleTimer } from 'react-native-countdown-circle-timer';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { job, triageBrief } from '../../mock/data';

export default function JobAlertScreen({ navigation }) {
  return (
    <View style={styles.bg}>
      <View style={styles.glow} />

      <View style={styles.header}>
        <Text style={styles.kicker}>NEW JOB REQUEST</Text>
        <Text style={styles.sub}>Respond before the timer runs out</Text>
      </View>

      <View style={styles.timer}>
        <CountdownCircleTimer
          isPlaying
          duration={45}
          colors={[colors.success, colors.warning, colors.danger]}
          colorsTime={[45, 20, 0]}
          trailColor={colors.bg_elevated}
          strokeWidth={10}
          size={170}
          onComplete={() => navigation.goBack()}
        >
          {({ remainingTime }) => (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.timerNum}>{remainingTime}</Text>
              <Text style={styles.timerLabel}>seconds</Text>
            </View>
          )}
        </CountdownCircleTimer>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="pipe-wrench" size={26} color={colors.purple_light} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.service}>{job.service}</Text>
            <View style={styles.locRow}>
              <Ionicons name="location" size={13} color={colors.text_muted} />
              <Text style={styles.loc}>G-10 Markaz, Islamabad · 1.4 km away</Text>
            </View>
          </View>
          <Text style={styles.amount}>PKR {job.quotedAmount.toLocaleString()}</Text>
        </View>
        <View style={styles.briefBox}>
          <Text style={styles.briefTxt}>
            "{triageBrief.faultType} at {triageBrief.location}. {triageBrief.severity} severity, est. {triageBrief.estimatedDuration}."
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          title="Accept Job"
          variant="success"
          icon="checkmark-circle"
          height={56}
          onPress={() => navigation.replace('ActiveJob')}
        />
        <PrimaryButton
          title="Decline"
          variant="outline"
          height={46}
          style={{ marginTop: spacing.md, borderColor: colors.border }}
          onPress={() => navigation.goBack()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.bg_primary, padding: spacing.lg, justifyContent: 'center' },
  glow: {
    position: 'absolute', top: -120, alignSelf: 'center',
    width: 360, height: 360, borderRadius: 180,
    backgroundColor: colors.purple_dim, opacity: 0.6,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  kicker: { color: colors.purple_light, fontSize: 14, fontWeight: '800', letterSpacing: 2 },
  sub: { color: colors.text_secondary, fontSize: 13, marginTop: 8 },
  timer: { alignItems: 'center', marginBottom: spacing.xl },
  timerNum: { color: colors.text_primary, fontSize: 52, fontWeight: '800' },
  timerLabel: { color: colors.text_muted, fontSize: 13, marginTop: -4 },
  card: {
    backgroundColor: colors.bg_card, borderRadius: radius.xl,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.purple_dim,
    alignItems: 'center', justifyContent: 'center',
  },
  service: { color: colors.text_primary, fontSize: 17, fontWeight: '800' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  loc: { color: colors.text_muted, fontSize: 12 },
  amount: { color: colors.success, fontSize: 18, fontWeight: '800' },
  briefBox: {
    backgroundColor: colors.bg_elevated, borderRadius: radius.md,
    padding: spacing.md, marginTop: spacing.md,
  },
  briefTxt: { color: colors.text_secondary, fontSize: 13, fontStyle: 'italic', lineHeight: 19 },
  actions: {},
});
