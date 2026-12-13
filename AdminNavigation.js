import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import * as DocumentPicker from 'expo-document-picker'
import * as FileSystem from 'expo-file-system'
import * as ImagePicker from 'expo-image-picker'
import * as Sharing from 'expo-sharing'
import {
  ArrowRight,
  Banknote,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileChartColumn,
  Home,
  LayoutGrid,
  LogOut,
  MoreHorizontal,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react-native'
import {
  changeAdminEmployeeStatus,
  changeAccountPassword,
  assignAdminAsset,
  createAdminAsset,
  createAdminRecord,
  createAdminEmployeeSalaryHistory,
  deleteAdminEmployeeDocument,
  deleteAdminRecord,
  fetchAccountSettings,
  fetchAdminDashboard,
  fetchAdminEmployeeFile,
  fetchAdminEmployeeProfile,
  fetchAdminSection,
  fetchAdminProfilePhoto,
  returnAdminAsset,
  requestAdminPayrollOperation,
  saveAdminEmployeeProfile,
  deleteAdminProfilePhoto,
  uploadAdminProfilePhoto,
  uploadAdminEmployeeDocument,
  uploadAdminEmployeePhoto,
  updateAdminRecord,
} from './api'
import useAutoDismissMessage from './useAutoDismissMessage'

const colors = {
  ink: '#1e293b',
  blue: '#0369a1',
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
}

const Tabs = createBottomTabNavigator()
const MoreStack = createNativeStackNavigator()
const EMPTY_RECORDS = []

const moreItems = [
  { title: 'Leave Management', description: 'Review employee leave requests', icon: CalendarDays },
  { title: 'Payroll', description: 'View payroll records', icon: Wallet },
  { title: 'Reports', description: 'Workforce and attendance summaries', icon: FileChartColumn },
  { title: 'Announcements', description: 'Organization updates', icon: Bell },
  { title: 'Holidays', description: 'Upcoming public holidays', icon: CalendarCheck },
  { title: 'Asset Tracking', description: 'Track company devices and assignments', icon: BriefcaseBusiness },
  { title: 'Settings', description: 'Account and sign-in options', icon: Settings },
]

function getName(employee) {
  return `${employee.first_name || ''} ${employee.last_name || ''}`.trim()
    || `Employee #${employee.employee_id}`
}

function getInitials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase()
}

function getToday() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function prettyDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

function Page({ children, contentStyle }) {
  return (
    <ScrollView
      contentContainerStyle={[styles.pageContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

function PageHeading({ eyebrow, title, subtitle }) {
  return (
    <View style={styles.pageHeading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.pageTitle}>{title}</Text>
      {!!subtitle && <Text style={styles.pageSubtitle}>{subtitle}</Text>}
    </View>
  )
}

function SectionHeading({ eyebrow, title, action, onPress }) {
  return (
    <View style={styles.sectionHeading}>
      <View>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {!!action && (
        <Pressable accessibilityRole="button" onPress={onPress} style={styles.actionLink}>
          <Text style={styles.actionLinkText}>{action}</Text>
          <ArrowRight color={colors.blue} size={15} />
        </Pressable>
      )}
    </View>
  )
}

function LoadingBlock() {
  return (
    <View style={styles.loadingBlock}>
      <ActivityIndicator color={colors.blue} />
      <Text style={styles.metaText}>Loading workspace…</Text>
    </View>
  )
}

function EmptyBlock({ children }) {
  return <Text style={styles.emptyText}>{children}</Text>
}

function EmployeeRow({ employee, index = 0, onPress }) {
  const name = getName(employee)
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? `View ${name}'s profile` : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={styles.listRow}
    >
      <View style={[styles.avatar, styles[`avatar${index % 4}`]]}>
        <Text style={styles.avatarText}>{getInitials(name)}</Text>
      </View>
      <View style={styles.rowCopy}>
        <Text numberOfLines={1} style={styles.rowTitle}>{name}</Text>
        <Text numberOfLines={1} style={styles.metaText}>
          {employee.position_title || employee.job_title || employee.department_name || 'Team member'}
        </Text>
      </View>
      {!!employee.employment_status && (
        <Text style={[
          styles.employeeStatus,
          String(employee.employment_status).toLowerCase() === 'inactive'
            ? styles.employeeStatusInactive
            : styles.employeeStatusActive,
        ]}>
          {String(employee.employment_status).toLowerCase() === 'inactive' ? 'Inactive' : 'Active'}
        </Text>
      )}
      <ChevronRight color="#9aa8b2" size={17} />
    </Pressable>
  )
}

function AttendanceRow({ record, name }) {
  const status = String(record.status || 'Recorded')
  const positive = ['present', 'on time', 'late', 'checked in'].includes(status.toLowerCase())
  return (
    <View style={styles.listRow}>
      <View style={[styles.rowIcon, positive ? styles.successTint : styles.neutralTint]}>
        <CheckCircle2 color={positive ? colors.green : colors.muted} size={17} />
      </View>
      <View style={styles.rowCopy}>
        <Text numberOfLines={1} style={styles.rowTitle}>{name}</Text>
        <Text style={styles.metaText}>
          {record.check_in ? `In ${String(record.check_in).slice(0, 5)}` : status}
          {record.check_out ? `  ·  Out ${String(record.check_out).slice(0, 5)}` : ''}
        </Text>
      </View>
      <Text style={[styles.status, positive ? styles.statusPositive : styles.statusNeutral]}>{status}</Text>
    </View>
  )
}

function RecordCard({ record, index, section }) {
  const title = record.title || record.announcement_title || record.holiday_name
    || record.employee_name || record.name || record.pay_period || record.leave_type
    || `${section} record ${index + 1}`
  const detail = record.description || record.department_name || record.email
    || record.status || record.date || record.holiday_date || record.start_date
    || record.pay_date || ''
  return (
    <View style={styles.recordRow}>
      <View style={[styles.rowIcon, index % 2 ? styles.successTint : styles.blueTint]}>
        {section === 'Payroll'
          ? <Banknote color={colors.green} size={17} />
          : <BriefcaseBusiness color={colors.blue} size={17} />}
      </View>
      <View style={styles.rowCopy}>
        <Text numberOfLines={1} style={styles.rowTitle}>{String(title)}</Text>
        {!!detail && <Text numberOfLines={2} style={styles.metaText}>{String(detail)}</Text>}
      </View>
    </View>
  )
}

function DashboardHeader({ user, loading, onRefresh, onSignOut, signingOut, signOutError }) {
  const name = [user?.employee?.first_name, user?.employee?.last_name].filter(Boolean).join(' ')
    || user?.email
    || 'Administrator'

  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View style={styles.brand}>
          <View style={styles.brandMark}><LayoutGrid color={colors.ink} size={19} /></View>
          <View>
            <Text style={styles.brandName}>PEARL <Text style={styles.brandLight}>WORKFORCE</Text></Text>
            <Text style={styles.brandCaption}>ADMIN WORKSPACE</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh dashboard"
          disabled={loading}
          onPress={onRefresh}
          style={styles.refreshButton}
        >
          {loading ? <ActivityIndicator color={colors.blue} size="small" /> : <RefreshCw color={colors.blue} size={18} />}
        </Pressable>
      </View>
      <View style={styles.profileStrip}>
        <View style={styles.profileAvatar}><Text style={styles.profileInitials}>{getInitials(name)}</Text></View>
        <View style={styles.profileCopy}>
          <Text style={styles.profileGreeting}>Good day,</Text>
          <Text numberOfLines={1} style={styles.profileName}>{name}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          accessibilityHint="Opens a confirmation before signing out"
          disabled={signingOut}
          onPress={onSignOut}
          style={({ pressed }) => [
            styles.adminBadge,
            styles.adminBadgeAction,
            pressed && styles.adminBadgePressed,
            signingOut && styles.disabled,
          ]}
        >
          <ShieldCheck color={colors.green} size={14} />
          <Text style={styles.adminBadgeText}>{signingOut ? 'SIGNING OUT' : 'ADMIN'}</Text>
          {!signingOut && <ChevronRight color={colors.green} size={13} />}
          {signingOut && <ActivityIndicator color={colors.green} size="small" />}
        </Pressable>
      </View>
      {!!signOutError && <Text accessibilityLiveRegion="polite" style={styles.headerSignOutError}>{signOutError}</Text>}
    </View>
  )
}

function StatCard({ icon: Icon, label, value, note, green = false }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, green ? styles.successTint : styles.blueTint]}>
        <Icon color={green ? colors.green : colors.blue} size={18} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statNote}>{note}</Text>
    </View>
  )
}

function HomeScreen({ data, loading, error, navigation }) {
  const todayAttendance = data.attendance.filter(
    (record) => String(record.attendance_date || '').slice(0, 10) === getToday(),
  )
  const employeeNames = useMemo(
    () => new Map(data.employees.map((employee) => [String(employee.employee_id), getName(employee)])),
    [data.employees],
  )
  const checkedIn = todayAttendance.filter((record) =>
    record.check_in || ['present', 'on time', 'late', 'checked in'].includes(String(record.status || '').toLowerCase()),
  ).length

  return (
    <Page>
      {!!error && <ErrorBanner message={error} />}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeEyebrow}>PEOPLE AT A GLANCE</Text>
          <Text style={styles.welcomeTitle}>Your team, in good hands.</Text>
          <Text style={styles.welcomeText}>A clear view of your workforce today.</Text>
        </View>
        <View style={styles.welcomeIcon}><Users color="#bae6fd" size={35} /></View>
      </View>
      <SectionHeading eyebrow="WORKFORCE SNAPSHOT" title="Organization" />
      <View style={styles.statGrid}>
        <StatCard icon={Users} label="Employees" value={data.employees.length} note="Approved profiles" />
        <StatCard icon={Building2} label="Departments" value={data.departments.length} note="Active teams" green />
        <StatCard icon={CalendarCheck} label="Checked in" value={checkedIn} note="Today" green />
        <StatCard icon={Clock3} label="Attendance" value={data.attendance.length} note="Records on file" />
      </View>
      <SectionHeading eyebrow="LATEST PROFILES" title="Recently added" action="All employees" onPress={() => navigation.navigate('Employees')} />
      <View style={styles.card}>
        {loading && !data.employees.length ? <LoadingBlock /> : data.employees.length
          ? data.employees.slice(0, 5).map((employee, index) => <EmployeeRow key={employee.employee_id} employee={employee} index={index} />)
          : <EmptyBlock>No approved employee profiles yet.</EmptyBlock>}
      </View>
      <SectionHeading eyebrow="TODAY" title="Attendance activity" action="View attendance" onPress={() => navigation.navigate('Attendance')} />
      <View style={styles.card}>
        {todayAttendance.length
          ? todayAttendance.slice(0, 4).map((record) => (
            <AttendanceRow
              key={record.attendance_id}
              record={record}
              name={employeeNames.get(String(record.employee_id)) || `Employee #${record.employee_id}`}
            />
          ))
          : <EmptyBlock>No attendance records for today.</EmptyBlock>}
      </View>
    </Page>
  )
}

function EmployeeField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  secureTextEntry = false,
  autoCapitalize = 'sentences',
}) {
  return (
    <View style={styles.employeeField}>
      <Text style={styles.employeeFieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        autoCorrect={!secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#9ba8b1"
        secureTextEntry={secureTextEntry}
        style={[styles.employeeFieldInput, multiline && styles.employeeFieldMultiline]}
        value={value}
      />
    </View>
  )
}

function EmployeesScreen({ data, loading, error, onRefresh, user }) {
  const [query, setQuery] = useState('')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(profileError, () => setProfileError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState('')
  const [statusBusy, setStatusBusy] = useState(false)
  const [openSelector, setOpenSelector] = useState('')
  const [photoUri, setPhotoUri] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [fileBusy, setFileBusy] = useState(false)
  const profileRequestId = useRef(0)
  const canManageFiles = ['admin', 'hr'].includes(String(user?.role_name || '').toLowerCase())

  const loadProfile = useCallback(async () => {
    if (selectedEmployeeId == null) return
    const requestId = ++profileRequestId.current
    setProfileLoading(true)
    setProfileError('')
    try {
      const result = await fetchAdminEmployeeProfile(selectedEmployeeId)
      if (requestId !== profileRequestId.current) return
      setProfile(result)
      setPhotoUri('')
      setForm(Object.fromEntries(
        ['first_name', 'last_name', 'gender', 'date_of_birth', 'phone', 'address',
          'job_title', 'employment_date', 'department_id', 'position_id'].map((key) => [
          key,
          result.employee[key] == null ? '' : String(result.employee[key]),
        ]),
      ))
    } catch (requestError) {
      if (requestId !== profileRequestId.current) return
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to load the employee profile.')
    } finally {
      if (requestId === profileRequestId.current) setProfileLoading(false)
    }
  }, [selectedEmployeeId])

  async function selectEmployee(employeeId) {
    if (employeeId == null) {
      setProfile(null)
      setNotice('')
      setEditing(false)
      setPhotoUri('')
      setSelectedEmployeeId(null)
      return
    }

    const requestId = ++profileRequestId.current
    setProfile(null)
    setNotice('')
    setEditing(false)
    setPhotoUri('')
    setProfileLoading(true)
    setProfileError('')
    setSelectedEmployeeId(employeeId)

    try {
      const result = await fetchAdminEmployeeProfile(employeeId)
      if (requestId !== profileRequestId.current) return
      setProfile(result)
      setForm(Object.fromEntries(
        ['first_name', 'last_name', 'gender', 'date_of_birth', 'phone', 'address',
          'job_title', 'employment_date', 'department_id', 'position_id'].map((key) => [
          key,
          result.employee[key] == null ? '' : String(result.employee[key]),
        ]),
      ))
    } catch (requestError) {
      if (requestId !== profileRequestId.current) return
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to load the employee profile.')
    } finally {
      if (requestId === profileRequestId.current) setProfileLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    const employeeId = profile?.employee?.employee_id
    if (!employeeId || !profile.employee.photo_url) {
      return () => { active = false }
    }

    fetchAdminEmployeeFile('photo', employeeId)
      .then(({ bytes, contentType }) => {
        const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
        const file = new FileSystem.File(FileSystem.Paths.cache, `employee-${employeeId}-${Date.now()}.${extension}`)
        file.write(bytes)
        if (active) setPhotoUri(file.uri)
      })
      .catch((requestError) => {
        if (active) setProfileError(requestError instanceof Error ? requestError.message : 'Unable to load the employee photo.')
      })
    return () => { active = false }
  }, [profile?.employee?.employee_id, profile?.employee?.photo_url])

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return data.employees
    return data.employees.filter((employee) =>
      `${getName(employee)} ${employee.email || ''} ${employee.department_name || ''}`.toLowerCase().includes(value),
    )
  }, [data.employees, query])

  async function saveProfile() {
    if (!profile) return
    setSaving(true)
    setProfileError('')
    setNotice('')
    try {
      const result = await saveAdminEmployeeProfile(profile.employee.employee_id, {
        first_name: form.first_name,
        last_name: form.last_name,
        gender: form.gender,
        date_of_birth: form.date_of_birth,
        phone: form.phone,
        address: form.address,
        job_title: form.job_title,
        employment_date: form.employment_date,
        department_id: form.department_id || null,
        position_id: form.position_id || null,
      })
      setEditing(false)
      setNotice(result.message || 'Employee details updated.')
      await Promise.all([loadProfile(), onRefresh()])
    } catch (requestError) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to save employee details.')
    } finally {
      setSaving(false)
    }
  }

  async function updateEmploymentStatus() {
    if (!profile || !statusTarget) return
    setStatusBusy(true)
    setProfileError('')
    setNotice('')
    try {
      const result = await changeAdminEmployeeStatus(profile.employee.employee_id, statusTarget)
      setProfile((current) => current ? {
        ...current,
        employee: {
          ...current.employee,
          employment_status: result.employment_status,
        },
      } : current)
      setStatusTarget('')
      setNotice(result.message || (statusTarget === 'inactive'
        ? 'Employee deactivated successfully.'
        : 'Employee reactivated successfully.'))
      await Promise.all([loadProfile(), onRefresh()])
    } catch (requestError) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to change employee status.')
    } finally {
      setStatusBusy(false)
    }
  }

  async function pickProfilePhoto(source) {
    if (!profile || !canManageFiles) return
    setProfileError('')
    setFileBusy(true)
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync()
        if (!permission.granted) {
          throw new Error('Allow camera access to take a profile photo.')
        }
      }

      const picker = source === 'camera'
        ? ImagePicker.launchCameraAsync
        : ImagePicker.launchImageLibraryAsync
      const result = await picker({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      })
      if (result.canceled) return
      const asset = result.assets?.[0]
      if (!asset?.uri) throw new Error('The selected photo could not be read.')
      const selectedMimeType = asset.mimeType?.toLowerCase()
      const fileExtension = asset.fileName?.split('.').pop()?.toLowerCase()
      const extension = selectedMimeType === 'image/png' || (!selectedMimeType && fileExtension === 'png')
        ? 'png'
        : selectedMimeType === 'image/webp' || (!selectedMimeType && fileExtension === 'webp')
          ? 'webp'
          : 'jpg'
      const mimeType = extension === 'png'
        ? 'image/png'
        : extension === 'webp'
          ? 'image/webp'
          : 'image/jpeg'
      const response = await uploadAdminEmployeePhoto(profile.employee.employee_id, {
        uri: asset.uri,
        name: `profile-photo.${extension}`,
        mimeType,
      })
      setNotice(response.message || 'Profile photo updated.')
      await loadProfile()
    } catch (requestError) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to upload the profile photo.')
    } finally {
      setFileBusy(false)
    }
  }

  function chooseProfilePhoto() {
    Alert.alert('Choose profile photo', 'Take a new photo or select one from your photo library.', [
      { text: 'Take photo', onPress: () => pickProfilePhoto('camera') },
      { text: 'Choose from library', onPress: () => pickProfilePhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ])
  }

  async function addEmployeeDocument() {
    if (!profile || !canManageFiles || !documentType.trim()) {
      setProfileError('Enter a document type before choosing a file.')
      return
    }
    setProfileError('')
    setFileBusy(true)
    try {
      
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/webp',
          'text/plain',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      })
      if (result.canceled) return
      const asset = result.assets?.[0]
      if (!asset?.uri || !asset.name) throw new Error('The selected document could not be read.')
      if (asset.size > 15 * 1024 * 1024) throw new Error('Employee documents must be no larger than 15 MB.')
      const response = await uploadAdminEmployeeDocument(profile.employee.employee_id, documentType.trim(), asset)
      setDocumentType('')
      setNotice(response.message || 'Document uploaded.')
      await loadProfile()
    } catch (requestError) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to upload the document.')
    } finally {
      setFileBusy(false)
    }
  }

  async function openEmployeeDocument(document) {
    setProfileError('')
    setFileBusy(true)
    try {
      const { bytes, contentType } = await fetchAdminEmployeeFile('document', document.document_id)
      const safeName = String(document.document_name || `employee-document-${document.document_id}`)
        .replace(/[^\w.-]/g, '_')
      const file = new FileSystem.File(FileSystem.Paths.cache, `${crypto.randomUUID()}-${safeName}`)
      file.write(bytes)
      if (!await Sharing.isAvailableAsync()) {
        throw new Error('Document sharing is not available on this device.')
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: contentType,
        dialogTitle: document.document_name || 'Employee document',
      })
    } catch (requestError) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Unable to open the employee document.')
    } finally {
      setFileBusy(false)
    }
  }

  function confirmRemoveEmployeeDocument(document) {
    Alert.alert(
      'Remove employee document?',
      `This permanently removes ${document.document_name || 'the document'} from this employee profile.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setProfileError('')
            setFileBusy(true)
            try {
              const response = await deleteAdminEmployeeDocument(document.document_id)
              setNotice(response.message || 'Document removed.')
              await loadProfile()
            } catch (requestError) {
              setProfileError(requestError instanceof Error ? requestError.message : 'Unable to remove the document.')
            } finally {
              setFileBusy(false)
            }
          },
        },
      ],
    )
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    if (key === 'department_id') setForm((current) => ({ ...current, department_id: value, position_id: '' }))
  }

  if (selectedEmployeeId != null) {
    const employee = profile?.employee
    const positionOptions = (profile?.positions || []).filter((position) => (
      !form.department_id || !position.department_id
      || String(position.department_id) === String(form.department_id)
    ))
    const isInactive = String(employee?.employment_status || '').toLowerCase() === 'inactive'

    return (
      <Page>
        <Pressable accessibilityRole="button" onPress={() => {
          profileRequestId.current += 1
          setSelectedEmployeeId(null)
          setProfile(null)
          setProfileError('')
          setNotice('')
          setEditing(false)
          setPhotoUri('')
          setStatusTarget('')
        }} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹  Back to employees</Text>
        </Pressable>
        {!!profileError && <ErrorBanner message={profileError} />}
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
        {profileLoading && !employee ? <LoadingBlock /> : employee ? (
          <>
            <PageHeading
              eyebrow="EMPLOYEE RECORD"
              title={getName(employee)}
              subtitle={employee.employee_number ? `Employee #${employee.employee_number}` : `Employee #${employee.employee_id}`}
            />
            <View style={styles.employeeIdentityCard}>
              {photoUri
                ? <Image accessibilityLabel={`${getName(employee)} profile photo`} source={{ uri: photoUri }} style={styles.employeePhoto} />
                : <View style={[styles.avatar, styles.avatar0]}>
                    <Text style={styles.avatarText}>{getInitials(getName(employee))}</Text>
                  </View>}
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{employee.email || 'No email address'}</Text>
                <Text style={styles.metaText}>
                  {employee.position_title || employee.job_title || employee.department_name || 'Team member'}
                </Text>
              </View>
              <Text style={[
                styles.employeeStatus,
                isInactive ? styles.employeeStatusInactive : styles.employeeStatusActive,
              ]}>{isInactive ? 'Inactive' : 'Active'}</Text>
            </View>

            <View style={styles.employeeFilesCard}>
              <Text style={styles.sectionTitle}>Profile photo and documents</Text>
              <Text style={styles.metaText}>Photos: JPEG, PNG, or WEBP up to 5 MB. Documents: PDF, DOC/DOCX, JPG, PNG, WEBP, or TXT up to 15 MB.</Text>
              {canManageFiles && (
                <Pressable
                  accessibilityRole="button"
                  disabled={fileBusy}
                  onPress={chooseProfilePhoto}
                  style={[styles.secondaryButton, fileBusy && styles.disabled]}
                >
                  {fileBusy
                    ? <ActivityIndicator color={colors.blue} size="small" />
                    : <Text style={styles.secondaryButtonText}>{employee.photo_url ? 'Change profile photo' : 'Add profile photo'}</Text>}
                </Pressable>
              )}
              {canManageFiles && (
                <>
                  <EmployeeField
                    label="Document type"
                    value={documentType}
                    onChangeText={setDocumentType}
                    placeholder="e.g. Employment contract"
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={fileBusy}
                    onPress={addEmployeeDocument}
                    style={[styles.primaryButton, fileBusy && styles.disabled]}
                  >
                    {fileBusy
                      ? <ActivityIndicator color={colors.paper} size="small" />
                      : <Text style={styles.primaryButtonText}>Choose and upload document</Text>}
                  </Pressable>
                </>
              )}
              {(profile?.documents || []).map((document) => (
                <View key={document.document_id} style={styles.employeeDocumentRow}>
                  <View style={styles.rowCopy}>
                    <Text numberOfLines={1} style={styles.rowTitle}>{document.document_name}</Text>
                    <Text style={styles.metaText}>{document.document_type} · {prettyDate(document.uploaded_at)}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${document.document_name}`}
                    disabled={fileBusy}
                    onPress={() => openEmployeeDocument(document)}
                    style={styles.documentAction}
                  >
                    <Text style={styles.actionLinkText}>View / save</Text>
                  </Pressable>
                  {canManageFiles && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${document.document_name}`}
                      disabled={fileBusy}
                      onPress={() => confirmRemoveEmployeeDocument(document)}
                      style={styles.documentAction}
                    >
                      <Text style={styles.dangerButtonText}>Remove</Text>
                    </Pressable>
                  )}
                </View>
              ))}
              {!(profile?.documents || []).length && <EmptyBlock>No employee documents have been uploaded.</EmptyBlock>}
            </View>

            {editing ? (
              <View style={styles.employeeFormCard}>
                <EmployeeField label="First name" value={form.first_name || ''} onChangeText={(value) => updateField('first_name', value)} />
                <EmployeeField label="Last name" value={form.last_name || ''} onChangeText={(value) => updateField('last_name', value)} />
                <EmployeeField label="Gender" value={form.gender || ''} onChangeText={(value) => updateField('gender', value)} placeholder="Male, female, or other" />
                <EmployeeField label="Date of birth (YYYY-MM-DD)" value={form.date_of_birth || ''} onChangeText={(value) => updateField('date_of_birth', value)} placeholder="YYYY-MM-DD" />
                <EmployeeField label="Phone" value={form.phone || ''} onChangeText={(value) => updateField('phone', value)} keyboardType="phone-pad" />
                <EmployeeField label="Address" value={form.address || ''} onChangeText={(value) => updateField('address', value)} multiline />
                <EmployeeField label="Job title" value={form.job_title || ''} onChangeText={(value) => updateField('job_title', value)} />
                <EmployeeField label="Employment date (YYYY-MM-DD)" value={form.employment_date || ''} onChangeText={(value) => updateField('employment_date', value)} placeholder="YYYY-MM-DD" />
                <Text style={styles.employeeFieldLabel}>Department</Text>
                <Pressable accessibilityRole="button" onPress={() => setOpenSelector(openSelector === 'department' ? '' : 'department')} style={styles.selectorButton}>
                  <Text style={styles.selectorText}>
                    {profile.departments.find((item) => String(item.department_id) === String(form.department_id))?.department_name || 'Select department'}
                  </Text>
                  <ChevronRight color={colors.muted} size={16} />
                </Pressable>
                {openSelector === 'department' && (
                  <View style={styles.selectorOptions}>
                    <Pressable onPress={() => { updateField('department_id', ''); setOpenSelector('') }} style={styles.selectorOption}>
                      <Text style={styles.selectorText}>No department</Text>
                    </Pressable>
                    {profile.departments.map((item) => (
                      <Pressable key={item.department_id} onPress={() => { updateField('department_id', String(item.department_id)); setOpenSelector('') }} style={styles.selectorOption}>
                        <Text style={styles.selectorText}>{item.department_name}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                <Text style={styles.employeeFieldLabel}>Position</Text>
                <Pressable accessibilityRole="button" onPress={() => setOpenSelector(openSelector === 'position' ? '' : 'position')} style={styles.selectorButton}>
                  <Text style={styles.selectorText}>
                    {profile.positions.find((item) => String(item.position_id) === String(form.position_id))?.position_title || 'Select position'}
                  </Text>
                  <ChevronRight color={colors.muted} size={16} />
                </Pressable>
                {openSelector === 'position' && (
                  <View style={styles.selectorOptions}>
                    <Pressable onPress={() => { updateField('position_id', ''); setOpenSelector('') }} style={styles.selectorOption}>
                      <Text style={styles.selectorText}>No position</Text>
                    </Pressable>
                    {positionOptions.map((item) => (
                      <Pressable key={item.position_id} onPress={() => { updateField('position_id', String(item.position_id)); setOpenSelector('') }} style={styles.selectorOption}>
                        <Text style={styles.selectorText}>{item.position_title}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                <View style={styles.employeeActions}>
                  <Pressable accessibilityRole="button" disabled={saving} onPress={() => {
                    setForm(Object.fromEntries(
                      ['first_name', 'last_name', 'gender', 'date_of_birth', 'phone', 'address',
                        'job_title', 'employment_date', 'department_id', 'position_id'].map((key) => [
                        key,
                        profile.employee[key] == null ? '' : String(profile.employee[key]),
                      ]),
                    ))
                    setEditing(false)
                    setOpenSelector('')
                  }} style={[styles.secondaryButton, saving && styles.disabled]}>
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={saving} onPress={saveProfile} style={[styles.primaryButton, saving && styles.disabled]}>
                    {saving ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.primaryButtonText}>Save changes</Text>}
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.employeeDetailsCard}>
                  {[
                    ['Department', employee.department_name],
                    ['Position', employee.position_title || employee.job_title],
                    ['Phone', employee.phone],
                    ['Gender', employee.gender],
                    ['Date of birth', employee.date_of_birth],
                    ['Employment date', employee.employment_date],
                    ['Address', employee.address],
                  ].map(([label, value]) => (
                    <View key={label} style={styles.employeeDetailRow}>
                      <Text style={styles.employeeDetailLabel}>{label}</Text>
                      <Text style={styles.employeeDetailValue}>{value || '—'}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.employeeActions}>
                  <Pressable accessibilityRole="button" onPress={() => { setEditing(true); setNotice('') }} style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>Edit details</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={statusBusy}
                    onPress={() => setStatusTarget(isInactive ? 'active' : 'inactive')}
                    style={[isInactive ? styles.secondaryButton : styles.dangerButton, statusBusy && styles.disabled]}
                  >
                    <Text style={isInactive ? styles.secondaryButtonText : styles.dangerButtonText}>
                      {isInactive ? 'Reactivate' : 'Deactivate'}
                    </Text>
                  </Pressable>
                </View>
                {!!statusTarget && (
                  <View style={styles.confirmCard}>
                    <Text style={styles.confirmTitle}>{statusTarget === 'inactive' ? 'Deactivate employee?' : 'Reactivate employee?'}</Text>
                    <Text style={styles.metaText}>
                      {statusTarget === 'inactive'
                        ? 'This employee will lose login access while historical records remain preserved.'
                        : 'The employee will regain login access if account requirements are still satisfied.'}
                    </Text>
                    <View style={styles.employeeActions}>
                      <Pressable accessibilityRole="button" disabled={statusBusy} onPress={() => setStatusTarget('')} style={styles.secondaryButton}>
                        <Text style={styles.secondaryButtonText}>Cancel</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" disabled={statusBusy} onPress={updateEmploymentStatus} style={[statusTarget === 'inactive' ? styles.dangerButton : styles.primaryButton, statusBusy && styles.disabled]}>
                        {statusBusy
                          ? <ActivityIndicator color={colors.paper} size="small" />
                          : <Text style={statusTarget === 'inactive' ? styles.dangerButtonText : styles.primaryButtonText}>{statusTarget === 'inactive' ? 'Confirm deactivate' : 'Confirm reactivate'}</Text>}
                      </Pressable>
                    </View>
                  </View>
                )}
              </>
            )}
          </>
        ) : !profileLoading ? (
          <>
            <EmptyBlock>Employee profile unavailable.</EmptyBlock>
            <Pressable accessibilityRole="button" onPress={loadProfile} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </>
        ) : null}
      </Page>
    )
  }

  return (
    <Page>
      {!!error && <ErrorBanner message={error} />}
      <PageHeading eyebrow="YOUR PEOPLE" title="Employees" subtitle={`${data.employees.length} approved profiles`} />
      <View style={styles.searchBox}>
        <Search color={colors.muted} size={18} />
        <TextInput
          accessibilityLabel="Search employees"
          autoCapitalize="none"
          onChangeText={setQuery}
          placeholder="Search name, email or team"
          placeholderTextColor="#9ba8b1"
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
      </View>
      <View style={styles.card}>
        {loading && !data.employees.length ? <LoadingBlock /> : filtered.length
          ? filtered.map((employee, index) => (
            <EmployeeRow
              key={employee.employee_id}
              employee={employee}
              index={index}
              onPress={() => selectEmployee(employee.employee_id)}
            />
          ))
          : <EmptyBlock>{query ? 'No employees match your search.' : 'No approved employees found.'}</EmptyBlock>}
      </View>
    </Page>
  )
}

function AttendanceScreen({ data, loading, error }) {
  const today = getToday()
  const todayAttendance = data.attendance.filter((record) => String(record.attendance_date || '').slice(0, 10) === today)
  const earlier = data.attendance.filter((record) => String(record.attendance_date || '').slice(0, 10) !== today).slice(0, 8)
  const employeeNames = useMemo(
    () => new Map(data.employees.map((employee) => [String(employee.employee_id), getName(employee)])),
    [data.employees],
  )
  return (
    <Page>
      {!!error && <ErrorBanner message={error} />}
      <PageHeading eyebrow="TEAM PULSE" title="Attendance" subtitle="A recent view of your team’s check-ins." />
      <View style={styles.summaryCard}>
        <View style={[styles.rowIcon, styles.blueTint]}><CalendarCheck color={colors.blue} size={18} /></View>
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>Today’s attendance</Text>
          <Text style={styles.metaText}>{prettyDate(today)}</Text>
        </View>
        <Text style={styles.summaryCount}>{todayAttendance.length}</Text>
      </View>
      <View style={styles.card}>
        {loading && !data.attendance.length ? <LoadingBlock /> : todayAttendance.length
          ? todayAttendance.map((record) => (
            <AttendanceRow
              key={record.attendance_id}
              record={record}
              name={employeeNames.get(String(record.employee_id)) || `Employee #${record.employee_id}`}
            />
          ))
          : <EmptyBlock>No attendance has been recorded today.</EmptyBlock>}
      </View>
      <SectionHeading eyebrow="RECENT RECORDS" title="Earlier activity" />
      <View style={styles.card}>
        {earlier.length ? earlier.map((record) => (
          <View key={record.attendance_id} style={styles.listRow}>
            <View style={[styles.rowIcon, styles.neutralTint]}><Clock3 color={colors.muted} size={17} /></View>
            <View style={styles.rowCopy}>
              <Text numberOfLines={1} style={styles.rowTitle}>
                {employeeNames.get(String(record.employee_id)) || `Employee #${record.employee_id}`}
              </Text>
              <Text style={styles.metaText}>{prettyDate(record.attendance_date)}</Text>
            </View>
            <Text style={styles.status}>{record.status || 'Recorded'}</Text>
          </View>
        )) : <EmptyBlock>No earlier attendance records.</EmptyBlock>}
      </View>
    </Page>
  )
}

function ErrorBanner({ message }) {
  return (
    <View style={styles.errorBanner}>
      <CircleAlert color={colors.error} size={17} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  )
}

function MoreMenu({ navigation }) {
  return (
    <Page>
      <PageHeading eyebrow="WORKSPACE" title="More" subtitle="Tools and resources for your organization." />
      <View style={styles.card}>
        {moreItems.map(({ title, description, icon: Icon }) => (
          <Pressable
            accessibilityRole="button"
            key={title}
            onPress={() => navigation.navigate(title)}
            style={styles.menuRow}
          >
            <View style={[styles.rowIcon, styles.blueTint]}><Icon color={colors.blue} size={18} /></View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{title}</Text>
              <Text style={styles.metaText}>{description}</Text>
            </View>
            <ChevronRight color="#9aa8b2" size={17} />
          </Pressable>
        ))}
      </View>
    </Page>
  )
}

function getCurrentPayMonth() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function getMonthPeriod(month) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month)
  if (!match) throw new Error('Enter a valid pay month using YYYY-MM.')
  const year = Number(match[1])
  const monthNumber = Number(match[2])
  return {
    pay_period_start: `${month}-01`,
    pay_period_end: `${year}-${String(monthNumber).padStart(2, '0')}-${String(new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()).padStart(2, '0')}`,
  }
}

function formatPayrollMoney(value) {
  const amount = Number(value)
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX', maximumFractionDigits: 2 }).format(amount)
    : '—'
}

function PayrollField({ label, value, onChangeText, placeholder, keyboardType = 'default', multiline = false, maxLength }) {
  return (
    <View style={styles.payrollField}>
      <Text style={styles.payrollFieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#9ba8b1"
        style={[styles.payrollFieldInput, multiline && styles.employeeFieldMultiline]}
        value={value}
      />
    </View>
  )
}

function PayrollEmployeePicker({ label, employees, value, onSelect, open, onToggle }) {
  const selected = employees.find((employee) => String(employee.employee_id) === String(value))
  return (
    <View style={styles.payrollField}>
      <Text style={styles.payrollFieldLabel}>{label}</Text>
      <Pressable accessibilityRole="button" onPress={onToggle} style={styles.selectorButton}>
        <Text numberOfLines={1} style={styles.selectorText}>
          {selected ? `${getName(selected)}${selected.employee_number ? ` · ${selected.employee_number}` : ''}` : 'Select employee'}
        </Text>
        <ChevronRight color={colors.muted} size={16} />
      </Pressable>
      {open && (
        <View style={styles.selectorOptions}>
          {employees.length ? employees.map((employee) => (
            <Pressable
              accessibilityRole="button"
              key={employee.employee_id}
              onPress={() => onSelect(String(employee.employee_id))}
              style={styles.selectorOption}
            >
              <Text style={styles.selectorText}>{getName(employee)}{employee.employee_number ? ` · ${employee.employee_number}` : ''}</Text>
            </Pressable>
          )) : <Text style={styles.metaText}>No approved employees are available.</Text>}
        </View>
      )}
    </View>
  )
}

function PayrollScreen({ data, loading, error, onRefresh }) {
  const [salaryForm, setSalaryForm] = useState({
    employee_id: '',
    monthly_basic_salary: '',
    effective_from: '',
    effective_to: '',
    notes: '',
  })
  const [draftForm, setDraftForm] = useState({
    employee_id: '',
    pay_month: getCurrentPayMonth(),
    allowances: '0',
    deductions: '0',
  })
  const [openForm, setOpenForm] = useState('')
  const [openPicker, setOpenPicker] = useState('')
  const [busy, setBusy] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [localError, setLocalError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(localError, () => setLocalError(''))
  useAutoDismissMessage(notice, () => setNotice(''))

  const payroll = data?.payroll || []
  const salaryHistory = data?.salaryHistory || []
  const employees = data?.employees || []

  function displayEmployee(employeeId) {
    const employee = employees.find((record) => String(record.employee_id) === String(employeeId))
    return employee
      ? `${getName(employee)}${employee.employee_number ? ` · ${employee.employee_number}` : ''}`
      : `Employee #${employeeId}`
  }

  async function saveSalary() {
    setBusy('salary')
    setLocalError('')
    setNotice('')
    try {
      const result = await createAdminEmployeeSalaryHistory({
        ...salaryForm,
        employee_id: Number(salaryForm.employee_id),
        effective_to: salaryForm.effective_to || null,
        notes: salaryForm.notes.trim() || null,
      })
      setSalaryForm({ employee_id: '', monthly_basic_salary: '', effective_from: '', effective_to: '', notes: '' })
      setOpenForm('')
      setNotice(result.message || 'Salary period saved.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to save the salary period.')
    } finally {
      setBusy('')
    }
  }

  async function createPayrollDraft() {
    setBusy('draft')
    setLocalError('')
    setNotice('')
    try {
      const period = getMonthPeriod(draftForm.pay_month)
      const result = await requestAdminPayrollOperation('create', {
        employee_id: Number(draftForm.employee_id),
        ...period,
        allowances: draftForm.allowances,
        deductions: draftForm.deductions,
      })
      setDraftForm({ employee_id: '', pay_month: getCurrentPayMonth(), allowances: '0', deductions: '0' })
      setOpenForm('')
      setNotice(result.message || 'Payroll draft created.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to create payroll.')
    } finally {
      setBusy('')
    }
  }

  async function submitTransition() {
    if (!confirmation) return
    const current = confirmation
    setBusy(String(current.record.payroll_id))
    setLocalError('')
    setNotice('')
    try {
      const values = current.operation === 'mark_paid'
        ? { payroll_id: current.record.payroll_id, payment_date: getToday() }
        : { payroll_id: current.record.payroll_id }
      const result = await requestAdminPayrollOperation(current.operation, values)
      setNotice(result.message || 'Payroll updated.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to update payroll.')
    } finally {
      setBusy('')
      setConfirmation(null)
    }
  }

  const message = localError || error
  return (
    <Page>
      {!!message && <ErrorBanner message={message} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
      <PageHeading
        eyebrow="ADMINISTRATION"
        title="Payroll"
        subtitle="Manage salary periods, create monthly payroll drafts, and track approvals and payments."
      />
      <View style={styles.payrollInfo}>
        <Text style={styles.payrollInfoText}>
          Basic salary effective on the first day of the selected month is used. Enter actual allowances and employee deductions. This does not calculate PAYE or NSSF; confirm statutory deductions separately.
        </Text>
      </View>

      <SectionHeading eyebrow="COMPENSATION" title="Monthly basic salary" />
      <View style={styles.payrollSectionCard}>
        <Pressable
          accessibilityRole="button"
          disabled={employees.length === 0 || busy !== ''}
          onPress={() => { setOpenForm(openForm === 'salary' ? '' : 'salary'); setLocalError('') }}
          style={[styles.primaryButton, (employees.length === 0 || busy !== '') && styles.disabled]}
        >
          <Text style={styles.primaryButtonText}>Add salary period</Text>
        </Pressable>
        {openForm === 'salary' && (
          <View style={styles.payrollForm}>
            <PayrollEmployeePicker
              label="Employee"
              employees={employees}
              value={salaryForm.employee_id}
              open={openPicker === 'salary'}
              onToggle={() => setOpenPicker(openPicker === 'salary' ? '' : 'salary')}
              onSelect={(value) => {
                setSalaryForm((current) => ({ ...current, employee_id: value }))
                setOpenPicker('')
              }}
            />
            <PayrollField
              label="Monthly basic salary (UGX)"
              keyboardType="decimal-pad"
              value={salaryForm.monthly_basic_salary}
              onChangeText={(value) => setSalaryForm((current) => ({ ...current, monthly_basic_salary: value }))}
            />
            <PayrollField
              label="Effective from (YYYY-MM-DD)"
              keyboardType="numbers-and-punctuation"
              value={salaryForm.effective_from}
              onChangeText={(value) => setSalaryForm((current) => ({ ...current, effective_from: value }))}
              placeholder="YYYY-MM-DD"
            />
            <PayrollField
              label="Effective to (optional)"
              keyboardType="numbers-and-punctuation"
              value={salaryForm.effective_to}
              onChangeText={(value) => setSalaryForm((current) => ({ ...current, effective_to: value }))}
              placeholder="YYYY-MM-DD"
            />
            <PayrollField
              label="Notes"
              multiline
              value={salaryForm.notes}
              onChangeText={(value) => setSalaryForm((current) => ({ ...current, notes: value }))}
            />
            <View style={styles.employeeActions}>
              <Pressable accessibilityRole="button" disabled={busy !== ''} onPress={() => { setOpenForm(''); setOpenPicker('') }} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy !== '' || !salaryForm.employee_id || !salaryForm.monthly_basic_salary || !salaryForm.effective_from}
                onPress={saveSalary}
                style={[styles.primaryButton, (busy !== '' || !salaryForm.employee_id || !salaryForm.monthly_basic_salary || !salaryForm.effective_from) && styles.disabled]}
              >
                {busy === 'salary' ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.primaryButtonText}>Save salary</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>
      <View style={styles.payrollRecordsCard}>
        {loading && !salaryHistory.length ? <LoadingBlock /> : salaryHistory.length ? salaryHistory.map((record) => (
          <View key={record.salary_id} style={styles.payrollRecord}>
            <Text style={styles.rowTitle}>{displayEmployee(record.employee_id)}</Text>
            <Text style={styles.metaText}>{formatPayrollMoney(record.monthly_basic_salary)} monthly</Text>
            <Text style={styles.metaText}>{record.effective_from} – {record.effective_to || 'Current'}</Text>
            {!!record.notes && <Text style={styles.metaText}>{record.notes}</Text>}
          </View>
        )) : <EmptyBlock>No salary periods have been added.</EmptyBlock>}
      </View>

      <SectionHeading eyebrow="MONTHLY PROCESSING" title="Create a payroll draft" />
      <View style={styles.payrollSectionCard}>
        <Pressable
          accessibilityRole="button"
          disabled={employees.length === 0 || busy !== ''}
          onPress={() => { setOpenForm(openForm === 'draft' ? '' : 'draft'); setLocalError('') }}
          style={[styles.primaryButton, (employees.length === 0 || busy !== '') && styles.disabled]}
        >
          <Text style={styles.primaryButtonText}>Create payroll draft</Text>
        </Pressable>
        {openForm === 'draft' && (
          <View style={styles.payrollForm}>
            <PayrollEmployeePicker
              label="Employee"
              employees={employees}
              value={draftForm.employee_id}
              open={openPicker === 'draft'}
              onToggle={() => setOpenPicker(openPicker === 'draft' ? '' : 'draft')}
              onSelect={(value) => {
                setDraftForm((current) => ({ ...current, employee_id: value }))
                setOpenPicker('')
              }}
            />
            <PayrollField
              label="Pay month (YYYY-MM)"
              keyboardType="numbers-and-punctuation"
              value={draftForm.pay_month}
              onChangeText={(value) => setDraftForm((current) => ({ ...current, pay_month: value }))}
              placeholder="YYYY-MM"
            />
            <PayrollField
              label="Actual allowances (UGX)"
              keyboardType="decimal-pad"
              value={draftForm.allowances}
              onChangeText={(value) => setDraftForm((current) => ({ ...current, allowances: value }))}
            />
            <PayrollField
              label="Employee deductions (UGX)"
              keyboardType="decimal-pad"
              value={draftForm.deductions}
              onChangeText={(value) => setDraftForm((current) => ({ ...current, deductions: value }))}
            />
            <View style={styles.employeeActions}>
              <Pressable accessibilityRole="button" disabled={busy !== ''} onPress={() => { setOpenForm(''); setOpenPicker('') }} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy !== '' || !draftForm.employee_id || !draftForm.pay_month}
                onPress={createPayrollDraft}
                style={[styles.primaryButton, (busy !== '' || !draftForm.employee_id || !draftForm.pay_month) && styles.disabled]}
              >
                {busy === 'draft' ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.primaryButtonText}>Create draft</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <SectionHeading eyebrow="PAYROLL HISTORY" title="Monthly records" />
      <View style={styles.payrollRecordsCard}>
        {loading && !payroll.length ? <LoadingBlock /> : payroll.length ? payroll.map((record) => (
          <View key={record.payroll_id} style={styles.payrollRecord}>
            <View style={styles.payrollRecordHeading}>
              <Text numberOfLines={1} style={styles.rowTitle}>{displayEmployee(record.employee_id)}</Text>
              <Text style={[
                styles.payrollStatus,
                String(record.status).toLowerCase() === 'paid' ? styles.payrollStatusPaid
                  : String(record.status).toLowerCase() === 'approved' ? styles.payrollStatusApproved
                    : styles.payrollStatusDraft,
              ]}>{record.status || '—'}</Text>
            </View>
            <Text style={styles.metaText}>{record.pay_period_start} – {record.pay_period_end}</Text>
            <Text style={styles.payrollAmount}>{formatPayrollMoney(record.net_salary)}</Text>
            {record.status === 'draft' && (
              <Pressable
                accessibilityRole="button"
                disabled={busy !== ''}
                onPress={() => setConfirmation({ record, operation: 'approve' })}
                style={[styles.secondaryButton, styles.payrollActionButton, busy === String(record.payroll_id) && styles.disabled]}
              >
                {busy === String(record.payroll_id) ? <ActivityIndicator color={colors.blue} size="small" /> : <Text style={styles.secondaryButtonText}>Approve & publish</Text>}
              </Pressable>
            )}
            {record.status === 'approved' && (
              <Pressable
                accessibilityRole="button"
                disabled={busy !== ''}
                onPress={() => setConfirmation({ record, operation: 'mark_paid' })}
                style={[styles.dangerButton, styles.payrollActionButton, busy === String(record.payroll_id) && styles.disabled]}
              >
                {busy === String(record.payroll_id) ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.dangerButtonText}>Mark paid</Text>}
              </Pressable>
            )}
            {record.status === 'paid' && !!record.payment_date && (
              <Text style={styles.payrollPaidDate}>Paid {record.payment_date}</Text>
            )}
          </View>
        )) : <EmptyBlock>No payroll records are available.</EmptyBlock>}
      </View>
      {!!confirmation && (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>
            {confirmation.operation === 'approve' ? 'Approve payroll?' : 'Mark payroll paid?'}
          </Text>
          <Text style={styles.metaText}>
            {confirmation.operation === 'approve'
              ? `Publish payroll for ${displayEmployee(confirmation.record.employee_id)}? Approved records become visible to the employee.`
              : `Mark payroll for ${displayEmployee(confirmation.record.employee_id)} as paid with today as the payment date?`}
          </Text>
          <View style={styles.employeeActions}>
            <Pressable accessibilityRole="button" disabled={busy !== ''} onPress={() => setConfirmation(null)} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy !== ''}
              onPress={submitTransition}
              style={[confirmation.operation === 'approve' ? styles.primaryButton : styles.dangerButton, busy !== '' && styles.disabled]}
            >
              {busy !== ''
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <Text style={confirmation.operation === 'approve' ? styles.primaryButtonText : styles.dangerButtonText}>
                    {confirmation.operation === 'approve' ? 'Approve & publish' : 'Mark paid'}
                  </Text>}
            </Pressable>
          </View>
        </View>
      )}
    </Page>
  )
}

function AnnouncementChoice({ label, value, options, onChange }) {
  return (
    <View style={styles.announcementField}>
      <Text style={styles.announcementFieldLabel}>{label}</Text>
      <View style={styles.announcementChoices}>
        {options.map((option) => {
          const selected = value === option
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              key={option}
              onPress={() => onChange(option)}
              style={[styles.announcementChoice, selected && styles.announcementChoiceSelected]}
            >
              <Text style={[styles.announcementChoiceText, selected && styles.announcementChoiceTextSelected]}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function announcementDateInput(value) {
  return value ? String(value).replace(' ', 'T').slice(0, 16) : ''
}

function AnnouncementsScreen({ records, loading, error, onRefresh, canDelete }) {
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    title: '',
    content: '',
    audience: 'all',
    status: 'draft',
    publish_at: '',
    expires_at: '',
  })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(localError, () => setLocalError(''))
  useAutoDismissMessage(notice, () => setNotice(''))

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return records
    return records.filter((record) => (
      `${record.title || ''} ${record.content || ''} ${record.audience || ''} ${record.status || ''}`
        .toLowerCase()
        .includes(needle)
    ))
  }, [records, query])

  function startCreate() {
    setEditing(null)
    setForm({
      title: '',
      content: '',
      audience: 'all',
      status: 'draft',
      publish_at: '',
      expires_at: '',
    })
    setLocalError('')
    setNotice('')
    setFormOpen(true)
  }

  function startEdit(record) {
    setEditing(record)
    setForm({
      title: record.title || '',
      content: record.content || '',
      audience: record.audience || 'all',
      status: record.status || 'draft',
      publish_at: announcementDateInput(record.publish_at),
      expires_at: announcementDateInput(record.expires_at),
    })
    setLocalError('')
    setNotice('')
    setFormOpen(true)
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function saveAnnouncement() {
    setBusy(true)
    setLocalError('')
    setNotice('')
    const payload = {
      ...form,
      publish_at: form.publish_at ? form.publish_at.replace('T', ' ') : null,
      expires_at: form.expires_at ? form.expires_at.replace('T', ' ') : null,
    }
    try {
      const result = editing
        ? await updateAdminRecord('announcements', editing.announcement_id, payload)
        : await createAdminRecord('announcements', payload)
      setFormOpen(false)
      setEditing(null)
      setNotice(result.message || (editing ? 'Announcement updated.' : 'Announcement created.'))
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to save the announcement.')
    } finally {
      setBusy(false)
    }
  }

  async function removeAnnouncement() {
    if (!deleteTarget) return
    setBusy(true)
    setLocalError('')
    setNotice('')
    try {
      const result = await deleteAdminRecord('announcements', deleteTarget.announcement_id)
      setDeleteTarget(null)
      setNotice(result.message || 'Announcement deleted.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to delete the announcement.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      {!!(localError || error) && <ErrorBanner message={localError || error} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
      <PageHeading
        eyebrow="ADMINISTRATION"
        title="Announcements"
        subtitle="Create and manage updates for employees and administrators."
      />
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={formOpen ? () => setFormOpen(false) : startCreate}
        style={[styles.primaryButton, busy && styles.disabled, styles.announcementCreateButton]}
      >
        <Text style={styles.primaryButtonText}>{formOpen ? 'Close form' : 'Add announcement'}</Text>
      </Pressable>

      {formOpen && (
        <View style={styles.announcementFormCard}>
          <Text style={styles.confirmTitle}>{editing ? 'Edit announcement' : 'Create announcement'}</Text>
          <PayrollField
            label="Title"
            maxLength={255}
            value={form.title}
            onChangeText={(value) => updateField('title', value)}
          />
          <PayrollField
            label="Content"
            maxLength={10000}
            multiline
            value={form.content}
            onChangeText={(value) => updateField('content', value)}
          />
          <AnnouncementChoice
            label="Audience"
            value={form.audience}
            options={['all', 'employees', 'admin', 'hr']}
            onChange={(value) => updateField('audience', value)}
          />
          <AnnouncementChoice
            label="Status"
            value={form.status}
            options={['draft', 'published', 'archived']}
            onChange={(value) => updateField('status', value)}
          />
          <PayrollField
            label="Publish at (YYYY-MM-DD HH:MM, optional)"
            keyboardType="numbers-and-punctuation"
            maxLength={16}
            value={form.publish_at}
            onChangeText={(value) => updateField('publish_at', value)}
            placeholder="YYYY-MM-DD HH:MM"
          />
          <PayrollField
            label="Expires at (YYYY-MM-DD HH:MM, optional)"
            keyboardType="numbers-and-punctuation"
            maxLength={16}
            value={form.expires_at}
            onChangeText={(value) => updateField('expires_at', value)}
            placeholder="YYYY-MM-DD HH:MM"
          />
          <View style={styles.employeeActions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => { setFormOpen(false); setLocalError('') }}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy || !form.title.trim() || !form.content.trim()}
              onPress={saveAnnouncement}
              style={[styles.primaryButton, (busy || !form.title.trim() || !form.content.trim()) && styles.disabled]}
            >
              {busy
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <Text style={styles.primaryButtonText}>{editing ? 'Save changes' : 'Create announcement'}</Text>}
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.searchBox}>
        <Search color={colors.muted} size={18} />
        <TextInput
          accessibilityLabel="Search announcements"
          autoCapitalize="none"
          onChangeText={setQuery}
          placeholder="Search title, content, audience or status"
          placeholderTextColor="#9ba8b1"
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
      </View>
      <View style={styles.announcementList}>
        {loading && !records.length ? <LoadingBlock /> : filtered.length ? filtered.map((record) => (
          <View key={record.announcement_id} style={styles.announcementRecord}>
            <View style={styles.announcementRecordHeading}>
              <Text style={[styles.rowTitle, styles.announcementTitle]}>{record.title}</Text>
              <Text style={[
                styles.payrollStatus,
                String(record.status).toLowerCase() === 'published' ? styles.payrollStatusPaid
                  : String(record.status).toLowerCase() === 'archived' ? styles.employeeStatusInactive
                    : styles.payrollStatusDraft,
              ]}>{record.status || 'draft'}</Text>
            </View>
            <Text style={styles.metaText}>Audience: {record.audience || 'all'}</Text>
            <Text style={styles.announcementContent}>{record.content}</Text>
            {!!record.publish_at && <Text style={styles.metaText}>Publishes: {record.publish_at}</Text>}
            {!!record.expires_at && <Text style={styles.metaText}>Expires: {record.expires_at}</Text>}
            <View style={styles.announcementActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => startEdit(record)}
                style={[styles.secondaryButton, styles.announcementActionButton, busy && styles.disabled]}
              >
                <Text style={styles.secondaryButtonText}>Edit</Text>
              </Pressable>
              {canDelete && (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => { setDeleteTarget(record); setLocalError('') }}
                  style={[styles.dangerButton, styles.announcementActionButton, busy && styles.disabled]}
                >
                  <Text style={styles.dangerButtonText}>Delete</Text>
                </Pressable>
              )}
            </View>
          </View>
        )) : (
          <EmptyBlock>{query ? 'No announcements match your search.' : 'No announcements are available.'}</EmptyBlock>
        )}
      </View>
      {!!deleteTarget && (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>Delete announcement?</Text>
          <Text style={styles.metaText}>
            Delete “{deleteTarget.title}”? This action permanently removes the announcement.
          </Text>
          <View style={styles.employeeActions}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setDeleteTarget(null)} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={removeAnnouncement}
              style={[styles.dangerButton, busy && styles.disabled]}
            >
              {busy ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.dangerButtonText}>Delete</Text>}
            </Pressable>
          </View>
        </View>
      )}
    </Page>
  )
}

function LeaveRelationPicker({ label, records, value, getLabel, onSelect, open, onToggle }) {
  const selected = records.find((record) => String(record.id) === String(value))
  return (
    <View style={styles.payrollField}>
      <Text style={styles.payrollFieldLabel}>{label}</Text>
      <Pressable accessibilityRole="button" onPress={onToggle} style={styles.selectorButton}>
        <Text numberOfLines={1} style={styles.selectorText}>
          {selected ? getLabel(selected) : `Select ${label.toLowerCase()}`}
        </Text>
        <ChevronRight color={colors.muted} size={16} />
      </Pressable>
      {open && (
        <View style={styles.selectorOptions}>
          {records.length ? records.map((record) => (
            <Pressable
              accessibilityRole="button"
              key={record.id}
              onPress={() => onSelect(String(record.id))}
              style={styles.selectorOption}
            >
              <Text style={styles.selectorText}>{getLabel(record)}</Text>
            </Pressable>
          )) : <Text style={styles.metaText}>No {label.toLowerCase()} options available.</Text>}
        </View>
      )}
    </View>
  )
}

function LeaveManagementScreen({ data, loading, error, onRefresh, canDelete }) {
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    employee_id: '',
    leave_type_id: '',
    start_date: '',
    end_date: '',
    reason: '',
    status: 'pending',
    review_comment: '',
  })
  const [openPicker, setOpenPicker] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(localError, () => setLocalError(''))
  useAutoDismissMessage(notice, () => setNotice(''))

  const requests = data?.leaveRequests || EMPTY_RECORDS
  const employees = data?.employees || EMPTY_RECORDS
  const leaveTypes = data?.leaveTypes || EMPTY_RECORDS
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return requests
    return requests.filter((request) => {
      const employee = employees.find((item) => String(item.employee_id) === String(request.employee_id))
      const leaveType = leaveTypes.find((item) => String(item.leave_type_id) === String(request.leave_type_id))
      return [
        getName(employee || { employee_id: request.employee_id }),
        employee?.employee_number,
        leaveType?.type_name || request.leave_type,
        request.status,
        request.reason,
        request.review_comment,
        request.start_date,
        request.end_date,
      ].filter(Boolean).join(' ').toLowerCase().includes(needle)
    })
  }, [employees, leaveTypes, query, requests])

  function displayEmployee(employeeId) {
    const employee = employees.find((item) => String(item.employee_id) === String(employeeId))
    return employee
      ? `${getName(employee)}${employee.employee_number ? ` · ${employee.employee_number}` : ''}`
      : `Employee #${employeeId}`
  }

  function displayLeaveType(request) {
    return leaveTypes.find((item) => String(item.leave_type_id) === String(request.leave_type_id))?.type_name
      || request.leave_type
      || `Leave type #${request.leave_type_id}`
  }

  function startCreate() {
    setEditing(null)
    setForm({
      employee_id: '',
      leave_type_id: '',
      start_date: '',
      end_date: '',
      reason: '',
      status: 'pending',
      review_comment: '',
    })
    setLocalError('')
    setNotice('')
    setFormOpen(true)
  }

  function startEdit(request) {
    setEditing(request)
    setForm({
      employee_id: String(request.employee_id || ''),
      leave_type_id: String(request.leave_type_id || ''),
      start_date: String(request.start_date || '').slice(0, 10),
      end_date: String(request.end_date || '').slice(0, 10),
      reason: request.reason || '',
      status: request.status || 'pending',
      review_comment: request.review_comment || '',
    })
    setLocalError('')
    setNotice('')
    setFormOpen(true)
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function saveRequest() {
    setBusy(true)
    setLocalError('')
    setNotice('')
    const payload = {
      employee_id: Number(form.employee_id),
      leave_type_id: Number(form.leave_type_id),
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason.trim(),
      status: form.status,
      review_comment: form.review_comment.trim() || null,
    }
    try {
      const result = editing
        ? await updateAdminRecord('leave_requests', editing.leave_request_id, payload)
        : await createAdminRecord('leave_requests', payload)
      setFormOpen(false)
      setEditing(null)
      setNotice(result.message || (editing ? 'Leave request updated.' : 'Leave request created.'))
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to save the leave request.')
    } finally {
      setBusy(false)
    }
  }

  async function removeRequest() {
    if (!deleteTarget) return
    setBusy(true)
    setLocalError('')
    setNotice('')
    try {
      const result = await deleteAdminRecord('leave_requests', deleteTarget.leave_request_id)
      setDeleteTarget(null)
      setNotice(result.message || 'Leave request deleted.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to delete the leave request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      {!!(localError || error) && <ErrorBanner message={localError || error} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
      <PageHeading
        eyebrow="EMPLOYEE SUPPORT"
        title="Leave Management"
        subtitle="Review employee leave requests and record decisions."
      />
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={formOpen ? () => { setFormOpen(false); setOpenPicker('') } : startCreate}
        style={[styles.primaryButton, styles.leaveCreateButton, busy && styles.disabled]}
      >
        <Text style={styles.primaryButtonText}>{formOpen ? 'Close form' : 'Add leave request'}</Text>
      </Pressable>

      {formOpen && (
        <View style={styles.announcementFormCard}>
          <Text style={styles.confirmTitle}>{editing ? 'Review leave request' : 'Create leave request'}</Text>
          <LeaveRelationPicker
            label="Employee"
            records={employees.map((employee) => ({ ...employee, id: employee.employee_id }))}
            value={form.employee_id}
            getLabel={(employee) => `${getName(employee)}${employee.employee_number ? ` · ${employee.employee_number}` : ''}`}
            open={openPicker === 'employee'}
            onToggle={() => setOpenPicker(openPicker === 'employee' ? '' : 'employee')}
            onSelect={(value) => { updateField('employee_id', value); setOpenPicker('') }}
          />
          <LeaveRelationPicker
            label="Leave type"
            records={leaveTypes.map((leaveType) => ({ ...leaveType, id: leaveType.leave_type_id }))}
            value={form.leave_type_id}
            getLabel={(leaveType) => leaveType.type_name || `Leave type #${leaveType.id}`}
            open={openPicker === 'leaveType'}
            onToggle={() => setOpenPicker(openPicker === 'leaveType' ? '' : 'leaveType')}
            onSelect={(value) => { updateField('leave_type_id', value); setOpenPicker('') }}
          />
          <PayrollField
            label="Start date (YYYY-MM-DD)"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            value={form.start_date}
            onChangeText={(value) => updateField('start_date', value)}
            placeholder="YYYY-MM-DD"
          />
          <PayrollField
            label="End date (YYYY-MM-DD)"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            value={form.end_date}
            onChangeText={(value) => updateField('end_date', value)}
            placeholder="YYYY-MM-DD"
          />
          <PayrollField
            label="Reason"
            multiline
            maxLength={2000}
            value={form.reason}
            onChangeText={(value) => updateField('reason', value)}
          />
          <AnnouncementChoice
            label="Status / decision"
            value={form.status}
            options={['pending', 'approved', 'rejected', 'cancelled']}
            onChange={(value) => updateField('status', value)}
          />
          <PayrollField
            label="Review comment"
            multiline
            value={form.review_comment}
            onChangeText={(value) => updateField('review_comment', value)}
          />
          <View style={styles.employeeActions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => { setFormOpen(false); setOpenPicker('') }}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy || !form.employee_id || !form.leave_type_id || !form.start_date || !form.end_date || !form.reason.trim()}
              onPress={saveRequest}
              style={[styles.primaryButton, (busy || !form.employee_id || !form.leave_type_id || !form.start_date || !form.end_date || !form.reason.trim()) && styles.disabled]}
            >
              {busy
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <Text style={styles.primaryButtonText}>{editing ? 'Save decision' : 'Create request'}</Text>}
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.searchBox}>
        <Search color={colors.muted} size={18} />
        <TextInput
          accessibilityLabel="Search leave requests"
          autoCapitalize="none"
          onChangeText={setQuery}
          placeholder="Search employee, leave type, or status"
          placeholderTextColor="#9ba8b1"
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
      </View>

      <View style={styles.leaveList}>
        {loading && !requests.length ? <LoadingBlock /> : filtered.length ? filtered.map((request) => (
          <View key={request.leave_request_id} style={styles.leaveRecord}>
            <View style={styles.announcementRecordHeading}>
              <Text numberOfLines={1} style={[styles.rowTitle, styles.announcementTitle]}>{displayEmployee(request.employee_id)}</Text>
              <Text style={[
                styles.payrollStatus,
                String(request.status).toLowerCase() === 'approved' ? styles.payrollStatusPaid
                  : String(request.status).toLowerCase() === 'rejected' ? styles.employeeStatusInactive
                    : styles.payrollStatusDraft,
              ]}>{request.status || 'pending'}</Text>
            </View>
            <Text style={styles.metaText}>{displayLeaveType(request)}</Text>
            <Text style={styles.leaveDates}>{request.start_date} – {request.end_date}</Text>
            <Text style={styles.announcementContent}>{request.reason}</Text>
            {!!request.review_comment && <Text style={styles.leaveReviewComment}>Review: {request.review_comment}</Text>}
            <View style={styles.announcementActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => startEdit(request)}
                style={[styles.secondaryButton, styles.announcementActionButton, busy && styles.disabled]}
              >
                <Text style={styles.secondaryButtonText}>Review / edit</Text>
              </Pressable>
              {canDelete && (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => { setDeleteTarget(request); setLocalError('') }}
                  style={[styles.dangerButton, styles.announcementActionButton, busy && styles.disabled]}
                >
                  <Text style={styles.dangerButtonText}>Delete</Text>
                </Pressable>
              )}
            </View>
          </View>
        )) : (
          <EmptyBlock>{query ? 'No leave requests match your search.' : 'No employee leave requests are available.'}</EmptyBlock>
        )}
      </View>

      {!!deleteTarget && (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>Delete leave request?</Text>
          <Text style={styles.metaText}>This permanently removes the request for {displayEmployee(deleteTarget.employee_id)}.</Text>
          <View style={styles.employeeActions}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setDeleteTarget(null)} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={removeRequest} style={[styles.dangerButton, busy && styles.disabled]}>
              {busy ? <ActivityIndicator color={colors.paper} size="small" /> : <Text style={styles.dangerButtonText}>Delete</Text>}
            </Pressable>
          </View>
        </View>
      )}
    </Page>
  )
}

function AccountSettingsScreen({ user, onSignOut, signingOut, signOutError }) {
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  })
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [notice, setNotice] = useState('')
  const [photoAsset, setPhotoAsset] = useState(null)
  const [photoSource, setPhotoSource] = useState({ key: '', source: null })
  const [photoRevision, setPhotoRevision] = useState(0)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [photoNotice, setPhotoNotice] = useState('')
  useAutoDismissMessage(passwordError, () => setPasswordError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  useAutoDismissMessage(photoError, () => setPhotoError(''))
  useAutoDismissMessage(photoNotice, () => setPhotoNotice(''))

  const loadAccount = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAccount(await fetchAccountSettings())
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load account settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchAccountSettings()
      .then((result) => {
        if (active) setAccount(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load account settings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const photoUrl = account?.profile?.photo_url
  const photoKey = photoUrl ? `${photoUrl}?profile_revision=${photoRevision}` : ''
  useEffect(() => {
    let active = true
    if (!photoKey) return () => { active = false }
    fetchAdminProfilePhoto(photoKey)
      .then(({ bytes, contentType }) => {
        const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
        const file = new FileSystem.File(FileSystem.Paths.cache, `admin-profile-${Date.now()}.${extension}`)
        file.write(bytes)
        if (active) {
          setPhotoSource({ key: photoKey, source: { uri: file.uri } })
          setPhotoError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          setPhotoSource({ key: photoKey, source: null })
          setPhotoError(requestError instanceof Error ? requestError.message : 'Unable to load your profile photo.')
        }
      })
    return () => { active = false }
  }, [photoKey])
  const currentPhotoSource = photoSource.key === photoKey ? photoSource.source : null
  const photoLoading = Boolean(photoKey && photoSource.key !== photoKey)

  async function chooseAccountPhoto() {
    setPhotoError('')
    setPhotoNotice('')
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      })
      if (result.canceled) return
      const asset = result.assets?.[0]
      if (!asset?.uri) throw new Error('The selected photo could not be read.')
      const selectedMimeType = asset.mimeType?.toLowerCase()
      const fileExtension = asset.fileName?.split('.').pop()?.toLowerCase()
      const extension = selectedMimeType === 'image/png' || (!selectedMimeType && fileExtension === 'png')
        ? 'png'
        : selectedMimeType === 'image/webp' || (!selectedMimeType && fileExtension === 'webp')
          ? 'webp'
          : 'jpg'
      const mimeType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg'
      const selectedPhoto = { uri: asset.uri, name: `profile-photo.${extension}`, mimeType }
      setPhotoAsset(selectedPhoto)
      await saveAccountPhoto(selectedPhoto)
    } catch (requestError) {
      setPhotoError(requestError instanceof Error ? requestError.message : 'Unable to select a profile photo.')
    }
  }

  async function saveAccountPhoto(selectedPhoto = photoAsset) {
    if (!selectedPhoto) {
      setPhotoError('Choose a photo before uploading.')
      return
    }
    setPhotoBusy(true)
    setPhotoError('')
    setPhotoNotice('')
    try {
      const response = await uploadAdminProfilePhoto(selectedPhoto)
      setPhotoRevision((revision) => revision + 1)
      setPhotoNotice(response.message || 'Profile photo updated.')
      await loadAccount()
    } catch (requestError) {
      setPhotoError(requestError instanceof Error ? requestError.message : 'Unable to upload your profile photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  async function removeAccountPhoto() {
    setPhotoBusy(true)
    setPhotoError('')
    setPhotoNotice('')
    try {
      const response = await deleteAdminProfilePhoto()
      setPhotoAsset(null)
      setAccount((current) => current ? {
        ...current,
        profile: { ...current.profile, photo_url: null },
      } : current)
      setPhotoSource({ key: '', source: null })
      setPhotoRevision((revision) => revision + 1)
      setPhotoNotice(response.message || 'Profile photo removed.')
    } catch (requestError) {
      setPhotoError(requestError instanceof Error ? requestError.message : 'Unable to remove your profile photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  function confirmRemoveAccountPhoto() {
    Alert.alert('Remove profile photo?', 'Your profile photo will be removed from your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove photo', style: 'destructive', onPress: removeAccountPhoto },
    ])
  }

  async function submitPasswordChange() {
    setPasswordError('')
    setNotice('')
    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPasswordError('Complete all password fields to continue.')
      return
    }
    if (passwords.next.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.')
      return
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError('The new password and confirmation do not match.')
      return
    }

    setPasswordBusy(true)
    try {
      const response = await changeAccountPassword(passwords.current, passwords.next, passwords.confirm)
      setPasswords({ current: '', next: '', confirm: '' })
      setNotice(response.message || 'Your password was changed successfully.')
      await loadAccount()
    } catch (requestError) {
      setPasswordError(requestError instanceof Error ? requestError.message : 'Unable to change the password.')
    } finally {
      setPasswordBusy(false)
    }
  }

  const profile = account?.profile
  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ')
    || [user?.employee?.first_name, user?.employee?.last_name].filter(Boolean).join(' ')
    || user?.email
    || 'Administrator'
  const profileRows = [
    ['Email', profile?.email],
    ['Role', profile?.role_name],
    ['Account status', profile?.account_status],
    ['Employee number', profile?.employee_number],
    ['Department', profile?.department_name],
    ['Position', profile?.position_title || profile?.job_title],
    ['Phone', profile?.phone],
    ['Address', profile?.address],
    ['Employment date', profile?.employment_date],
    ['Registration status', profile?.registration_status],
  ].filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')

  return (
    <Page>
      <PageHeading eyebrow="ACCOUNT" title="Settings" subtitle="Review your account, update sign-in security, and check recent account activity." />
      {loading && !account && <LoadingBlock />}
      {!!error && <ErrorBanner message={error} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
      {profile && (
        <View style={styles.accountSettingsCard}>
          <View style={styles.accountSettingsHeader}>
            {photoAsset?.uri || currentPhotoSource
              ? <Image
                source={currentPhotoSource || { uri: photoAsset.uri }}
                onLoad={() => {
                  if (photoAsset && currentPhotoSource) setPhotoAsset(null)
                }}
                style={styles.profileAvatar}
              />
              : <View style={styles.profileAvatar}><Text style={styles.profileInitials}>{getInitials(name)}</Text></View>}
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{name}</Text>
              <Text style={styles.metaText}>{profile.role_name || 'Account'}</Text>
            </View>
            <ShieldCheck color={colors.green} size={19} />
          </View>
          <Text style={styles.sectionTitle}>Profile information</Text>
          {photoLoading && <ActivityIndicator color={colors.blue} size="small" />}
          {!!photoError && <ErrorBanner message={photoError} />}
          {!!photoNotice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{photoNotice}</Text>}
          <View style={styles.photoActions}>
            <Pressable
              accessibilityRole="button"
              disabled={photoBusy}
              onPress={chooseAccountPhoto}
              style={[styles.secondaryButton, photoBusy && styles.disabled]}
            >
              <Text style={styles.secondaryButtonText}>{photoBusy ? 'Uploading photo…' : profile.photo_url ? 'Choose or replace photo' : 'Choose profile photo'}</Text>
            </Pressable>
            {profile.photo_url && !photoAsset && !photoBusy && (
              <Pressable
                accessibilityRole="button"
                disabled={photoBusy}
                onPress={confirmRemoveAccountPhoto}
                style={[styles.dangerButton, photoBusy && styles.disabled]}
              >
                <Text style={styles.dangerButtonText}>{photoBusy ? 'Removing…' : 'Remove photo'}</Text>
              </Pressable>
            )}
          </View>
          {profileRows.map(([label, value]) => (
            <View key={label} style={styles.employeeDetailRow}>
              <Text style={styles.employeeDetailLabel}>{label}</Text>
              <Text style={styles.employeeDetailValue}>{String(value)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.accountSettingsCard}>
        <Text style={styles.sectionTitle}>Change password</Text>
        <Text style={styles.metaText}>Use your current password to set a new password with at least 8 characters.</Text>
        <EmployeeField
          label="Current password"
          value={passwords.current}
          onChangeText={(value) => setPasswords((current) => ({ ...current, current: value }))}
          placeholder="Current password"
          secureTextEntry
          autoCapitalize="none"
        />
        <EmployeeField
          label="New password"
          value={passwords.next}
          onChangeText={(value) => setPasswords((current) => ({ ...current, next: value }))}
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
        />
        <EmployeeField
          label="Confirm new password"
          value={passwords.confirm}
          onChangeText={(value) => setPasswords((current) => ({ ...current, confirm: value }))}
          placeholder="Enter the new password again"
          secureTextEntry
          autoCapitalize="none"
        />
        {!!passwordError && <ErrorBanner message={passwordError} />}
        <Pressable
          accessibilityRole="button"
          disabled={passwordBusy}
          onPress={submitPasswordChange}
          style={[styles.primaryButton, passwordBusy && styles.disabled]}
        >
          {passwordBusy
            ? <ActivityIndicator color={colors.paper} size="small" />
            : <Text style={styles.primaryButtonText}>Update password</Text>}
        </Pressable>
      </View>

      <View style={styles.accountSettingsCard}>
        <Text style={styles.sectionTitle}>Account activity</Text>
        <Text style={styles.metaText}>Recent audit events recorded for your signed-in account.</Text>
        {loading && !account ? <LoadingBlock /> : account?.activity?.length
          ? account.activity.map((record, index) => (
            <View key={`${record.created_at}-${record.action}-${index}`} style={styles.activityRow}>
              <View style={styles.activityDot} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{String(record.action || 'Account event').replace(/_/g, ' ')}</Text>
                <Text style={styles.metaText}>{record.entity_type ? `Area: ${record.entity_type}` : 'Account event'}</Text>
              </View>
              <Text style={styles.activityDate}>{record.created_at || 'Date unavailable'}</Text>
            </View>
          ))
          : <EmptyBlock>{error ? 'Account activity is unavailable until settings load successfully.' : 'No account activity has been recorded yet.'}</EmptyBlock>}
        {!!error && <Pressable accessibilityRole="button" onPress={loadAccount} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Retry loading account</Text>
        </Pressable>}
      </View>

      {!!signOutError && <ErrorBanner message={signOutError} />}
      <Pressable
        accessibilityRole="button"
        disabled={signingOut}
        onPress={onSignOut}
        style={({ pressed }) => [styles.signOutButton, pressed && styles.signOutPressed, signingOut && styles.disabled]}
      >
        {signingOut ? <ActivityIndicator color={colors.error} /> : <LogOut color={colors.error} size={18} />}
        <Text style={styles.signOutText}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
      </Pressable>
    </Page>
  )
}

function AssetTrackingScreen({ data, loading, error, onRefresh }) {
  const [formOpen, setFormOpen] = useState(false)
  const [inventoryOpen, setInventoryOpen] = useState(false)
  const [assignmentConfirm, setAssignmentConfirm] = useState(false)
  const [returnConfirm, setReturnConfirm] = useState(false)
  const [returnTarget, setReturnTarget] = useState(null)
  const [form, setForm] = useState({
    asset_id: '',
    employee_id: '',
    condition_at_assignment: 'good',
    assignment_notes: '',
  })
  const [inventoryForm, setInventoryForm] = useState({
    asset_name: '',
    category: '',
    asset_tag: '',
    serial_number: '',
    asset_condition: 'good',
  })
  const [returnForm, setReturnForm] = useState({
    condition_at_return: 'good',
    return_notes: '',
  })
  const [openPicker, setOpenPicker] = useState('')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(localError, () => setLocalError(''))
  useAutoDismissMessage(notice, () => setNotice(''))

  const assets = data?.assets || []
  const assignments = data?.assignments || []
  const employees = data?.employees || []
  const availableAssets = assets.filter((asset) => asset.status === 'available')
  const employeesById = new Map(
    employees.map((employee) => [String(employee.employee_id), employee]),
  )
  const assetsById = new Map(assets.map((asset) => [String(asset.asset_id), asset]))
  const activeAssignments = assignments.filter(
    (assignment) => assignment.assignment_status === 'active',
  )

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openCreateForm() {
    setInventoryOpen(false)
    setForm({
      asset_id: '',
      employee_id: '',
      condition_at_assignment: 'good',
      assignment_notes: '',
    })
    setOpenPicker('')
    setLocalError('')
    setNotice('')
    setAssignmentConfirm(false)
    setFormOpen(true)
  }

  function openInventoryCreateForm() {
    setFormOpen(false)
    setInventoryForm({
      asset_name: '',
      category: '',
      asset_tag: '',
      serial_number: '',
      asset_condition: 'good',
    })
    setLocalError('')
    setNotice('')
    setInventoryOpen(true)
  }

  async function saveInventoryAsset() {
    setBusy(true)
    setLocalError('')
    setNotice('')
    try {
      const result = await createAdminAsset({
        ...inventoryForm,
        asset_name: inventoryForm.asset_name.trim(),
        category: inventoryForm.category.trim(),
        asset_tag: inventoryForm.asset_tag.trim(),
        serial_number: inventoryForm.serial_number.trim() || null,
      })
      setInventoryOpen(false)
      setNotice(result.message || 'Asset added to inventory.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to add the asset.')
    } finally {
      setBusy(false)
    }
  }

  async function saveAssignment() {
    setBusy(true)
    setLocalError('')
    setNotice('')
    try {
      const result = await assignAdminAsset({
        asset_id: Number(form.asset_id),
        employee_id: Number(form.employee_id),
        condition_at_assignment: form.condition_at_assignment,
        assignment_notes: form.assignment_notes.trim() || null,
      })
      setFormOpen(false)
      setOpenPicker('')
      setAssignmentConfirm(false)
      setNotice(result.message || 'Asset assigned.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to assign the asset.')
    } finally {
      setBusy(false)
    }
  }

  function startReturn(assignment) {
    setReturnTarget(assignment)
    setReturnConfirm(false)
    setReturnForm({ condition_at_return: 'good', return_notes: '' })
    setLocalError('')
    setNotice('')
  }

  async function saveReturn() {
    if (!returnTarget) return
    setBusy(true)
    setLocalError('')
    setNotice('')
    try {
      const result = await returnAdminAsset(returnTarget.assignment_id, {
        condition_at_return: returnForm.condition_at_return,
        return_notes: returnForm.return_notes.trim() || null,
      })
      setReturnTarget(null)
      setReturnConfirm(false)
      setNotice(result.message || 'Asset return recorded.')
      await onRefresh()
    } catch (requestError) {
      setLocalError(requestError instanceof Error ? requestError.message : 'Unable to record the asset return.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      {!!(localError || error) && <ErrorBanner message={localError || error} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.employeeNotice}>{notice}</Text>}
      <PageHeading
        eyebrow="ASSET TRACKING"
        title="Assets"
        subtitle="Inventory, current allocations, and assignment history."
      />
      <Pressable
        accessibilityRole="button"
        disabled={busy || loading}
        onPress={inventoryOpen
          ? () => setInventoryOpen(false)
          : openInventoryCreateForm}
        style={[styles.secondaryButton, styles.leaveCreateButton, (busy || loading) && styles.disabled]}
      >
        <Text style={styles.secondaryButtonText}>{inventoryOpen ? 'Close inventory form' : 'Add inventory item'}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={busy || loading || !availableAssets.length || !employees.length}
        onPress={formOpen ? () => { setFormOpen(false); setOpenPicker(''); setAssignmentConfirm(false) } : openCreateForm}
        style={[styles.primaryButton, styles.leaveCreateButton, (busy || loading || !availableAssets.length || !employees.length) && styles.disabled]}
      >
        <Text style={styles.primaryButtonText}>{formOpen ? 'Close assignment form' : 'Assign an asset'}</Text>
      </Pressable>

      {inventoryOpen && (
        <View style={styles.announcementFormCard}>
          <Text style={styles.confirmTitle}>Add an inventory item</Text>
          <PayrollField
            label="Asset name"
            maxLength={150}
            value={inventoryForm.asset_name}
            onChangeText={(value) => setInventoryForm((current) => ({ ...current, asset_name: value }))}
          />
          <PayrollField
            label="Category"
            maxLength={100}
            value={inventoryForm.category}
            onChangeText={(value) => setInventoryForm((current) => ({ ...current, category: value }))}
          />
          <PayrollField
            label="Asset tag"
            maxLength={100}
            value={inventoryForm.asset_tag}
            onChangeText={(value) => setInventoryForm((current) => ({ ...current, asset_tag: value }))}
          />
          <PayrollField
            label="Serial number (optional)"
            maxLength={150}
            value={inventoryForm.serial_number}
            onChangeText={(value) => setInventoryForm((current) => ({ ...current, serial_number: value }))}
          />
          <AnnouncementChoice
            label="Current condition"
            value={inventoryForm.asset_condition}
            options={['new', 'good', 'fair', 'poor', 'damaged']}
            onChange={(value) => setInventoryForm((current) => ({ ...current, asset_condition: value }))}
          />
          <View style={styles.employeeActions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => setInventoryOpen(false)}
              style={[styles.secondaryButton, busy && styles.disabled]}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy || !inventoryForm.asset_name.trim() || !inventoryForm.category.trim() || !inventoryForm.asset_tag.trim()}
              onPress={saveInventoryAsset}
              style={[styles.primaryButton, (busy || !inventoryForm.asset_name.trim() || !inventoryForm.category.trim() || !inventoryForm.asset_tag.trim()) && styles.disabled]}
            >
              {busy
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <Text style={styles.primaryButtonText}>Save asset</Text>}
            </Pressable>
          </View>
        </View>
      )}

      {formOpen && (
        <View style={styles.announcementFormCard}>
          <Text style={styles.confirmTitle}>New asset assignment</Text>
          <Text style={styles.payrollFieldLabel}>Available asset</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setOpenPicker(openPicker === 'asset' ? '' : 'asset')}
            style={styles.selectorButton}
          >
            <Text numberOfLines={1} style={styles.selectorText}>
              {assetsById.get(form.asset_id)?.asset_name || 'Select available asset'}
            </Text>
            <ChevronRight color={colors.muted} size={16} />
          </Pressable>
          {openPicker === 'asset' && (
            <View style={styles.selectorOptions}>
              {availableAssets.map((asset) => (
                <Pressable
                  accessibilityRole="button"
                  key={asset.asset_id}
                  onPress={() => { updateField('asset_id', String(asset.asset_id)); setOpenPicker('') }}
                  style={styles.selectorOption}
                >
                  <Text style={styles.selectorText}>
                    {asset.asset_name} · {asset.asset_tag || `#${asset.asset_id}`}
                  </Text>
                </Pressable>
              ))}
              {!availableAssets.length && <EmptyBlock>No available assets to assign.</EmptyBlock>}
            </View>
          )}

          <Text style={styles.payrollFieldLabel}>Employee</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setOpenPicker(openPicker === 'employee' ? '' : 'employee')}
            style={styles.selectorButton}
          >
            <Text numberOfLines={1} style={styles.selectorText}>
              {form.employee_id
                ? `${getName(employeesById.get(form.employee_id) || { employee_id: form.employee_id })}`
                : 'Select employee'}
            </Text>
            <ChevronRight color={colors.muted} size={16} />
          </Pressable>
          {openPicker === 'employee' && (
            <View style={styles.selectorOptions}>
              {employees.map((employee) => (
                <Pressable
                  accessibilityRole="button"
                  key={employee.employee_id}
                  onPress={() => { updateField('employee_id', String(employee.employee_id)); setOpenPicker('') }}
                  style={styles.selectorOption}
                >
                  <Text style={styles.selectorText}>
                    {getName(employee)}{employee.employee_number ? ` · ${employee.employee_number}` : ''}
                  </Text>
                </Pressable>
              ))}
              {!employees.length && <EmptyBlock>No approved employees are available.</EmptyBlock>}
            </View>
          )}

          <AnnouncementChoice
            label="Condition at assignment"
            value={form.condition_at_assignment}
            options={['new', 'good', 'fair', 'poor', 'damaged']}
            onChange={(value) => updateField('condition_at_assignment', value)}
          />
          <PayrollField
            label="Assignment notes"
            multiline
            maxLength={5000}
            value={form.assignment_notes}
            onChangeText={(value) => updateField('assignment_notes', value)}
          />
          <View style={styles.employeeActions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => { setFormOpen(false); setOpenPicker('') }}
              style={[styles.secondaryButton, busy && styles.disabled]}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy || !form.asset_id || !form.employee_id}
              onPress={() => setAssignmentConfirm(true)}
              style={[styles.primaryButton, (busy || !form.asset_id || !form.employee_id) && styles.disabled]}
            >
              <Text style={styles.primaryButtonText}>Review assignment</Text>
            </Pressable>
          </View>
          {assignmentConfirm && (
            <View style={styles.announcementFormCard}>
              <Text style={styles.confirmTitle}>Confirm asset assignment?</Text>
              <Text style={styles.metaText}>
                Assign {assetsById.get(form.asset_id)?.asset_name} to {getName(employeesById.get(form.employee_id) || { employee_id: form.employee_id })}.
                The employee will receive an in-app notification.
              </Text>
              <View style={styles.employeeActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => setAssignmentConfirm(false)}
                  style={[styles.secondaryButton, busy && styles.disabled]}
                >
                  <Text style={styles.secondaryButtonText}>Go back</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={saveAssignment}
                  style={[styles.primaryButton, busy && styles.disabled]}
                >
                  {busy
                    ? <ActivityIndicator color={colors.paper} size="small" />
                    : <Text style={styles.primaryButtonText}>Confirm assignment</Text>}
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}

      {loading ? <LoadingBlock /> : <>
        <View style={styles.reportGrid}>
          <View style={styles.reportCard}>
            <Text style={styles.reportValue}>{assets.length}</Text>
            <Text style={styles.reportLabel}>Total assets</Text>
          </View>
          <View style={styles.reportCard}>
            <Text style={styles.reportValue}>{activeAssignments.length}</Text>
            <Text style={styles.reportLabel}>Active assignments</Text>
          </View>
        </View>
        <SectionHeading eyebrow="INVENTORY" title="Registered assets" />
        <View style={styles.card}>
          {assets.length ? assets.map((asset) => (
            <View key={asset.asset_id} style={styles.listRow}>
              <View style={[styles.rowIcon, styles.blueTint]}><BriefcaseBusiness color={colors.blue} size={17} /></View>
              <View style={styles.rowCopy}>
                <Text numberOfLines={1} style={styles.rowTitle}>{asset.asset_name || `Asset #${asset.asset_id}`}</Text>
                <Text style={styles.metaText}>
                  {[
                    asset.category,
                    asset.asset_tag ? `Tag ${asset.asset_tag}` : null,
                    asset.serial_number ? `Serial ${asset.serial_number}` : null,
                    asset.asset_condition ? `Condition ${asset.asset_condition}` : null,
                  ].filter(Boolean).join(' · ') || 'Asset details unavailable'}
                </Text>
              </View>
              <Text style={[styles.status, asset.status === 'available' ? styles.statusPositive : styles.statusNeutral]}>
                {asset.status || 'Unknown'}
              </Text>
            </View>
          )) : <EmptyBlock>No asset records are available yet.</EmptyBlock>}
        </View>
        <SectionHeading eyebrow="CURRENT ALLOCATIONS" title="Active assignments" />
        <View style={styles.card}>
          {activeAssignments.length ? activeAssignments.map((assignment) => {
            const asset = assetsById.get(String(assignment.asset_id))
            const employee = employeesById.get(String(assignment.employee_id))
            const employeeName = employee ? getName(employee) : `Employee #${assignment.employee_id}`
            return (
              <View key={assignment.assignment_id} style={styles.listRow}>
                <View style={[styles.rowIcon, styles.successTint]}><Users color={colors.green} size={17} /></View>
                <View style={styles.rowCopy}>
                  <Text numberOfLines={1} style={styles.rowTitle}>{asset?.asset_name || `Asset #${assignment.asset_id}`}</Text>
                  <Text numberOfLines={1} style={styles.metaText}>
                    {employeeName} · Assigned {prettyDate(assignment.assigned_at)}
                  </Text>
                  <Text style={styles.metaText}>
                    Acknowledgement: {assignment.acknowledgement_status || 'pending'}
                  </Text>
                </View>
                <Text style={[styles.status, assignment.acknowledgement_status === 'confirmed' ? styles.statusPositive : styles.statusNeutral]}>
                  {assignment.acknowledgement_status || 'pending'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Record return for ${asset?.asset_name || `asset ${assignment.asset_id}`}`}
                  disabled={busy}
                  onPress={() => startReturn(assignment)}
                  style={[styles.actionLink, busy && styles.disabled]}
                >
                  <Text style={styles.actionLinkText}>Return</Text>
                </Pressable>
              </View>
            )
          }) : <EmptyBlock>No active asset assignments.</EmptyBlock>}
        </View>
        {!!returnTarget && (
          <View style={styles.announcementFormCard}>
            <Text style={styles.confirmTitle}>
              Return {assetsById.get(String(returnTarget.asset_id))?.asset_name || `asset #${returnTarget.asset_id}`}
            </Text>
            <Text style={styles.metaText}>
              Assigned to {getName(employeesById.get(String(returnTarget.employee_id)) || { employee_id: returnTarget.employee_id })}
            </Text>
            <AnnouncementChoice
              label="Condition at return"
              value={returnForm.condition_at_return}
              options={['new', 'good', 'fair', 'poor', 'damaged']}
              onChange={(value) => { setReturnConfirm(false); setReturnForm((current) => ({ ...current, condition_at_return: value })) }}
            />
            <PayrollField
              label="Return notes"
              multiline
              maxLength={5000}
              value={returnForm.return_notes}
              onChangeText={(value) => setReturnForm((current) => ({ ...current, return_notes: value }))}
            />
            <Text style={styles.payrollInfoText}>
              Assets marked damaged will be moved to in-repair status; other conditions return to available inventory.
            </Text>
            <View style={styles.employeeActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => { setReturnTarget(null); setReturnConfirm(false) }}
                style={[styles.secondaryButton, busy && styles.disabled]}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => returnConfirm ? saveReturn() : setReturnConfirm(true)}
                style={[styles.primaryButton, busy && styles.disabled]}
              >
                {busy
                  ? <ActivityIndicator color={colors.paper} size="small" />
                  : <Text style={styles.primaryButtonText}>{returnConfirm ? 'Confirm return' : 'Review return'}</Text>}
              </Pressable>
            </View>
            {returnConfirm && (
              <Text accessibilityLiveRegion="polite" style={styles.payrollInfoText}>
                Confirm recording this return as {returnForm.condition_at_return}. {returnForm.condition_at_return === 'damaged'
                  ? 'The asset will be marked in repair.'
                  : 'The asset will become available for reassignment.'}
              </Text>
            )}
          </View>
        )}
        <SectionHeading eyebrow="HISTORY" title="Recent assignments" />
        <View style={styles.card}>
          {assignments.length ? assignments.slice(0, 20).map((assignment) => {
            const asset = assetsById.get(String(assignment.asset_id))
            const employee = employeesById.get(String(assignment.employee_id))
            const status = assignment.assignment_status || 'Unknown'
            return (
              <View key={assignment.assignment_id} style={styles.listRow}>
                <View style={[styles.rowIcon, status === 'returned' ? styles.neutralTint : styles.blueTint]}>
                  <BriefcaseBusiness color={status === 'returned' ? colors.muted : colors.blue} size={17} />
                </View>
                <View style={styles.rowCopy}>
                  <Text numberOfLines={1} style={styles.rowTitle}>{asset?.asset_name || `Asset #${assignment.asset_id}`}</Text>
                  <Text numberOfLines={1} style={styles.metaText}>
                    {employee ? getName(employee) : `Employee #${assignment.employee_id}`}
                  </Text>
                  <Text style={styles.metaText}>
                    {status === 'returned' && assignment.returned_at
                      ? `Returned ${prettyDate(assignment.returned_at)}`
                      : `Assigned ${prettyDate(assignment.assigned_at)}`}
                  </Text>
                </View>
                <Text style={[styles.status, status === 'active' ? styles.statusPositive : styles.statusNeutral]}>
                  {status}
                </Text>
              </View>
            )
          }) : <EmptyBlock>No assignment history is available yet.</EmptyBlock>}
        </View>
      </>}
    </Page>
  )
}

function MoreSectionScreen({ route, user, onSignOut, signingOut, signOutError }) {
  const section = route.name
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(section !== 'Settings')
  const [error, setError] = useState('')

  const refreshSection = useCallback(async () => {
    if (section === 'Settings') return
    setLoading(true)
    setError('')
    try {
      setData(await fetchAdminSection(section))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Unable to load ${section}.`)
    } finally {
      setLoading(false)
    }
  }, [section])

  useEffect(() => {
    if (section === 'Settings') return undefined
    let active = true
    fetchAdminSection(section)
      .then((result) => { if (active) setData(result) })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : `Unable to load ${section}.`)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [section])

  if (section === 'Settings') {
    return <AccountSettingsScreen user={user} onSignOut={onSignOut} signingOut={signingOut} signOutError={signOutError} />
  }

  const records = Array.isArray(data) ? data : []
  const reportEntries = section === 'Reports' && data
    ? Object.entries(data).filter(([, value]) => Number.isFinite(Number(value)))
    : []
  if (section === 'Payroll') {
    return <PayrollScreen data={data} loading={loading} error={error} onRefresh={refreshSection} />
  }
  if (section === 'Announcements') {
    const roleName = String(user?.role_name || '').toLowerCase()
    return (
      <AnnouncementsScreen
        records={records}
        loading={loading}
        error={error}
        onRefresh={refreshSection}
        canDelete={roleName === 'admin'}
      />
    )
  }
  if (section === 'Leave Management') {
    const roleName = String(user?.role_name || '').toLowerCase()
    return (
      <LeaveManagementScreen
        data={data}
        loading={loading}
        error={error}
        onRefresh={refreshSection}
        canDelete={roleName === 'admin'}
      />
    )
  }
  if (section === 'Asset Tracking') {
    return <AssetTrackingScreen data={data} loading={loading} error={error} onRefresh={refreshSection} />
  }

  return (
    <Page>
      {!!error && <ErrorBanner message={error} />}
      <PageHeading
        eyebrow="ADMIN WORKSPACE"
        title={section}
        subtitle={section === 'Reports' ? 'Organization activity at a glance.' : `Latest ${section.toLowerCase()} information.`}
      />
      {loading ? <LoadingBlock /> : section === 'Reports' ? (
        <View style={styles.reportGrid}>
          {reportEntries.map(([key, value]) => (
            <View key={key} style={styles.reportCard}>
              <Text style={styles.reportValue}>{Number(value).toLocaleString()}</Text>
              <Text style={styles.reportLabel}>{key.replace(/_/g, ' ')}</Text>
            </View>
          ))}
          {!reportEntries.length && <View style={styles.card}><EmptyBlock>No report summary is available.</EmptyBlock></View>}
        </View>
      ) : (
        <View style={styles.card}>
          {records.length
            ? records.map((record, index) => (
              <RecordCard key={record.id || record.employee_id || record.announcement_id || record.payroll_id || record.leave_request_id || record.holiday_id || index} record={record} index={index} section={section} />
            ))
            : <EmptyBlock>No {section.toLowerCase()} records found.</EmptyBlock>}
        </View>
      )}
    </Page>
  )
}

function MoreNavigator({ user, onSignOut, signingOut, signOutError }) {
  return (
    <MoreStack.Navigator
      screenOptions={{
        headerTintColor: colors.blue,
        headerTitleStyle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
        headerStyle: { backgroundColor: colors.paper },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <MoreStack.Screen name="MoreMenu" component={MoreMenu} options={{ title: 'Workspace tools' }} />
      {moreItems.map(({ title }) => (
        <MoreStack.Screen
          key={title}
          name={title}
          options={{ title }}
        >
          {(props) => (
            <MoreSectionScreen
              {...props}
              user={user}
              onSignOut={onSignOut}
              signingOut={signingOut}
              signOutError={signOutError}
            />
          )}
        </MoreStack.Screen>
      ))}
    </MoreStack.Navigator>
  )
}

function AdminTabIcon({ routeName, focused, color }) {
  const icons = { Home, Employees: Users, Attendance: CalendarCheck, More: MoreHorizontal }
  const Icon = icons[routeName]
  return <Icon color={color} size={19} strokeWidth={focused ? 2.3 : 1.8} />
}

export default function AdminNavigation({ user, onSignOut, signingOut, signOutError }) {
  const [data, setData] = useState({ employees: [], departments: [], attendance: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetchAdminDashboard())
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchAdminDashboard()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load dashboard data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const commonProps = { data, loading, error }

  return (
    <View style={styles.dashboard}>
      <DashboardHeader
        user={user}
        loading={loading}
        onRefresh={refresh}
        onSignOut={onSignOut}
        signingOut={signingOut}
        signOutError={signOutError}
      />
      <Tabs.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.blue,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginBottom: 3 },
          tabBarStyle: { minHeight: 62, paddingTop: 6, borderTopColor: colors.border, backgroundColor: colors.paper },
          sceneStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Tabs.Screen name="Home" options={{ tabBarIcon: ({ focused, color }) => <AdminTabIcon routeName="Home" focused={focused} color={color} /> }}>
          {(props) => <HomeScreen {...props} {...commonProps} />}
        </Tabs.Screen>
        <Tabs.Screen name="Employees" options={{ tabBarIcon: ({ focused, color }) => <AdminTabIcon routeName="Employees" focused={focused} color={color} /> }}>
          {() => <EmployeesScreen {...commonProps} onRefresh={refresh} user={user} />}
        </Tabs.Screen>
        <Tabs.Screen name="Attendance" options={{ tabBarIcon: ({ focused, color }) => <AdminTabIcon routeName="Attendance" focused={focused} color={color} /> }}>
          {() => <AttendanceScreen {...commonProps} />}
        </Tabs.Screen>
        <Tabs.Screen name="More" options={{ headerShown: false, tabBarIcon: ({ focused, color }) => <AdminTabIcon routeName="More" focused={focused} color={color} /> }}>
          {() => (
            <MoreNavigator
              user={user}
              onSignOut={onSignOut}
              signingOut={signingOut}
              signOutError={signOutError}
            />
          )}
        </Tabs.Screen>
      </Tabs.Navigator>
    </View>
  )
}

const styles = StyleSheet.create({
  dashboard: { flex: 1, backgroundColor: colors.canvas },
  header: { paddingHorizontal: 19, paddingTop: 12, paddingBottom: 6, backgroundColor: colors.canvas },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleBlue },
  brandName: { color: colors.ink, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  brandLight: { color: colors.blue, fontWeight: '500' },
  brandCaption: { marginTop: 4, color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1 },
  refreshButton: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 11, backgroundColor: colors.paper },
  profileStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  profileAvatar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.paleBlue },
  profileInitials: { color: colors.blue, fontSize: 13, fontWeight: '800' },
  profileCopy: { flex: 1, minWidth: 0 },
  profileGreeting: { color: colors.muted, fontSize: 10 },
  profileName: { marginTop: 3, color: colors.ink, fontSize: 14, fontWeight: '700' },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.paleGreen },
  adminBadgeAction: { minHeight: 36, paddingHorizontal: 10, borderWidth: 1, borderColor: '#cde4d0', borderRadius: 10, shadowColor: colors.green, shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  adminBadgePressed: { backgroundColor: '#d9eddd', transform: [{ scale: 0.97 }] },
  adminBadgeText: { color: colors.green, fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  headerSignOutError: { marginTop: 7, color: colors.error, fontSize: 9, textAlign: 'right' },
  pageContent: { paddingHorizontal: 19, paddingTop: 17, paddingBottom: 26 },
  pageHeading: { marginTop: 5, marginBottom: 18 },
  eyebrow: { marginBottom: 5, color: colors.blue, fontSize: 8, fontWeight: '800', letterSpacing: 1.1 },
  pageTitle: { color: colors.ink, fontSize: 26, fontWeight: '700' },
  pageSubtitle: { marginTop: 5, color: colors.muted, fontSize: 11, lineHeight: 16 },
  welcomeCard: { minHeight: 147, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', marginBottom: 22, padding: 19, borderRadius: 17, backgroundColor: colors.ink },
  welcomeCopy: { flex: 1 },
  welcomeEyebrow: { marginBottom: 9, color: '#bae6fd', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  welcomeTitle: { maxWidth: 235, color: colors.paper, fontSize: 21, fontWeight: '700', lineHeight: 27 },
  welcomeText: { marginTop: 6, color: '#cbd5e1', fontSize: 10, lineHeight: 16 },
  welcomeIcon: { width: 53, height: 53, alignItems: 'center', justifyContent: 'center', marginLeft: 8, borderRadius: 17, backgroundColor: '#ffffff12' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, marginBottom: 11 },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingBottom: 1 },
  actionLinkText: { color: colors.blue, fontSize: 9, fontWeight: '700' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 21 },
  statCard: { width: '48%', minHeight: 119, flexGrow: 1, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  statIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderRadius: 10 },
  blueTint: { backgroundColor: colors.paleBlue },
  successTint: { backgroundColor: colors.paleGreen },
  neutralTint: { backgroundColor: '#f2f5f6' },
  statLabel: { color: colors.muted, fontSize: 9, fontWeight: '600' },
  statValue: { marginTop: 3, color: colors.ink, fontSize: 22, fontWeight: '700' },
  statNote: { marginTop: 2, color: '#91a0a9', fontSize: 8 },
  card: { marginBottom: 20, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  listRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  avatar: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  avatar0: { backgroundColor: '#e4f2fa' },
  avatar1: { backgroundColor: '#edf5ee' },
  avatar2: { backgroundColor: '#fff3d9' },
  avatar3: { backgroundColor: '#fff0ec' },
  avatarText: { color: colors.ink, fontSize: 10, fontWeight: '800' },
  rowIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.text, fontSize: 11, fontWeight: '700' },
  metaText: { marginTop: 4, color: colors.muted, fontSize: 9, lineHeight: 14 },
  status: { color: colors.muted, fontSize: 9, fontWeight: '600' },
  statusPositive: { color: colors.green },
  employeeStatus: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7, fontSize: 8, fontWeight: '700', overflow: 'hidden' },
  employeeStatusActive: { color: colors.green, backgroundColor: colors.paleGreen },
  employeeStatusInactive: { color: colors.error, backgroundColor: colors.paleError },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  summaryCount: { color: colors.blue, fontSize: 21, fontWeight: '800' },
  searchBox: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 13, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 11, backgroundColor: colors.paper },
  searchInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 11 },
  loadingBlock: { minHeight: 95, alignItems: 'center', justifyContent: 'center', gap: 9 },
  emptyText: { minHeight: 68, paddingHorizontal: 12, paddingVertical: 22, color: colors.muted, fontSize: 10, textAlign: 'center' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 13, padding: 11, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 10, backgroundColor: colors.paleError },
  errorText: { flex: 1, color: colors.error, fontSize: 10, lineHeight: 15 },
  menuRow: { minHeight: 69, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  recordRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  reportGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  reportCard: { width: '48%', minHeight: 94, flexGrow: 1, justifyContent: 'center', padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  reportValue: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  reportLabel: { marginTop: 6, color: colors.muted, fontSize: 9, textTransform: 'capitalize' },
  settingsCard: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13 },
  backButton: { alignSelf: 'flex-start', marginBottom: 13, paddingVertical: 5, paddingRight: 10 },
  backButtonText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  employeeNotice: { marginBottom: 12, padding: 11, borderWidth: 1, borderColor: '#d4e8d8', borderRadius: 10, backgroundColor: colors.paleGreen, color: colors.green, fontSize: 10 },
  employeeIdentityCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  employeePhoto: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.paleBlue },
  employeeFilesCard: { marginBottom: 15, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  employeeDocumentRow: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  documentAction: { paddingVertical: 8, paddingHorizontal: 5 },
  accountSettingsCard: { marginBottom: 14, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  accountSettingsHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 10 },
  activityRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  activityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
  activityDate: { maxWidth: 110, color: colors.muted, fontSize: 8, textAlign: 'right' },
  employeeFormCard: { marginBottom: 16, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  employeeDetailsCard: { marginBottom: 15, paddingHorizontal: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  employeeField: { marginBottom: 11 },
  employeeFieldLabel: { marginBottom: 5, color: colors.text, fontSize: 10, fontWeight: '700' },
  employeeFieldInput: { minHeight: 42, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 9, color: colors.text, fontSize: 11, backgroundColor: colors.paper },
  employeeFieldMultiline: { minHeight: 78, paddingTop: 10, textAlignVertical: 'top' },
  selectorButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.paper },
  selectorText: { color: colors.text, fontSize: 11 },
  selectorOptions: { marginTop: -7, marginBottom: 12, paddingHorizontal: 9, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.paper },
  selectorOption: { minHeight: 39, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  employeeDetailRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  employeeDetailLabel: { color: colors.muted, fontSize: 10 },
  employeeDetailValue: { flex: 1, color: colors.text, fontSize: 10, fontWeight: '600', textAlign: 'right' },
  employeeActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginBottom: 14 },
  payrollInfo: { marginBottom: 18, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 11, backgroundColor: colors.paper },
  payrollInfoText: { color: colors.muted, fontSize: 10, lineHeight: 16 },
  payrollSectionCard: { marginBottom: 11, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  payrollForm: { marginTop: 14, paddingTop: 13, borderTopWidth: 1, borderTopColor: '#edf1f3' },
  payrollField: { marginBottom: 11 },
  payrollFieldLabel: { marginBottom: 5, color: colors.text, fontSize: 10, fontWeight: '700' },
  payrollFieldInput: { minHeight: 42, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 9, color: colors.text, fontSize: 11, backgroundColor: colors.paper },
  payrollRecordsCard: { marginBottom: 19, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  payrollRecord: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  payrollRecordHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  payrollAmount: { marginTop: 6, color: colors.ink, fontSize: 14, fontWeight: '800' },
  payrollStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, fontSize: 8, fontWeight: '700', textTransform: 'capitalize', overflow: 'hidden' },
  payrollStatusDraft: { color: colors.muted, backgroundColor: '#f2f5f6' },
  payrollStatusApproved: { color: colors.blue, backgroundColor: colors.paleBlue },
  payrollStatusPaid: { color: colors.green, backgroundColor: colors.paleGreen },
  payrollActionButton: { alignSelf: 'flex-start', marginTop: 10 },
  payrollPaidDate: { marginTop: 8, color: colors.green, fontSize: 9, fontWeight: '600' },
  announcementCreateButton: { marginBottom: 13 },
  announcementFormCard: { marginBottom: 16, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  announcementField: { marginBottom: 12 },
  announcementFieldLabel: { marginBottom: 6, color: colors.text, fontSize: 10, fontWeight: '700' },
  announcementChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  announcementChoice: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.paper },
  announcementChoiceSelected: { borderColor: colors.blue, backgroundColor: colors.paleBlue },
  announcementChoiceText: { color: colors.muted, fontSize: 9, fontWeight: '600' },
  announcementChoiceTextSelected: { color: colors.blue },
  announcementList: { marginBottom: 18, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  announcementRecord: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  announcementRecordHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 9 },
  announcementTitle: { flex: 1, fontSize: 12 },
  announcementContent: { marginTop: 8, color: colors.text, fontSize: 10, lineHeight: 16 },
  announcementActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  announcementActionButton: { minHeight: 36, minWidth: 75, flex: 0, paddingHorizontal: 12 },
  leaveCreateButton: { marginBottom: 13 },
  leaveList: { marginBottom: 18, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  leaveRecord: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#edf1f3' },
  leaveDates: { marginTop: 7, color: colors.ink, fontSize: 10, fontWeight: '600' },
  leaveReviewComment: { marginTop: 7, padding: 9, borderRadius: 8, backgroundColor: colors.paleBlue, color: colors.text, fontSize: 9, lineHeight: 14 },
  primaryButton: { minHeight: 42, minWidth: 110, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, backgroundColor: colors.blue },
  primaryButtonText: { color: colors.paper, fontSize: 10, fontWeight: '700' },
  secondaryButton: { minHeight: 42, minWidth: 90, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.paper },
  secondaryButtonText: { color: colors.text, fontSize: 10, fontWeight: '700' },
  dangerButton: { minHeight: 42, minWidth: 100, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, backgroundColor: colors.error },
  dangerButtonText: { color: colors.paper, fontSize: 10, fontWeight: '700' },
  confirmCard: { marginBottom: 15, padding: 13, borderWidth: 1, borderColor: '#f1cbc6', borderRadius: 12, backgroundColor: colors.paleError },
  confirmTitle: { marginBottom: 5, color: colors.ink, fontSize: 13, fontWeight: '700' },
  signOutButton: { minHeight: 49, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderWidth: 1, borderColor: '#f1cbc6', borderRadius: 11, backgroundColor: colors.paper },
  signOutPressed: { backgroundColor: colors.paleError },
  signOutText: { color: colors.error, fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.65 },
})
