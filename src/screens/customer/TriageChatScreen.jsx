import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Easing, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase, hasSupabaseConfig } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Triage');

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

function BriefCard({ navigation, brief }) {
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
              <Text style={styles.sevTxt}>{brief?.severity || 'Moderate'}</Text>
            </View>
          </View>
          <Row label="Fault" value={brief?.faultType || 'Unknown issue'} />
          <Row label="Location" value={brief?.location || 'Assigned site'} />
          <Row label="Est. duration" value={brief?.estimatedDuration || '45 mins'} />
          <Row label="Cost range" value={brief?.costRange || 'PKR —'} highlight />
        </View>
      </View>
      <PrimaryButton
        title="Post This Job"
        variant="success"
        icon="checkmark-circle"
        style={{ marginTop: spacing.md }}
        onPress={brief?.onPost}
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
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Tell me what is going on, and I will narrow it down.' },
  ]);
  const [showBrief, setShowBrief] = useState(false);
  const [brief, setBrief] = useState(null);
  const [briefDraft, setBriefDraft] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [posting, setPosting] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const tradeType = route?.params?.trade || 'Plumber';

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      try {
        logger.info('load_profile_start');
        const { data: { user } } = await supabase.auth.getUser();
        if (!mounted) return;

        if (!user) {
          logger.warn('load_profile_no_user');
          setLoadingProfile(false);
          return;
        }

        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (mounted) {
          logger.info('load_profile_success', { userId: user.id, hasProfile: Boolean(data) });
          setProfile(data || { id: user.id });
        }
      } catch (err) {
        logger.error('load_profile_failed', { error: err });
      } finally {
        if (mounted) setLoadingProfile(false);
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      Alert.alert(
        'Configuration required',
        'Supabase URL and anon key missing. Triage will not function until EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set in the environment.'
      );
    }
  }, []);

  const parseAmount = (costRange) => {
    const match = String(costRange || '').match(/\d[\d,]*/);
    return match ? Number(match[0].replace(/,/g, '')) : 1800;
  };

  const handlePostJob = async () => {
    if (!briefDraft || posting) return;

    try {
      setPosting(true);
      logger.info('post_job_attempt', { trade: tradeType, hasBrief: Boolean(briefDraft) });
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        logger.warn('post_job_no_user');
        Alert.alert('Error', 'Please log in again to post this job.');
        return;
      }

      const payload = {
        customer_id: user.id,
        title: briefDraft.faultType || `${tradeType} request`,
        trade: tradeType,
        status: 'pending',
        address: briefDraft.address || profile?.address || 'G-10 Markaz, Islamabad',
        quoted_amount: parseAmount(briefDraft.costRange),
        triage_brief: briefDraft,
      };

      logger.debug('post_job_payload', { payload });

      const { data, error } = await supabase
        .from('jobs')
        .insert([payload])
        .select()
        .single();

      logger.debug('post_job_response', { data, error });

      if (error) {
        logger.error('post_job_failed', { error, payload });
        throw error;
      }

      if (data) {
        logger.info('post_job_success', { jobId: data.id, trade: data.trade });
        navigation.navigate('CustomerTabs', { screen: 'Home' });
      }
    } catch (err) {
      logger.error('post_job_exception', { error: err });
      Alert.alert('Error', err.message || 'Unable to post job');
    } finally {
      setPosting(false);
    }
  };

  const handleSendMessage = async () => {
    const text = input.trim();
    if (!hasSupabaseConfig) {
      Alert.alert('Disabled', 'Triage is disabled: missing Supabase configuration.');
      return;
    }

    if (!text || sending) return;

    logger.info('triage_message_send', { trade: tradeType, messageLength: text.length, messageCount: messages.length + 1 });
    const updatedMessages = [...messages, { role: 'user', text }];
    setMessages(updatedMessages);
    setInput('');
    setSending(true);

    try {
      const { data, error } = await supabase.functions.invoke('gemini-triage', {
        body: {
          messages: updatedMessages,
          trade: tradeType,
        },
      });

      logger.debug('triage_ai_response', { data, error });

      if (error) throw error;

      if (data?.status === 'question' && data.text) {
        logger.info('triage_ai_question', { text: data.text });
        setMessages((prev) => [...prev, { role: 'ai', text: data.text }]);
      }

      if (data?.status === 'complete' && data.brief) {
        logger.info('triage_ai_complete', { brief: data.brief });
        setBrief(data.brief);
        setBriefDraft({
          ...data.brief,
          address: profile?.address || '',
        });
        setShowBrief(true);
      }
    } catch (err) {
      logger.error('triage_message_failed', { error: err });
      Alert.alert('Error', err.message || 'Unable to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title="AI Triage"
        subtitle={tradeType}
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
        {messages.map((m, i) => (
          <Bubble key={i} msg={m} index={i} />
        ))}
        {showBrief && (
          <View style={styles.briefEditor}>
            <View style={styles.briefEditorHead}>
              <MaterialCommunityIcons name="clipboard-edit-outline" size={18} color={colors.success} />
              <Text style={styles.briefEditorTitle}>Review your job brief</Text>
            </View>
            <Text style={styles.briefEditorSub}>Edit anything below before posting the job.</Text>

            <Field label="Fault type" value={briefDraft?.faultType} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, faultType: value }))} />
            <Field label="Location" value={briefDraft?.location} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, location: value }))} multiline />
            <Field label="Severity" value={briefDraft?.severity} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, severity: value }))} />
            <Field label="Estimated duration" value={briefDraft?.estimatedDuration} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, estimatedDuration: value }))} />
            <Field label="Cost range" value={briefDraft?.costRange} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, costRange: value }))} />
            <Field label="Address" value={briefDraft?.address} onChangeText={(value) => setBriefDraft((prev) => ({ ...prev, address: value }))} multiline />

            <PrimaryButton
              title={posting ? 'Posting...' : 'Post This Job'}
              variant="success"
              icon="checkmark-circle"
              style={{ marginTop: spacing.md }}
              onPress={handlePostJob}
              disabled={posting || loadingProfile}
            />
          </View>
        )}
      </ScrollView>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          placeholder="Type answer..."
          placeholderTextColor={colors.text_muted}
          value={input}
          onChangeText={setInput}
        />
        <Pressable style={styles.sendBtn} onPress={handleSendMessage} disabled={sending}>
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={18} color="#fff" />
          )}
        </Pressable>
      </View>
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
  composer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg_primary,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bg_input,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.text_primary,
  },
  sendBtn: {
    width: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  briefEditor: {
    backgroundColor: colors.bg_elevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  briefEditorHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  briefEditorTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '800' },
  briefEditorSub: { color: colors.text_muted, fontSize: 12, marginTop: 4, marginBottom: spacing.md },
  fieldWrap: { marginBottom: spacing.sm },
  fieldLabel: { color: colors.text_secondary, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  fieldInput: {
    backgroundColor: colors.bg_input,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.text_primary,
  },
});

function Field({ label, value, onChangeText, multiline }) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, multiline && { minHeight: 62, textAlignVertical: 'top' }]}
        value={value || ''}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholder={label}
        placeholderTextColor={colors.text_muted}
      />
    </View>
  );
}
