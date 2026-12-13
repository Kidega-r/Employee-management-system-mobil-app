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
import { ArrowLeft, Award, Bell, MessageSquareText, TrendingUp } from 'lucide-react-native'
import useAutoDismissMessage from './useAutoDismissMessage'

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
  paleAmber: '#fff7e6',
  amber: '#8a5a12',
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

export default function EmployeePerformanceScreen({
  records,
  loading,
  error,
  notice,
  onDismissNotice,
  onBack,
  onRefresh,
}) {
  const reviews = Array.isArray(records) ? records : []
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
          <View style={styles.headerIcon}><Award color="#d7f0c7" size={21} /></View>
          <Text style={styles.eyebrow}>GROWTH & FEEDBACK</Text>
          <Text style={styles.title}>Performance reviews</Text>
          <Text style={styles.headerDescription}>Review your feedback, strengths, and goals.</Text>
        </View>

        <View style={styles.body}>
          {!!error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Reviews could not be refreshed</Text>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable accessibilityRole="button" onPress={onRefresh} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          )}
          {!!notice && (
            <View accessibilityLiveRegion="polite" style={styles.noticeCard}>
              <Bell color={colors.amber} size={17} />
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss new performance review notification"
                onPress={onDismissNotice}
                style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
              >
                <Text style={styles.dismissText}>Dismiss</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR FEEDBACK</Text>
              <Text style={styles.sectionTitle}>Shared with you</Text>
            </View>
            {!!reviews.length && <Text style={styles.itemCount}>{reviews.length} reviews</Text>}
          </View>

          {loading && !reviews.length ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={colors.blue} />
              <Text style={[styles.emptyText, styles.loadingText]}>Loading performance reviews…</Text>
            </View>
          ) : error && !reviews.length ? null : reviews.length ? (
            <View style={styles.reviewList}>
              {reviews.map((review) => (
                <View key={review.review_id} style={styles.reviewCard}>
                  <View style={styles.reviewTop}>
                    <View style={styles.reviewIcon}><MessageSquareText color={colors.blue} size={17} /></View>
                    <View style={styles.reviewHeading}>
                      <Text style={styles.reviewEyebrow}>REVIEW PERIOD</Text>
                      <Text style={styles.reviewPeriod}>
                        {dateLabel(review.review_period_start)} – {dateLabel(review.review_period_end)}
                      </Text>
                    </View>
                    <View style={styles.ratingPill}>
                      <Text style={styles.ratingText}>{review.rating ?? 'Reviewed'}</Text>
                    </View>
                  </View>

                  {!!review.comments && <Text style={styles.comments}>{review.comments}</Text>}

                  {!!review.strengths && (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailLabel}>Strengths</Text>
                      <Text style={styles.detailText}>{review.strengths}</Text>
                    </View>
                  )}
                  {!!review.areas_for_improvement && (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailLabel}>Growth opportunities</Text>
                      <Text style={styles.detailText}>{review.areas_for_improvement}</Text>
                    </View>
                  )}
                  {!!review.goals && (
                    <View style={styles.goalsBlock}>
                      <TrendingUp color={colors.green} size={16} />
                      <View style={styles.goalsCopy}>
                        <Text style={styles.detailLabel}>Goals</Text>
                        <Text style={styles.detailText}>{review.goals}</Text>
                      </View>
                    </View>
                  )}

                  <Text style={styles.reviewedDate}>Reviewed {dateLabel(review.reviewed_at)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Award color={colors.green} size={22} /></View>
              <Text style={styles.emptyTitle}>Your reviews will appear here</Text>
              <Text style={styles.emptyText}>No performance reviews have been shared with you yet.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 25, backgroundColor: colors.ink, borderBottomRightRadius: 22 },
  backButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginBottom: 20 },
  backText: { color: colors.paper, fontSize: 12, fontWeight: '700' },
  pressed: { transform: [{ scale: 0.98 }] },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#ffffff20' },
  eyebrow: { marginTop: 16, color: '#c9e6a0', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 26, fontWeight: '700' },
  headerDescription: { marginTop: 7, color: '#d4e6d3', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18 },
  errorCard: { marginBottom: 14, padding: 13, borderWidth: 1, borderColor: '#f3d5d0', borderRadius: 12, backgroundColor: colors.paleError },
  errorTitle: { color: colors.error, fontSize: 12, fontWeight: '700' },
  errorText: { marginTop: 5, color: colors.error, fontSize: 11, lineHeight: 16 },
  retryButton: { alignSelf: 'flex-start', marginTop: 9, paddingVertical: 5 },
  retryText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15, padding: 11, borderWidth: 1, borderColor: '#f0d9a8', borderRadius: 12, backgroundColor: colors.paleAmber },
  noticeText: { flex: 1, color: colors.amber, fontSize: 11, fontWeight: '700', lineHeight: 16 },
  dismissButton: { paddingVertical: 6, paddingHorizontal: 4 },
  dismissText: { color: colors.amber, fontSize: 10, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  sectionEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { marginTop: 4, color: colors.ink, fontSize: 18, fontWeight: '700' },
  itemCount: { color: colors.muted, fontSize: 10 },
  reviewList: { gap: 10 },
  reviewCard: { padding: 14, borderWidth: 1, borderColor: '#e2eae1', borderRadius: 14, backgroundColor: colors.paper },
  reviewTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.paleBlue },
  reviewHeading: { flex: 1 },
  reviewEyebrow: { color: colors.blue, fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },
  reviewPeriod: { marginTop: 4, color: colors.text, fontSize: 12, fontWeight: '700' },
  ratingPill: { maxWidth: 100, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.paleGreen },
  ratingText: { color: colors.green, fontSize: 10, fontWeight: '700' },
  comments: { marginTop: 13, color: colors.text, fontSize: 12, lineHeight: 18 },
  detailBlock: { marginTop: 12 },
  detailLabel: { color: colors.text, fontSize: 11, fontWeight: '700' },
  detailText: { marginTop: 4, color: colors.muted, fontSize: 11, lineHeight: 17 },
  goalsBlock: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 13, padding: 10, borderRadius: 10, backgroundColor: colors.paleGreen },
  goalsCopy: { flex: 1 },
  reviewedDate: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, color: colors.muted, fontSize: 10 },
  emptyCard: { minHeight: 130, alignItems: 'center', justifyContent: 'center', padding: 18, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper },
  emptyIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 9, borderRadius: 12, backgroundColor: colors.paleGreen },
  emptyTitle: { color: colors.text, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  emptyText: { marginTop: 6, color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  loadingText: { marginTop: 10 },
})
