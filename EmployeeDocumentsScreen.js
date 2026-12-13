import { useState } from 'react'
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { ArrowDownToLine, ArrowLeft, FileText, ShieldCheck } from 'lucide-react-native'
import { fetchEmployeeDocumentFile, getEmployeeDocumentFileUrl } from './api'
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
  error: '#9c352d',
  paleError: '#fff2f0',
}

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function safeFileName(value, documentId) {
  const cleaned = String(value || `employee-document-${documentId}`)
    .replace(/[^\w.-]/g, '_')
    .replace(/^\.+/, '')
  return cleaned || `employee-document-${documentId}`
}

function Message({ children, tone = 'error' }) {
  const isError = tone === 'error'
  return (
    <View style={[styles.message, isError ? styles.errorMessage : styles.successMessage]}>
      <ShieldCheck color={isError ? colors.error : colors.green} size={17} />
      <Text style={[styles.messageText, isError ? styles.errorText : styles.successText]}>{children}</Text>
    </View>
  )
}

function DocumentConfirmation({ document, busy, onCancel, onConfirm }) {
  return (
    <Modal
      animationType="fade"
      transparent
      visible={!!document}
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View accessibilityViewIsModal style={styles.confirmCard}>
          <View style={styles.confirmIcon}><ShieldCheck color={colors.blue} size={23} /></View>
          <Text style={styles.confirmTitle}>Open this document?</Text>
          <Text style={styles.confirmFileName} numberOfLines={2}>{document?.document_name}</Text>
          <Text style={styles.confirmText}>
            This secure employee file may contain private information. Continue only if you trust the app you choose to open or save it.
          </Text>
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelButton, pressed && !busy && styles.pressed]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to open or save document"
              disabled={busy}
              onPress={onConfirm}
              style={({ pressed }) => [styles.confirmButton, pressed && !busy && styles.pressed, busy && styles.disabled]}
            >
              {busy
                ? <ActivityIndicator color={colors.paper} size="small" />
                : <ArrowDownToLine color={colors.paper} size={16} />}
              <Text style={styles.confirmButtonText}>{busy ? 'Preparing…' : 'Continue'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export default function EmployeeDocumentsScreen({
  records,
  loading,
  error,
  notice,
  onDismissNotice,
  onBack,
  onRefresh,
}) {
  const documents = Array.isArray(records) ? records : []
  const [confirmDocument, setConfirmDocument] = useState(null)
  const [busyDocumentId, setBusyDocumentId] = useState(null)
  const [fileError, setFileError] = useState('')
  const [fileNotice, setFileNotice] = useState('')
  useAutoDismissMessage(fileError, () => setFileError(''))
  useAutoDismissMessage(fileNotice, () => setFileNotice(''))
  useAutoDismissMessage(notice, onDismissNotice)
  const busy = busyDocumentId !== null

  async function openDocument(document) {
    setBusyDocumentId(document.document_id)
    setFileError('')
    setFileNotice('')
    let cachedFile
    try {
      if (Platform.OS === 'web') {
        await Linking.openURL(getEmployeeDocumentFileUrl(document.document_id))
        setFileNotice('The secure document link was opened.')
      } else {
        const { bytes, contentType } = await fetchEmployeeDocumentFile(document.document_id)
        const safeName = safeFileName(document.document_name, document.document_id)
        cachedFile = new File(Paths.cache, `employee-${document.document_id}-${Date.now()}-${safeName}`)
        cachedFile.write(bytes)
        if (!await Sharing.isAvailableAsync()) {
          throw new Error('Document sharing is not available on this device.')
        }
        await Sharing.shareAsync(cachedFile.uri, {
          mimeType: contentType,
          dialogTitle: document.document_name || 'Employee document',
        })
        setFileNotice('The document is ready to view or save.')
      }
    } catch (requestError) {
      setFileError(requestError instanceof Error
        ? requestError.message
        : 'Unable to open the employee document.')
    } finally {
      if (cachedFile?.exists) {
        try {
          cachedFile.delete()
        } catch (cleanupError) {
          setFileError(cleanupError instanceof Error
            ? `The document could not be removed from temporary storage: ${cleanupError.message}`
            : 'The document could not be removed from temporary storage.')
          setFileNotice('')
        }
      }
      setBusyDocumentId(null)
      setConfirmDocument(null)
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
          <View style={styles.headerIcon}><FileText color="#d7f0c7" size={21} /></View>
          <Text style={styles.eyebrow}>YOUR FILES</Text>
          <Text style={styles.title}>Documents</Text>
          <Text style={styles.headerDescription}>Secure files attached to your employee profile.</Text>
        </View>

        <View style={styles.body}>
          {!!error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Documents could not be refreshed</Text>
              <Text style={styles.errorCardText}>{error}</Text>
              <Pressable accessibilityRole="button" onPress={onRefresh} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          )}
          {!!fileError && <Message>{fileError}</Message>}
          {!!fileNotice && <Message tone="success">{fileNotice}</Message>}
          {!!notice && (
            <View style={styles.newDocumentNotice}>
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss new document notification"
                onPress={onDismissNotice}
                style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
              >
                <Text style={styles.dismissText}>Dismiss</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>SECURE EMPLOYEE FILES</Text>
              <Text style={styles.sectionTitle}>My documents</Text>
            </View>
            {!!documents.length && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Refresh employee documents"
                disabled={loading}
                onPress={onRefresh}
                style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed, loading && styles.disabled]}
              >
                {loading
                  ? <ActivityIndicator color={colors.blue} size="small" />
                  : <Text style={styles.refreshText}>Refresh</Text>}
              </Pressable>
            )}
          </View>

          {loading && !documents.length ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={[styles.emptyText, styles.loadingText]}>Loading your documents…</Text>
            </View>
          ) : error && !documents.length ? null : documents.length ? (
            <View style={styles.documentList}>
              {documents.map((document) => (
                <View key={document.document_id} style={styles.documentCard}>
                  <View style={styles.documentIcon}><FileText color={colors.blue} size={18} /></View>
                  <View style={styles.documentCopy}>
                    <Text numberOfLines={2} style={styles.documentName}>{document.document_name || 'Employee document'}</Text>
                    <Text style={styles.documentMeta}>
                      {document.document_type || 'Document'} · {dateLabel(document.uploaded_at)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View or save ${document.document_name || 'employee document'}`}
                    disabled={busy}
                    onPress={() => setConfirmDocument(document)}
                    style={({ pressed }) => [styles.openButton, pressed && !busy && styles.pressed, busy && styles.disabled]}
                  >
                    {busyDocumentId === document.document_id
                      ? <ActivityIndicator color={colors.green} size="small" />
                      : <Text style={styles.openButtonText}>View / save</Text>}
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><FileText color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>No documents yet</Text>
              <Text style={styles.emptyText}>Documents linked to your profile will appear here.</Text>
            </View>
          )}

          <View style={styles.privacyNote}>
            <ShieldCheck color={colors.green} size={17} />
            <Text style={styles.privacyText}>Your files are private and can only be accessed with your signed-in account.</Text>
          </View>
        </View>
      </ScrollView>

      <DocumentConfirmation
        document={confirmDocument}
        busy={busy}
        onCancel={() => { if (!busy) setConfirmDocument(null) }}
        onConfirm={() => confirmDocument && openDocument(confirmDocument)}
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
  sectionEyebrow: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: '#203b2c', fontSize: 18, fontWeight: '700' },
  refreshButton: { minWidth: 62, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.paper },
  refreshText: { color: colors.blue, fontSize: 10, fontWeight: '700' },
  documentList: { gap: 9 },
  documentCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 13, backgroundColor: colors.paper },
  documentIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleBlue },
  documentCopy: { flex: 1, minWidth: 0 },
  documentName: { color: colors.text, fontSize: 11, fontWeight: '700', lineHeight: 16 },
  documentMeta: { marginTop: 4, color: colors.muted, fontSize: 9 },
  openButton: { minHeight: 36, minWidth: 76, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderWidth: 1, borderColor: '#cfe2d1', borderRadius: 9, backgroundColor: '#f9fcf8' },
  openButtonText: { color: colors.blue, fontSize: 9, fontWeight: '700' },
  emptyCard: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 15, backgroundColor: colors.paleGreen },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  loadingText: { marginTop: 10 },
  privacyNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 14, padding: 11, borderRadius: 11, backgroundColor: colors.paleGreen },
  privacyText: { flex: 1, color: colors.green, fontSize: 10, lineHeight: 15 },
  newDocumentNotice: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14, padding: 11, borderWidth: 1, borderColor: '#cfe2d1', borderRadius: 11, backgroundColor: colors.paleGreen },
  noticeText: { flex: 1, color: colors.green, fontSize: 10, fontWeight: '700', lineHeight: 15 },
  dismissButton: { paddingVertical: 5, paddingHorizontal: 3 },
  dismissText: { color: colors.green, fontSize: 9, fontWeight: '700' },
  errorCard: { marginBottom: 12, padding: 12, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 11, backgroundColor: colors.paleError },
  errorTitle: { color: colors.error, fontSize: 11, fontWeight: '700' },
  errorCardText: { marginTop: 4, color: colors.error, fontSize: 10, lineHeight: 15 },
  retryButton: { alignSelf: 'flex-start', marginTop: 7, paddingVertical: 5 },
  retryText: { color: colors.blue, fontSize: 10, fontWeight: '700' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 11, padding: 10, borderWidth: 1, borderRadius: 10 },
  errorMessage: { borderColor: '#f3d5d0', backgroundColor: colors.paleError },
  successMessage: { borderColor: '#d8e8d8', backgroundColor: colors.paleGreen },
  messageText: { flex: 1, fontSize: 10, lineHeight: 15 },
  errorText: { color: colors.error },
  successText: { color: colors.green },
  modalOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, backgroundColor: 'rgba(15, 23, 42, 0.52)' },
  confirmCard: { width: '100%', maxWidth: 420, alignItems: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18, borderRadius: 20, backgroundColor: colors.paper },
  confirmIcon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', marginBottom: 13, borderRadius: 16, backgroundColor: colors.paleBlue },
  confirmTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  confirmFileName: { maxWidth: '100%', marginTop: 7, color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  confirmText: { marginTop: 9, color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  confirmActions: { width: '100%', flexDirection: 'row', gap: 9, marginTop: 18 },
  cancelButton: { minHeight: 44, flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.paper },
  cancelText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  confirmButton: { minHeight: 44, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 10, backgroundColor: colors.blue },
  confirmButtonText: { color: colors.paper, fontSize: 11, fontWeight: '700' },
  disabled: { opacity: 0.65 },
  pressed: { opacity: 0.8 },
})
