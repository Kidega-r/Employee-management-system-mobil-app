import { useCallback, useEffect, useRef, useState } from 'react'
import { StatusBar } from 'expo-status-bar'
import {
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  ArrowRight,
  Award,
  Bell,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  CircleAlert,
  CircleDollarSign,
  Eye,
  EyeOff,
  FileText,
  Home,
  LayoutGrid,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react-native'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import {
  adminLogin,
  fetchEmployeeDashboard,
  getCurrentSession,
  login,
  logout,
  registerEmployee,
} from './api'
import AdminNavigation from './AdminNavigation'
import EmployeeLeaveScreen from './EmployeeLeaveScreen'
import EmployeePayslipsScreen from './EmployeePayslipsScreen'
import EmployeeAnnouncementsScreen from './EmployeeAnnouncementsScreen'
import EmployeeHolidaysScreen from './EmployeeHolidaysScreen'
import EmployeeDocumentsScreen from './EmployeeDocumentsScreen'
import EmployeeAttendanceScreen from './EmployeeAttendanceScreen'
import EmployeePerformanceScreen from './EmployeePerformanceScreen'
import EmployeeSettingsScreen from './EmployeeSettingsScreen'
import EmployeeAssetsScreen from './EmployeeAssetsScreen'
import EmployeeProfilePhoto from './EmployeeProfilePhoto'
import EmployeeAccountScreen from './EmployeeAccountScreen'
import useAutoDismissMessage from './useAutoDismissMessage'

const RootStack = createNativeStackNavigator()
const EmployeeTabs = createBottomTabNavigator()
const EmployeeAccountStack = createNativeStackNavigator()

const employeeAccountRoutes = {
  leave: 'Leave',
  payslips: 'Payslips',
  announcements: 'Announcements',
  documents: 'Documents',
  holidays: 'Holidays',
  performance: 'Performance',
  settings: 'Settings',
  assets: 'Assets',
}

function openEmployeeScreen(navigation, screen, params) {
  if (screen === 'attendance') {
    navigation.navigate('Check In')
    return
  }
  const route = employeeAccountRoutes[screen] || screen
  navigation.navigate('Account', { screen: route, params })
}

const employeeModuleShortcuts = [
  { label: 'Attendance', screen: 'attendance', icon: QrCode },
  { label: 'Leave', screen: 'leave', icon: CalendarDays },
  { label: 'Payslips', screen: 'payslips', icon: CircleDollarSign },
  { label: 'Announcements', screen: 'announcements', icon: Megaphone },
  { label: 'Documents', screen: 'documents', icon: FileText },
  { label: 'Holidays', screen: 'holidays', icon: CalendarCheck },
  { label: 'Performance', screen: 'performance', icon: Award },
  { label: 'Settings', screen: 'settings', icon: ShieldCheck },
  { label: 'Assets', screen: 'assets', icon: BriefcaseBusiness },
]

const colors = {
  ink: '#1e293b',
  blue: '#0369a1',
  blueBright: '#0284c7',
  paleBlue: '#e0f2fe',
  canvas: '#f4f7f8',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  green: '#3d7755',
  paleGreen: '#edf5ee',
  error: '#9c352d',
  paleError: '#fff2f0',
  logoutRed: '#b42318',
  logoutPaleRed: '#fef2f2',
  logoutBorder: '#fecaca',
  logoutPressedRed: '#991b1b',
  buttonPressedBlue: '#075985',
  neutralBorder: '#cbd5e1',
  neutralBg: '#f8fafc',
  neutralPressedBg: '#e2e8f0',
}

const initialRegistration = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  passwordConfirmation: '',
  phone: '',
  gender: '',
  dateOfBirth: '',
  address: '',
}

function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}>
        <LayoutGrid color={colors.ink} size={21} strokeWidth={2} />
      </View>
      <Text style={styles.brandName}>
        PEARL <Text style={styles.brandNameLight}>WORKFORCE</Text>
      </Text>
    </View>
  )
}

function Field({
  label,
  icon: Icon,
  value,
  onChangeText,
  placeholder,
  inputStyle,
  ...inputProps
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, inputProps.multiline && styles.multilineWrap]}>
        <Icon color={colors.muted} size={18} strokeWidth={1.8} />
        <TextInput
          accessibilityLabel={label}
          autoCorrect={false}
          placeholder={placeholder}
          placeholderTextColor="#9ba8b1"
          selectionColor={colors.blue}
          style={[styles.input, inputStyle]}
          value={value}
          onChangeText={onChangeText}
          {...inputProps}
        />
      </View>
    </View>
  )
}

function Message({ children, tone = 'error' }) {
  const isError = tone === 'error'
  const Icon = isError ? CircleAlert : CheckCircle2

  return (
    <View style={[styles.message, isError ? styles.errorMessage : styles.noticeMessage]}>
      <Icon color={isError ? colors.error : colors.green} size={18} />
      <Text style={[styles.messageText, isError ? styles.errorText : styles.noticeText]}>
        {children}
      </Text>
    </View>
  )
}

function LogoutConfirmationModal({ visible, busy, error, onCancel, onConfirm }) {
  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.logoutOverlay}>
        <View
          accessibilityViewIsModal
          style={styles.logoutCard}
        >
          <View style={styles.logoutIconWrap}>
            <LogOut color={colors.logoutRed} size={24} strokeWidth={2.2} />
          </View>
          <Text style={styles.logoutTitle}>Sign out?</Text>
          <Text style={styles.logoutMessage}>
            Are you sure you want to sign out of your Pearl Workforce EMS account?
          </Text>
          {!!error && <Message>{error}</Message>}
          <View style={styles.logoutActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel sign out"
              disabled={busy}
              onPress={onCancel}
              style={({ pressed }) => [
                styles.logoutCancelButton,
                pressed && !busy && styles.logoutCancelPressed,
                busy && styles.buttonDisabled,
              ]}
            >
              <Text style={styles.logoutCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Yes, sign out"
              disabled={busy}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.logoutConfirmButton,
                pressed && !busy && styles.logoutConfirmPressed,
                busy && styles.buttonDisabled,
              ]}
            >
              {busy
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <LogOut color={colors.paper} size={16} />}
              <Text style={styles.logoutConfirmText}>{busy ? 'Signing out…' : 'Yes, Sign Out'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

function AuthenticatedView({ user, openLogoutModal, loading, error }) {
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [announcementNotice, setAnnouncementNotice] = useState('')
  const [holidayNotice, setHolidayNotice] = useState('')
  const [documentNotice, setDocumentNotice] = useState('')
  const [performanceReviewNotice, setPerformanceReviewNotice] = useState('')
  const [notificationPreferences, setNotificationPreferences] = useState({
    generalAnnouncements: true,
    announcementPreviews: true,
  })
  const previousAnnouncements = useRef(null)
  const previousHolidays = useRef(null)
  const previousDocuments = useRef(null)
  const previousPerformanceReviews = useRef(null)
  useAutoDismissMessage(announcementNotice, () => setAnnouncementNotice(''))
  useAutoDismissMessage(holidayNotice, () => setHolidayNotice(''))
  useAutoDismissMessage(documentNotice, () => setDocumentNotice(''))
  useAutoDismissMessage(performanceReviewNotice, () => setPerformanceReviewNotice(''))

  const updateDashboard = useCallback((result) => {
    const nextAnnouncements = Array.isArray(result?.announcements) ? result.announcements : []
    const previous = previousAnnouncements.current
    if (previous) {
      const previousKeys = new Set(previous.map((item) => `${item.title}|${item.published_at || ''}`))
      const newItems = nextAnnouncements.filter(
        (item) => !previousKeys.has(`${item.title}|${item.published_at || ''}`),
      )
      if (newItems.length) {
        if (notificationPreferences.generalAnnouncements) {
          setAnnouncementNotice(notificationPreferences.announcementPreviews && newItems.length === 1
            ? `New announcement: ${newItems[0].title || 'An update is available.'}`
            : `${newItems.length} new announcements are available.`)
        }
      }
    }
    previousAnnouncements.current = nextAnnouncements

    const nextHolidays = Array.isArray(result?.holidays) ? result.holidays : []
    const oldHolidays = previousHolidays.current
    if (oldHolidays) {
      const oldKeys = new Set(oldHolidays.map((item) => `${item.name}|${item.holiday_date || ''}`))
      const newItems = nextHolidays.filter(
        (item) => !oldKeys.has(`${item.name}|${item.holiday_date || ''}`),
      )
      if (newItems.length) {
        setHolidayNotice(newItems.length === 1
          ? `New holiday added: ${newItems[0].name || 'A holiday is coming up.'}`
          : `${newItems.length} new holidays have been added.`)
      }
    }
    previousHolidays.current = nextHolidays

    const nextDocuments = Array.isArray(result?.profile?.documents) ? result.profile.documents : []
    const oldDocuments = previousDocuments.current
    if (oldDocuments) {
      const oldIds = new Set(oldDocuments.map((item) => String(item.document_id)))
      const newDocuments = nextDocuments.filter((item) => !oldIds.has(String(item.document_id)))
      if (newDocuments.length) {
        setDocumentNotice(newDocuments.length === 1
          ? `A new document is available: ${newDocuments[0].document_name || 'Employee document'}`
          : `${newDocuments.length} new employee documents are available.`)
      }
    }
    previousDocuments.current = nextDocuments

    const nextReviews = Array.isArray(result?.profile?.performance_reviews)
      ? result.profile.performance_reviews
      : []
    const oldReviews = previousPerformanceReviews.current
    if (oldReviews) {
      const oldIds = new Set(oldReviews.map((item) => String(item.review_id)))
      const newReviews = nextReviews.filter((item) => !oldIds.has(String(item.review_id)))
      if (newReviews.length) {
        setPerformanceReviewNotice(newReviews.length === 1
          ? 'A new performance review has been shared with you.'
          : `${newReviews.length} new performance reviews have been shared with you.`)
      }
    }
    previousPerformanceReviews.current = nextReviews
    setDashboard(result)
  }, [notificationPreferences.announcementPreviews, notificationPreferences.generalAnnouncements])

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true)
    setDashboardError('')
    try {
      updateDashboard(await fetchEmployeeDashboard())
    } catch (requestError) {
      setDashboardError(requestError instanceof Error
        ? requestError.message
        : 'Unable to load your employee dashboard.')
    } finally {
      setDashboardLoading(false)
    }
  }, [updateDashboard])

  const handlePreferencesSaved = useCallback((preferences) => {
    setNotificationPreferences(preferences.notifications)
  }, [])

  useEffect(() => {
    let active = true
    fetchEmployeeDashboard()
      .then((result) => {
        if (active) updateDashboard(result)
      })
      .catch((requestError) => {
        if (active) {
          setDashboardError(requestError instanceof Error
            ? requestError.message
            : 'Unable to load your employee dashboard.')
        }
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })

    return () => { active = false }
  }, [updateDashboard])

  const employee = dashboard?.profile?.employee || user?.employee || {}
  const displayName = [employee.first_name, employee.last_name].filter(Boolean).join(' ')
    || user?.email || 'there'
  const firstName = displayName.split(/\s+/)[0]
  const attendance = dashboard?.profile?.attendance || []
  const leaves = dashboard?.profile?.leave_history || []
  const payroll = dashboard?.profile?.payroll || []
  const documents = dashboard?.profile?.documents || []
  const performanceReviews = dashboard?.profile?.performance_reviews || []
  const assets = dashboard?.assets || []
  const today = new Date()
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const todayAttendance = attendance.find((record) => record.attendance_date === todayDate)
  const pendingLeaves = leaves.filter((record) => String(record.status).toLowerCase() === 'pending').length
  const latestPayslip = payroll.find((record) => record.status === 'paid')
  const announcements = Array.isArray(dashboard?.announcements) ? dashboard.announcements : []
  const holidays = Array.isArray(dashboard?.holidays) ? dashboard.holidays : []
  const schedule = dashboard?.schedule || {
    monday_friday: { start: '08:00', end: '17:00' },
    saturday: { start: '08:00', end: '12:00' },
    sunday: null,
  }
  const dayOfWeek = today.getDay()
  const todaySchedule = dayOfWeek === 0
    ? 'Rest day'
    : dayOfWeek === 6
      ? `${schedule.saturday?.start?.slice(0, 5) || '08:00'} – ${schedule.saturday?.end?.slice(0, 5) || '12:00'}`
      : `${schedule.monday_friday?.start?.slice(0, 5) || '08:00'} – ${schedule.monday_friday?.end?.slice(0, 5) || '17:00'}`

  function formatDashboardTime(value) {
    return value ? String(value).slice(0, 5) : '—'
  }

  function formatMoney(value) {
    const amount = Number(value)
    return Number.isFinite(amount)
      ? amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '—'
  }

  function formatDashboardDate(value) {
    if (!value) return 'Date unavailable'
    const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  }

  return (
    <EmployeeTabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 3 },
        tabBarStyle: {
          minHeight: 62,
          paddingTop: 6,
          borderTopColor: colors.border,
          backgroundColor: colors.paper,
        },
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarIcon: ({ focused, color }) => {
          const Icon = route.name === 'Home' ? Home : route.name === 'Check In' ? QrCode : UserRound
          return <Icon color={color} size={20} strokeWidth={focused ? 2.4 : 1.8} />
        },
      })}
    >
      <EmployeeTabs.Screen name="Home" options={{ tabBarAccessibilityLabel: 'Home tab' }}>
        {({ navigation }) => (
    <SafeAreaView style={styles.dashboardPage}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.dashboardScrollContent}
        refreshControl={<RefreshControl refreshing={dashboardLoading} onRefresh={loadDashboard} tintColor={colors.blue} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.dashboardHero}>
          <View style={styles.dashboardHeroTop}>
            <Brand />
            <EmployeeProfilePhoto employee={employee} size={44} />
          </View>
          <View style={styles.dashboardWelcome}>
            <Text style={styles.dashboardEyebrowLight}>YOUR EMPLOYEE HUB</Text>
            <Text numberOfLines={2} style={styles.dashboardName}>Good morning, {firstName} ✦</Text>
            <Text style={styles.dashboardRole}>One place for your workday, time off, and team updates.</Text>
            <View style={styles.dashboardScheduleBadge}>
              <Text style={styles.dashboardScheduleLabel}>TODAY’S SCHEDULE</Text>
              <Text style={styles.dashboardScheduleValue}>{todaySchedule}</Text>
            </View>
          </View>
          <Text style={styles.dashboardDepartmentTag}>PEARL WORKFORCE · {employee.department_name || 'YOUR TEAM'}</Text>
        </View>
        <View style={styles.dashboardBody}>
          <View style={styles.quickAccessSection}>
            <View style={styles.dashboardSectionHeading}>
              <View>
                <Text style={styles.dashboardEyebrow}>EMPLOYEE WORKSPACE</Text>
                <Text style={styles.dashboardSectionTitle}>Quick access</Text>
              </View>
            </View>
            <View style={styles.quickAccessGrid}>
              {employeeModuleShortcuts.map((shortcut) => {
                const Icon = shortcut.icon
                return (
                  <Pressable
                    key={shortcut.screen}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${shortcut.label}`}
                    onPress={() => openEmployeeScreen(navigation, shortcut.screen)}
                    style={({ pressed }) => [styles.quickAccessTile, pressed && styles.quickAccessPressed]}
                  >
                    {({ pressed }) => (
                      <>
                        <View style={[styles.quickAccessIcon, pressed && styles.quickAccessIconPressed]}>
                          <Icon color={pressed ? colors.paper : colors.blue} size={18} />
                        </View>
                        <Text style={[styles.quickAccessLabel, pressed && styles.quickAccessLabelPressed]}>{shortcut.label}</Text>
                      </>
                    )}
                  </Pressable>
                )
              })}
            </View>
          </View>
          {!!error && <Message>{error}</Message>}
          {!!dashboardError && (
            <View style={styles.dashboardErrorCard}>
              <CircleAlert color={colors.error} size={20} />
              <View style={styles.dashboardErrorCopy}>
                <Text style={styles.dashboardErrorTitle}>Dashboard unavailable</Text>
                <Text style={styles.dashboardErrorText}>{dashboardError}</Text>
                <Pressable accessibilityRole="button" onPress={loadDashboard} style={styles.dashboardRetry}>
                  <Text style={styles.dashboardRetryText}>Try again</Text>
                  <ArrowRight color={colors.blue} size={15} />
                </Pressable>
              </View>
            </View>
          )}

          {dashboardLoading && !dashboard && (
            <View style={styles.dashboardLoading}>
              <ActivityIndicator color={colors.blue} />
              <Text style={styles.dashboardMuted}>Loading your workspace…</Text>
            </View>
          )}

          {!dashboardLoading && !dashboardError && (
            <>
              <View style={styles.dashboardSectionHeading}>
                <View>
                  <Text style={styles.dashboardEyebrow}>YOUR SNAPSHOT</Text>
                  <Text style={styles.dashboardSectionTitle}>At a glance</Text>
                </View>
                <Text style={styles.dashboardLiveStatus}>● Live data · Updates on refresh</Text>
              </View>

              <View style={styles.dashboardStatsGrid}>
                <View style={styles.dashboardStatCard}>
                  <Text style={styles.dashboardStatIcon}>◷</Text>
                  <Text style={styles.dashboardStatLabel}>Today’s attendance</Text>
                  <Text style={styles.dashboardStatValue}>
                    {todayAttendance?.check_in ? formatDashboardTime(todayAttendance.check_in) : 'Not checked in'}
                  </Text>
                  <Text style={styles.dashboardStatMeta}>
                    {todayAttendance ? todayAttendance.status || 'Recorded' : 'Use QR attendance to check in'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${pendingLeaves} pending leave requests. Open leave requests.`}
                  onPress={() => openEmployeeScreen(navigation, 'leave')}
                  style={({ pressed }) => [styles.dashboardStatCard, pressed && styles.dashboardCardPressed]}
                >
                  <Text style={styles.dashboardStatIcon}>◒</Text>
                  <Text style={styles.dashboardStatLabel}>Pending leave</Text>
                  <Text style={styles.dashboardStatValue}>{pendingLeaves}</Text>
                  <Text style={styles.dashboardStatMeta}>
                    {pendingLeaves === 1 ? 'Request awaiting review' : 'Requests awaiting review'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open payslips"
                  onPress={() => openEmployeeScreen(navigation, 'payslips')}
                  style={({ pressed }) => [styles.dashboardStatCard, pressed && styles.dashboardCardPressed]}
                >
                  <Text style={styles.dashboardStatIcon}>＄</Text>
                  <Text style={styles.dashboardStatLabel}>Latest net pay</Text>
                  <Text numberOfLines={1} style={styles.dashboardStatValue}>
                    {latestPayslip ? formatMoney(latestPayslip.net_salary) : '—'}
                  </Text>
                  <Text style={styles.dashboardStatMeta}>
                    {latestPayslip ? `Pay period ended ${formatDashboardDate(latestPayslip.pay_period_end)}` : 'No published payslip'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open employee documents"
                  onPress={() => openEmployeeScreen(navigation, 'documents')}
                  style={({ pressed }) => [styles.dashboardStatCard, pressed && styles.dashboardCardPressed]}
                >
                  <Text style={styles.dashboardStatIcon}>▧</Text>
                  <Text style={styles.dashboardStatLabel}>My documents</Text>
                  <Text numberOfLines={1} style={styles.dashboardStatValue}>
                    {employee.employee_number || 'Profile'}
                  </Text>
                  <Text style={styles.dashboardStatMeta}>Open your secure employee files</Text>
                </Pressable>
              </View>
              {!!documentNotice && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open new employee document notification"
                  onPress={() => openEmployeeScreen(navigation, 'documents')}
                  style={({ pressed }) => [styles.dashboardAnnouncementNotice, pressed && styles.dashboardCardPressed]}
                >
                  <ShieldCheck color={colors.green} size={16} />
                  <Text style={styles.dashboardAnnouncementNoticeText}>{documentNotice}</Text>
                </Pressable>
              )}

              <View style={styles.dashboardSection}>
                <View style={styles.dashboardSectionHeading}>
                  <View>
                    <Text style={styles.dashboardEyebrow}>WORKDAY</Text>
                    <Text style={styles.dashboardSectionTitle}>Attendance at a glance</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View attendance history"
                    onPress={() => openEmployeeScreen(navigation, 'attendance')}
                    style={({ pressed }) => [styles.dashboardAnnouncementLink, pressed && styles.dashboardCardPressed]}
                  >
                    <Text style={styles.dashboardAnnouncementLinkText}>View all</Text>
                    <ArrowRight color={colors.blue} size={14} />
                  </Pressable>
                </View>
                <View style={styles.dashboardTimeStrip}>
                  <View style={styles.dashboardTimeItem}>
                    <Text style={styles.dashboardProfileLabel}>Check in</Text>
                    <Text style={styles.dashboardProfileValue}>{formatDashboardTime(todayAttendance?.check_in)}</Text>
                  </View>
                  <View style={styles.dashboardTimeDivider} />
                  <View style={styles.dashboardTimeItem}>
                    <Text style={styles.dashboardProfileLabel}>Check out</Text>
                    <Text style={styles.dashboardProfileValue}>{formatDashboardTime(todayAttendance?.check_out)}</Text>
                  </View>
                  <Text style={styles.dashboardStatusText}>{todayAttendance?.status || 'Today'}</Text>
                </View>
                <View style={styles.dashboardScheduleCard}>
                  <Clock3 color={colors.green} size={18} />
                  <View style={styles.dashboardListCopy}>
                    <Text style={styles.dashboardProfileLabel}>YOUR WORK SCHEDULE</Text>
                    <Text style={styles.dashboardProfileValue}>
                      Mon–Fri {schedule.monday_friday?.start?.slice(0, 5)}–{schedule.monday_friday?.end?.slice(0, 5)}
                      {' · '}Sat {schedule.saturday?.start?.slice(0, 5)}–{schedule.saturday?.end?.slice(0, 5)}
                      {' · '}Sun off
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Scan office QR for attendance"
                  onPress={() => openEmployeeScreen(navigation, 'attendance')}
                  style={({ pressed }) => [styles.dashboardAttendanceButton, pressed && styles.dashboardCardPressed]}
                >
                  <QrCode color={colors.paper} size={16} />
                  <Text style={styles.dashboardAttendanceButtonText}>Check in with QR</Text>
                  <ArrowRight color={colors.paper} size={15} />
                </Pressable>
              </View>

              <View style={styles.dashboardSection}>
                <View style={styles.dashboardSectionHeading}>
                  <View>
                    <Text style={styles.dashboardEyebrow}>ORGANIZATION UPDATES</Text>
                    <Text style={styles.dashboardSectionTitle}>Announcements</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View all announcements"
                    onPress={() => openEmployeeScreen(navigation, 'announcements')}
                    style={({ pressed }) => [styles.dashboardAnnouncementLink, pressed && styles.dashboardCardPressed]}
                  >
                    <Text style={styles.dashboardAnnouncementLinkText}>View all</Text>
                    <ArrowRight color={colors.blue} size={14} />
                  </Pressable>
                </View>
                {!!announcementNotice && notificationPreferences.generalAnnouncements && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open new announcement"
                    onPress={() => openEmployeeScreen(navigation, 'announcements')}
                    style={({ pressed }) => [styles.dashboardAnnouncementNotice, pressed && styles.dashboardCardPressed]}
                  >
                    <Bell color={colors.green} size={16} />
                    <Text style={styles.dashboardAnnouncementNoticeText}>{announcementNotice}</Text>
                  </Pressable>
                )}
                {announcements.length ? announcements.slice(0, 3).map((announcement, index) => (
                  <View key={`${announcement.title}-${index}`} style={styles.dashboardListCard}>
                    <View style={styles.dashboardAnnouncementMark}><Bell color={colors.blue} size={16} /></View>
                    <View style={styles.dashboardListCopy}>
                      <Text style={styles.dashboardListTitle}>{announcement.title || 'Announcement'}</Text>
                      <Text numberOfLines={3} style={styles.dashboardListDescription}>
                        {announcement.body || 'No announcement details provided.'}
                      </Text>
                      {!!announcement.published_at && (
                        <Text style={styles.dashboardListMeta}>{formatDashboardDate(announcement.published_at)}</Text>
                      )}
                    </View>
                  </View>
                )) : (
                  <View style={styles.dashboardEmptyCard}>
                    <Text style={styles.dashboardMuted}>
                      {dashboard.announcements_available === false
                        ? 'No announcement source is configured.'
                        : 'You’re all caught up. There are no published announcements right now.'}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.dashboardSection}>
                <View style={styles.dashboardSectionHeading}>
                  <View>
                    <Text style={styles.dashboardEyebrow}>PLAN AHEAD</Text>
                    <Text style={styles.dashboardSectionTitle}>Upcoming holidays</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View all upcoming holidays"
                    onPress={() => openEmployeeScreen(navigation, 'holidays')}
                    style={({ pressed }) => [styles.dashboardAnnouncementLink, pressed && styles.dashboardCardPressed]}
                  >
                    <Text style={styles.dashboardAnnouncementLinkText}>Calendar</Text>
                    <ArrowRight color={colors.blue} size={14} />
                  </Pressable>
                </View>
                {!!holidayNotice && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open new holiday notification"
                    onPress={() => openEmployeeScreen(navigation, 'holidays')}
                    style={({ pressed }) => [styles.dashboardAnnouncementNotice, pressed && styles.dashboardCardPressed]}
                  >
                    <CalendarDays color={colors.green} size={16} />
                    <Text style={styles.dashboardAnnouncementNoticeText}>{holidayNotice}</Text>
                  </Pressable>
                )}
                {holidays.length ? holidays.slice(0, 3).map((holiday, index) => (
                  <View key={`${holiday.name}-${holiday.holiday_date}-${index}`} style={styles.dashboardHolidayCard}>
                    <View style={styles.dashboardHolidayIcon}><CalendarDays color={colors.green} size={17} /></View>
                    <View style={styles.dashboardListCopy}>
                      <Text style={styles.dashboardListTitle}>{holiday.name || 'Holiday'}</Text>
                      <Text style={styles.dashboardListMeta}>{formatDashboardDate(holiday.holiday_date)}</Text>
                      {!!holiday.description && (
                        <Text numberOfLines={2} style={styles.dashboardListDescription}>{holiday.description}</Text>
                      )}
                    </View>
                  </View>
                )) : (
                  <View style={styles.dashboardEmptyCard}>
                    <Text style={styles.dashboardMuted}>
                      {dashboard.holidays_available === false
                        ? 'No holiday calendar is configured.'
                        : 'There are no upcoming holidays listed.'}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.dashboardSection}>
                <View style={styles.dashboardSectionHeading}>
                  <View>
                    <Text style={styles.dashboardEyebrow}>YOUR GROWTH</Text>
                    <Text style={styles.dashboardSectionTitle}>Performance reviews</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View performance reviews"
                    onPress={() => openEmployeeScreen(navigation, 'performance')}
                    style={({ pressed }) => [styles.dashboardAnnouncementLink, pressed && styles.dashboardCardPressed]}
                  >
                    <Text style={styles.dashboardAnnouncementLinkText}>View all</Text>
                    <ArrowRight color={colors.blue} size={14} />
                  </Pressable>
                </View>
                {!!performanceReviewNotice && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open new performance review notification"
                    onPress={() => openEmployeeScreen(navigation, 'performance')}
                    style={({ pressed }) => [styles.dashboardAnnouncementNotice, pressed && styles.dashboardCardPressed]}
                  >
                    <Bell color={colors.green} size={16} />
                    <Text style={styles.dashboardAnnouncementNoticeText}>{performanceReviewNotice}</Text>
                  </Pressable>
                )}
                {performanceReviews.length ? performanceReviews.slice(0, 2).map((review) => (
                  <Pressable
                    key={review.review_id}
                    accessibilityRole="button"
                    accessibilityLabel={`Open performance review for ${formatDashboardDate(review.review_period_start)} to ${formatDashboardDate(review.review_period_end)}`}
                    onPress={() => openEmployeeScreen(navigation, 'performance')}
                    style={({ pressed }) => [styles.dashboardReviewCard, pressed && styles.dashboardCardPressed]}
                  >
                    <View style={styles.dashboardReviewIcon}><Award color={colors.blue} size={16} /></View>
                    <View style={styles.dashboardReviewCopy}>
                      <Text style={styles.dashboardListTitle}>
                        {formatDashboardDate(review.review_period_start)} – {formatDashboardDate(review.review_period_end)}
                      </Text>
                      <Text numberOfLines={3} style={styles.dashboardListDescription}>
                        {review.comments || review.strengths || review.goals || 'Feedback details are available in your review.'}
                      </Text>
                    </View>
                    <Text style={styles.dashboardReviewRating}>{review.rating ?? 'Reviewed'}</Text>
                  </Pressable>
                )) : (
                  <View style={styles.dashboardEmptyCard}>
                    <Text style={styles.dashboardMuted}>
                      No performance reviews have been shared with you yet.
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}

          <Pressable
            accessibilityLabel="Sign out of Pearl Workforce"
            accessibilityRole="button"
            disabled={loading}
            onPress={openLogoutModal}
            style={({ pressed }) => [
              styles.logoutTriggerButton,
              pressed && !loading && styles.logoutTriggerPressed,
              loading && styles.buttonDisabled,
            ]}
          >
            {loading
              ? <ActivityIndicator color={colors.paper} />
              : <>
                  <LogOut color={colors.paper} size={18} />
                  <Text style={styles.logoutTriggerText}>Sign out</Text>
                </>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
        )}
      </EmployeeTabs.Screen>
      <EmployeeTabs.Screen name="Check In" options={{ tabBarAccessibilityLabel: 'QR attendance tab' }}>
        {({ navigation }) => (
          <EmployeeAttendanceScreen
            records={attendance}
            schedule={schedule}
            loading={dashboardLoading}
            error={dashboardError}
            onBack={() => navigation.navigate('Home')}
            onRefresh={loadDashboard}
          />
        )}
      </EmployeeTabs.Screen>
      <EmployeeTabs.Screen name="Account" options={{ tabBarAccessibilityLabel: 'Account tab' }}>
        {() => (
          <EmployeeAccountStack.Navigator
            initialRouteName="AccountHome"
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
          >
            <EmployeeAccountStack.Screen name="AccountHome">
              {({ navigation }) => (
                <EmployeeAccountScreen
                  user={user}
                  employee={employee}
                  onOpen={(screen, params) => (
                    screen === 'Settings'
                      ? navigation.push(screen, params)
                      : navigation.navigate(screen, params)
                  )}
                  onSignOut={openLogoutModal}
                  signingOut={loading}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Leave">
              {({ navigation }) => (
                <EmployeeLeaveScreen
                  leaveTypes={dashboard?.leave_types}
                  onBack={() => navigation.goBack()}
                  onRefreshDashboard={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Payslips">
              {({ navigation }) => (
                <EmployeePayslipsScreen
                  records={payroll}
                  employee={employee}
                  onBack={() => navigation.goBack()}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Documents">
              {({ navigation }) => (
                <EmployeeDocumentsScreen
                  records={documents}
                  loading={dashboardLoading}
                  error={dashboardError}
                  notice={documentNotice}
                  onDismissNotice={() => setDocumentNotice('')}
                  onBack={() => navigation.goBack()}
                  onRefresh={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Performance">
              {({ navigation }) => (
                <EmployeePerformanceScreen
                  records={performanceReviews}
                  loading={dashboardLoading}
                  error={dashboardError}
                  notice={performanceReviewNotice}
                  onDismissNotice={() => setPerformanceReviewNotice('')}
                  onBack={() => navigation.goBack()}
                  onRefresh={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Assets">
              {({ navigation }) => (
                <EmployeeAssetsScreen
                  records={assets}
                  loading={dashboardLoading}
                  error={dashboardError}
                  onBack={() => navigation.goBack()}
                  onRefresh={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Announcements">
              {({ navigation }) => (
                <EmployeeAnnouncementsScreen
                  announcements={announcements}
                  available={dashboard?.announcements_available}
                  loading={dashboardLoading}
                  error={dashboardError}
                  notice={announcementNotice}
                  onDismissNotice={() => setAnnouncementNotice('')}
                  onBack={() => navigation.goBack()}
                  onRefresh={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Holidays">
              {({ navigation }) => (
                <EmployeeHolidaysScreen
                  holidays={holidays}
                  available={dashboard?.holidays_available}
                  loading={dashboardLoading}
                  error={dashboardError}
                  notice={holidayNotice}
                  onDismissNotice={() => setHolidayNotice('')}
                  onBack={() => navigation.goBack()}
                  onRefresh={loadDashboard}
                />
              )}
            </EmployeeAccountStack.Screen>
            <EmployeeAccountStack.Screen name="Settings">
              {({ navigation, route }) => (
                <EmployeeSettingsScreen
                  user={user}
                  initialSection={route.params?.initialSection}
                  onBack={() => navigation.goBack()}
                  onPreferencesSaved={handlePreferencesSaved}
                />
              )}
            </EmployeeAccountStack.Screen>
          </EmployeeAccountStack.Navigator>
        )}
      </EmployeeTabs.Screen>
    </EmployeeTabs.Navigator>
  )
}

export default function App() {
  const [mode, setMode] = useState('signin')
  const [portal, setPortal] = useState('employee')
  const [registration, setRegistration] = useState(initialRegistration)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(error, () => setError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  const [logoutModalVisible, setLogoutModalVisible] = useState(false)
  const logoutInFlight = useRef(false)

  useEffect(() => {
    let active = true
    getCurrentSession()
      .then((sessionUser) => {
        if (active && sessionUser) setUser(sessionUser)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => { active = false }
  }, [])

  function updateRegistration(key, value) {
    setRegistration((current) => ({ ...current, [key]: value }))
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    if (nextMode === 'register') setPortal('employee')
    setError('')
    setNotice('')
    setRegistrationSubmitted(false)
    setShowPassword(false)
  }

  function selectPortal(nextPortal) {
    setPortal(nextPortal)
    setError('')
    setNotice('')
  }

  function openLogoutModal() {
    if (loading || logoutInFlight.current) return
    setError('')
    setLogoutModalVisible(true)
  }

  function closeLogoutModal() {
    if (loading || logoutInFlight.current) return
    setLogoutModalVisible(false)
  }

  async function handleSubmit() {
    setError('')
    setNotice('')

    if (mode === 'register') {
      if (!registration.firstName.trim() || !registration.lastName.trim() || !registration.email.trim()) {
        setError('Enter your first name, last name, and email address to continue.')
        return
      }
      const { password: newPassword, passwordConfirmation } = registration
      if (newPassword.length < 8 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
        setError('Use at least 8 characters, including uppercase and lowercase letters and a number.')
        return
      }
      if (newPassword !== passwordConfirmation) {
        setError('Your password and confirmation do not match.')
        return
      }
    } else if (!email.trim() || !password) {
      setError('Enter your email address and password to continue.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'register') {
        const result = await registerEmployee({
          ...registration,
          firstName: registration.firstName.trim(),
          lastName: registration.lastName.trim(),
          email: registration.email.trim(),
          phone: registration.phone.trim(),
          address: registration.address.trim(),
        })
        setNotice(result.message || 'Registration submitted. You can sign in after Admin/HR approves your account.')
        setRegistrationSubmitted(true)
        setRegistration((current) => ({ ...initialRegistration, email: current.email }))
      } else {
        const signedInUser = portal === 'admin'
          ? await adminLogin(email.trim(), password)
          : await login(email.trim(), password)
        setUser(signedInUser)
        setPassword('')
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to complete your request.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSignOut() {
    if (logoutInFlight.current) return
    logoutInFlight.current = true
    setLoading(true)
    setError('')
    try {
      await logout()
      setLogoutModalVisible(false)
      setUser(null)
      setPassword('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to sign out.')
    } finally {
      logoutInFlight.current = false
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <SafeAreaView style={styles.loadingPage}>
        <StatusBar style="dark" />
        <ActivityIndicator color={colors.blue} size="large" />
      </SafeAreaView>
    )
  }

  const registering = mode === 'register'
  const roleName = String(user?.role_name || '').toLowerCase()
  const isAdmin = roleName.includes('admin') || roleName === 'hr' || roleName.includes('human resources')

  return (
    <NavigationContainer>
      <StatusBar style={user ? 'dark' : 'light'} />
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          isAdmin ? (
            <RootStack.Screen name="Admin Tabs">
              {() => (
                <SafeAreaView style={styles.dashboardSafeArea}>
                  <AdminNavigation
                    user={user}
                    onSignOut={openLogoutModal}
                    signingOut={loading}
                    signOutError={error}
                  />
                </SafeAreaView>
              )}
            </RootStack.Screen>
          ) : (
            <RootStack.Screen name="Employee Workspace">
              {() => <AuthenticatedView user={user} openLogoutModal={openLogoutModal} loading={loading} error={error} />}
            </RootStack.Screen>
          )
        ) : (
          <RootStack.Screen name="Authentication">
            {() => (
            <SafeAreaView style={styles.safeArea}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardView}
              >
                <ScrollView
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                >
          <View style={styles.hero}>
            <View style={styles.heroTopline}>
              <Brand />
              <View style={styles.secureTag}>
                <ShieldCheck color={colors.paleBlue} size={15} />
                <Text style={styles.secureText}>SECURE ACCESS</Text>
              </View>
            </View>
            <View style={styles.heroCopy}>
              <View style={styles.kicker}>
                <Sparkles color={colors.paleBlue} size={14} />
                <Text style={styles.kickerText}>PEOPLE OPERATIONS, MADE HUMAN</Text>
              </View>
              <Text style={styles.heroTitle}>
                {registering ? 'Join your' : portal === 'admin' ? 'Administrator' : 'Welcome back'}
              </Text>
              <Text style={styles.heroAccent}>
                {registering ? 'workforce.' : portal === 'admin' ? 'access.' : 'to your workspace.'}
              </Text>
              <Text style={styles.heroDescription}>
                {registering
                  ? 'Start your journey with your organization.'
                  : portal === 'admin'
                    ? 'Sign in to manage your people and operations.'
                    : 'Sign in to continue to your people workspace.'}
              </Text>
            </View>
            <View style={styles.heroRule} />
          </View>

          <View style={styles.formSurface}>
            {registrationSubmitted ? (
              <View style={styles.confirmation}>
                <View style={styles.confirmationIcon}>
                  <ShieldCheck color={colors.blue} size={30} />
                </View>
                <Text style={styles.confirmationEyebrow}>REGISTRATION SUBMITTED</Text>
                <Text style={styles.confirmationTitle}>Your account is awaiting approval</Text>
                <Text style={styles.confirmationCopy}>
                  An Admin/HR team member needs to approve your account before you can sign in.
                </Text>
                {!!notice && <Message tone="notice">{notice}</Message>}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => switchMode('signin')}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                >
                  <Text style={styles.primaryButtonText}>Return to sign in</Text>
                  <ArrowRight color={colors.paper} size={18} />
                </Pressable>
              </View>
            ) : (
              <>
                {!registering && (
                  <View style={styles.portalTabs}>
                    <Pressable
                      accessibilityRole="tab"
                      accessibilityState={{ selected: portal === 'employee' }}
                      onPress={() => selectPortal('employee')}
                      style={[styles.portalTab, portal === 'employee' && styles.portalTabSelected]}
                    >
                      <UserRound color={portal === 'employee' ? colors.blue : colors.muted} size={16} />
                      <Text style={[styles.portalTabText, portal === 'employee' && styles.portalTabTextSelected]}>Employee</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="tab"
                      accessibilityState={{ selected: portal === 'admin' }}
                      onPress={() => selectPortal('admin')}
                      style={[styles.portalTab, portal === 'admin' && styles.portalTabSelected]}
                    >
                      <ShieldCheck color={portal === 'admin' ? colors.blue : colors.muted} size={16} />
                      <Text style={[styles.portalTabText, portal === 'admin' && styles.portalTabTextSelected]}>Admin</Text>
                    </Pressable>
                  </View>
                )}
                <View style={styles.formHeading}>
                  <Text style={styles.formEyebrow}>
                    {registering ? 'NEW EMPLOYEE ACCOUNT' : portal === 'admin' ? 'ADMINISTRATOR ACCESS' : 'EMPLOYEE ACCESS'}
                  </Text>
                  <Text style={styles.formTitle}>
                    {registering ? 'Create your account' : portal === 'admin' ? 'Administrator sign in' : 'Sign in securely'}
                  </Text>
                </View>

                {!!error && <Message>{error}</Message>}
                {!!notice && <Message tone="notice">{notice}</Message>}

                {registering && (
                  <View style={styles.nameFields}>
                    <View style={styles.nameField}>
                      <Field
                        label="First name"
                        icon={UserRound}
                        value={registration.firstName}
                        onChangeText={(value) => updateRegistration('firstName', value)}
                        placeholder="First name"
                        autoCapitalize="words"
                        maxLength={100}
                        returnKeyType="next"
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Field
                        label="Last name"
                        icon={UserRound}
                        value={registration.lastName}
                        onChangeText={(value) => updateRegistration('lastName', value)}
                        placeholder="Last name"
                        autoCapitalize="words"
                        maxLength={100}
                        returnKeyType="next"
                      />
                    </View>
                  </View>
                )}

                <Field
                  label="Email address"
                  icon={Mail}
                  value={registering ? registration.email : email}
                  onChangeText={registering ? (value) => updateRegistration('email', value) : setEmail}
                  placeholder="you@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  maxLength={150}
                  returnKeyType="next"
                />

                <View style={styles.field}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputWrap}>
                    <LockKeyhole color={colors.muted} size={18} strokeWidth={1.8} />
                    <TextInput
                      accessibilityLabel="Password"
                      autoCapitalize="none"
                      autoComplete={registering ? 'new-password' : 'current-password'}
                      onChangeText={registering ? (value) => updateRegistration('password', value) : setPassword}
                      onSubmitEditing={handleSubmit}
                      placeholder={registering ? 'At least 8 characters' : 'Enter your password'}
                      placeholderTextColor="#9ba8b1"
                      returnKeyType="go"
                      secureTextEntry={!showPassword}
                      selectionColor={colors.blue}
                      style={styles.input}
                      value={registering ? registration.password : password}
                    />
                    <Pressable
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => setShowPassword((current) => !current)}
                      style={styles.iconButton}
                    >
                      {showPassword
                        ? <EyeOff color={colors.muted} size={19} />
                        : <Eye color={colors.muted} size={19} />}
                    </Pressable>
                  </View>
                </View>

                {!registering && portal === 'employee' && (
                  <View style={styles.switchPrompt}>
                    <Text style={styles.switchPromptText}>New to your organization?</Text>
                    <Pressable accessibilityRole="button" onPress={() => switchMode('register')}>
                      <Text style={styles.textButton}>Create an account</Text>
                    </Pressable>
                  </View>
                )}

                {registering && (
                  <>
                    <View style={styles.passwordGuidance}>
                      <Check color={colors.green} size={15} />
                      <Text style={styles.passwordGuidanceText}>
                        8+ characters with uppercase, lowercase, and a number
                      </Text>
                    </View>
                    <View style={styles.field}>
                      <Text style={styles.label}>Confirm password</Text>
                      <View style={styles.inputWrap}>
                        <LockKeyhole color={colors.muted} size={18} strokeWidth={1.8} />
                        <TextInput
                          accessibilityLabel="Confirm password"
                          autoCapitalize="none"
                          autoComplete="new-password"
                          onChangeText={(value) => updateRegistration('passwordConfirmation', value)}
                          placeholder="Re-enter your password"
                          placeholderTextColor="#9ba8b1"
                          returnKeyType="next"
                          secureTextEntry={!showConfirmation}
                          selectionColor={colors.blue}
                          style={styles.input}
                          value={registration.passwordConfirmation}
                        />
                        <Pressable
                          accessibilityLabel={showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'}
                          accessibilityRole="button"
                          hitSlop={8}
                          onPress={() => setShowConfirmation((current) => !current)}
                          style={styles.iconButton}
                        >
                          {showConfirmation
                            ? <EyeOff color={colors.muted} size={19} />
                            : <Eye color={colors.muted} size={19} />}
                        </Pressable>
                      </View>
                    </View>

                    <Text style={styles.optionalHeading}>OPTIONAL DETAILS</Text>
                    <Field
                      label="Phone"
                      icon={Phone}
                      value={registration.phone}
                      onChangeText={(value) => updateRegistration('phone', value)}
                      placeholder="Phone number"
                      keyboardType="phone-pad"
                      maxLength={30}
                      returnKeyType="next"
                    />
                    <View style={styles.field}>
                      <Text style={styles.label}>Gender</Text>
                      <View style={styles.genderOptions}>
                        {['Male', 'Female', 'Other'].map((option) => {
                          const selected = registration.gender === option
                          return (
                            <Pressable
                              accessibilityRole="radio"
                              accessibilityState={{ checked: selected }}
                              key={option}
                              onPress={() => updateRegistration('gender', selected ? '' : option)}
                              style={[styles.genderOption, selected && styles.genderOptionSelected]}
                            >
                              <Text style={[styles.genderOptionText, selected && styles.genderOptionTextSelected]}>
                                {option}
                              </Text>
                            </Pressable>
                          )
                        })}
                      </View>
                    </View>
                    <Field
                      label="Date of birth"
                      icon={CalendarDays}
                      value={registration.dateOfBirth}
                      onChangeText={(value) => updateRegistration('dateOfBirth', value)}
                      placeholder="YYYY-MM-DD"
                      keyboardType="numbers-and-punctuation"
                      maxLength={10}
                      returnKeyType="next"
                    />
                    <Field
                      label="Address"
                      icon={MapPin}
                      value={registration.address}
                      onChangeText={(value) => updateRegistration('address', value)}
                      placeholder="Your address"
                      autoCapitalize="words"
                      multiline
                      maxLength={2000}
                      returnKeyType="default"
                      inputStyle={styles.addressInput}
                    />
                  </>
                )}

                <Pressable
                  accessibilityRole="button"
                  disabled={loading}
                  onPress={handleSubmit}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed, loading && styles.buttonDisabled]}
                >
                  {loading
                    ? <ActivityIndicator color={colors.paper} />
                    : <>
                        <Text style={styles.primaryButtonText}>
                          {registering ? 'Create account' : 'Sign in'}
                        </Text>
                        <ArrowRight color={colors.paper} size={18} />
                      </>}
                </Pressable>

                {registering && (
                  <View style={styles.switchPrompt}>
                    <Text style={styles.switchPromptText}>Already have an account?</Text>
                    <Pressable accessibilityRole="button" onPress={() => switchMode('signin')}>
                      <Text style={styles.textButton}>Sign in</Text>
                    </Pressable>
                  </View>
                )}

                <View style={styles.formFooter}>
                  <ShieldCheck color={colors.green} size={15} />
                  <Text style={styles.formFooterText}>Your information is securely protected</Text>
                </View>
              </>
            )}
          </View>
          <Text style={styles.copyright}>© 2026 Pearl Workforce</Text>
                </ScrollView>
              </KeyboardAvoidingView>
            </SafeAreaView>
            )}
          </RootStack.Screen>
        )}
      </RootStack.Navigator>
      <LogoutConfirmationModal
        visible={logoutModalVisible}
        busy={loading}
        error={logoutModalVisible ? error : ''}
        onCancel={closeLogoutModal}
        onConfirm={handleSignOut}
      />
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.ink },
  keyboardView: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, backgroundColor: colors.canvas },
  loadingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  dashboardSafeArea: { flex: 1, backgroundColor: colors.canvas },
  hero: {
    minHeight: 294,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 33,
    overflow: 'hidden',
    backgroundColor: colors.ink,
    borderBottomRightRadius: 28,
  },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: colors.paleBlue,
  },
  brandName: { color: colors.paper, fontSize: 13, fontWeight: '800', letterSpacing: 0.6 },
  brandNameLight: { color: '#bae6fd', fontWeight: '500' },
  secureTag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  secureText: { color: '#d4e4ee', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  heroCopy: { marginTop: 34 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 14 },
  kickerText: { color: '#bae6fd', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  heroTitle: { color: '#f1f5f9', fontSize: 31, fontWeight: '500', lineHeight: 37 },
  heroAccent: { color: '#bae6fd', fontSize: 31, fontWeight: '700', lineHeight: 37 },
  heroDescription: { maxWidth: 295, marginTop: 11, color: '#cbd5e1', fontSize: 13, lineHeight: 20 },
  heroRule: { position: 'absolute', right: 24, bottom: 21, width: 42, height: 3, borderRadius: 2, backgroundColor: colors.blueBright },
  formSurface: {
    flexGrow: 1,
    marginTop: -14,
    paddingHorizontal: 24,
    paddingTop: 27,
    paddingBottom: 28,
    borderTopLeftRadius: 23,
    backgroundColor: colors.paper,
  },
  formHeading: { marginBottom: 22 },
  portalTabs: { flexDirection: 'row', gap: 5, marginBottom: 21, padding: 4, borderRadius: 11, backgroundColor: '#f0f3f5' },
  portalTab: { minHeight: 42, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 8 },
  portalTabSelected: { backgroundColor: colors.paper, elevation: 1 },
  portalTabText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  portalTabTextSelected: { color: colors.blue, fontWeight: '700' },
  formEyebrow: { marginBottom: 8, color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1.15 },
  formTitle: { color: colors.ink, fontSize: 25, fontWeight: '700' },
  field: { gap: 8, marginBottom: 17 },
  label: { color: colors.text, fontSize: 12, fontWeight: '700' },
  inputWrap: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.paper,
  },
  multilineWrap: { minHeight: 82, alignItems: 'flex-start', paddingTop: 13 },
  input: { flex: 1, minWidth: 0, minHeight: 45, paddingVertical: 0, color: colors.text, fontSize: 14 },
  addressInput: { minHeight: 62, textAlignVertical: 'top' },
  iconButton: { width: 30, height: 34, alignItems: 'center', justifyContent: 'center' },
  nameFields: { flexDirection: 'row', gap: 12 },
  nameField: { flex: 1, minWidth: 0 },
  switchPrompt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginTop: -5, marginBottom: 18 },
  switchPromptText: { color: colors.muted, fontSize: 12 },
  textButton: { color: colors.blue, fontSize: 12, fontWeight: '700' },
  primaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: colors.blue,
  },
  buttonPressed: { backgroundColor: colors.buttonPressedBlue },
  buttonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: colors.paper, fontSize: 14, fontWeight: '700' },
  logoutTriggerButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 4,
    borderRadius: 12,
    backgroundColor: colors.logoutRed,
  },
  logoutTriggerPressed: { backgroundColor: colors.logoutPressedRed },
  logoutTriggerText: { color: colors.paper, fontSize: 14, fontWeight: '700' },
  logoutOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
  },
  logoutCard: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    borderRadius: 22,
    backgroundColor: colors.paper,
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  logoutIconWrap: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    borderRadius: 18,
    backgroundColor: colors.logoutPaleRed,
    borderWidth: 1,
    borderColor: colors.logoutBorder,
  },
  logoutTitle: { color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  logoutMessage: {
    marginTop: 9,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  logoutActions: { width: '100%', flexDirection: 'row', gap: 10, marginTop: 23 },
  logoutCancelButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutralBorder,
    borderRadius: 11,
    backgroundColor: colors.neutralBg,
  },
  logoutCancelPressed: { backgroundColor: colors.neutralPressedBg },
  logoutCancelText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  logoutConfirmButton: {
    minHeight: 48,
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: colors.logoutRed,
  },
  logoutConfirmPressed: { backgroundColor: colors.logoutPressedRed },
  logoutConfirmText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  passwordGuidance: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: -9, marginBottom: 14 },
  passwordGuidanceText: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 17 },
  optionalHeading: { marginTop: 8, marginBottom: 15, color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  genderOptions: { flexDirection: 'row', gap: 8 },
  genderOption: {
    minHeight: 39,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.paper,
  },
  genderOptionSelected: { borderColor: colors.blue, backgroundColor: colors.paleBlue },
  genderOptionText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  genderOptionTextSelected: { color: colors.blue, fontWeight: '700' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 17, padding: 12, borderWidth: 1, borderRadius: 9 },
  errorMessage: { borderColor: '#f3d5d0', backgroundColor: colors.paleError },
  noticeMessage: { borderColor: '#d6e8d8', backgroundColor: colors.paleGreen },
  messageText: { flex: 1, fontSize: 12, lineHeight: 18 },
  errorText: { color: colors.error },
  noticeText: { color: colors.green },
  formFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 20 },
  formFooterText: { color: colors.muted, fontSize: 10 },
  copyright: { paddingVertical: 18, color: '#82909a', fontSize: 10, textAlign: 'center', backgroundColor: colors.canvas },
  confirmation: { alignItems: 'center', paddingVertical: 15 },
  confirmationIcon: { width: 62, height: 62, alignItems: 'center', justifyContent: 'center', marginBottom: 19, borderRadius: 18, backgroundColor: colors.paleBlue },
  confirmationEyebrow: { color: colors.blue, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  confirmationTitle: { marginTop: 12, color: colors.ink, fontSize: 23, fontWeight: '700', lineHeight: 29, textAlign: 'center' },
  confirmationCopy: { marginTop: 10, marginBottom: 20, color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  dashboardPage: { flex: 1, backgroundColor: colors.canvas },
  dashboardScrollContent: { flexGrow: 1, paddingBottom: 28 },
  dashboardHero: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: colors.ink,
    borderBottomRightRadius: 22,
  },
  dashboardHeroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dashboardLeaveButton: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.12)' },
  dashboardLeaveButtonText: { color: colors.paleBlue, fontSize: 11, fontWeight: '700' },
  dashboardCardPressed: { opacity: 0.75 },
  dashboardWelcome: { marginTop: 24 },
  dashboardEyebrowLight: { color: '#bae6fd', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  dashboardName: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700', lineHeight: 34 },
  dashboardRole: { marginTop: 7, color: '#dbeafe', fontSize: 12, lineHeight: 18 },
  dashboardScheduleBadge: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginTop: 17, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 9, backgroundColor: '#ffffff18' },
  dashboardScheduleLabel: { color: '#bae6fd', fontSize: 8, fontWeight: '700', letterSpacing: 0.6 },
  dashboardScheduleValue: { color: colors.paper, fontSize: 11, fontWeight: '700' },
  dashboardDepartmentTag: { position: 'absolute', right: 12, bottom: 8, color: '#dbeafe', fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },
  dashboardBody: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 20 },
  quickAccessSection: { marginBottom: 21 },
  quickAccessGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  quickAccessTile: { minHeight: 55, flexBasis: '40%', flexGrow: 1, minWidth: 118, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.paper },
  quickAccessPressed: { backgroundColor: colors.blue, borderColor: colors.blue },
  quickAccessIcon: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.paleBlue },
  quickAccessIconPressed: { backgroundColor: '#ffffff24' },
  quickAccessLabel: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '700' },
  quickAccessLabelPressed: { color: colors.paper },
  dashboardLoading: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 12 },
  dashboardMuted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  dashboardErrorCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginBottom: 16, padding: 14, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 13, backgroundColor: colors.paleError },
  dashboardErrorCopy: { flex: 1 },
  dashboardErrorTitle: { color: colors.error, fontSize: 14, fontWeight: '700' },
  dashboardErrorText: { marginTop: 5, color: colors.error, fontSize: 12, lineHeight: 18 },
  dashboardRetry: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 10 },
  dashboardRetryText: { color: colors.blue, fontSize: 12, fontWeight: '700' },
  dashboardStatsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginTop: 12, marginBottom: 23 },
  dashboardStatCard: { width: '48%', minHeight: 141, padding: 12, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 13, backgroundColor: colors.paper },
  dashboardStatIcon: { color: colors.blue, fontSize: 17, fontWeight: '700' },
  dashboardStatLabel: { marginTop: 7, color: colors.muted, fontSize: 10, fontWeight: '600' },
  dashboardStatValue: { marginTop: 6, color: colors.ink, fontSize: 17, fontWeight: '700' },
  dashboardStatMeta: { marginTop: 4, color: colors.muted, fontSize: 9, lineHeight: 14 },
  dashboardSection: { marginBottom: 18, padding: 13, borderWidth: 1, borderColor: '#e4ebe3', borderRadius: 14, backgroundColor: colors.paper },
  dashboardSectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  dashboardEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  dashboardSectionTitle: { marginTop: 4, color: colors.ink, fontSize: 17, fontWeight: '700' },
  dashboardLiveStatus: { color: colors.muted, fontSize: 8 },
  dashboardAnnouncementNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9, padding: 10, borderWidth: 1, borderColor: '#d8e8d8', borderRadius: 10, backgroundColor: colors.paleGreen },
  dashboardAnnouncementNoticeText: { flex: 1, color: colors.green, fontSize: 10, fontWeight: '700', lineHeight: 15 },
  dashboardAnnouncementLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingLeft: 8 },
  dashboardAnnouncementLinkText: { color: colors.blue, fontSize: 10, fontWeight: '700' },
  dashboardTimeStrip: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 },
  dashboardTimeItem: { flex: 1 },
  dashboardTimeDivider: { width: 1, height: 29, backgroundColor: colors.border },
  dashboardStatusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.paleGreen },
  dashboardStatusText: { color: colors.green, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  dashboardProfileCopy: { flex: 1 },
  dashboardProfileLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  dashboardProfileValue: { marginTop: 4, color: colors.text, fontSize: 13, fontWeight: '700' },
  dashboardListCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginBottom: 9, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  dashboardAnnouncementMark: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  dashboardListCopy: { flex: 1 },
  dashboardListTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  dashboardListDescription: { marginTop: 5, color: colors.muted, fontSize: 11, lineHeight: 17 },
  dashboardListMeta: { marginTop: 5, color: colors.muted, fontSize: 10 },
  dashboardEmptyCard: { padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  dashboardHolidayCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginBottom: 8, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  dashboardHolidayIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  dashboardReviewCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  dashboardReviewIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  dashboardReviewCopy: { flex: 1 },
  dashboardReviewRating: { maxWidth: 76, color: colors.blue, fontSize: 9, fontWeight: '700', textAlign: 'right' },
  dashboardScheduleCard: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 8, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.border },
  dashboardAttendanceButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, borderRadius: 9, backgroundColor: colors.blue },
  dashboardAttendanceButtonText: { color: colors.paper, fontSize: 11, fontWeight: '700' },
})
