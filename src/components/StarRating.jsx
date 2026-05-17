import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export default function StarRating({
  rating = 0,
  reviewCount,
  size = 16,
  showNumber = true,
}) {
  const stars = [1, 2, 3, 4, 5].map((i) => {
    const filled = rating >= i;
    const half = !filled && rating >= i - 0.5;
    return (
      <Ionicons
        key={i}
        name={filled ? 'star' : half ? 'star-half' : 'star-outline'}
        size={size}
        color={filled || half ? colors.gold : colors.text_muted}
        style={{ marginRight: 2 }}
      />
    );
  });

  return (
    <View style={styles.row}>
      {stars}
      {showNumber && (
        <Text style={[styles.num, { fontSize: size * 0.85 }]}>
          {rating.toFixed(1)}
        </Text>
      )}
      {reviewCount != null && (
        <Text style={[styles.count, { fontSize: size * 0.8 }]}>
          ({reviewCount} reviews)
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  num: { color: colors.text_primary, fontWeight: '700', marginLeft: 6 },
  count: { color: colors.text_secondary, marginLeft: 6 },
});
