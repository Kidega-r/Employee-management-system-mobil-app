import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native'
import * as SecureStore from 'expo-secure-store'
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native'
import { changeAccountPassword, fetchAccountSettings } from './api'
import EmployeeProfilePhoto from './EmployeeProfilePhoto'
import useAutoDismissMessage from './useAutoDismissMessage'

const DEFAULT_PREFERENCES = {
  notifications: {
    leaveDecisions: true,
    attendanceReminders: true,
    payslipAnnouncements: true,
    generalAnnouncements: true,
    announcementPreviews: true,
    holidayScheduleNotices: true,
  },
  theme: 'light',
  density: 'comfortable',
  timeZone: 'Africa/Kampala',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
}

const NOTIFICATION_OPTIONS = [
  ['leaveDecisions', 'Leave request decisions', 'Preference only; leave notifications are not delivered by email or SMS.'],
  ['attendanceReminders', 'Attendance reminders', 'No reminder scheduler is configured.'],
  ['payslipAnnouncements', 'Payroll and payslip announcements', 'Preference only; email and SMS delivery are not configured.'],
  ['generalAnnouncements', 'Announcement alerts', 'Show or hide new announcement alerts in this app.'],
  ['announcementPreviews', 'Announcement previews', 'When off, announcement alert titles are replaced with a generic message.'],
  ['holidayScheduleNotices', 'Public holidays and schedule notices', 'Preference only; external notice delivery is not configured.'],
]

const SECTIONS = [
  ['profile', 'Profile', UserRound],
  ['security', 'Security', LockKeyhole],
  ['notifications', 'Notifications', Bell],
  ['appearance', 'Appearance', ShieldCheck],
  ['regional', 'Regional', Clock3],
  ['activity', 'Activity', CheckCircle2],
]

const PASSWORD_FIELDS = [
  ['currentPassword', 'Current password', 'current-password'],
  ['newPassword', 'New password', 'new-password'],
  ['confirmNewPassword', 'Confirm new password', 'new-password'],
]

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmNewPassword: '' }
const PREFERENCE_KEY_PREFIX = 'pearl-workforce-preferences-'

function normalizePreferences(value) {
  const saved = value && typeof value === 'object' ? value : {}
  const savedNotifications = saved.notifications && typeof saved.notifications === 'object'
    ? saved.notifications
    : {}
  return {
    notifications: Object.fromEntries(
      Object.entries(DEFAULT_PREFERENCES.notifications).map(([key, defaultValue]) => [
        key,
        typeof savedNotifications[key] === 'boolean' ? savedNotifications[key] : defaultValue,
      ]),
    ),
    theme: ['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : DEFAULT_PREFERENCES.theme,
    density: ['comfortable', 'compact'].includes(saved.density) ? saved.density : DEFAULT_PREFERENCES.density,
    timeZone: ['Africa/Kampala', 'UTC', 'Africa/Nairobi', 'Europe/London'].includes(saved.timeZone)
      ? saved.timeZone
      : DEFAULT_PREFERENCES.timeZone,
    dateFormat: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(saved.dateFormat)
      ? saved.dateFormat
      : DEFAULT_PREFERENCES.dateFormat,
    timeFormat: ['12h', '24h'].includes(saved.timeFormat) ? saved.timeFormat : DEFAULT_PREFERENCES.timeFormat,
  }
}

async function readPreferences(userId) {
  const key = `${PREFERENCE_KEY_PREFIX}${userId}`
  const stored = Platform.OS === 'web'
    ? window.localStorage.getItem(key)
    : await SecureStore.getItemAsync(key)
  if (!stored) return normalizePreferences(DEFAULT_PREFERENCES)
  try {
    return normalizePreferences(JSON.parse(stored))
  } catch {
    return normalizePreferences(DEFAULT_PREFERENCES)
  }
}

async function writePreferences(userId, preferences) {
  if (!userId) throw new Error('Your signed-in account could not be identified to save preferences.')
  const key = `${PREFERENCE_KEY_PREFIX}${userId}`
  const value = JSON.stringify(preferences)
  if (Platform.OS === 'web') {
    window.localStorage.setItem(key, value)
    return
  }
  await SecureStore.setItemAsync(key, value)
}

function displayValue(value) {
  return value === null || value === undefined || value === '' ? 'Not available' : String(value)
}

function formatDate(value, dateFormat) {
  if (!value) return '—'
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return String(value)
  const [, year, month, day] = match
  if (dateFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`
  if (dateFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`
  return `${day}/${month}/${year}`
}

function formatActivityTimestamp(value, preferences) {
  if (!value) return '—'
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2})?(Z|[+-]\d{2}:?\d{2})?$/i)
  if (!match) return String(value)
  const [, sourceDate, sourceTime, zone] = match
  const time = preferences.timeFormat === '12h'
    ? (() => {
      const [hour, minute] = sourceTime.split(':').map(Number)
      return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
    })()
    : sourceTime
  if (!zone) return `${formatDate(sourceDate, preferences.dateFormat)} ${time} (recorded time; zone unavailable)`
  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return String(value)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: preferences.timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  const displayTime = preferences.timeFormat === '12h'
    ? (() => {
      const hour = Number(values.hour)
      return `${hour % 12 || 12}:${values.minute} ${hour >= 12 ? 'PM' : 'AM'}`
    })()
    : `${values.hour}:${values.minute}`
  return `${formatDate(`${values.year}-${values.month}-${values.day}`, preferences.dateFormat)} ${displayTime} (${preferences.timeZone})`
}

function actionLabel(action) {
  const labels = {
    LOGIN: 'Signed in',
    ADMIN_LOGIN: 'Admin signed in',
    LOGOUT: 'Signed out',
    PASSWORD_CHANGED: 'Changed account password',
    CREATE: 'Created a record',
    UPDATE: 'Updated a record',
    DELETE: 'Deleted a record',
    UPLOAD: 'Uploaded a file',
    EMPLOYEE_REGISTERED: 'Submitted employee registration',
    LEAVE_REQUESTED: 'Submitted a leave request',
    ATTENDANCE_QR_SCAN: 'Recorded attendance using QR',
  }
  return labels[String(action || '').toUpperCase()]
    || String(action || 'Account activity').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function SettingsMessage({ children, tone = 'error' }) {
  const success = tone === 'success'
  return (
    <View style={[styles.message, success ? styles.successMessage : styles.errorMessage]} accessibilityLiveRegion="polite">
      {success ? <CheckCircle2 color={colors.green} size={17} /> : <ShieldCheck color={colors.error} size={17} />}
      <Text style={[styles.messageText, success ? styles.successText : styles.errorText]}>{children}</Text>
    </View>
  )
}

export default function EmployeeSettingsScreen({
  user,
  initialSection = 'profile',
  onBack,
  onPreferencesSaved,
}) {
  const userId = user?.user_id
  const [section, setSection] = useState(initialSection)
  const [accountResult, setAccountResult] = useState({ userId: null, account: null, error: '' })
  const [accountRefreshing, setAccountRefreshing] = useState(false)
  const [preferences, setPreferences] = useState(() => normalizePreferences(DEFAULT_PREFERENCES))
  const [preferenceNotice, setPreferenceNotice] = useState('')
  const [preferenceError, setPreferenceError] = useState('')
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS)
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')
  const [visiblePasswords, setVisiblePasswords] = useState({})
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [confirmPasswordChange, setConfirmPasswordChange] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(null)
  const [preferenceBusy, setPreferenceBusy] = useState(false)
  useAutoDismissMessage(preferenceNotice, () => setPreferenceNotice(''))
  useAutoDismissMessage(preferenceError, () => setPreferenceError(''))
  useAutoDismissMessage(passwordNotice, () => setPasswordNotice(''))
  useAutoDismissMessage(passwordError, () => setPasswordError(''))

  const systemColorScheme = useColorScheme()
  const isDark = preferences.theme === 'dark'
    || (preferences.theme === 'system' && systemColorScheme === 'dark')
  const isCompact = preferences.density === 'compact'
  const palette = useMemo(() => ({
    page: isDark ? '#111827' : colors.canvas,
    card: isDark ? '#1f2937' : colors.paper,
    text: isDark ? '#f3f4f6' : colors.text,
    muted: isDark ? '#c1cbd4' : colors.muted,
    border: isDark ? '#374151' : colors.border,
  }), [isDark])

  useEffect(() => {
    let active = true
    fetchAccountSettings()
      .then((result) => {
        if (active) setAccountResult({ userId, account: result, error: '' })
      })
      .catch((requestError) => {
        if (active) setAccountResult({
          userId,
          account: null,
          error: requestError instanceof Error ? requestError.message : 'Unable to load account settings.',
        })
      })
    return () => { active = false }
  }, [userId])

  useEffect(() => {
    let active = true
    readPreferences(userId)
      .then((saved) => {
        if (active) {
          setPreferences(saved)
          onPreferencesSaved?.(saved)
        }
      })
      .catch((requestError) => {
        if (active) setPreferenceError(requestError instanceof Error ? requestError.message : 'Preferences could not be loaded.')
      })
    return () => { active = false }
  }, [userId, onPreferencesSaved])

  const accountLoading = accountResult.userId !== userId || accountRefreshing
  const accountError = accountResult.userId === userId ? accountResult.error : ''
  const account = accountLoading ? null : accountResult.account
  const profile = account?.profile
  const hasPasswordInput = Object.values(passwords).some(Boolean)

  function navigateSection(nextSection) {
    setPasswordError('')
    setPasswordNotice('')
    if (section === 'security' && hasPasswordInput) {
      setConfirmDiscard({ kind: 'section', destination: nextSection })
      return
    }
    if (section === 'security') setPasswords(EMPTY_PASSWORDS)
    setSection(nextSection)
  }

  function leaveSettings() {
    if (section === 'security' && hasPasswordInput) {
      setConfirmDiscard({ kind: 'back' })
      return
    }
    onBack()
  }

  function confirmDiscardPassword() {
    setPasswords(EMPTY_PASSWORDS)
    setVisiblePasswords({})
    setPasswordError('')
    setPasswordNotice('')
    const pending = confirmDiscard
    setConfirmDiscard(null)
    if (pending?.kind === 'section') setSection(pending.destination)
    if (pending?.kind === 'back') onBack()
  }

  function requestPasswordChange() {
    setPasswordError('')
    setPasswordNotice('')
    if (Object.values(passwords).some((value) => !value)) {
      setPasswordError('Complete all three password fields to continue.')
      return
    }
    if (passwords.newPassword.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.')
      return
    }
    if (passwords.newPassword.length > 4096 || passwords.currentPassword.length > 4096 || passwords.confirmNewPassword.length > 4096) {
      setPasswordError('Password fields must not exceed 4,096 characters.')
      return
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('The new password and confirmation do not match.')
      return
    }
    setConfirmPasswordChange(true)
  }

  async function submitPasswordChange() {
    setPasswordBusy(true)
    setPasswordError('')
    setPasswordNotice('')
    try {
      const result = await changeAccountPassword(passwords.currentPassword, passwords.newPassword, passwords.confirmNewPassword)
      setPasswords(EMPTY_PASSWORDS)
      setVisiblePasswords({})
      setConfirmPasswordChange(false)
      setPasswordNotice(result.message || 'Your password was changed successfully.')
    } catch (requestError) {
      setConfirmPasswordChange(false)
      setPasswordError(requestError instanceof Error ? requestError.message : 'Unable to change your password.')
    } finally {
      setPasswordBusy(false)
    }
  }

  function updateNotificationPreference(key, value) {
    setPreferences((current) => ({
      ...current,
      notifications: { ...current.notifications, [key]: value },
    }))
    setPreferenceNotice('')
    setPreferenceError('')
  }

  function updatePreference(key, value) {
    setPreferences((current) => ({ ...current, [key]: value }))
    setPreferenceNotice('')
    setPreferenceError('')
  }

  async function savePreferences() {
    setPreferenceBusy(true)
    setPreferenceError('')
    setPreferenceNotice('')
    try {
      await writePreferences(userId, preferences)
      onPreferencesSaved?.(preferences)
      setPreferenceNotice('Preferences saved on this device.')
    } catch (saveError) {
      setPreferenceError(saveError instanceof Error ? saveError.message : 'Preferences could not be saved.')
    } finally {
      setPreferenceBusy(false)
    }
  }

  async function refreshAccount() {
    setAccountRefreshing(true)
    try {
      setAccountResult({ userId, account: await fetchAccountSettings(), error: '' })
    } catch (requestError) {
      setAccountResult({
        userId,
        account: null,
        error: requestError instanceof Error ? requestError.message : 'Unable to load account settings.',
      })
    } finally {
      setAccountRefreshing(false)
    }
  }

  const currentSection = SECTIONS.find(([id]) => id === section)

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: palette.page }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={accountLoading} onRefresh={refreshAccount} tintColor={colors.blue} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to account"
            onPress={leaveSettings}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <ArrowLeft color={colors.paper} size={18} />
            <Text style={styles.backText}>Account</Text>
          </Pressable>
          <View style={styles.headerIcon}><ShieldCheck color="#bae6fd" size={21} /></View>
          <Text style={styles.eyebrow}>ACCOUNT PREFERENCES</Text>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.headerDescription}>Manage your profile, security, and personal display preferences.</Text>
        </View>

        <View style={styles.body}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sectionNav}>
            {SECTIONS.map(([id, label, Icon]) => {
              const selected = id === section
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => navigateSection(id)}
                  style={[styles.sectionButton, selected && styles.sectionButtonSelected]}
                >
                  <Icon color={selected ? colors.paper : colors.blue} size={15} />
                  <Text style={[styles.sectionButtonText, selected && styles.sectionButtonTextSelected]}>{label}</Text>
                </Pressable>
              )
            })}
          </ScrollView>

          {!!preferenceError && <SettingsMessage>{preferenceError}</SettingsMessage>}
          {!!preferenceNotice && <SettingsMessage tone="success">{preferenceNotice}</SettingsMessage>}

          <View style={[styles.card, isCompact && styles.cardCompact, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={styles.cardEyebrow}>{currentSection?.[1]?.toUpperCase()}</Text>
            <Text style={[styles.cardTitle, { color: palette.text }]}>{sectionTitle(section)}</Text>
            <Text style={[styles.cardDescription, { color: palette.muted }]}>{sectionDescription(section)}</Text>

            {section === 'profile' && (
              accountLoading ? (
                <View style={styles.loadingRow}><ActivityIndicator color={colors.blue} /><Text style={[styles.bodyText, { color: palette.muted }]}>Loading your profile…</Text></View>
              ) : accountError ? (
                <View style={styles.emptyState}>
                  <Text style={styles.errorText}>{accountError}</Text>
                  <Pressable accessibilityRole="button" onPress={refreshAccount} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable>
                </View>
              ) : profile ? (
                <>
                  <View style={styles.identity}>
                    <EmployeeProfilePhoto employee={profile} size={46} />
                    <View style={styles.identityCopy}>
                      <Text style={[styles.identityName, { color: palette.text }]}>{[profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Name not available'}</Text>
                      <Text style={[styles.identityRole, { color: palette.muted }]}>{displayValue(profile.job_title || profile.position_title)}</Text>
                    </View>
                  </View>
                  {[
                    ['Email address', profile.email],
                    ['Phone number', profile.phone],
                    ['Employee number', profile.employee_number],
                    ['Department', profile.department_name],
                    ['Job title', profile.job_title || profile.position_title],
                    ['Employment date', profile.employment_date ? formatDate(profile.employment_date, preferences.dateFormat) : profile.employment_date],
                    ['Account role', profile.role_name],
                    ['Account status', profile.account_status],
                    ['Registration status', profile.registration_status],
                    ['Address', profile.address],
                  ].map(([label, value]) => (
                    <View key={label} style={[styles.profileValue, isCompact && styles.profileValueCompact, { borderBottomColor: palette.border }]}>
                      <Text style={[styles.profileLabel, { color: palette.muted }]}>{label}</Text>
                      <Text style={[styles.profileText, { color: palette.text }]}>{displayValue(value)}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <View style={styles.emptyState}><Text style={[styles.bodyText, { color: palette.muted }]}>No employee profile is linked to this account. Account details are shown when available.</Text></View>
              )
            )}

            {section === 'security' && (
              <View style={styles.sectionContent}>
                {!!passwordError && <SettingsMessage>{passwordError}</SettingsMessage>}
                {!!passwordNotice && <SettingsMessage tone="success">{passwordNotice}</SettingsMessage>}
                {PASSWORD_FIELDS.map(([key, label, autoComplete]) => (
                  <View key={key} style={styles.passwordField}>
                    <Text style={[styles.inputLabel, { color: palette.text }]}>{label}</Text>
                    <View style={[styles.passwordInputWrap, { borderColor: palette.border }]}>
                      <TextInput
                        accessibilityLabel={label}
                        autoCapitalize="none"
                        autoComplete={autoComplete}
                        autoCorrect={false}
                        maxLength={4096}
                        onChangeText={(value) => {
                          setPasswords((current) => ({ ...current, [key]: value }))
                          setPasswordError('')
                          setPasswordNotice('')
                        }}
                        secureTextEntry={!visiblePasswords[key]}
                        style={[styles.textInput, { color: palette.text }]}
                        value={passwords[key]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${visiblePasswords[key] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                        onPress={() => setVisiblePasswords((current) => ({ ...current, [key]: !current[key] }))}
                        style={styles.visibilityButton}
                      >
                        {visiblePasswords[key] ? <EyeOff color={colors.muted} size={18} /> : <Eye color={colors.muted} size={18} />}
                      </Pressable>
                    </View>
                  </View>
                ))}
                <Text style={[styles.helperText, { color: palette.muted }]}>Use at least 8 characters. Your current password is verified by the server before any change.</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={passwordBusy}
                  onPress={requestPasswordChange}
                  style={({ pressed }) => [styles.primaryButton, pressed && !passwordBusy && styles.pressed, passwordBusy && styles.disabled]}
                >
                  {passwordBusy ? <ActivityIndicator color={colors.paper} size="small" /> : <LockKeyhole color={colors.paper} size={16} />}
                  <Text style={styles.primaryButtonText}>{passwordBusy ? 'Updating password…' : 'Update password'}</Text>
                </Pressable>
              </View>
            )}

            {section === 'notifications' && (
              <View style={styles.sectionContent}>
                <Text style={[styles.helperText, { color: palette.muted }]}>Announcement alert and preview choices affect alerts in this app only. They do not hide items from the Announcements page. Other options are preferences only; email, SMS, and scheduled reminders are not configured.</Text>
                {NOTIFICATION_OPTIONS.map(([key, label, description]) => (
                  <View key={key} style={[styles.preferenceRow, { borderBottomColor: palette.border }]}>
                    <View style={styles.preferenceCopy}>
                      <Text style={[styles.preferenceTitle, { color: palette.text }]}>{label}</Text>
                      <Text style={[styles.preferenceDescription, { color: palette.muted }]}>{description}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={label}
                      value={preferences.notifications[key]}
                      onValueChange={(value) => updateNotificationPreference(key, value)}
                      trackColor={{ false: '#cbd5e1', true: '#8eb89a' }}
                      thumbColor={preferences.notifications[key] ? colors.blue : '#f8fafc'}
                    />
                  </View>
                ))}
                <SaveButton busy={preferenceBusy} onPress={savePreferences} />
              </View>
            )}

            {section === 'appearance' && (
              <View style={styles.sectionContent}>
                <ChoiceGroup label="Color theme" value={preferences.theme} values={['light', 'dark', 'system']} onChange={(value) => updatePreference('theme', value)} palette={palette} />
                <ChoiceGroup label="Display density" value={preferences.density} values={['comfortable', 'compact']} onChange={(value) => updatePreference('density', value)} palette={palette} />
                <Text style={[styles.helperText, { color: palette.muted }]}>The selected theme previews this settings screen and is saved on this device. Other mobile screens keep their existing color palette.</Text>
                <SaveButton busy={preferenceBusy} onPress={savePreferences} />
              </View>
            )}

            {section === 'regional' && (
              <View style={styles.sectionContent}>
                <ChoiceGroup label="Time zone preference" value={preferences.timeZone} values={['Africa/Kampala', 'UTC', 'Africa/Nairobi', 'Europe/London']} onChange={(value) => updatePreference('timeZone', value)} palette={palette} />
                <ChoiceGroup label="Date format" value={preferences.dateFormat} values={['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']} onChange={(value) => updatePreference('dateFormat', value)} palette={palette} />
                <ChoiceGroup label="Time format" value={preferences.timeFormat} values={['24h', '12h']} onChange={(value) => updatePreference('timeFormat', value)} palette={palette} />
                <Text style={[styles.helperText, { color: palette.muted }]}>These preferences format account activity display only and never change stored dates or attendance rules. Timestamps without a source time zone are labeled as recorded time.</Text>
                <SaveButton busy={preferenceBusy} onPress={savePreferences} />
              </View>
            )}

            {section === 'activity' && (
              accountLoading ? (
                <View style={styles.loadingRow}><ActivityIndicator color={colors.blue} /><Text style={[styles.bodyText, { color: palette.muted }]}>Loading account activity…</Text></View>
              ) : accountError ? (
                <View style={styles.emptyState}><Text style={styles.errorText}>{accountError}</Text><Pressable accessibilityRole="button" onPress={refreshAccount} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable></View>
              ) : account?.activity?.length ? (
                <View style={styles.sectionContent}>
                  {account.activity.map((record, index) => (
                    <View key={`${record.created_at}-${record.action}-${index}`} style={[styles.activityRow, isCompact && styles.activityRowCompact, { borderBottomColor: palette.border }]}>
                      <View style={styles.activityDot} />
                      <View style={styles.activityCopy}>
                        <Text style={[styles.activityTitle, { color: palette.text }]}>{actionLabel(record.action)}</Text>
                        <Text style={[styles.activityMeta, { color: palette.muted }]}>{record.entity_type ? `Area: ${record.entity_type}` : 'Account event'}</Text>
                        <Text style={[styles.activityDate, { color: palette.muted }]}>{formatActivityTimestamp(record.created_at, preferences)}</Text>
                      </View>
                    </View>
                  ))}
                  <Text style={[styles.helperText, { color: palette.muted }]}>Only activity for your own account is shown. IP addresses, raw audit details, and login tokens are not displayed.</Text>
                </View>
              ) : (
                <View style={styles.emptyState}><Text style={[styles.bodyText, { color: palette.muted }]}>No account activity has been recorded yet.</Text></View>
              )
            )}
          </View>
        </View>
      </ScrollView>

      <Modal transparent animationType="fade" visible={confirmPasswordChange} onRequestClose={() => !passwordBusy && setConfirmPasswordChange(false)}>
        <View style={styles.modalOverlay}>
          <View accessibilityViewIsModal style={styles.modalCard}>
            <View style={styles.modalIcon}><LockKeyhole color={colors.blue} size={22} /></View>
            <Text style={styles.modalTitle}>Change your password?</Text>
            <Text style={styles.modalBody}>Your current password will be verified and replaced with the new password.</Text>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" disabled={passwordBusy} onPress={() => setConfirmPasswordChange(false)} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={passwordBusy} onPress={submitPasswordChange} style={[styles.primaryButton, styles.modalConfirm, passwordBusy && styles.disabled]}>
                {passwordBusy && <ActivityIndicator color={colors.paper} size="small" />}
                <Text style={styles.primaryButtonText}>{passwordBusy ? 'Updating…' : 'Confirm change'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal transparent animationType="fade" visible={Boolean(confirmDiscard)} onRequestClose={() => setConfirmDiscard(null)}>
        <View style={styles.modalOverlay}>
          <View accessibilityViewIsModal style={styles.modalCard}>
            <View style={styles.modalIcon}><LockKeyhole color={colors.blue} size={22} /></View>
            <Text style={styles.modalTitle}>Discard password changes?</Text>
            <Text style={styles.modalBody}>The password fields you entered will be cleared if you leave this section.</Text>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => setConfirmDiscard(null)} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Stay here</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={confirmDiscardPassword} style={[styles.primaryButton, styles.modalConfirm]}>
                <Text style={styles.primaryButtonText}>Discard</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function sectionTitle(section) {
  return {
    profile: 'Profile information',
    security: 'Change password',
    notifications: 'Notification preferences',
    appearance: 'Appearance and display',
    regional: 'Regional preferences',
    activity: 'Account activity',
  }[section]
}

function sectionDescription(section) {
  return {
    profile: 'Your personal and employment details on file.',
    security: 'Use a strong password you don’t use elsewhere.',
    notifications: 'Notification preferences are stored on this device.',
    appearance: 'Preview appearance choices and save them for this device.',
    regional: 'Choose how supported dates and activity timestamps are displayed.',
    activity: 'Recent audit events recorded for your signed-in account.',
  }[section]
}

function ChoiceGroup({ label, value, values, onChange, palette }) {
  return (
    <View style={styles.choiceGroup}>
      <Text style={[styles.inputLabel, { color: palette.text }]}>{label}</Text>
      <View style={styles.choiceOptions}>
        {values.map((option) => {
          const selected = option === value
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(option)}
              style={[styles.choiceButton, { borderColor: selected ? colors.blue : palette.border }, selected && styles.choiceButtonSelected]}
            >
              <Text style={[styles.choiceText, { color: selected ? colors.paper : palette.text }]}>{option}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function SaveButton({ busy, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, pressed && !busy && styles.pressed, busy && styles.disabled]}
    >
      {busy ? <ActivityIndicator color={colors.paper} size="small" /> : <CheckCircle2 color={colors.paper} size={16} />}
      <Text style={styles.primaryButtonText}>{busy ? 'Saving…' : 'Save preferences'}</Text>
    </Pressable>
  )
}

const colors = {
  ink: '#1e293b',
  canvas: '#f4f7f8',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  green: '#3d7755',
  paleGreen: '#edf5ee',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  error: '#9c352d',
  paleError: '#fff2f0',
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 25, backgroundColor: colors.ink, borderBottomRightRadius: 22 },
  backButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginBottom: 20 },
  backText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#ffffff20' },
  eyebrow: { marginTop: 16, color: '#bae6fd', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#dbeafe', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 15, paddingTop: 16 },
  sectionNav: { gap: 7, paddingBottom: 13 },
  sectionButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.paper },
  sectionButtonSelected: { borderColor: colors.blue, backgroundColor: colors.blue },
  sectionButtonText: { color: colors.text, fontSize: 10, fontWeight: '700' },
  sectionButtonTextSelected: { color: colors.paper },
  card: { padding: 14, borderWidth: 1, borderRadius: 14 },
  cardCompact: { padding: 10 },
  cardEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  cardTitle: { marginTop: 5, fontSize: 18, fontWeight: '700' },
  cardDescription: { marginTop: 5, fontSize: 11, lineHeight: 17 },
  sectionContent: { marginTop: 14, gap: 12 },
  loadingRow: { minHeight: 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bodyText: { fontSize: 11, lineHeight: 17 },
  emptyState: { alignItems: 'center', paddingVertical: 20 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, marginBottom: 10, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  avatar: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23, backgroundColor: colors.paleBlue },
  avatarText: { color: colors.blue, fontSize: 20, fontWeight: '800' },
  identityCopy: { flex: 1 },
  identityName: { fontSize: 14, fontWeight: '700' },
  identityRole: { marginTop: 4, fontSize: 11 },
  profileValue: { paddingVertical: 10, borderBottomWidth: 1 },
  profileValueCompact: { paddingVertical: 6 },
  profileLabel: { fontSize: 10, fontWeight: '600' },
  profileText: { marginTop: 4, fontSize: 12, lineHeight: 17 },
  inputLabel: { marginBottom: 6, fontSize: 11, fontWeight: '700' },
  passwordField: { gap: 3 },
  passwordInputWrap: { minHeight: 43, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10 },
  textInput: { flex: 1, minHeight: 42, paddingHorizontal: 11, fontSize: 13 },
  visibilityButton: { minWidth: 42, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  helperText: { fontSize: 10, lineHeight: 15 },
  primaryButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.blue },
  primaryButtonText: { color: colors.paper, fontSize: 11, fontWeight: '700' },
  pressed: { transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.55 },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  preferenceCopy: { flex: 1 },
  preferenceTitle: { fontSize: 11, fontWeight: '700' },
  preferenceDescription: { marginTop: 4, fontSize: 9, lineHeight: 14 },
  choiceGroup: { gap: 6 },
  choiceOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choiceButton: { paddingHorizontal: 9, paddingVertical: 8, borderWidth: 1, borderRadius: 9 },
  choiceButtonSelected: { backgroundColor: colors.blue },
  choiceText: { fontSize: 9, fontWeight: '700' },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 11, borderBottomWidth: 1 },
  activityRowCompact: { paddingVertical: 7 },
  activityDot: { width: 8, height: 8, marginTop: 4, borderRadius: 4, backgroundColor: colors.blue },
  activityCopy: { flex: 1 },
  activityTitle: { fontSize: 11, fontWeight: '700' },
  activityMeta: { marginTop: 3, fontSize: 9 },
  activityDate: { marginTop: 4, fontSize: 9 },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12, padding: 10, borderRadius: 10 },
  errorMessage: { borderWidth: 1, borderColor: '#f3d5d0', backgroundColor: colors.paleError },
  successMessage: { borderWidth: 1, borderColor: '#d8e8d8', backgroundColor: colors.paleGreen },
  messageText: { flex: 1, fontSize: 10, lineHeight: 15 },
  errorText: { color: colors.error },
  successText: { color: colors.green },
  retryButton: { marginTop: 8, padding: 6 },
  retryText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0f172a99' },
  modalCard: { width: '100%', maxWidth: 420, padding: 20, borderRadius: 18, backgroundColor: colors.paper },
  modalIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.paleBlue },
  modalTitle: { marginTop: 13, color: '#1e293b', fontSize: 18, fontWeight: '700' },
  modalBody: { marginTop: 7, color: colors.muted, fontSize: 12, lineHeight: 18 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 20 },
  secondaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 10 },
  secondaryButtonText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  modalConfirm: { paddingHorizontal: 12 },
})
