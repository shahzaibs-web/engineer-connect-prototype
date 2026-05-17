import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

const VARIANTS = {
  pending:     { label: 'Pending',     icon: 'time-outline',         fg: colors.warning, bg: 'rgba(243,156,18,0.15)' },
  accepted:    { label: 'Accepted',    icon: 'checkmark-circle-outline', fg: colors.purple_light, bg: 'rgba(123,77,184,0.18)' },
  en_route:    { label: 'En Route',    icon: 'navigate',             fg: colors.blue, bg: 'rgba(59,130,246,0.16)' },
  in_progress: { label: 'In Progress', icon: 'construct',            fg: colors.orange, bg: 'rgba(230,126,34,0.16)' },
  completed:   { label: 'Completed',   icon: 'checkmark-done',       fg: colors.success, bg: colors.success_dim },
};

export default function StatusChip({ status = 'pending', size = 'md' }) {
  const v = VARIANTS[status] || VARIANTS.pending;
  const sm = size === 'sm';
  return (
    <View style={[styles.chip, { backgroundColor: v.bg, paddingVertical: sm ? 3 : 5, paddingHorizontal: sm ? 8 : 11 }]}>
      <Ionicons name={v.icon} size={sm ? 12 : 14} color={v.fg} />
      <Text style={[styles.label, { color: v.fg, fontSize: sm ? 11 : 12.5 }]}>{v.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  label: { fontWeight: '700', letterSpacing: 0.2 },
});
