import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { theme } from '../constants/theme';
import { validateAuthForm } from '../utils/validateAuthForm';

function AuthField({
  accessibilityLabel,
  autoCapitalize = 'none',
  autoComplete,
  error,
  focused,
  icon,
  inputRef,
  keyboardType = 'default',
  label,
  onBlur,
  onChangeText,
  onFocus,
  onSubmitEditing,
  placeholder,
  rightAction,
  returnKeyType = 'next',
  secureTextEntry = false,
  textContentType,
  value,
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          focused && styles.inputShellFocused,
          error && styles.inputShellError,
        ]}
      >
        <Ionicons
          name={icon}
          size={19}
          color={focused ? theme.accent : theme.textMuted}
          style={styles.fieldIcon}
        />
        <TextInput
          ref={inputRef}
          accessibilityLabel={accessibilityLabel || label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          blurOnSubmit={returnKeyType === 'done'}
          keyboardAppearance="dark"
          keyboardType={keyboardType}
          onBlur={onBlur}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={theme.textMuted}
          returnKeyType={returnKeyType}
          secureTextEntry={secureTextEntry}
          selectionColor={theme.accent}
          style={styles.input}
          textContentType={textContentType}
          value={value}
        />
        {rightAction}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.fieldError}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default function AuthScreen({ configurationMessage = '', onAuthenticate }) {
  const [mode, setMode] = useState('login');
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [focusedField, setFocusedField] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusType, setStatusType] = useState(configurationMessage ? 'error' : 'info');

  const nameInput = useRef(null);
  const emailInput = useRef(null);
  const passwordInput = useRef(null);
  const confirmationInput = useRef(null);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const isRegistering = mode === 'register';

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatusMessage('');
    setStatusType('info');
  };

  const switchMode = (nextMode) => {
    if (nextMode === mode) {
      return;
    }

    void Haptics.selectionAsync();
    setMode(nextMode);
    setErrors({});
    setStatusMessage(configurationMessage);
    setStatusType(configurationMessage ? 'error' : 'info');
    setFocusedField('');
    setValues((current) => ({ ...current, password: '', confirmPassword: '' }));
  };

  const submitForm = async () => {
    if (isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setFocusedField('');
    const nextErrors = validateAuthForm(mode, values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setStatusMessage('Check the highlighted fields and try again.');
      setStatusType('error');
      return;
    }

    void Haptics.selectionAsync();
    setIsSubmitting(true);

    try {
      const message = await onAuthenticate(mode, values);
      setStatusMessage(message);
      setStatusType(message ? 'success' : 'info');
    } catch (error) {
      setStatusMessage(error.message || 'Could not complete authentication. Please try again.');
      setStatusType('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPasswordAction = (isVisible, onPress, label) => (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={10}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={styles.passwordAction}
    >
      <Ionicons
        name={isVisible ? 'eye-off-outline' : 'eye-outline'}
        size={20}
        color={theme.textMuted}
      />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoider}
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Ionicons name="barbell" size={21} color={theme.background} />
            </View>
            <Text style={styles.brandName}>STRIDE</Text>
          </View>
          {isKeyboardVisible ? (
            <Pressable
              accessibilityLabel="Hide keyboard"
              accessibilityRole="button"
              onPress={() => Keyboard.dismiss()}
              style={styles.keyboardDismiss}
            >
              <Ionicons name="chevron-down" size={17} color={theme.accent} />
              <Text style={styles.keyboardDismissText}>Done</Text>
            </Pressable>
          ) : (
            <View style={styles.headerTag}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerTagText}>YOUR TRAINING, YOUR PACE</Text>
            </View>
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroEyebrow}>
              <Ionicons name="sparkles-outline" size={14} color={theme.accent} />
              <Text style={styles.heroEyebrowText}>SHOW UP FOR YOURSELF</Text>
            </View>
            <Text style={styles.heroTitle}>
              Stronger{'\n'}
              <Text style={styles.heroTitleAccent}>starts here.</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              Small steps. Real progress. A routine that moves with you.
            </Text>
            <View style={styles.progressRail}>
              <View style={styles.progressFill} />
            </View>
          </View>

          <View style={styles.formCard}>
            <View style={styles.modeSwitch} accessibilityRole="tablist">
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: !isRegistering }}
                onPress={() => switchMode('login')}
                style={[styles.modeTab, !isRegistering && styles.modeTabActive]}
              >
                <Text style={[styles.modeTabText, !isRegistering && styles.modeTabTextActive]}>
                  Log in
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: isRegistering }}
                onPress={() => switchMode('register')}
                style={[styles.modeTab, isRegistering && styles.modeTabActive]}
              >
                <Text style={[styles.modeTabText, isRegistering && styles.modeTabTextActive]}>
                  Create account
                </Text>
              </Pressable>
            </View>

            <Text style={styles.formTitle}>
              {isRegistering ? 'Start your journey' : 'Welcome back'}
            </Text>
            <Text style={styles.formSubtitle}>
              {isRegistering
                ? 'Set up your account and make today count.'
                : 'Pick up where you left off.'}
            </Text>

            {isRegistering ? (
              <AuthField
                error={errors.fullName}
                focused={focusedField === 'fullName'}
                icon="person-outline"
                inputRef={nameInput}
                label="Full name"
                autoComplete="name"
                onBlur={() => setFocusedField('')}
                onChangeText={(text) => updateValue('fullName', text)}
                onFocus={() => setFocusedField('fullName')}
                onSubmitEditing={() => emailInput.current?.focus()}
                placeholder="Your name"
                textContentType="name"
                value={values.fullName}
                autoCapitalize="words"
              />
            ) : null}

            <AuthField
              error={errors.email}
              focused={focusedField === 'email'}
              icon="mail-outline"
              inputRef={emailInput}
              autoComplete="email"
              keyboardType="email-address"
              label="Email address"
              onBlur={() => setFocusedField('')}
              onChangeText={(text) => updateValue('email', text)}
              onFocus={() => setFocusedField('email')}
              onSubmitEditing={() => passwordInput.current?.focus()}
              placeholder="you@example.com"
              textContentType="emailAddress"
              value={values.email}
            />

            <AuthField
              error={errors.password}
              focused={focusedField === 'password'}
              icon="lock-closed-outline"
              inputRef={passwordInput}
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              label="Password"
              onBlur={() => setFocusedField('')}
              onChangeText={(text) => updateValue('password', text)}
              onFocus={() => setFocusedField('password')}
              onSubmitEditing={() => {
                if (isRegistering) {
                  confirmationInput.current?.focus();
                } else {
                  submitForm();
                }
              }}
              placeholder={isRegistering ? 'At least 8 characters' : 'Enter your password'}
              returnKeyType={isRegistering ? 'next' : 'done'}
              rightAction={renderPasswordAction(
                isPasswordVisible,
                () => setIsPasswordVisible((visible) => !visible),
                isPasswordVisible ? 'Hide password' : 'Show password',
              )}
              secureTextEntry={!isPasswordVisible}
              textContentType={isRegistering ? 'newPassword' : 'password'}
              value={values.password}
            />

            {isRegistering ? (
              <AuthField
                error={errors.confirmPassword}
                focused={focusedField === 'confirmPassword'}
                icon="shield-checkmark-outline"
                inputRef={confirmationInput}
                autoComplete="new-password"
                label="Confirm password"
                onBlur={() => setFocusedField('')}
                onChangeText={(text) => updateValue('confirmPassword', text)}
                onFocus={() => setFocusedField('confirmPassword')}
                onSubmitEditing={submitForm}
                placeholder="Enter your password again"
                returnKeyType="done"
                rightAction={renderPasswordAction(
                  isConfirmationVisible,
                  () => setIsConfirmationVisible((visible) => !visible),
                  isConfirmationVisible ? 'Hide confirmation password' : 'Show confirmation password',
                )}
                secureTextEntry={!isConfirmationVisible}
                textContentType="newPassword"
                value={values.confirmPassword}
              />
            ) : null}

            {isRegistering ? (
              <Text style={styles.termsText}>
                Your details will be used to set up your Stride account.
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
              disabled={isSubmitting}
              onPress={() => void submitForm()}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && !isSubmitting && styles.submitButtonPressed,
                isSubmitting && styles.submitButtonDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.background} />
              ) : (
                <>
                  <Text style={styles.submitButtonText}>
                    {isRegistering ? 'Create account' : 'Log in'}
                  </Text>
                  <Ionicons name="arrow-forward" size={19} color={theme.background} />
                </>
              )}
            </Pressable>

            {configurationMessage || statusMessage ? (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  styles.statusMessage,
                  statusType === 'error' && styles.statusMessageError,
                ]}
              >
                <Ionicons
                  name={statusType === 'error' ? 'alert-circle-outline' : 'information-circle-outline'}
                  size={17}
                  color={statusType === 'error' ? theme.error : theme.textMuted}
                />
                <Text
                  style={[
                    styles.statusMessageText,
                    statusType === 'error' && styles.statusMessageTextError,
                  ]}
                >
                  {statusMessage || configurationMessage}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.footer}>
            <View style={styles.footerRule} />
            <Text style={styles.footerText}>
              {isRegistering ? 'Already moving with us?' : 'New to Stride?'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => switchMode(isRegistering ? 'login' : 'register')}
              hitSlop={8}
            >
              <Text style={styles.footerAction}>
                {isRegistering ? 'Log in' : 'Create an account'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  keyboardAvoider: {
    flex: 1,
  },
  header: {
    minHeight: 66,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2.4,
  },
  headerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.accent,
  },
  headerTagText: {
    color: theme.textMuted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  keyboardDismiss: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  keyboardDismissText: {
    color: theme.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  hero: {
    paddingTop: 6,
    paddingBottom: 22,
  },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 12,
  },
  heroEyebrowText: {
    color: theme.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heroTitle: {
    color: theme.text,
    fontSize: 43,
    lineHeight: 46,
    fontWeight: '900',
    letterSpacing: -1.7,
  },
  heroTitleAccent: {
    color: theme.accent,
  },
  heroSubtitle: {
    maxWidth: 300,
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  progressRail: {
    width: 68,
    height: 3,
    backgroundColor: theme.border,
    borderRadius: 2,
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    width: '63%',
    height: '100%',
    backgroundColor: theme.accent,
  },
  formCard: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: 26,
    padding: 20,
  },
  modeSwitch: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: theme.background,
    borderRadius: 14,
    marginBottom: 24,
  },
  modeTab: {
    minHeight: 42,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 11,
    paddingHorizontal: 8,
  },
  modeTabActive: {
    backgroundColor: theme.surfaceRaised,
  },
  modeTabText: {
    color: theme.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  modeTabTextActive: {
    color: theme.accent,
  },
  formTitle: {
    color: theme.text,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  formSubtitle: {
    color: theme.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 20,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  fieldLabel: {
    color: theme.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputShell: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.background,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  inputShellFocused: {
    borderColor: theme.accent,
  },
  inputShellError: {
    borderColor: theme.error,
  },
  fieldIcon: {
    marginRight: 11,
  },
  input: {
    flex: 1,
    minHeight: 52,
    color: theme.text,
    fontSize: 14,
    paddingVertical: 10,
  },
  passwordAction: {
    minWidth: 32,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  fieldError: {
    color: theme.error,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
  },
  termsText: {
    color: theme.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: -1,
    marginBottom: 16,
  },
  submitButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: theme.accent,
    borderRadius: 15,
    marginTop: 2,
    paddingHorizontal: 18,
  },
  submitButtonPressed: {
    backgroundColor: theme.accentPressed,
  },
  submitButtonDisabled: {
    opacity: 0.7,
    transform: [{ scale: 0.99 }],
  },
  submitButtonText: {
    color: theme.background,
    fontSize: 14,
    fontWeight: '900',
  },
  statusMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 14,
    padding: 11,
  },
  statusMessageError: {
    borderColor: theme.error,
  },
  statusMessageText: {
    flex: 1,
    color: theme.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  statusMessageTextError: {
    color: theme.error,
  },
  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    paddingTop: 23,
  },
  footerRule: {
    width: 24,
    height: 1,
    backgroundColor: theme.border,
    marginRight: 7,
  },
  footerText: {
    color: theme.textMuted,
    fontSize: 12,
  },
  footerAction: {
    color: theme.accent,
    fontSize: 12,
    fontWeight: '800',
  },
});
