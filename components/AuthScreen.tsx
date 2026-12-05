import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { supabase } from '../lib/supabase';

type Country = { name: string; flag: string; code: string };

// Common international destinations. The selector is searchable and can be
// expanded without changing the authentication flow or database schema.
const countries: Country[] = [
  { name: 'Oman', flag: '🇴🇲', code: '+968' },
  { name: 'Bangladesh', flag: '🇧🇩', code: '+880' },
  { name: 'United Arab Emirates', flag: '🇦🇪', code: '+971' },
  { name: 'Saudi Arabia', flag: '🇸🇦', code: '+966' },
  { name: 'India', flag: '🇮🇳', code: '+91' },
  { name: 'Pakistan', flag: '🇵🇰', code: '+92' },
  { name: 'United Kingdom', flag: '🇬🇧', code: '+44' },
  { name: 'United States', flag: '🇺🇸', code: '+1' },
  { name: 'Canada', flag: '🇨🇦', code: '+1' },
  { name: 'Australia', flag: '🇦🇺', code: '+61' },
  { name: 'New Zealand', flag: '🇳🇿', code: '+64' },
  { name: 'Qatar', flag: '🇶🇦', code: '+974' },
  { name: 'Kuwait', flag: '🇰🇼', code: '+965' },
  { name: 'Bahrain', flag: '🇧🇭', code: '+973' },
  { name: 'Jordan', flag: '🇯🇴', code: '+962' },
  { name: 'Lebanon', flag: '🇱🇧', code: '+961' },
  { name: 'Egypt', flag: '🇪🇬', code: '+20' },
  { name: 'Turkey', flag: '🇹🇷', code: '+90' },
  { name: 'Malaysia', flag: '🇲🇾', code: '+60' },
  { name: 'Singapore', flag: '🇸🇬', code: '+65' },
  { name: 'Indonesia', flag: '🇮🇩', code: '+62' },
  { name: 'Philippines', flag: '🇵🇭', code: '+63' },
  { name: 'Thailand', flag: '🇹🇭', code: '+66' },
  { name: 'Japan', flag: '🇯🇵', code: '+81' },
  { name: 'South Korea', flag: '🇰🇷', code: '+82' },
  { name: 'China', flag: '🇨🇳', code: '+86' },
  { name: 'Hong Kong', flag: '🇭🇰', code: '+852' },
  { name: 'Germany', flag: '🇩🇪', code: '+49' },
  { name: 'France', flag: '🇫🇷', code: '+33' },
  { name: 'Italy', flag: '🇮🇹', code: '+39' },
  { name: 'Spain', flag: '🇪🇸', code: '+34' },
  { name: 'Netherlands', flag: '🇳🇱', code: '+31' },
  { name: 'Sweden', flag: '🇸🇪', code: '+46' },
  { name: 'Norway', flag: '🇳🇴', code: '+47' },
  { name: 'Denmark', flag: '🇩🇰', code: '+45' },
  { name: 'Finland', flag: '🇫🇮', code: '+358' },
  { name: 'Ireland', flag: '🇮🇪', code: '+353' },
  { name: 'Switzerland', flag: '🇨🇭', code: '+41' },
  { name: 'Austria', flag: '🇦🇹', code: '+43' },
  { name: 'Belgium', flag: '🇧🇪', code: '+32' },
  { name: 'Portugal', flag: '🇵🇹', code: '+351' },
  { name: 'Greece', flag: '🇬🇷', code: '+30' },
  { name: 'Russia', flag: '🇷🇺', code: '+7' },
  { name: 'Ukraine', flag: '🇺🇦', code: '+380' },
  { name: 'South Africa', flag: '🇿🇦', code: '+27' },
  { name: 'Nigeria', flag: '🇳🇬', code: '+234' },
  { name: 'Kenya', flag: '🇰🇪', code: '+254' },
  { name: 'Ghana', flag: '🇬🇭', code: '+233' },
  { name: 'Ethiopia', flag: '🇪🇹', code: '+251' },
  { name: 'Nepal', flag: '🇳🇵', code: '+977' },
  { name: 'Sri Lanka', flag: '🇱🇰', code: '+94' },
  { name: 'Myanmar', flag: '🇲🇲', code: '+95' },
  { name: 'Vietnam', flag: '🇻🇳', code: '+84' },
  { name: 'Cambodia', flag: '🇰🇭', code: '+855' },
  { name: 'Brazil', flag: '🇧🇷', code: '+55' },
  { name: 'Mexico', flag: '🇲🇽', code: '+52' },
  { name: 'Argentina', flag: '🇦🇷', code: '+54' },
  { name: 'Chile', flag: '🇨🇱', code: '+56' },
  { name: 'Afghanistan', flag: '🇦🇫', code: '+93' },
  { name: 'Iraq', flag: '🇮🇶', code: '+964' },
  { name: 'Iran', flag: '🇮🇷', code: '+98' },
  { name: 'Palestine', flag: '🇵🇸', code: '+970' },
  { name: 'Yemen', flag: '🇾🇪', code: '+967' },
  { name: 'Morocco', flag: '🇲🇦', code: '+212' },
  { name: 'Tunisia', flag: '🇹🇳', code: '+216' },
  { name: 'Algeria', flag: '🇩🇿', code: '+213' },
  { name: 'Tanzania', flag: '🇹🇿', code: '+255' },
  { name: 'Uganda', flag: '🇺🇬', code: '+256' },
];

export default function AuthScreen({ recoveryMode = false, onRecoveryComplete }: {
  recoveryMode?: boolean; onRecoveryComplete?: () => void;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [country, setCountry] = useState<Country>(countries[0]);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);

  const number = country.code + phone.replace(/\\D/g, '');
  const filteredCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();
    if (!query) return countries;
    return countries.filter(item =>
      item.name.toLowerCase().includes(query) || item.code.includes(query),
    );
  }, [countrySearch]);

  async function finishRecovery() {
    if (newPassword.length < 8 || newPassword !== confirmPassword) {
      Alert.alert('Password', 'Enter matching passwords with at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      Alert.alert('Password updated', 'Your password has been reset. Please sign in again.');
      await supabase.auth.signOut();
      onRecoveryComplete?.();
    } catch (error) {
      Alert.alert('RIVOX', error instanceof Error ? error.message : 'Could not reset password.');
    } finally { setBusy(false); }
  }

  async function submit() {
    if (password.length < 8) { Alert.alert('Password', 'Use at least 8 characters.'); return; }
    if (mode === 'signup' && !name.trim()) { Alert.alert('Name', 'Enter your name.'); return; }
    if (method === 'email' && !/^\\S+@\\S+\\.\\S+$/.test(email.trim())) {
      Alert.alert('Email', 'Enter a valid email.'); return;
    }
    if (method === 'phone' && phone.replace(/\\D/g, '').length < 6) {
      Alert.alert('Phone', 'Enter your mobile number.'); return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const options = { data: { display_name: name.trim(), country_code: method === 'phone' ? country.code : null } };
        const { data, error } = method === 'email'
          ? await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { display_name: name.trim() } } })
          : await supabase.auth.signUp({ phone: number, password, options });
        if (error) throw error;
        if (!data.session && method === 'phone') {
          setPending(true);
          Alert.alert('Verify phone', 'Enter the SMS code sent to you.');
        } else if (!data.session) {
          Alert.alert('Verify email', 'Check your inbox to confirm your RIVOX account.');
        }
      } else {
        const { error } = method === 'email'
          ? await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
          : await supabase.auth.signInWithPassword({ phone: number, password });
        if (error) throw error;
      }
    } catch (error) {
      Alert.alert('RIVOX', error instanceof Error ? error.message : 'Please try again.');
    } finally { setBusy(false); }
  }

  async function recover() {
    if (!email.trim()) { Alert.alert('Recovery', 'Enter your email address first.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: 'rivox://reset-password',
      });
      if (error) throw error;
      Alert.alert('Email sent', 'Use the secure recovery link in your inbox.');
    } catch (error) {
      Alert.alert('RIVOX', error instanceof Error ? error.message : 'Could not send email.');
    } finally { setBusy(false); }
  }

  async function verify() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ phone: number, token: otp.trim(), type: 'sms' });
      if (error) throw error;
      setPending(false);
    } catch (error) {
      Alert.alert('Verification', error instanceof Error ? error.message : 'Invalid code.');
    } finally { setBusy(false); }
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={s.brand}>RIVOX</Text>
      <Text style={s.tag}>Your Voice, Beyond Borders.</Text>
      <View style={s.card}>
        <Text style={s.title}>{recoveryMode ? 'Reset your password' : pending ? 'Verify phone' : mode === 'signin' ? 'Welcome back' : 'Create account'}</Text>
        {recoveryMode ? <>
          <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="New password (8+ characters)" placeholderTextColor="#8589A0" secureTextEntry style={s.input} />
          <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" placeholderTextColor="#8589A0" secureTextEntry style={s.input} />
          <TouchableOpacity style={s.primary} onPress={finishRecovery} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.white}>Save New Password</Text>}
          </TouchableOpacity>
        </> : !pending && <>
          <View style={s.row}>
            <TouchableOpacity onPress={() => setMethod('email')} style={[s.tab, method === 'email' && s.activeTab]}><Text style={s.white}>Email</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setMethod('phone')} style={[s.tab, method === 'phone' && s.activeTab]}><Text style={s.white}>Phone</Text></TouchableOpacity>
          </View>
          {mode === 'signup' && <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#8589A0" style={s.input} />}
          {method === 'email' ? (
            <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#8589A0" keyboardType="email-address" autoCapitalize="none" style={s.input} />
          ) : <>
            <TouchableOpacity style={s.input} onPress={() => { setCountrySearch(''); setCountryPickerOpen(true); }}>
              <Text style={s.white}>{country.flag}  {country.name} ({country.code})  ▾</Text>
            </TouchableOpacity>
            <TextInput value={phone} onChangeText={setPhone} placeholder="Mobile number" placeholderTextColor="#8589A0" keyboardType="phone-pad" style={s.input} />
          </>}
          <TextInput value={password} onChangeText={setPassword} placeholder="Password (8+ characters)" placeholderTextColor="#8589A0" secureTextEntry style={s.input} />
        </>}
        {!recoveryMode && pending && <TextInput value={otp} onChangeText={setOtp} placeholder="SMS code" placeholderTextColor="#8589A0" keyboardType="number-pad" style={s.input} />}
        {!recoveryMode && <TouchableOpacity style={s.primary} onPress={pending ? verify : submit} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.white}>{pending ? 'Verify' : 'Continue'}</Text>}
        </TouchableOpacity>}
        {!recoveryMode && !pending && mode === 'signin' && method === 'email' &&
          <TouchableOpacity onPress={recover} style={{ alignItems: 'flex-end', marginTop: 14 }}><Text style={s.link}>Forgot password?</Text></TouchableOpacity>}
        {!recoveryMode && <TouchableOpacity onPress={() => { setPending(false); setMode(mode === 'signin' ? 'signup' : 'signin'); }} style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={s.link}>{mode === 'signin' ? 'Create account' : 'Already registered? Sign in'}</Text>
        </TouchableOpacity>}
      </View>

      <Modal visible={countryPickerOpen} animationType="slide" transparent onRequestClose={() => setCountryPickerOpen(false)}>
        <View style={s.modalShade}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.title}>Choose country</Text>
              <TouchableOpacity onPress={() => setCountryPickerOpen(false)}><Text style={s.link}>Close</Text></TouchableOpacity>
            </View>
            <TextInput value={countrySearch} onChangeText={setCountrySearch} placeholder="Search country or code" placeholderTextColor="#8589A0" autoCapitalize="none" style={s.input} />
            <FlatList
              data={filteredCountries}
              keyExtractor={item => item.name}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={s.empty}>No matching country found.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={s.countryRow} onPress={() => { setCountry(item); setCountryPickerOpen(false); }}>
                  <Text style={s.countryName}>{item.flag}  {item.name}</Text>
                  <Text style={s.countryCode}>{item.code}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#090B18', justifyContent: 'center', padding: 24 },
  brand: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 4, textAlign: 'center' },
  tag: { color: '#969BB5', textAlign: 'center', marginVertical: 25 },
  card: { backgroundColor: '#121529', borderRadius: 20, padding: 22, borderColor: '#292D49', borderWidth: 1 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 18 },
  input: { backgroundColor: '#0B0E1D', borderWidth: 1, borderColor: '#303450', color: '#fff', borderRadius: 12, padding: 14, marginBottom: 12 },
  primary: { backgroundColor: '#6C63FF', padding: 15, borderRadius: 12, alignItems: 'center' },
  white: { color: '#fff', fontWeight: '800' },
  link: { color: '#B8B2FF', fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 14 },
  tab: { backgroundColor: '#242840', padding: 10, borderRadius: 8, flex: 1, alignItems: 'center', marginHorizontal: 3 },
  activeTab: { backgroundColor: '#393477' },
  modalShade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalCard: { height: '82%', backgroundColor: '#121529', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#252943' },
  countryName: { color: '#fff', fontSize: 15 },
  countryCode: { color: '#B8B2FF', fontWeight: '700' },
  empty: { color: '#969BB5', textAlign: 'center', padding: 24 },
});
