import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';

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
  const target = role === 'engineer' ? 'EngineerApp' : 'CustomerApp';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [trade, setTrade] = useState('Plumber');
  const [agree, setAgree] = useState(true);

  // engineer onboarding fields
  const [cnic, setCnic] = useState('');
  const [city, setCity] = useState('Islamabad');
  const [address, setAddress] = useState('');
  const [experience, setExperience] = useState('');
  const [docs, setDocs] = useState({ front: false, back: false, selfie: false });
  const uploadDoc = (k) => setDocs((d) => ({ ...d, [k]: true }));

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

          <Field label="Full name" icon="person-outline">
            <TextInput
              style={styles.input}
              placeholder="e.g. Ahmed Raza"
              placeholderTextColor={colors.text_muted}
              value={name}
              onChangeText={setName}
            />
          </Field>

          <Text style={styles.label}>Phone number</Text>
          <View style={styles.inputWrap}>
            <Text style={styles.cc}>+92</Text>
            <TextInput
              style={styles.input}
              placeholder="300 1234567"
              placeholderTextColor={colors.text_muted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Field label="Password" icon="lock-closed-outline">
            <TextInput
              style={styles.input}
              placeholder="Create a password"
              placeholderTextColor={colors.text_muted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </Field>

          {role === 'engineer' && (
            <>
              <View style={styles.sectionDivider}>
                <Text style={styles.sectionTitle}>Verification details</Text>
                <Text style={styles.sectionHint}>Required to get verified and receive jobs</Text>
              </View>

              <Text style={styles.label}>CNIC number</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="card-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={styles.input}
                  placeholder="35202-1234567-8"
                  placeholderTextColor={colors.text_muted}
                  keyboardType="numbers-and-punctuation"
                  value={cnic}
                  onChangeText={setCnic}
                />
              </View>

              <Text style={styles.label}>Your trade</Text>
              <View style={styles.trades}>
                {TRADES.map((t) => {
                  const on = trade === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setTrade(t)}
                      style={[styles.tradeChip, on && { backgroundColor: accent, borderColor: accent }]}
                    >
                      <Text style={[styles.tradeTxt, on && { color: '#fff' }]}>{t}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Years of experience</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="briefcase-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 6"
                  placeholderTextColor={colors.text_muted}
                  keyboardType="number-pad"
                  value={experience}
                  onChangeText={setExperience}
                />
              </View>

              <Text style={styles.label}>City</Text>
              <View style={styles.trades}>
                {CITIES.map((c) => {
                  const on = city === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCity(c)}
                      style={[styles.tradeChip, on && { backgroundColor: accent, borderColor: accent }]}
                    >
                      <Text style={[styles.tradeTxt, on && { color: '#fff' }]}>{c}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Address / service area</Text>
              <View style={[styles.inputWrap, styles.inputWrapMultiline]}>
                <Ionicons name="location-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={[styles.input, { height: 64, textAlignVertical: 'top' }]}
                  placeholder="House / street / sector, e.g. House 14, St 5, G-10/2"
                  placeholderTextColor={colors.text_muted}
                  multiline
                  value={address}
                  onChangeText={setAddress}
                />
              </View>

              <Text style={styles.label}>Upload documents</Text>
              <View style={styles.docRow}>
                {[
                  { k: 'front', label: 'CNIC Front', icon: 'card-outline' },
                  { k: 'back', label: 'CNIC Back', icon: 'card-outline' },
                  { k: 'selfie', label: 'Selfie', icon: 'camera-outline' },
                ].map((d) => {
                  const done = docs[d.k];
                  return (
                    <Pressable key={d.k} style={styles.docTile} onPress={() => uploadDoc(d.k)}>
                      {done ? (
                        <>
                          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                          <Text style={[styles.docTxt, { color: colors.success }]}>Uploaded</Text>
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
            disabled={!agree}
            style={{ marginTop: spacing.lg }}
            onPress={() =>
              navigation.reset({ index: 0, routes: [{ name: target }] })
            }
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
  inputWrapMultiline: { height: undefined, alignItems: 'flex-start', paddingVertical: spacing.sm },
  cc: { color: colors.text_secondary, fontSize: 15, fontWeight: '700' },
  input: { flex: 1, color: colors.text_primary, fontSize: 15 },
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
