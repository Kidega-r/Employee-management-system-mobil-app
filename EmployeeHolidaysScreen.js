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
import { ArrowLeft, Bell, CalendarDays } from 'lucide-react-native'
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

function parseDate(value) {
  if (!value) return null
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function dateLabel(value) {
  const date = parseDate(value)
  return date
    ? date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : value ? String(value) : 'Date unavailable'
}

export default function EmployeeHolidaysScreen({
  holidays,
  available,
  loading,
  error,
  notice,
  onDismissNotice,
  onBack,
  onRefresh,
}) {
  const items = Array.isArray(holidays) ? holidays : []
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
          <View style={styles.headerIcon}><CalendarDays color="#d7f0c7" size={21} /></View>
          <Text style={styles.eyebrow}>MARK YOUR CALENDAR</Text>
          <Text style={styles.title}>Upcoming holidays</Text>
          <Text style={styles.headerDescription}>Public holidays on your organization calendar.</Text>
        </View>

        <View style={styles.body}>
          {!!error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Holidays could not be refreshed</Text>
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
                accessibilityLabel="Dismiss new holiday notification"
                onPress={onDismissNotice}
                style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
              >
                <Text style={styles.dismissText}>Dismiss</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>PLAN AHEAD</Text>
              <Text style={styles.sectionTitle}>Holiday calendar</Text>
            </View>
            {!!items.length && <Text style={styles.itemCount}>{items.length}</Text>}
          </View>

          {loading && !items.length && available !== false ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={[styles.emptyText, styles.loadingText]}>Loading holidays…</Text>
            </View>
          ) : error && !items.length ? null : available === false ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><CalendarDays color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>Holiday calendar unavailable</Text>
              <Text style={styles.emptyText}>A public holiday calendar is not configured for this workspace.</Text>
            </View>
          ) : items.length ? (
            <View style={styles.holidayList}>
              {items.map((holiday, index) => {
                const date = parseDate(holiday.holiday_date)
                return (
                  <View key={`${holiday.name}-${holiday.holiday_date || index}`} style={styles.holidayCard}>
                    <View style={styles.dateBadge}>
                      <Text style={styles.dateMonth}>
                        {date ? date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : '—'}
                      </Text>
                      <Text style={styles.dateDay}>{date ? date.getDate() : '—'}</Text>
                    </View>
                    <View style={styles.holidayCopy}>
                      <Text style={styles.holidayName}>{holiday.name || 'Public holiday'}</Text>
                      <Text style={styles.holidayDate}>{dateLabel(holiday.holiday_date)}</Text>
                      {!!holiday.description && (
                        <Text style={styles.holidayDescription}>{holiday.description}</Text>
                      )}
                    </View>
                    <CalendarDays color={colors.green} size={17} />
                  </View>
                )
              })}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><CalendarDays color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>No holidays coming up</Text>
              <Text style={styles.emptyText}>Upcoming public holidays will appear here when available.</Text>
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
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: '#203b2c', fontSize: 18, fontWeight: '700' },
  itemCount: { color: colors.muted, fontSize: 10 },
  holidayList: { gap: 10 },
  holidayCard: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 14, backgroundColor: colors.paper },
  dateBadge: { width: 48, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.paleGreen },
  dateMonth: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  dateDay: { marginTop: 2, color: colors.green, fontSize: 20, fontWeight: '800' },
  holidayCopy: { flex: 1, minWidth: 0 },
  holidayName: { color: colors.text, fontSize: 13, fontWeight: '700' },
  holidayDate: { marginTop: 4, color: colors.muted, fontSize: 10 },
  holidayDescription: { marginTop: 6, color: colors.muted, fontSize: 10, lineHeight: 15 },
  emptyCard: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  emptyIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderRadius: 15, backgroundColor: colors.paleGreen },
  emptyTitle: { marginBottom: 5, color: colors.ink, fontSize: 14, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  loadingText: { marginTop: 10 },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 16, padding: 11, borderWidth: 1, borderColor: '#f0d9a8', borderRadius: 12, backgroundColor: colors.paleAmber },
  noticeIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#ffefc2' },
  noticeText: { flex: 1, color: colors.amber, fontSize: 11, fontWeight: '700', lineHeight: 16 },
  dismissButton: { paddingVertical: 6, paddingHorizontal: 4 },
  dismissText: { color: colors.amber, fontSize: 10, fontWeight: '700' },
  errorCard: { marginBottom: 14, padding: 12, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 12, backgroundColor: '#fff2f0' },
  errorTitle: { color: '#9c352d', fontSize: 12, fontWeight: '700' },
  errorText: { marginTop: 4, color: '#9c352d', fontSize: 10, lineHeight: 15 },
  retryButton: { alignSelf: 'flex-start', marginTop: 7, paddingVertical: 5 },
  retryText: { color: colors.blue, fontSize: 10, fontWeight: '700' },
  pressed: { opacity: 0.8 },
})
