import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { ArrowLeft, CircleDollarSign, Printer, X } from 'lucide-react-native'
import * as Print from 'expo-print'
import useAutoDismissMessage from './useAutoDismissMessage'

const colors = {
  ink: '#1e293b',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  green: '#3d7755',
  paleGreen: '#edf5ee',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  pending: '#8a5a12',
  palePending: '#fff7e6',
}

function dateLabel(value) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function money(value) {
  const amount = Number(value)
  return Number.isFinite(amount)
    ? amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—'
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function statusColors(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'paid') return [styles.statusPill, styles.paidStatus]
  if (normalized === 'approved') return [styles.statusPill, styles.approvedStatus]
  return [styles.statusPill, styles.pendingStatus]
}

function PayslipDetails({ record, employee, onClose }) {
  const [printing, setPrinting] = useState(false)
  const [printError, setPrintError] = useState('')
  useAutoDismissMessage(printError, () => setPrintError(''))
  if (!record) return null

  const name = [employee?.first_name, employee?.last_name].filter(Boolean).join(' ') || 'Employee'
  const isPaid = String(record.status).toLowerCase() === 'paid'
  const details = [
    ['Employee', name],
    ['Employee number', employee?.employee_number || '—'],
    ['Pay period', `${dateLabel(record.pay_period_start)} – ${dateLabel(record.pay_period_end)}`],
    ['Payment date', record.payment_date ? dateLabel(record.payment_date) : '—'],
    ['Basic salary', `UGX ${money(record.basic_salary)}`],
    ['Allowances', `UGX ${money(record.allowances)}`],
    ['Employee deductions', `UGX ${money(record.deductions)}`],
    ['Net pay', `UGX ${money(record.net_salary)}`],
  ]
  const detailsMarkup = details.map(([label, value]) => (
    `<div class="row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
  )).join('')
  const payslipHtml = `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          @page { margin: 24mm 18mm; }
          body { color: #263746; font-family: Arial, sans-serif; margin: 0; }
          header { border-bottom: 3px solid #0369a1; margin-bottom: 24px; padding-bottom: 16px; }
          .brand { color: #0369a1; font-size: 12px; font-weight: 700; letter-spacing: 1px; }
          h1 { color: #1e293b; font-size: 26px; margin: 10px 0 6px; }
          .status { color: #64748b; font-size: 12px; }
          dl { margin: 0; }
          .row { border-bottom: 1px solid #dce5e9; display: flex; justify-content: space-between; gap: 20px; padding: 12px 0; }
          dt { color: #64748b; font-size: 12px; }
          dd { color: #263746; font-size: 12px; font-weight: 600; margin: 0; text-align: right; }
          .row:last-child dd { color: #0369a1; font-size: 15px; font-weight: 700; }
          footer { color: #64748b; font-size: 11px; line-height: 1.5; margin-top: 20px; }
        </style>
      </head>
      <body>
        <header>
          <div class="brand">PEARL WORKFORCE</div>
          <h1>Payslip</h1>
          <div class="status">Paid payroll record · #${escapeHtml(record.payroll_id)}</div>
        </header>
        <dl>${detailsMarkup}</dl>
        <footer>This payslip reflects the paid payroll record stored by Pearl Workforce.</footer>
      </body>
    </html>`

  async function printPayslip() {
    setPrinting(true)
    try {
      await Print.printAsync({ html: payslipHtml })
    } catch (error) {
      setPrintError(error instanceof Error ? error.message : 'Unable to print payslip. Please try again.')
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View accessibilityViewIsModal style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeading}>
              <Text style={styles.modalEyebrow}>PEARL WORKFORCE</Text>
              <Text style={styles.modalTitle}>Payslip</Text>
              <Text style={styles.modalDescription}>
                {isPaid ? 'Paid payroll record' : 'Approved · awaiting payment'} · #{record.payroll_id}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close payslip details"
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <X color={colors.muted} size={19} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {!!printError && <Text accessibilityLiveRegion="polite" style={styles.printErrorText}>{printError}</Text>}
            {details.map(([label, value]) => (
              <View key={label} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={[styles.detailValue, label === 'Net pay' && styles.netPayValue]}>{value}</Text>
              </View>
            ))}
            <Text style={styles.modalNote}>
              {isPaid
                ? 'This payslip reflects the paid payroll record stored by Pearl Workforce.'
                : 'This approved payslip is awaiting payment.'}
            </Text>
          </ScrollView>
          <View style={styles.modalActions}>
            {isPaid && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Print payslip"
                disabled={printing}
                onPress={printPayslip}
                style={({ pressed }) => [styles.printButton, pressed && !printing && styles.pressed, printing && styles.disabled]}
              >
                {printing
                  ? <ActivityIndicator color={colors.paper} size="small" />
                  : <Printer color={colors.paper} size={16} />}
                <Text style={styles.doneButtonText}>{printing ? 'Preparing…' : 'Print payslip'}</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.doneButton, !isPaid && styles.doneButtonFull, pressed && styles.pressed]}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export default function EmployeePayslipsScreen({ records, employee, onBack }) {
  const [selectedRecord, setSelectedRecord] = useState(null)
  const payrollRecords = Array.isArray(records) ? records : []

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
          <View style={styles.headerIcon}><CircleDollarSign color="#d7f0c7" size={21} /></View>
          <Text style={styles.eyebrow}>COMPENSATION</Text>
          <Text style={styles.title}>Payslips</Text>
          <Text style={styles.headerDescription}>
            Review your payroll records. Approved payslips can be viewed; paid records include payment details.
          </Text>
        </View>

        <View style={styles.body}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR PAYROLL</Text>
              <Text style={styles.sectionTitle}>Pay history</Text>
            </View>
            <Text style={styles.recordCount}>{payrollRecords.length} {payrollRecords.length === 1 ? 'record' : 'records'}</Text>
          </View>

          {payrollRecords.length ? (
            <View style={styles.recordList}>
              {payrollRecords.map((record) => {
                const status = String(record.status || '').toLowerCase()
                const canView = status === 'approved' || status === 'paid'
                return (
                  <View key={record.payroll_id} style={styles.recordCard}>
                    <View style={styles.recordTop}>
                      <View style={styles.recordIcon}><CircleDollarSign color={colors.green} size={18} /></View>
                      <View style={styles.recordHeading}>
                        <Text style={styles.recordTitle}>
                          {dateLabel(record.pay_period_start)} – {dateLabel(record.pay_period_end)}
                        </Text>
                        <Text style={styles.recordMeta}>
                          {record.payment_date ? `Paid ${dateLabel(record.payment_date)}` : 'Pay period'}
                        </Text>
                      </View>
                      <View style={statusColors(record.status)}>
                        <Text style={styles.statusText}>{record.status || 'Awaiting approval'}</Text>
                      </View>
                    </View>
                    <View style={styles.recordDivider} />
                    <View style={styles.amountRow}>
                      <Text style={styles.amountLabel}>Net pay</Text>
                      <Text style={styles.amountValue}>UGX {money(record.net_salary)}</Text>
                    </View>
                    <View style={styles.amountBreakdown}>
                      <Text style={styles.breakdownText}>Basic UGX {money(record.basic_salary)}</Text>
                      <Text style={styles.breakdownText}>Allowances UGX {money(record.allowances)}</Text>
                      <Text style={styles.breakdownText}>Deductions UGX {money(record.deductions)}</Text>
                    </View>
                    {canView ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`View payslip for ${dateLabel(record.pay_period_end)}`}
                        onPress={() => setSelectedRecord(record)}
                        style={({ pressed }) => [styles.viewButton, pressed && styles.pressed]}
                      >
                        <Text style={styles.viewButtonText}>View payslip</Text>
                      </Pressable>
                    ) : (
                      <Text style={styles.awaitingText}>Awaiting approval</Text>
                    )}
                  </View>
                )
              })}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><CircleDollarSign color={colors.green} size={23} /></View>
              <Text style={styles.emptyTitle}>No payslips yet</Text>
              <Text style={styles.emptyText}>Payroll records prepared for you will appear here.</Text>
            </View>
          )}
        </View>
      </ScrollView>
      <PayslipDetails
        record={selectedRecord}
        employee={employee}
        onClose={() => setSelectedRecord(null)}
      />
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
  eyebrow: { marginTop: 16, color: '#c9e6a0', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#d4e6d3', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18 },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: '#203b2c', fontSize: 18, fontWeight: '700' },
  recordCount: { color: colors.muted, fontSize: 10 },
  recordList: { gap: 10 },
  recordCard: { padding: 13, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 14, backgroundColor: colors.paper },
  recordTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  recordIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleGreen },
  recordHeading: { flex: 1, minWidth: 0 },
  recordTitle: { color: colors.text, fontSize: 12, fontWeight: '700' },
  recordMeta: { marginTop: 4, color: colors.muted, fontSize: 10 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20 },
  paidStatus: { backgroundColor: colors.paleGreen },
  approvedStatus: { backgroundColor: colors.paleBlue },
  pendingStatus: { backgroundColor: colors.palePending },
  statusText: { color: colors.text, fontSize: 9, fontWeight: '700', textTransform: 'capitalize' },
  recordDivider: { height: 1, marginTop: 12, marginBottom: 10, backgroundColor: colors.border },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  amountLabel: { color: colors.muted, fontSize: 11 },
  amountValue: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  amountBreakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  breakdownText: { color: colors.muted, fontSize: 9 },
  viewButton: { minHeight: 39, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderWidth: 1, borderColor: '#cfe2d1', borderRadius: 9, backgroundColor: '#f9fcf8' },
  viewButtonText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  awaitingText: { marginTop: 12, color: colors.muted, fontSize: 10, fontStyle: 'italic' },
  emptyCard: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 15, backgroundColor: colors.paleGreen },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15, 23, 42, 0.52)' },
  modalCard: { maxHeight: '88%', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: colors.paper },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  modalHeading: { flex: 1 },
  modalEyebrow: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  modalTitle: { marginTop: 5, color: colors.ink, fontSize: 23, fontWeight: '700' },
  modalDescription: { marginTop: 5, color: colors.muted, fontSize: 11 },
  closeButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#f1f5f3' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 15, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { flex: 0.8, color: colors.muted, fontSize: 11 },
  detailValue: { flex: 1.2, color: colors.text, fontSize: 11, fontWeight: '600', textAlign: 'right' },
  netPayValue: { color: colors.green, fontSize: 14, fontWeight: '800' },
  modalNote: { marginTop: 14, color: colors.muted, fontSize: 10, lineHeight: 16 },
  printErrorText: { marginBottom: 8, color: '#9c352d', fontSize: 11, lineHeight: 16 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  printButton: { minHeight: 46, flex: 1.35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, backgroundColor: colors.blue },
  doneButton: { minHeight: 46, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.blue },
  doneButtonFull: { flex: 1 },
  disabled: { opacity: 0.65 },
  doneButtonText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.8 },
})
