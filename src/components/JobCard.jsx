import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import StatusChip from './StatusChip';

const TRADE_ICON = {
  Plumber: 'pipe-wrench',
  Plumbing: 'pipe-wrench',
  Electrician: 'flash',
  AC: 'air-conditioner',
  Carpenter: 'hammer-screwdriver',
  Painter: 'format-paint',
  General: 'tools',
};

export default function JobCard({ job, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.iconBox}>
        <MaterialCommunityIcons
          name={TRADE_ICON[job.trade] || 'tools'}
          size={22}
          color={colors.purple_light}
        />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{job.title}</Text>
        <Text style={styles.meta}>#{job.id} · {job.date}</Text>
        <View style={{ marginTop: 6 }}>
          <StatusChip status={job.status} size="sm" />
        </View>
      </View>
      {job.amount != null && (
        <Text style={styles.amount}>PKR {job.amount.toLocaleString()}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.purple_dim,
    alignItems: 'center', justifyContent: 'center',
  },
  body: { flex: 1 },
  title: { color: colors.text_primary, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.text_muted, fontSize: 12, marginTop: 2 },
  amount: { color: colors.success, fontSize: 14, fontWeight: '800' },
});
