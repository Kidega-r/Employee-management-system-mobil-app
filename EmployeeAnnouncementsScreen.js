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
import { ArrowLeft, Bell, Megaphone } from 'lucide-react-native'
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
  paleAmber: '#fff7e6',
  amber: '#8a5a12',
}

function dateLabel(value) {
  if (!value) return 'Published'
  const date = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export default function EmployeeAnnouncementsScreen({
  announcements,
  available,
  loading,
  error,
  notice,
  onDismissNotice,
  onBack,
  onRefresh,
}) {
  const items = Array.isArray(announcements) ? announcements : []
  useAutoDismissMessage(notice, onDismissNotice)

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
          <View style={styles.headerIcon}><Megaphone color="#d7f0c7" size={21} /></View>
          <Text style={styles.eyebrow}>PEOPLE & CULTURE</Text>
          <Text style={styles.title}>Announcements</Text>
          <Text style={styles.headerDescription}>Published updates and news for your team.</Text>
        </View>

        <View style={styles.body}>
          {!!error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Announcements could not be refreshed</Text>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable accessibilityRole="button" onPress={onRefresh} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          )}
          {!!notice && (
            <View accessibilityLiveRegion="polite" style={styles.noticeCard}>
              <View style={styles.noticeIcon}><Bell color={colors.amber} size={17} /></View>
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss new announcement notification"
                onPress={onDismissNotice}
                style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
              >
                <Text style={styles.dismissText}>Dismiss</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>ORGANIZATION UPDATES</Text>
              <Text style={styles.sectionTitle}>Latest announcements</Text>
            </View>
            {!!items.length && <Text style={styles.itemCount}>{items.length}</Text>}
          </View>

          {loading && !items.length && available !== false ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={[styles.emptyText, styles.loadingText]}>Loading announcements…</Text>
            </View>
          ) : error && !items.length ? null : available === false ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Megaphone color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>Announcements unavailable</Text>
              <Text style={styles.emptyText}>An announcement source is not configured for this workspace.</Text>
            </View>
          ) : items.length ? (
            <View style={styles.announcementList}>
              {items.map((item, index) => (
                <View key={`${item.title}-${item.published_at || index}`} style={styles.announcementCard}>
                  <View style={styles.announcementTop}>
                    <View style={styles.announcementIcon}><Megaphone color={colors.blue} size={17} /></View>
                    <View style={styles.announcementHeading}>
                      <Text style={styles.announcementTitle}>{item.title || 'Announcement'}</Text>
                      <Text style={styles.announcementDate}>{dateLabel(item.published_at)}</Text>
                    </View>
                  </View>
                  <Text style={styles.announcementBody}>{item.body || 'No announcement details provided.'}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Bell color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>You’re all caught up</Text>
              <Text style={styles.emptyText}>There are no published announcements for you right now.</Text>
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
  eyebrow: { marginTop: 16, color: '#c9e6a0', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#d4e6d3', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18 },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 16, padding: 11, borderWidth: 1, borderColor: '#f0d9a8', borderRadius: 12, backgroundColor: colors.paleAmber },
  noticeIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#ffefc2' },
  noticeText: { flex: 1, color: colors.amber, fontSize: 11, fontWeight: '700', lineHeight: 16 },
  dismissButton: { paddingVertical: 6, paddingHorizontal: 4 },
  dismissText: { color: colors.amber, fontSize: 10, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: '#203b2c', fontSize: 18, fontWeight: '700' },
  itemCount: { color: colors.muted, fontSize: 10 },
  announcementList: { gap: 10 },
  announcementCard: { padding: 13, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 14, backgroundColor: colors.paper },
  announcementTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  announcementIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  announcementHeading: { flex: 1, paddingTop: 1 },
  announcementTitle: { color: colors.text, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  announcementDate: { marginTop: 4, color: colors.muted, fontSize: 10 },
  announcementBody: { marginTop: 11, color: colors.text, fontSize: 12, lineHeight: 19 },
  emptyCard: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 15, backgroundColor: colors.paleGreen },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  loadingText: { marginTop: 10 },
  errorCard: { marginBottom: 14, padding: 12, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 12, backgroundColor: '#fff2f0' },
  errorTitle: { color: '#9c352d', fontSize: 12, fontWeight: '700' },
  errorText: { marginTop: 4, color: '#9c352d', fontSize: 10, lineHeight: 15 },
  retryButton: { alignSelf: 'flex-start', marginTop: 7, paddingVertical: 5 },
  retryText: { color: colors.blue, fontSize: 10, fontWeight: '700' },
  pressed: { opacity: 0.8 },
})
