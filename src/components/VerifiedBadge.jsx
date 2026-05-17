import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

const SIZES = {
  sm: { icon: 12, font: 10, padV: 2, padH: 6, gap: 3 },
  md: { icon: 15, font: 12, padV: 4, padH: 9, gap: 4 },
  lg: { icon: 19, font: 14, padV: 6, padH: 12, gap: 6 },
};

export default function VerifiedBadge({ size = 'md', label = 'Verified' }) {
  const s = SIZES[size] || SIZES.md;
  return (
    <View
      style={[
        styles.wrap,
        { paddingVertical: s.padV, paddingHorizontal: s.padH, gap: s.gap },
      ]}
    >
      <MaterialCommunityIcons name="shield-check" size={s.icon} color={colors.success} />
      <Text style={[styles.label, { fontSize: s.font }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success_dim,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(46,204,113,0.4)',
    alignSelf: 'flex-start',
  },
  label: { color: colors.success, fontWeight: '700', letterSpacing: 0.2 },
});
