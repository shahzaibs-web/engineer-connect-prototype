import React from 'react';
import { Text, StyleSheet, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

const VARIANTS = {
  solid:   { bg: colors.purple,  fg: '#fff', border: colors.purple },
  success: { bg: colors.success, fg: '#fff', border: colors.success },
  danger:  { bg: colors.danger,  fg: '#fff', border: colors.danger },
  outline: { bg: 'transparent',  fg: colors.purple_light, border: colors.purple_light },
};

export default function PrimaryButton({
  title,
  onPress,
  variant = 'solid',
  icon,
  disabled = false,
  height = 54,
  style,
}) {
  const v = VARIANTS[variant] || VARIANTS.solid;
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          height,
          backgroundColor: v.bg,
          borderColor: v.border,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <View style={styles.inner}>
        {icon && <Ionicons name={icon} size={19} color={v.fg} />}
        <Text style={[styles.text, { color: v.fg }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: '100%',
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  text: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
});
