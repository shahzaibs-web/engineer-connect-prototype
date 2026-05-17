import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Easing } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { triageMessages, triageBrief } from '../../mock/data';

function Bubble({ msg, index }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, {
      toValue: 1,
      duration: 350,
      delay: index * 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, []);
  const translateY = a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const isAI = msg.role === 'ai';
  return (
    <Animated.View
      style={[
        styles.row,
        { opacity: a, transform: [{ translateY }] },
        isAI ? styles.rowAI : styles.rowUser,
      ]}
    >
      {isAI && (
        <View style={styles.avatar}>
          <MaterialCommunityIcons name="wrench" size={15} color="#fff" />
        </View>
      )}
      <View style={[styles.bubble, isAI ? styles.bubbleAI : styles.bubbleUser]}>
        <Text style={[styles.bubbleTxt, !isAI && { color: '#fff' }]}>{msg.text}</Text>
      </View>
    </Animated.View>
  );
}

function BriefCard({ navigation }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, {
      toValue: 1,
      duration: 500,
      delay: 2500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);
  const translateY = a.interpolate({ inputRange: [0, 1], outputRange: [120, 0] });
  return (
    <Animated.View style={{ opacity: a, transform: [{ translateY }] }}>
      <View style={styles.brief}>
        <View style={styles.briefBorder} />
        <View style={{ flex: 1, padding: spacing.md }}>
          <View style={styles.briefHead}>
            <MaterialCommunityIcons name="clipboard-check" size={18} color={colors.success} />
            <Text style={styles.briefTitle}>Job Brief</Text>
            <View style={styles.sevChip}>
              <Text style={styles.sevTxt}>{triageBrief.severity}</Text>
            </View>
          </View>
          <Row label="Fault" value={triageBrief.faultType} />
          <Row label="Location" value={triageBrief.location} />
          <Row label="Est. duration" value={triageBrief.estimatedDuration} />
          <Row label="Cost range" value={triageBrief.costRange} highlight />
        </View>
      </View>
      <PrimaryButton
        title="Post This Job"
        variant="success"
        icon="checkmark-circle"
        style={{ marginTop: spacing.md }}
        onPress={() => navigation.navigate('JobTracking')}
      />
    </Animated.View>
  );
}

function Row({ label, value, highlight }) {
  return (
    <View style={styles.briefRow}>
      <Text style={styles.briefLabel}>{label}</Text>
      <Text style={[styles.briefVal, highlight && { color: colors.success, fontWeight: '800' }]}>
        {value}
      </Text>
    </View>
  );
}

export default function TriageChatScreen({ navigation, route }) {
  const scrollRef = useRef(null);
  const [showBrief, setShowBrief] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowBrief(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <Screen>
      <ScreenHeader
        title="AI Triage"
        subtitle={route?.params?.trade || 'Plumbing'}
        onBack={() => navigation.goBack()}
        right={<MaterialCommunityIcons name="robot-happy" size={20} color={colors.purple_light} />}
      />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text style={styles.introTxt}>
            Our AI is asking a few quick questions to understand the issue.
          </Text>
        </View>
        {triageMessages.map((m, i) => (
          <Bubble key={i} msg={m} index={i} />
        ))}
        {showBrief && <BriefCard navigation={navigation} />}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', marginBottom: spacing.lg },
  introTxt: { color: colors.text_muted, fontSize: 12, textAlign: 'center' },
  row: { flexDirection: 'row', marginBottom: spacing.md, alignItems: 'flex-end', gap: 8 },
  rowAI: { justifyContent: 'flex-start' },
  rowUser: { justifyContent: 'flex-end' },
  avatar: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: colors.purple,
    alignItems: 'center', justifyContent: 'center',
  },
  bubble: { maxWidth: '76%', paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.lg },
  bubbleAI: { backgroundColor: colors.bg_card, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: colors.purple, borderBottomRightRadius: 4 },
  bubbleTxt: { color: colors.text_primary, fontSize: 14, lineHeight: 20 },
  brief: {
    flexDirection: 'row',
    backgroundColor: colors.bg_elevated,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  briefBorder: { width: 4, backgroundColor: colors.success },
  briefHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md },
  briefTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '800', flex: 1 },
  sevChip: { backgroundColor: 'rgba(243,156,18,0.18)', paddingVertical: 3, paddingHorizontal: 10, borderRadius: radius.full },
  sevTxt: { color: colors.warning, fontSize: 12, fontWeight: '700' },
  briefRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border },
  briefLabel: { color: colors.text_secondary, fontSize: 13 },
  briefVal: { color: colors.text_primary, fontSize: 13, fontWeight: '700' },
});
