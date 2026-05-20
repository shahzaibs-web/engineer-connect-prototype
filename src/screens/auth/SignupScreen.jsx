import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import * as DocumentPicker from 'expo-document-picker';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger, maskEmail } from '../../utils/logger';

const logger = createLogger('Auth/Signup');

const TRADES = ['Plumber', 'Electrician', 'AC & Cooling', 'Carpenter', 'Painter', 'General'];
const CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];

function Field({ label, icon, children }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <Ionicons name={icon} size={18} color={colors.text_muted} />
        {children}
      </View>
    </>
  );
}

export default function SignupScreen({ navigation, route }) {
  const role = route?.params?.role || 'customer';
  const accent = role === 'engineer' ? colors.success : colors.purple;

  const [agree, setAgree] = useState(true);
  const [docs, setDocs] = useState({ front: null, back: null, selfie: null });
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      name: '',
      phone: '',
      password: '',
      trade: 'Plumber',
      cnic: '',
      city: 'Islamabad',
      address: '',
      experience: '',
    },
  });

  // engineer onboarding fields
  const uploadDoc = async (k) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const file = result.assets[0];
      setDocs((d) => ({ ...d, [k]: file }));
      logger.info('signup_doc_selected', { type: k, name: file.name, size: file.size || null });
    } catch (err) {
      logger.error('signup_doc_select_failed', { type: k, error: err });
      Alert.alert('Document', 'Unable to select file.');
    }
  };
  const trade = watch('trade');
  const city = watch('city');

  const handleSignup = async ({ email, password, name, phone, trade: selectedTrade, cnic, city: selectedCity, address, experience }) => {
    if (!['customer', 'engineer'].includes(role)) {
      logger.warn('invalid_role_selected', { role });
      Alert.alert('Sign up', 'Invalid role selected.');
      return;
    }

    if (role === 'engineer' && (!docs.front || !docs.back || !docs.selfie)) {
      Alert.alert('Documents required', 'Upload CNIC front, CNIC back, and selfie.');
      return;
    }

    logger.info('signup_attempt', {
      email: maskEmail(email),
      role,
      trade: role === 'engineer' ? selectedTrade : null,
      city: selectedCity,
    });

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      logger.error('auth_signup_failed', { email: maskEmail(email), error: authError });
      Alert.alert('Sign up failed', authError.message);
      return;
    }

    logger.info('auth_signup_success', { userId: authData?.user?.id, session: Boolean(authData?.session) });

    if (authData?.user?.id) {
      try {
        const profilePayload = {
          id: authData.user.id,
          name,
          phone,
          role,
          trade: role === 'engineer' ? selectedTrade : null,
          cnic: role === 'engineer' ? cnic : null,
          city: selectedCity,
          address,
          experience_years: role === 'engineer' ? Number(experience || 0) : null,
          is_online: role === 'engineer',
        };

        logger.debug('profile_insert_attempt', { userId: authData.user.id, payload: profilePayload });

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .insert([profilePayload])
          .select()
          .single();

        if (profileError) {
          logger.error('profile_insert_failed', { userId: authData.user.id, error: profileError });
          Alert.alert('Profile failed', profileError.message);
          return;
        }

        logger.info('profile_insert_success', { userId: authData.user.id, profileId: profileData?.id || null });

        if (role === 'customer') {
          logger.info('navigate_app', { target: 'CustomerApp' });
          navigation.replace('CustomerApp');
        } else {
          logger.info('navigate_app', { target: 'EngineerApp' });
          navigation.replace('EngineerApp');
        }
      } catch (err) {
        logger.error('signup_exception', { email: maskEmail(email), error: err });
        Alert.alert('Sign up failed', err.message || 'Unable to create profile');
      }
    } else {
      // If user object is not returned (email confirm flows), instruct the user
      logger.warn('signup_pending_confirmation', { email: maskEmail(email), role });
      Alert.alert('Check email', 'Sign-up started. Confirm email before profile completion.');
      navigation.navigate('Login', { role });
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Create Account" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>
            {role === 'engineer' ? 'Join as an engineer' : 'Create your account'}
          </Text>
          <Text style={styles.sub}>
            {role === 'engineer'
              ? 'Start receiving jobs near you.'
              : 'Book trusted home services in minutes.'}
          </Text>

          <Text style={styles.label}>Email</Text>
          <Controller
            control={control}
            name="email"
            rules={{ required: 'Email required' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={[styles.inputWrap, errors.email && styles.inputWrapError]}>
                <Ionicons name="mail-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. ahmed@email.com"
                  placeholderTextColor={colors.text_muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          {errors.email ? <Text style={styles.errorText}>{errors.email.message}</Text> : null}

          <Field label="Full name" icon="person-outline">
            <Controller
              control={control}
              name="name"
              rules={{ required: 'Name required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Ahmed Raza"
                  placeholderTextColor={colors.text_muted}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />
          </Field>
          {errors.name ? <Text style={styles.errorText}>{errors.name.message}</Text> : null}

          <Text style={styles.label}>Phone number</Text>
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.inputWrap}>
                <Text style={styles.cc}>+92</Text>
                <TextInput
                  style={styles.input}
                  placeholder="300 1234567"
                  placeholderTextColor={colors.text_muted}
                  keyboardType="phone-pad"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              </View>
            )}
          />

          <Field label="Password" icon="lock-closed-outline">
            <Controller
              control={control}
              name="password"
              rules={{ required: 'Password required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="Create a password"
                  placeholderTextColor={colors.text_muted}
                  secureTextEntry
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />
          </Field>
          {errors.password ? <Text style={styles.errorText}>{errors.password.message}</Text> : null}

          {role === 'engineer' && (
            <>
              <View style={styles.sectionDivider}>
                <Text style={styles.sectionTitle}>Verification details</Text>
                <Text style={styles.sectionHint}>Required to get verified and receive jobs</Text>
              </View>

              <Text style={styles.label}>CNIC number</Text>
              <Controller
                control={control}
                name="cnic"
                rules={role === 'engineer' ? { required: 'CNIC required' } : undefined}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrap, errors.cnic && styles.inputWrapError]}>
                    <Ionicons name="card-outline" size={18} color={colors.text_muted} />
                    <TextInput
                      style={styles.input}
                      placeholder="35202-1234567-8"
                      placeholderTextColor={colors.text_muted}
                      keyboardType="numbers-and-punctuation"
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                    />
                  </View>
                )}
              />
              {errors.cnic ? <Text style={styles.errorText}>{errors.cnic.message}</Text> : null}

              <Text style={styles.label}>Your trade</Text>
              <View style={styles.trades}>
                {TRADES.map((t) => {
                  const on = trade === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setValue('trade', t)}
                      style={[styles.tradeChip, on && { backgroundColor: accent, borderColor: accent }]}
                    >
                      <Text style={[styles.tradeTxt, on && { color: '#fff' }]}>{t}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Years of experience</Text>
              <Controller
                control={control}
                name="experience"
                rules={role === 'engineer' ? { required: 'Experience required' } : undefined}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrap, errors.experience && styles.inputWrapError]}>
                    <Ionicons name="briefcase-outline" size={18} color={colors.text_muted} />
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 6"
                      placeholderTextColor={colors.text_muted}
                      keyboardType="number-pad"
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                    />
                  </View>
                )}
              />
              {errors.experience ? <Text style={styles.errorText}>{errors.experience.message}</Text> : null}

              <Text style={styles.label}>City</Text>
              <View style={styles.trades}>
                {CITIES.map((c) => {
                  const on = city === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setValue('city', c)}
                      style={[styles.tradeChip, on && { backgroundColor: accent, borderColor: accent }]}
                    >
                      <Text style={[styles.tradeTxt, on && { color: '#fff' }]}>{c}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Address / service area</Text>
              <Controller
                control={control}
                name="address"
                rules={role === 'engineer' ? { required: 'Address required' } : undefined}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrap, styles.inputWrapMultiline, errors.address && styles.inputWrapError]}>
                    <Ionicons name="location-outline" size={18} color={colors.text_muted} />
                    <TextInput
                      style={[styles.input, { height: 64, textAlignVertical: 'top' }]}
                      placeholder="House / street / sector, e.g. House 14, St 5, G-10/2"
                      placeholderTextColor={colors.text_muted}
                      multiline
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                    />
                  </View>
                )}
              />
              {errors.address ? <Text style={styles.errorText}>{errors.address.message}</Text> : null}

              <Text style={styles.label}>Upload documents</Text>
              <View style={styles.docRow}>
                {[
                  { k: 'front', label: 'CNIC Front', icon: 'card-outline' },
                  { k: 'back', label: 'CNIC Back', icon: 'card-outline' },
                  { k: 'selfie', label: 'Selfie', icon: 'camera-outline' },
                ].map((d) => {
                  const selectedFile = docs[d.k];
                  const done = Boolean(selectedFile);
                  return (
                    <Pressable key={d.k} style={styles.docTile} onPress={() => uploadDoc(d.k)}>
                      {done ? (
                        <>
                          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                          <Text style={[styles.docTxt, { color: colors.success }]} numberOfLines={1}>
                            {selectedFile?.name || 'Uploaded'}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Ionicons name={d.icon} size={22} color={colors.text_muted} />
                          <Text style={styles.docTxt}>{d.label}</Text>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          <Pressable style={styles.agree} onPress={() => setAgree((a) => !a)}>
            <Ionicons
              name={agree ? 'checkbox' : 'square-outline'}
              size={20}
              color={agree ? accent : colors.text_muted}
            />
            <Text style={styles.agreeTxt}>
              I agree to the Terms of Service & Privacy Policy
            </Text>
          </Pressable>

          <PrimaryButton
            title="Create Account"
            variant={role === 'engineer' ? 'success' : 'solid'}
            icon="checkmark-circle"
            style={{ marginTop: spacing.lg }}
            onPress={handleSubmit(handleSignup)}
            disabled={!agree || isSubmitting}
          />

          <View style={styles.footer}>
            <Text style={styles.footerTxt}>Already have an account? </Text>
            <Pressable onPress={() => navigation.navigate('Login', { role })}>
              <Text style={[styles.footerLink, { color: accent }]}>Log in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text_primary, fontSize: 26, fontWeight: '800' },
  sub: { color: colors.text_secondary, fontSize: 14, marginTop: 6, marginBottom: spacing.lg },
  label: { color: colors.text_secondary, fontSize: 13, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.md },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.bg_input, borderRadius: radius.lg,
    paddingHorizontal: spacing.md, height: 52,
    borderWidth: 1, borderColor: colors.border,
  },
  inputWrapError: { borderColor: colors.error || '#ff5a5f' },
  inputWrapMultiline: { height: undefined, alignItems: 'flex-start', paddingVertical: spacing.sm },
  cc: { color: colors.text_secondary, fontSize: 15, fontWeight: '700' },
  input: { flex: 1, color: colors.text_primary, fontSize: 15 },
  errorText: { color: colors.error || '#ff5a5f', fontSize: 12, marginTop: 6 },
  sectionDivider: {
    marginTop: spacing.xl, marginBottom: spacing.xs,
    borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg,
  },
  sectionTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '800' },
  sectionHint: { color: colors.text_muted, fontSize: 12, marginTop: 3 },
  docRow: { flexDirection: 'row', gap: spacing.sm },
  docTile: {
    flex: 1, height: 84, borderRadius: radius.lg,
    backgroundColor: colors.bg_card, borderWidth: 1.5, borderColor: colors.border,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  docTxt: { color: colors.text_secondary, fontSize: 12, fontWeight: '600' },
  trades: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tradeChip: {
    paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius.full,
    backgroundColor: colors.bg_card, borderWidth: 1.5, borderColor: colors.border,
  },
  tradeTxt: { color: colors.text_secondary, fontSize: 13, fontWeight: '700' },
  agree: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  agreeTxt: { color: colors.text_secondary, fontSize: 13, flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerTxt: { color: colors.text_secondary, fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '800' },
});
