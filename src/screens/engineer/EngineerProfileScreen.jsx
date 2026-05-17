import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Avatar from '../../components/Avatar';
import VerifiedBadge from '../../components/VerifiedBadge';
import StarRating from '../../components/StarRating';
import { colors, spacing, radius, font } from '../../theme';
import { engineer, reviews } from '../../mock/data';

const ROWS = [
  { icon: 'document-text-outline', label: 'My Documents' },
  { icon: 'card-outline', label: 'Payout Account' },
  { icon: 'star-outline', label: 'My Reviews' },
  { icon: 'help-circle-outline', label: 'Help & Support' },
];

export default function EngineerProfileScreen({ navigation }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.head}>
          <Avatar name={engineer.name} size={88} />
          <Text style={styles.name}>{engineer.name}</Text>
          <Text style={styles.trade}>{engineer.trade}</Text>
          <View style={{ marginTop: spacing.sm }}>
            <VerifiedBadge size="lg" />
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{engineer.rating}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{engineer.totalJobs}</Text>
            <Text style={styles.statLabel}>Jobs</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{engineer.yearsExp} yr</Text>
            <Text style={styles.statLabel}>Experience</Text>
          </View>
        </View>

        <View style={styles.list}>
          {ROWS.map((r, i) => (
            <Pressable key={r.label} style={[styles.row, i < ROWS.length - 1 && styles.rowBorder]}>
              <Ionicons name={r.icon} size={20} color={colors.purple_light} />
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.text_muted} />
            </Pressable>
          ))}
        </View>

        <Pressable
          style={styles.logout}
          onPress={() => navigation.getParent()?.getParent()?.navigate('RoleSelector')}
        >
          <Ionicons name="swap-horizontal" size={18} color={colors.purple_light} />
          <Text style={styles.logoutTxt}>Switch Role</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  head: { alignItems: 'center', marginBottom: spacing.lg },
  name: { color: colors.text_primary, fontSize: 20, fontWeight: '800', marginTop: spacing.md },
  trade: { color: colors.text_secondary, fontSize: 14, marginTop: 3 },
  statsRow: {
    flexDirection: 'row', backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { color: colors.text_primary, fontSize: 20, fontWeight: '800' },
  statLabel: { color: colors.text_muted, fontSize: 12, marginTop: 4 },
  list: { backgroundColor: colors.bg_card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { flex: 1, color: colors.text_primary, fontSize: 15, fontWeight: '600' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xl, padding: spacing.md },
  logoutTxt: { color: colors.purple_light, fontSize: 15, fontWeight: '700' },
});
