import { useState } from 'react'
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
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, CircleAlert, RotateCcw } from 'lucide-react-native'
import { acknowledgeEmployeeAsset } from './api'
import useAutoDismissMessage from './useAutoDismissMessage'

const colors = {
  ink: '#1e293b',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  green: '#3d7755',
  paleGreen: '#edf5ee',
  amber: '#8a5a12',
  paleAmber: '#fff7e6',
  error: '#9c352d',
  paleError: '#fff2f0',
}

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function AssetDetail({ label, value }) {
  if (!value) return null
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}

export default function EmployeeAssetsScreen({ records, loading, error, onBack, onRefresh }) {
  const [busyAssignmentId, setBusyAssignmentId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  useAutoDismissMessage(actionError, () => setActionError(''))
  useAutoDismissMessage(notice, () => setNotice(''))
  const assignments = Array.isArray(records) ? records : []

  async function confirmReceipt(assignment) {
    setBusyAssignmentId(assignment.assignment_id)
    setActionError('')
    setNotice('')
    try {
      const result = await acknowledgeEmployeeAsset(assignment.assignment_id)
      setNotice(result.message || 'Asset receipt confirmed.')
      await onRefresh?.()
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'Unable to confirm asset receipt.')
    } finally {
      setBusyAssignmentId(null)
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.blue} />}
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
          <View style={styles.headerIcon}><BriefcaseBusiness color="#bae6fd" size={21} /></View>
          <Text style={styles.eyebrow}>COMPANY PROPERTY</Text>
          <Text style={styles.title}>My assets</Text>
          <Text style={styles.headerDescription}>See what has been assigned to you, confirm receipt, and review returned assets.</Text>
        </View>

        <View style={styles.body}>
          {!!(error || actionError) && (
            <View style={styles.errorCard}>
              <CircleAlert color={colors.error} size={18} />
              <Text style={styles.errorText}>{actionError || error}</Text>
            </View>
          )}
          {!!notice && (
            <View accessibilityLiveRegion="polite" style={styles.noticeCard}>
              <CheckCircle2 color={colors.green} size={17} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR EQUIPMENT</Text>
              <Text style={styles.sectionTitle}>Assignments & returns</Text>
            </View>
            {!!assignments.length && <Text style={styles.count}>{assignments.length}</Text>}
          </View>

          {loading && !assignments.length ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={styles.emptyText}>Loading your assets…</Text>
            </View>
          ) : !assignments.length ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><BriefcaseBusiness color={colors.blue} size={22} /></View>
              <Text style={styles.emptyTitle}>No assets assigned</Text>
              <Text style={styles.emptyText}>Assets assigned to your employee profile will appear here.</Text>
            </View>
          ) : (
            <View style={styles.assetList}>
              {assignments.map((assignment) => {
                const isReturned = String(assignment.assignment_status).toLowerCase() === 'returned'
                const isConfirmed = String(assignment.acknowledgement_status).toLowerCase() === 'confirmed'
                const isBusy = busyAssignmentId === assignment.assignment_id
                const status = isReturned ? 'Returned' : isConfirmed ? 'Received' : 'Awaiting receipt'
                const statusStyle = isReturned ? styles.returnedStatus : isConfirmed ? styles.receivedStatus : styles.pendingStatus
                return (
                  <View key={assignment.assignment_id} style={styles.assetCard}>
                    <View style={styles.assetHeading}>
                      <View style={styles.assetIcon}>
                        {isReturned
                          ? <RotateCcw color={colors.muted} size={18} />
                          : <BriefcaseBusiness color={colors.blue} size={18} />}
                      </View>
                      <View style={styles.assetTitleGroup}>
                        <Text style={styles.assetName}>{assignment.asset_name || 'Company asset'}</Text>
                        <Text style={styles.assetCategory}>{assignment.category || 'Equipment'}</Text>
                      </View>
                      <View style={[styles.statusPill, statusStyle]}>
                        <Text style={styles.statusText}>{status}</Text>
                      </View>
                    </View>

                    <View style={styles.details}>
                      <AssetDetail label="Asset tag" value={assignment.asset_tag} />
                      <AssetDetail label="Serial number" value={assignment.serial_number} />
                      <AssetDetail label="Assigned" value={dateLabel(assignment.assigned_at)} />
                      <AssetDetail label="Condition received" value={assignment.condition_at_assignment} />
                      {isConfirmed && <AssetDetail label="Receipt confirmed" value={dateLabel(assignment.acknowledged_at)} />}
                      {assignment.assignment_notes && <AssetDetail label="Assignment notes" value={assignment.assignment_notes} />}
                      {isReturned && <AssetDetail label="Returned" value={dateLabel(assignment.returned_at)} />}
                      {isReturned && <AssetDetail label="Condition returned" value={assignment.condition_at_return} />}
                      {isReturned && assignment.return_notes && <AssetDetail label="Return notes" value={assignment.return_notes} />}
                    </View>

                    {!isReturned && !isConfirmed && (
                      <Pressable
                        accessibilityRole="button"
                        disabled={isBusy}
                        onPress={() => confirmReceipt(assignment)}
                        style={({ pressed }) => [styles.confirmButton, pressed && !isBusy && styles.pressed, isBusy && styles.disabled]}
                      >
                        {isBusy
                          ? <ActivityIndicator color={colors.paper} size="small" />
                          : <CheckCircle2 color={colors.paper} size={16} />}
                        <Text style={styles.confirmButtonText}>{isBusy ? 'Confirming…' : 'Confirm receipt'}</Text>
                      </Pressable>
                    )}
                  </View>
                )
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f5f8f4' },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 25, backgroundColor: colors.ink, borderBottomRightRadius: 22 },
  backButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginBottom: 20 },
  backText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#ffffff20' },
  eyebrow: { marginTop: 16, color: '#bae6fd', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#dbeafe', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18 },
  errorCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 14, padding: 12, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 11, backgroundColor: colors.paleError },
  errorText: { flex: 1, color: colors.error, fontSize: 11, lineHeight: 16 },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14, padding: 11, borderWidth: 1, borderColor: '#d8e8d8', borderRadius: 11, backgroundColor: colors.paleGreen },
  noticeText: { flex: 1, color: colors.green, fontSize: 11, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: colors.ink, fontSize: 18, fontWeight: '700' },
  count: { color: colors.muted, fontSize: 10 },
  assetList: { gap: 10 },
  assetCard: { padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  assetHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  assetIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleBlue },
  assetTitleGroup: { flex: 1, minWidth: 0 },
  assetName: { color: colors.text, fontSize: 13, fontWeight: '700' },
  assetCategory: { marginTop: 3, color: colors.muted, fontSize: 10 },
  statusPill: { maxWidth: 112, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 18 },
  receivedStatus: { backgroundColor: colors.paleGreen },
  returnedStatus: { backgroundColor: '#f1f5f9' },
  pendingStatus: { backgroundColor: colors.paleAmber },
  statusText: { color: colors.text, fontSize: 9, fontWeight: '700' },
  details: { marginTop: 11, borderTopWidth: 1, borderTopColor: colors.border },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { flex: 0.8, color: colors.muted, fontSize: 10 },
  detailValue: { flex: 1.2, color: colors.text, fontSize: 10, fontWeight: '600', textAlign: 'right' },
  confirmButton: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, borderRadius: 10, backgroundColor: colors.blue },
  confirmButtonText: { color: colors.paper, fontSize: 11, fontWeight: '700' },
  disabled: { opacity: 0.65 },
  emptyCard: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 15, backgroundColor: colors.paleBlue },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyText: { marginTop: 5, color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  pressed: { opacity: 0.8 },
})
