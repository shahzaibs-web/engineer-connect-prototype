import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import StarRating from '../../components/StarRating';
import PrimaryButton from '../../components/PrimaryButton';
import StatusChip from '../../components/StatusChip';
import { colors, spacing, radius, font, shadow } from '../../theme';
import { engineer, earnings, job } from '../../mock/data';

function AvailabilityToggle({ online, onToggle }) {
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (online) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 1100, useNativeDriver: false }),
          Animated.timing(glow, { toValue: 0, duration: 1100, useNativeDriver: false }),
        ])
      ).start();
    } else {
      glow.stopAnimation();
      glow.setValue(0);
    }
  }, [online]);

  const shadowRadius = glow.interpolate({ inputRange: [0, 1], outputRange: [4, 26] });
  const shadowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.95] });

  return (
    <Animated.View
      style={[
        styles.toggleWrap,
        online && {
          shadowColor: colors.success,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius,
          shadowOpacity,
          elevation: 14,
        },
      ]}
    >
      <Pressable
        onPress={onToggle}
        style={[styles.toggle, { backgroundColor: online ? colors.success : colors.bg_elevated }]}
      >
        <View style={styles.toggleIcon}>
          <MaterialCommunityIcons
            name={online ? 'lightning-bolt' : 'power-sleep'}
            size={26}
            color={online ? '#fff' : colors.text_muted}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.toggleStatus, { color: online ? '#fff' : colors.text_secondary }]}>
            You are {online ? 'ONLINE' : 'OFFLINE'}
          </Text>
          <Text style={[styles.toggleHint, { color: online ? 'rgba(255,255,255,0.85)' : colors.text_muted }]}>
            {online ? 'Receiving job requests' : 'Tap to go online'}
          </Text>
        </View>
        <View style={[styles.knob, { alignItems: online ? 'flex-end' : 'flex-start' }]}>
          <View style={[styles.knobDot, { backgroundColor: online ? '#fff' : colors.text_muted }]} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function EarnTile({ label, amount }) {
  return (
    <View style={styles.earnTile}>
      <Text style={styles.earnLabel}>{label}</Text>
      <Text style={styles.earnAmt}>PKR {amount.toLocaleString()}</Text>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const [online, setOnline] = useState(true);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.hi}>Hi, {engineer.name.split(' ')[0]} 👋</Text>
            <Text style={styles.sub}>{engineer.trade}</Text>
          </View>
          <Pressable
            style={styles.simBtn}
            onPress={() => navigation.navigate('JobAlert')}
          >
            <Ionicons name="flash" size={14} color={colors.warning} />
            <Text style={styles.simTxt}>Simulate Job</Text>
          </Pressable>
        </View>

        <AvailabilityToggle online={online} onToggle={() => setOnline((o) => !o)} />

        <Text style={styles.section}>Earnings</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
          <EarnTile label="Today" amount={earnings.today} />
          <EarnTile label="This Week" amount={earnings.week} />
          <EarnTile label="This Month" amount={earnings.month} />
        </ScrollView>

        <View style={styles.ratingCard}>
          <View style={styles.ratingBorder} />
          <View style={{ flex: 1, padding: spacing.lg }}>
            <Text style={styles.ratingNum}>{engineer.rating}</Text>
            <StarRating rating={engineer.rating} size={16} showNumber={false} />
            <Text style={styles.ratingSub}>{engineer.totalJobs} reviews</Text>
          </View>
          <View style={styles.trophy}>
            <MaterialCommunityIcons name="trophy" size={34} color={colors.gold} />
          </View>
        </View>

        <Text style={styles.section}>Active Job</Text>
        <View style={styles.activeJob}>
          <View style={styles.activeTop}>
            <Text style={styles.activeTitle}>{job.title}</Text>
            <StatusChip status={job.status} size="sm" />
          </View>
          <Text style={styles.activeMeta}>#{job.id} · {job.address}</Text>
          <PrimaryButton
            title="View Job"
            variant="solid"
            icon="arrow-forward"
            style={{ marginTop: spacing.md }}
            onPress={() => navigation.navigate('ActiveJob')}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  hi: { color: colors.text_primary, fontSize: font.h2, fontWeight: '800' },
  sub: { color: colors.text_secondary, fontSize: 14, marginTop: 3 },
  simBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.bg_card, paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.warning,
  },
  simTxt: { color: colors.warning, fontSize: 12, fontWeight: '700' },
  toggleWrap: { borderRadius: radius.xl, marginBottom: spacing.xl },
  toggle: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderRadius: radius.xl, padding: spacing.lg,
  },
  toggleIcon: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  toggleStatus: { fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },
  toggleHint: { fontSize: 12, marginTop: 3 },
  knob: { width: 44, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.25)', padding: 3, justifyContent: 'center' },
  knobDot: { width: 20, height: 20, borderRadius: 10 },
  section: { color: colors.text_primary, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md, marginTop: spacing.sm },
  earnTile: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, minWidth: 150, borderWidth: 1, borderColor: colors.border,
  },
  earnLabel: { color: colors.text_secondary, fontSize: 13 },
  earnAmt: { color: colors.text_primary, fontSize: 20, fontWeight: '800', marginTop: 8 },
  ratingCard: {
    flexDirection: 'row', backgroundColor: colors.bg_card, borderRadius: radius.lg,
    overflow: 'hidden', marginTop: spacing.lg, marginBottom: spacing.sm,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  ratingBorder: { width: 4, alignSelf: 'stretch', backgroundColor: colors.purple_light },
  ratingNum: { color: colors.text_primary, fontSize: 32, fontWeight: '800' },
  ratingSub: { color: colors.text_muted, fontSize: 13, marginTop: 6 },
  trophy: { paddingRight: spacing.lg },
  activeJob: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  activeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  activeTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', flex: 1 },
  activeMeta: { color: colors.text_muted, fontSize: 13, marginTop: 6 },
});
