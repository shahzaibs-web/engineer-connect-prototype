import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

export default function Avatar({ name, size = 56, fontSize }) {
  return (
    <View
      style={[
        styles.av,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={[styles.txt, { fontSize: fontSize || size * 0.38 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  av: {
    backgroundColor: colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.purple_light,
  },
  txt: { color: '#fff', fontWeight: '800', letterSpacing: 0.5 },
});
