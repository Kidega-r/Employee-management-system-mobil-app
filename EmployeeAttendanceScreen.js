import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { ArrowLeft, Camera, CheckCircle2, CircleAlert, Clock3, QrCode, RefreshCw } from 'lucide-react-native'
import { scanAttendanceQr } from './api'
import useAutoDismissMessage from './useAutoDismissMessage'

const colors = {
  ink: '#1e293b',
  green: '#0369a1',
  success: '#3d7755',
  muted: '#78877d',
  paper: '#ffffff',
  canvas: '#f4f7f8',
  border: '#e2eae1',
  error: '#9c352d',
  paleError: '#fff2f0',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  paleGreen: '#edf5ee',
}

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : '—'
}

function workDuration(minutes) {
  if (minutes === null || minutes === undefined || minutes === '') return '—'
  const duration = Number(minutes)
  if (!Number.isFinite(duration) || duration < 0) return '—'
  return `${Math.floor(duration / 60)}h ${duration % 60}m`
}

function Message({ children, tone = 'error' }) {
  const isError = tone === 'error'
  const Icon = isError ? CircleAlert : CheckCircle2
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.message, isError ? styles.errorMessage : styles.successMessage]}
    >
      <Icon color={isError ? colors.error : colors.success} size={19} />
      <Text style={[styles.messageText, isError ? styles.errorText : styles.successText]}>{children}</Text>
    </View>
  )
}

export default function EmployeeAttendanceScreen({
  records = [],
  schedule,
  loading,
  error,
  onBack,
  onRefresh,
}) {
  const [permission, requestPermission] = useCameraPermissions()
  const [cameraActive, setCameraActive] = useState(false)
  const [scanBusy, setScanBusy] = useState(false)
  const [scanError, setScanError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(scanError, () => setScanError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  const scanLocked = useRef(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      scanLocked.current = true
    }
  }, [])

  const refreshAttendance = useCallback(async () => {
    setScanError('')
    if (onRefresh) await onRefresh()
  }, [onRefresh])

  async function startCamera() {
    setScanError('')
    setNotice('')
    try {
      if (!permission?.granted) {
        const result = await requestPermission()
        if (!result.granted) {
          setScanError('Camera access is needed to scan the current office attendance QR code.')
          return
        }
      }
      scanLocked.current = false
      setCameraActive(true)
    } catch (requestError) {
      setScanError(requestError instanceof Error
        ? requestError.message
        : 'Unable to request camera access. Check the app permissions and try again.')
    }
  }

  async function handleBarcodeScanned({ data }) {
    if (scanLocked.current || scanBusy || !cameraActive) return
    scanLocked.current = true
    setCameraActive(false)
    setScanBusy(true)
    setScanError('')
    setNotice('')
    try {
      const result = await scanAttendanceQr(data)
      if (!mounted.current) return
      const actionLabel = result.action === 'check_out' ? 'Check-out' : 'Check-in'
      const time = result.action === 'check_out' ? result.check_out : result.check_in
      setNotice(`${result.message || `${actionLabel} recorded.`}${time ? ` ${actionLabel}: ${timeLabel(time)}.` : ''}${result.status ? ` Status: ${result.status}.` : ''}`)
      try {
        await onRefresh?.()
      } catch {
        if (mounted.current) {
          setScanError('Attendance was recorded, but the history could not be refreshed. Pull down to retry.')
        }
      }
    } catch (requestError) {
      if (mounted.current) {
        setScanError(requestError instanceof Error ? requestError.message : 'Unable to record this attendance scan.')
      }
    } finally {
      if (mounted.current) setScanBusy(false)
    }
  }

  const times = schedule || {
    monday_friday: { start: '08:00', end: '17:00' },
    saturday: { start: '08:00', end: '12:00' },
    sunday: null,
  }
  const todayParts = Object.fromEntries(
    new Intl.DateTimeFormat('en', {
      timeZone: 'Africa/Kampala',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date()).map(({ type, value }) => [type, value]),
  )
  const todayDate = `${todayParts.year}-${todayParts.month}-${todayParts.day}`
  const todayAttendance = records.find((record) => record.attendance_date === todayDate)
  const nextAction = loading && !records.length
    ? 'loading'
    : !todayAttendance?.check_in
      ? 'check_in'
      : todayAttendance.check_out
        ? 'complete'
        : 'check_out'

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAttendance} tintColor={colors.green} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <ArrowLeft color={colors.paper} size={17} />
            <Text style={styles.backText}>Back to workspace</Text>
          </Pressable>
          <View style={styles.headerIcon}><QrCode color="#bae6fd" size={21} /></View>
          <Text style={styles.eyebrow}>YOUR WORKDAY</Text>
          <Text style={styles.title}>Attendance</Text>
          <Text style={styles.description}>Scan the office QR when you arrive and again when you leave.</Text>
        </View>

        <View style={styles.body}>
          {!!(error || scanError) && <Message>{scanError || error}</Message>}
          {!!notice && <Message tone="success">{notice}</Message>}

        <View style={styles.todayStatus}>
          <View style={[styles.todayStatusIcon, nextAction === 'complete' && styles.todayStatusComplete]}>
            {nextAction === 'complete'
              ? <CheckCircle2 color={colors.success} size={20} />
              : <Clock3 color={colors.green} size={20} />}
          </View>
          <View style={styles.todayStatusCopy}>
            <Text style={styles.todayStatusTitle}>
              {loading && !records.length
                ? 'Checking today’s attendance…'
                : nextAction === 'complete'
                  ? `Checked out at ${timeLabel(todayAttendance.check_out)}`
                  : nextAction === 'check_out'
                    ? `Checked in at ${timeLabel(todayAttendance.check_in)}`
                    : 'Ready to check in'}
            </Text>
            <Text style={styles.todayStatusHint}>
              {nextAction === 'loading'
                ? 'Your latest attendance is being loaded.'
                : nextAction === 'complete'
                ? 'Your attendance for today is complete.'
                : nextAction === 'check_out'
                  ? 'Scan the same office QR again when you leave. Check-out is available immediately.'
                  : 'Scan the active office QR to record your arrival.'}
            </Text>
          </View>
          <Text style={[styles.todayStatusBadge, nextAction === 'complete' && styles.todayStatusBadgeComplete]}>
            {nextAction === 'loading'
              ? 'LOADING'
              : nextAction === 'complete'
                ? 'DONE'
                : nextAction === 'check_out'
                  ? 'CHECK OUT'
                  : 'CHECK IN'}
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.iconWrap}><QrCode color={colors.green} size={19} /></View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionTitle}>Office QR attendance</Text>
              <Text style={styles.muted}>Use the same active code shown by your administrator to check in and check out.</Text>
            </View>
          </View>

          {cameraActive && permission?.granted ? (
            <View style={styles.cameraFrame}>
              <CameraView
                accessibilityLabel="Camera preview for attendance QR"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                facing="back"
                onBarcodeScanned={scanBusy ? undefined : handleBarcodeScanned}
                style={styles.camera}
              />
              <View pointerEvents="none" style={styles.scanTarget}>
                <View style={styles.scanCornerTopLeft} />
                <View style={styles.scanCornerTopRight} />
                <View style={styles.scanCornerBottomLeft} />
                <View style={styles.scanCornerBottomRight} />
              </View>
              <Text style={styles.cameraCaption}>Align the QR code inside the frame</Text>
            </View>
          ) : (
            <View style={styles.cameraOff}>
              <Camera color={colors.green} size={27} />
              <Text style={styles.cameraOffText}>
                {scanBusy ? 'Verifying attendance…' : notice ? 'Scan recorded' : 'Camera is off'}
              </Text>
            </View>
          )}

          {permission && !permission.granted && !permission.canAskAgain && (
            <Text style={styles.permissionHint}>
              Camera permission is disabled for this app. Enable it in your device settings to scan attendance.
            </Text>
          )}

          <View style={styles.scanActions}>
            {cameraActive ? (
              <Pressable
                accessibilityRole="button"
                disabled={scanBusy}
                onPress={() => { setCameraActive(false); scanLocked.current = true }}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel scan</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={scanBusy || loading || nextAction === 'complete' || (permission && !permission.granted && !permission.canAskAgain)}
                onPress={startCamera}
                style={[styles.primaryButton, (scanBusy || loading || nextAction === 'complete' || (permission && !permission.granted && !permission.canAskAgain)) && styles.disabled]}
              >
                {scanBusy
                  ? <ActivityIndicator color={colors.paper} size="small" />
                  : <Camera color={colors.paper} size={17} />}
                <Text style={styles.primaryButtonText}>
                  {scanBusy
                    ? 'Verifying…'
                    : nextAction === 'loading'
                      ? 'Loading attendance…'
                      : nextAction === 'complete'
                      ? 'Attendance complete'
                      : nextAction === 'check_out'
                        ? 'Scan to check out'
                        : permission?.granted
                          ? 'Scan to check in'
                          : 'Allow camera and scan'}
                </Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.scanHint}>Your first scan checks you in. Scan the same active QR again when leaving to check out. Each scan is validated by the server.</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Clock3 color={colors.green} size={19} />
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionTitle}>Regular work schedule</Text>
              <Text style={styles.muted}>Use this schedule as a guide for your workweek.</Text>
            </View>
          </View>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Monday – Friday</Text>
            <Text style={styles.scheduleTime}>{timeLabel(times.monday_friday?.start)} – {timeLabel(times.monday_friday?.end)}</Text>
          </View>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Saturday</Text>
            <Text style={styles.scheduleTime}>{times.saturday ? `${timeLabel(times.saturday.start)} – ${timeLabel(times.saturday.end)}` : 'Rest day'}</Text>
          </View>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Sunday</Text>
            <Text style={styles.scheduleTime}>{times.sunday ? `${timeLabel(times.sunday.start)} – ${timeLabel(times.sunday.end)}` : 'Rest day'}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.historyHeading}>
            <View>
              <Text style={styles.eyebrow}>YOUR RECORDS</Text>
              <Text style={styles.sectionTitle}>Recent attendance</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Refresh attendance history" disabled={loading} onPress={refreshAttendance} style={styles.refreshButton}>
              {loading ? <ActivityIndicator color={colors.green} size="small" /> : <RefreshCw color={colors.green} size={17} />}
            </Pressable>
          </View>
          {loading && !records.length ? (
            <View style={styles.loadingRow}><ActivityIndicator color={colors.green} /><Text style={styles.muted}>Loading attendance…</Text></View>
          ) : records.length ? records.slice(0, 50).map((record) => (
            <View key={record.attendance_id} style={styles.recordCard}>
              <View style={styles.recordDate}>
                <Text style={styles.recordDateText}>{dateLabel(record.attendance_date)}</Text>
                <Text style={styles.recordStatus}>{record.status || 'Recorded'}</Text>
              </View>
              <View style={styles.recordTimes}>
                <Text style={styles.recordTime}>In {timeLabel(record.check_in)}</Text>
                <Text style={styles.recordTime}>Out {timeLabel(record.check_out)}</Text>
                <Text style={styles.recordTime}>{workDuration(record.worked_minutes)}</Text>
              </View>
            </View>
          )) : (
            <Text style={styles.emptyText}>No attendance records are available yet.</Text>
          )}
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 28 },
  header: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 24, backgroundColor: colors.ink, borderBottomRightRadius: 22 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 16 },
  backText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#ffffff20' },
  eyebrow: { marginTop: 14, color: '#bae6fd', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 4, color: colors.paper, fontSize: 26, fontWeight: '700' },
  description: { marginTop: 6, color: '#dbeafe', fontSize: 12, lineHeight: 18 },
  body: { paddingHorizontal: 18, paddingTop: 18 },
  todayStatus: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  todayStatusIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleBlue },
  todayStatusComplete: { backgroundColor: colors.paleGreen },
  todayStatusCopy: { flex: 1, minWidth: 0 },
  todayStatusTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  todayStatusHint: { marginTop: 3, color: colors.muted, fontSize: 10, lineHeight: 15 },
  todayStatusBadge: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, backgroundColor: colors.paleBlue, color: colors.blue, fontSize: 8, fontWeight: '800' },
  todayStatusBadgeComplete: { backgroundColor: colors.paleGreen, color: colors.success },
  section: { marginBottom: 16, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  iconWrap: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  sectionCopy: { flex: 1 },
  sectionTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  muted: { marginTop: 4, color: colors.muted, fontSize: 11, lineHeight: 17 },
  cameraFrame: { height: 265, overflow: 'hidden', borderRadius: 12, backgroundColor: '#0f172a' },
  camera: { flex: 1 },
  scanTarget: { position: 'absolute', top: '21%', right: '16%', bottom: '21%', left: '16%' },
  scanCornerTopLeft: { position: 'absolute', top: 0, left: 0, width: 30, height: 30, borderTopWidth: 3, borderLeftWidth: 3, borderColor: '#bae6fd', borderTopLeftRadius: 8 },
  scanCornerTopRight: { position: 'absolute', top: 0, right: 0, width: 30, height: 30, borderTopWidth: 3, borderRightWidth: 3, borderColor: '#bae6fd', borderTopRightRadius: 8 },
  scanCornerBottomLeft: { position: 'absolute', bottom: 0, left: 0, width: 30, height: 30, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: '#bae6fd', borderBottomLeftRadius: 8 },
  scanCornerBottomRight: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRightWidth: 3, borderBottomWidth: 3, borderColor: '#bae6fd', borderBottomRightRadius: 8 },
  cameraCaption: { position: 'absolute', right: 8, bottom: 9, left: 8, color: colors.paper, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  cameraOff: { minHeight: 112, alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 12, backgroundColor: colors.paleBlue },
  cameraOffText: { color: colors.green, fontSize: 12, fontWeight: '700' },
  permissionHint: { marginTop: 9, color: colors.error, fontSize: 11, lineHeight: 17 },
  scanActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
  primaryButton: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 15, borderRadius: 10, backgroundColor: colors.blue },
  primaryButtonText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  secondaryButton: { minHeight: 43, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.paper },
  secondaryButtonText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  scanHint: { marginTop: 10, color: colors.muted, fontSize: 10, lineHeight: 15 },
  scheduleRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border },
  scheduleDay: { color: colors.muted, fontSize: 11 },
  scheduleTime: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  historyHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  refreshButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.paper },
  recordCard: { marginBottom: 8, padding: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 11, backgroundColor: colors.paper },
  recordDate: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  recordDateText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '700' },
  recordStatus: { color: colors.success, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  recordTimes: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  recordTime: { color: colors.muted, fontSize: 10 },
  loadingRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyText: { paddingVertical: 12, color: colors.muted, fontSize: 11 },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 12, padding: 12, borderWidth: 1, borderRadius: 10 },
  errorMessage: { borderColor: '#f3d5d0', backgroundColor: colors.paleError },
  successMessage: { borderColor: '#d6e8d8', backgroundColor: colors.paleGreen },
  messageText: { flex: 1, fontSize: 12, lineHeight: 18 },
  errorText: { color: colors.error },
  successText: { color: colors.success },
})
