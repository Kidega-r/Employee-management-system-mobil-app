import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { ArrowLeft, CalendarDays, CheckCircle2, CircleAlert, Plus, Send } from 'lucide-react-native'
import { fetchEmployeeLeaveRequests, submitEmployeeLeaveRequest } from './api'
import useAutoDismissMessage from './useAutoDismissMessage'

const colors = {
  ink: '#1e293b',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  canvas: '#f5f8f4',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  green: '#3d7755',
  paleGreen: '#edf5ee',
  error: '#9c352d',
  paleError: '#fff2f0',
  pending: '#8a5a12',
  palePending: '#fff7e6',
}

const initialForm = { leave_type_id: '', start_date: '', end_date: '', reason: '' }

function isValidDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return date.getUTCFullYear() === Number(match[1])
    && date.getUTCMonth() === Number(match[2]) - 1
    && date.getUTCDate() === Number(match[3])
}

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function Message({ children, tone = 'error' }) {
  const isError = tone === 'error'
  const Icon = isError ? CircleAlert : CheckCircle2
  return (
    <View style={[styles.message, isError ? styles.errorMessage : styles.successMessage]}>
      <Icon color={isError ? colors.error : colors.green} size={18} />
      <Text style={[styles.messageText, isError ? styles.errorText : styles.successText]}>{children}</Text>
    </View>
  )
}

function statusStyle(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'approved') return [styles.statusPill, styles.approvedStatus]
  if (normalized === 'rejected') return [styles.statusPill, styles.rejectedStatus]
  return [styles.statusPill, styles.pendingStatus]
}

export default function EmployeeLeaveScreen({
  leaveTypes,
  onBack,
  onRefreshDashboard,
}) {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(formError, () => setFormError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  const mounted = useRef(false)

  const loadRequests = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLoading(true)
      setLoadError('')
    }
    try {
      const records = await fetchEmployeeLeaveRequests()
      if (mounted.current) setRequests(records)
    } catch (requestError) {
      if (mounted.current) {
        setLoadError(requestError instanceof Error
          ? requestError.message
          : 'Unable to load your leave requests.')
      }
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    fetchEmployeeLeaveRequests()
      .then((records) => {
        if (mounted.current) setRequests(records)
      })
      .catch((requestError) => {
        if (mounted.current) {
          setLoadError(requestError instanceof Error
            ? requestError.message
            : 'Unable to load your leave requests.')
        }
      })
      .finally(() => {
        if (mounted.current) setLoading(false)
      })
    return () => { mounted.current = false }
  }, [])

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setFormError('')
    setNotice('')
  }

  async function submitRequest() {
    setFormError('')
    setNotice('')
    const startDate = form.start_date.trim()
    const endDate = form.end_date.trim()
    const reason = form.reason.trim()

    if (!form.leave_type_id) {
      setFormError('Choose a leave type to continue.')
      return
    }
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      setFormError('Enter valid dates using YYYY-MM-DD.')
      return
    }
    if (endDate < startDate) {
      setFormError('The end date must be on or after the start date.')
      return
    }
    if (!reason || reason.length > 2000) {
      setFormError('Enter a reason of up to 2,000 characters.')
      return
    }

    setSubmitting(true)
    try {
      const result = await submitEmployeeLeaveRequest({
        leave_type_id: form.leave_type_id,
        start_date: startDate,
        end_date: endDate,
        reason,
      })
      setForm(initialForm)
      setFormOpen(false)
      setNotice(result.message || 'Your leave request was submitted.')
      await Promise.all([loadRequests(true), onRefreshDashboard()])
    } catch (requestError) {
      setFormError(requestError instanceof Error
        ? requestError.message
        : 'Unable to submit your leave request.')
    } finally {
      setSubmitting(false)
    }
  }

  const availableLeaveTypes = Array.isArray(leaveTypes) ? leaveTypes : []

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadRequests} tintColor={colors.blue} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to employee dashboard"
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <ArrowLeft color={colors.paper} size={18} />
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
          <View style={styles.headerIcon}><CalendarDays color="#d7f0c7" size={20} /></View>
          <Text style={styles.eyebrow}>TIME AWAY</Text>
          <Text style={styles.title}>Leave requests</Text>
          <Text style={styles.headerDescription}>Request time off and keep track of every update.</Text>
        </View>

        <View style={styles.body}>
          {!!notice && <Message tone="success">{notice}</Message>}
          {!!loadError && (
            <View style={styles.errorCard}>
              <Message>{loadError}</Message>
              <Pressable accessibilityRole="button" onPress={loadRequests} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR TIME OFF</Text>
              <Text style={styles.sectionTitle}>Request history</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={formOpen ? 'Close leave request form' : 'Create a leave request'}
              onPress={() => {
                setFormOpen((open) => !open)
                setFormError('')
                setNotice('')
              }}
              style={({ pressed }) => [styles.newRequestButton, pressed && styles.pressed]}
            >
              <Plus color={colors.paper} size={17} />
              <Text style={styles.newRequestText}>{formOpen ? 'Close' : 'New request'}</Text>
            </Pressable>
          </View>

          {formOpen && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>New leave request</Text>
              <Text style={styles.formDescription}>Your request will be sent to your Admin/HR team for review.</Text>

              <Text style={styles.label}>Leave type</Text>
              {availableLeaveTypes.length ? (
                <View style={styles.leaveTypeList}>
                  {availableLeaveTypes.map((type) => {
                    const selected = String(form.leave_type_id) === String(type.leave_type_id)
                    return (
                      <Pressable
                        key={type.leave_type_id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => updateForm('leave_type_id', String(type.leave_type_id))}
                        style={({ pressed }) => [
                          styles.leaveTypeOption,
                          selected && styles.leaveTypeSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.leaveTypeText, selected && styles.leaveTypeTextSelected]}>
                          {type.type_name || 'Leave'}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : (
                <Text style={styles.helperText}>Leave types are not available right now. Refresh the dashboard and try again.</Text>
              )}

              <View style={styles.dateFields}>
                <View style={styles.dateField}>
                  <Text style={styles.label}>Start date</Text>
                  <TextInput
                    accessibilityLabel="Start date, YYYY-MM-DD"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={(value) => updateForm('start_date', value)}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#9ba8b1"
                    style={styles.input}
                    value={form.start_date}
                  />
                </View>
                <View style={styles.dateField}>
                  <Text style={styles.label}>End date</Text>
                  <TextInput
                    accessibilityLabel="End date, YYYY-MM-DD"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={(value) => updateForm('end_date', value)}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#9ba8b1"
                    style={styles.input}
                    value={form.end_date}
                  />
                </View>
              </View>
              <Text style={styles.dateHint}>Use the date format YYYY-MM-DD.</Text>

              <Text style={styles.label}>Reason</Text>
              <TextInput
                accessibilityLabel="Reason for leave"
                maxLength={2000}
                multiline
                onChangeText={(value) => updateForm('reason', value)}
                placeholder="Share a short reason for your request"
                placeholderTextColor="#9ba8b1"
                style={styles.reasonInput}
                textAlignVertical="top"
                value={form.reason}
              />
              <Text style={styles.characterCount}>{form.reason.length}/2,000</Text>

              {!!formError && <Message>{formError}</Message>}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send leave request"
                accessibilityState={{ disabled: submitting || availableLeaveTypes.length === 0, busy: submitting }}
                disabled={submitting || availableLeaveTypes.length === 0}
                onPress={submitRequest}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && !submitting && styles.submitPressed,
                  (submitting || availableLeaveTypes.length === 0) && styles.disabled,
                ]}
              >
                {submitting
                  ? <ActivityIndicator color={colors.paper} size="small" />
                  : <Send color={colors.paper} size={16} />}
                <Text style={styles.submitText}>{submitting ? 'Submitting…' : 'Send request'}</Text>
              </Pressable>
            </View>
          )}

          {loading && requests.length === 0 ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={styles.mutedText}>Loading your leave requests…</Text>
            </View>
          ) : requests.length ? (
            <View style={styles.requestList}>
              {requests.map((request) => (
                <View key={request.leave_request_id} style={styles.requestCard}>
                  <View style={styles.requestTop}>
                    <View style={styles.requestIcon}><CalendarDays color={colors.green} size={17} /></View>
                    <View style={styles.requestHeading}>
                      <Text style={styles.requestType}>{request.leave_type || 'Leave'}</Text>
                      <Text style={styles.requestDates}>
                        {dateLabel(request.start_date)} – {dateLabel(request.end_date)}
                      </Text>
                    </View>
                    <View style={statusStyle(request.status)}>
                      <Text style={styles.statusText}>{request.status || 'Pending'}</Text>
                    </View>
                  </View>
                  <View style={styles.requestDivider} />
                  <Text style={styles.requestMeta}>Submitted {dateLabel(request.created_at)}</Text>
                  {!!request.reason && <Text style={styles.requestReason}>{request.reason}</Text>}
                  {!!request.review_comment && (
                    <View style={styles.reviewNote}>
                      <Text style={styles.reviewLabel}>Review note</Text>
                      <Text style={styles.reviewText}>{request.review_comment}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ) : !loadError ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><CalendarDays color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>No leave requests yet</Text>
              <Text style={styles.mutedText}>When you need time away, create a request and track its review here.</Text>
              {!formOpen && (
                <Pressable accessibilityRole="button" onPress={() => setFormOpen(true)} style={styles.emptyAction}>
                  <Text style={styles.emptyActionText}>Create your first request</Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 25,
    backgroundColor: colors.ink,
    borderBottomRightRadius: 22,
  },
  backButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginBottom: 20 },
  backText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#ffffff20' },
  eyebrow: { marginTop: 16, color: '#c9e6a0', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#d4e6d3', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: '#203b2c', fontSize: 18, fontWeight: '700' },
  newRequestButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 11, borderRadius: 10, backgroundColor: colors.blue },
  newRequestText: { color: colors.paper, fontSize: 11, fontWeight: '700' },
  formCard: { marginBottom: 14, padding: 14, borderWidth: 1, borderColor: '#dfe9dd', borderRadius: 15, backgroundColor: colors.paper },
  formTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  formDescription: { marginTop: 5, marginBottom: 17, color: colors.muted, fontSize: 11, lineHeight: 17 },
  label: { marginBottom: 7, color: colors.text, fontSize: 12, fontWeight: '700' },
  leaveTypeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  leaveTypeOption: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.paper },
  leaveTypeSelected: { borderColor: colors.blue, backgroundColor: colors.paleBlue },
  leaveTypeText: { color: colors.text, fontSize: 11, fontWeight: '600' },
  leaveTypeTextSelected: { color: colors.blue, fontWeight: '700' },
  dateFields: { flexDirection: 'row', gap: 10, marginBottom: 5 },
  dateField: { flex: 1, minWidth: 0 },
  input: { minHeight: 46, paddingHorizontal: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 10, color: colors.text, fontSize: 13, backgroundColor: colors.paper },
  dateHint: { marginBottom: 15, color: colors.muted, fontSize: 10 },
  reasonInput: { minHeight: 92, paddingHorizontal: 11, paddingTop: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 10, color: colors.text, fontSize: 13, backgroundColor: colors.paper },
  characterCount: { marginTop: 5, marginBottom: 12, color: colors.muted, fontSize: 10, textAlign: 'right' },
  helperText: { marginBottom: 16, color: colors.muted, fontSize: 11, lineHeight: 17 },
  submitButton: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 9, borderRadius: 10, backgroundColor: colors.blue },
  submitPressed: { backgroundColor: '#075985' },
  submitText: { color: colors.paper, fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  requestList: { gap: 10 },
  requestCard: { padding: 13, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 14, backgroundColor: colors.paper },
  requestTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  requestIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleGreen },
  requestHeading: { flex: 1, minWidth: 0 },
  requestType: { color: colors.text, fontSize: 13, fontWeight: '700' },
  requestDates: { marginTop: 4, color: colors.muted, fontSize: 10 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20 },
  approvedStatus: { backgroundColor: colors.paleGreen },
  rejectedStatus: { backgroundColor: colors.paleError },
  pendingStatus: { backgroundColor: colors.palePending },
  statusText: { color: colors.text, fontSize: 9, fontWeight: '700', textTransform: 'capitalize' },
  requestDivider: { height: 1, marginTop: 12, marginBottom: 9, backgroundColor: colors.border },
  requestMeta: { color: colors.muted, fontSize: 10 },
  requestReason: { marginTop: 9, color: colors.text, fontSize: 11, lineHeight: 17 },
  reviewNote: { marginTop: 10, padding: 10, borderRadius: 9, backgroundColor: '#f8fafc' },
  reviewLabel: { color: colors.muted, fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  reviewText: { marginTop: 4, color: colors.text, fontSize: 11, lineHeight: 16 },
  loadingCard: { minHeight: 132, alignItems: 'center', justifyContent: 'center', gap: 11, padding: 14 },
  mutedText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  emptyCard: { alignItems: 'center', marginTop: 2, paddingHorizontal: 20, paddingVertical: 24, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 14, backgroundColor: colors.paleGreen },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyAction: { marginTop: 12, paddingVertical: 8 },
  emptyActionText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 11, borderWidth: 1, borderRadius: 10 },
  errorMessage: { borderColor: '#f3d5d0', backgroundColor: colors.paleError },
  successMessage: { marginBottom: 12, borderColor: '#d8e8d8', backgroundColor: colors.paleGreen },
  messageText: { flex: 1, fontSize: 11, lineHeight: 17 },
  errorText: { color: colors.error },
  successText: { color: colors.green },
  errorCard: { marginBottom: 14, padding: 10, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 12, backgroundColor: colors.paleError },
  retryButton: { alignSelf: 'flex-start', marginLeft: 27, marginTop: 7, paddingVertical: 4 },
  retryText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  pressed: { opacity: 0.8 },
})
