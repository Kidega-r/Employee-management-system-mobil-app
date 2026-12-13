import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import {
  ArrowRight,
  Award,
  Bell,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  FileText,
  LockKeyhole,
  LogOut,
  UserRound,
  Wallet,
} from 'lucide-react-native'
import EmployeeProfilePhoto from './EmployeeProfilePhoto'

const colors = {
  ink: '#1e293b',
  blue: '#0369a1',
  paleBlue: '#e0f2fe',
  canvas: '#f4f7f8',
  paper: '#ffffff',
  text: '#263746',
  muted: '#71808d',
  border: '#dce5e9',
  logoutRed: '#b42318',
}

const sections = [
  {
    title: 'Requests',
    items: [
      { title: 'Leave', description: 'Request time off and track approvals', route: 'Leave', icon: CalendarDays },
      { title: 'Payslips', description: 'View your salary history', route: 'Payslips', icon: Wallet },
    ],
  },
  {
    title: 'My Records',
    items: [
      { title: 'Documents', description: 'Access your employee files', route: 'Documents', icon: FileText },
      { title: 'Performance', description: 'Review feedback and goals', route: 'Performance', icon: Award },
      { title: 'My Assets', description: 'View assigned company assets', route: 'Assets', icon: BriefcaseBusiness },
    ],
  },
  {
    title: 'Updates',
    items: [
      { title: 'Announcements', description: 'News from your organization', route: 'Announcements', icon: Bell },
      { title: 'Public Holidays', description: 'See upcoming holidays', route: 'Holidays', icon: CalendarCheck },
    ],
  },
]

function Info({ label, value }) {
  return (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.infoValue}>{value || 'Not available'}</Text>
    </View>
  )
}

function SectionCard({ title, items, onOpen }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.itemList}>
        {items.map(({ title: itemTitle, description, route, icon: Icon }) => (
          <Pressable
            key={route}
            accessibilityRole="button"
            accessibilityLabel={`Open ${itemTitle}`}
            onPress={() => onOpen(route)}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
          >
            <View style={styles.itemIcon}>
              <Icon color={colors.blue} size={19} strokeWidth={1.9} />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemTitle}>{itemTitle}</Text>
              <Text numberOfLines={2} style={styles.itemDescription}>{description}</Text>
            </View>
            <ArrowRight color={colors.muted} size={17} />
          </Pressable>
        ))}
      </View>
    </View>
  )
}

export default function EmployeeAccountScreen({
  user,
  employee = {},
  onOpen,
  onSignOut,
  signingOut,
}) {
  const displayName = [employee.first_name, employee.last_name].filter(Boolean).join(' ')
    || user?.email
    || 'Employee'

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PEARL WORKFORCE</Text>
          <Text style={styles.title}>Account</Text>
          <Text style={styles.subtitle}>Your profile, records, and employee services.</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.profileCard}>
            <View style={styles.identity}>
              <EmployeeProfilePhoto employee={employee} size={54} />
              <View style={styles.identityCopy}>
                <Text numberOfLines={1} style={styles.name}>{displayName}</Text>
                <Text numberOfLines={1} style={styles.role}>
                  {employee.job_title || employee.position_title || 'Employee'}
                </Text>
                <Text numberOfLines={1} style={styles.email}>{user?.email || employee.email || 'Email unavailable'}</Text>
              </View>
            </View>
            <View style={styles.infoGrid}>
              <Info label="Employee number" value={employee.employee_number} />
              <Info label="Department" value={employee.department_name} />
            </View>
            <View style={styles.profileActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpen('Settings', { initialSection: 'profile' })}
                style={({ pressed }) => [styles.profileAction, pressed && styles.itemPressed]}
              >
                <UserRound color={colors.blue} size={16} />
                <Text style={styles.profileActionText}>Profile details</Text>
                <ArrowRight color={colors.muted} size={15} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpen('Settings', { initialSection: 'security' })}
                style={({ pressed }) => [styles.profileAction, pressed && styles.itemPressed]}
              >
                <LockKeyhole color={colors.blue} size={16} />
                <Text style={styles.profileActionText}>Change password</Text>
                <ArrowRight color={colors.muted} size={15} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpen('Settings', { initialSection: 'notifications' })}
                style={({ pressed }) => [styles.profileAction, pressed && styles.itemPressed]}
              >
                <Bell color={colors.blue} size={16} />
                <Text style={styles.profileActionText}>Settings & preferences</Text>
                <ArrowRight color={colors.muted} size={15} />
              </Pressable>
            </View>
          </View>

          {sections.map((section) => (
            <SectionCard
              key={section.title}
              {...section}
              onOpen={(route) => onOpen(route)}
            />
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out of Pearl Workforce"
            disabled={signingOut}
            onPress={onSignOut}
            style={({ pressed }) => [
              styles.signOut,
              pressed && !signingOut && styles.signOutPressed,
              signingOut && styles.disabled,
            ]}
          >
            <LogOut color={colors.logoutRed} size={18} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { flexGrow: 1, paddingBottom: 24 },
  header: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 22, backgroundColor: colors.ink, borderBottomRightRadius: 24 },
  eyebrow: { color: '#bae6fd', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { marginTop: 5, color: colors.paper, fontSize: 27, fontWeight: '700' },
  subtitle: { marginTop: 6, color: '#dbeafe', fontSize: 12, lineHeight: 18 },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 16 },
  profileCard: { marginBottom: 18, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.paper },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  identityCopy: { flex: 1, minWidth: 0 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  role: { marginTop: 3, color: colors.blue, fontSize: 11, fontWeight: '600' },
  email: { marginTop: 3, color: colors.muted, fontSize: 10 },
  infoGrid: { flexDirection: 'row', gap: 10, marginTop: 15 },
  infoItem: { flex: 1, minWidth: 0, padding: 10, borderRadius: 10, backgroundColor: colors.canvas },
  infoLabel: { color: colors.muted, fontSize: 9, fontWeight: '600' },
  infoValue: { marginTop: 4, color: colors.text, fontSize: 11, fontWeight: '700' },
  profileActions: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  profileAction: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
  profileActionText: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '600' },
  section: { marginBottom: 17 },
  sectionTitle: { marginBottom: 9, color: colors.ink, fontSize: 14, fontWeight: '700' },
  itemList: { overflow: 'hidden', borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.paper },
  item: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemPressed: { backgroundColor: colors.canvas },
  itemIcon: { width: 37, height: 37, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.paleBlue },
  itemCopy: { flex: 1, minWidth: 0 },
  itemTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  itemDescription: { marginTop: 3, color: colors.muted, fontSize: 10, lineHeight: 14 },
  signOut: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 2, borderWidth: 1, borderColor: '#fecaca', borderRadius: 12, backgroundColor: '#fff' },
  signOutPressed: { backgroundColor: '#fef2f2' },
  signOutText: { color: colors.logoutRed, fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
})
