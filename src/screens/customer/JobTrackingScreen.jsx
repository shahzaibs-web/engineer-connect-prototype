import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import EngineerCard from '../../components/EngineerCard';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { engineer, job } from '../../mock/data';

const STEPS = [
  { key: 'accepted', label: 'Accepted', icon: 'checkmark' },
  { key: 'en_route', label: 'En Route', icon: 'navigate' },
  { key: 'in_progress', label: 'In Progress', icon: 'construct' },
  { key: 'completed', label: 'Done', icon: 'flag' },
];

function MapMock() {
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 1800, useNativeDriver: true })
    ).start();
  }, []);
  const scale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.6] });
  const opacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });

  return (
    <View style={styles.map}>
      {/* faux streets */}
      {[80, 170, 260].map((t) => (
        <View key={`h${t}`} style={[styles.street, { top: t, left: 0, right: 0, height: 14 }]} />
      ))}
      {[60, 180, 300].map((l) => (
        <View key={`v${l}`} style={[styles.street, { left: l, top: 0, bottom: 0, width: 14 }]} />
      ))}
      <View style={styles.routeLine} />

      {/* customer pin */}
      <View style={[styles.pin, { bottom: 60, right: 70 }]}>
        <View style={styles.custPin}>
          <Ionicons name="home" size={14} color="#fff" />
        </View>
        <Text style={styles.pinLabel}>You</Text>
      </View>

      {/* engineer pin with pulse */}
      <View style={[styles.pin, { top: 70, left: 60 }]}>
        <Animated.View style={[styles.pulseRing, { transform: [{ scale }], opacity }]} />
        <View style={styles.engPin}>
          <MaterialCommunityIcons name="van-utility" size={16} color="#fff" />
        </View>
        <Text style={styles.pinLabel}>{engineer.name.split(' ')[0]}</Text>
      </View>

      <View style={styles.etaPill}>
        <Ionicons name="time" size={13} color="#fff" />
        <Text style={styles.etaPillTxt}>{engineer.eta} away</Text>
      </View>
    </View>
  );
}

export default function JobTrackingScreen({ navigation }) {
  const activeIndex = STEPS.findIndex((s) => s.key === job.status);

  return (
    <Screen edges={['top']}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text_primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Track Job · #{job.id}</Text>
        <View style={styles.backBtn} />
      </View>

      <MapMock />

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.stepper}>
          {STEPS.map((s, i) => {
            const done = i <= activeIndex;
            const current = i === activeIndex;
            return (
              <React.Fragment key={s.key}>
                <View style={styles.step}>
                  <View
                    style={[
                      styles.stepDot,
                      done && styles.stepDotDone,
                      current && styles.stepDotCurrent,
                    ]}
                  >
                    <Ionicons
                      name={s.icon}
                      size={13}
                      color={done ? '#fff' : colors.text_muted}
                    />
                  </View>
                  <Text style={[styles.stepLabel, current && { color: colors.purple_light, fontWeight: '800' }]}>
                    {s.label}
                  </Text>
                </View>
                {i < STEPS.length - 1 && (
                  <View style={[styles.stepBar, i < activeIndex && styles.stepBarDone]} />
                )}
              </React.Fragment>
            );
          })}
        </View>

        <EngineerCard
          engineer={engineer}
          large
          onPress={() => navigation.navigate('EngineerProfile')}
        />

        <View style={styles.actionRow}>
          <View style={{ flex: 1 }}>
            <PrimaryButton title="Call" variant="outline" icon="call" />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton title="Chat" variant="solid" icon="chatbubble-ellipses" />
          </View>
        </View>

        <PrimaryButton
          title="Proceed to Payment"
          variant="success"
          icon="card"
          style={{ marginTop: spacing.sm }}
          onPress={() => navigation.navigate('Payment')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', color: colors.text_primary, fontSize: 17, fontWeight: '700' },
  map: {
    flex: 1,
    backgroundColor: '#12122B',
    overflow: 'hidden',
  },
  street: { position: 'absolute', backgroundColor: '#1C1C3A' },
  routeLine: {
    position: 'absolute',
    top: 90, left: 78, width: 200, height: 4,
    backgroundColor: colors.purple_light,
    transform: [{ rotate: '38deg' }],
    borderRadius: 2,
  },
  pin: { position: 'absolute', alignItems: 'center' },
  custPin: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blue,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  engPin: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.purple,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  pulseRing: {
    position: 'absolute', top: 0, width: 38, height: 38, borderRadius: 19,
    backgroundColor: colors.purple_light,
  },
  pinLabel: {
    color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  etaPill: {
    position: 'absolute', top: spacing.md, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.purple, paddingVertical: 7, paddingHorizontal: 14,
    borderRadius: radius.full,
  },
  etaPillTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
  sheet: {
    backgroundColor: colors.bg_card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  handle: {
    width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border,
    alignSelf: 'center', marginBottom: spacing.xs,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  step: { alignItems: 'center', width: 64 },
  stepDot: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.bg_elevated,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border,
  },
  stepDotDone: { backgroundColor: colors.purple, borderColor: colors.purple },
  stepDotCurrent: { backgroundColor: colors.purple_light, borderColor: colors.purple_light },
  stepLabel: { color: colors.text_muted, fontSize: 11, marginTop: 5, fontWeight: '600' },
  stepBar: { flex: 1, height: 2, backgroundColor: colors.border, marginBottom: 18 },
  stepBarDone: { backgroundColor: colors.purple },
  actionRow: { flexDirection: 'row', gap: spacing.md },
});
