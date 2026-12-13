# Pearl Workforce EMS Mobile App: Beginner's Guide

This guide explains how the mobile app is put together and suggests a learning
path for someone who is new to React and React Native. It describes the app as
it exists today: an Expo app with separate employee and Admin/HR experiences,
three employee tabs, and a PHP API backend.

## 1. Start with the app entry point

The mobile app starts in [`index.js`](./index.js). Expo calls
`registerRootComponent(App)`, which tells React Native to render the default
export from [`App.js`](./App.js).

The main jobs of `App.js` are:

- Keep track of sign-in, registration, and logout state.
- Check whether a session already exists when the app opens.
- Show the authentication screens when no user is signed in.
- Choose the employee or Admin/HR workspace using the signed-in user's role.
- Supply shared user, dashboard, loading, and action data to screens.

An easy first exercise is to follow `App` from its `return` statement. It
renders a navigation container, then decides whether to show the authenticated
workspace or authentication flow.

## 2. React concepts used in this project

### Components

A component is a JavaScript function that returns UI. For example,
`EmployeeAccountScreen` in [`EmployeeAccountScreen.js`](./EmployeeAccountScreen.js)
returns the Account screen. Components can be small and reusable, such as
`Info` and `SectionCard`, or larger screens.

### JSX

JSX is the HTML-like syntax inside JavaScript:

```jsx
<Text style={styles.title}>Account</Text>
```

In React Native, elements such as `View`, `Text`, and `Pressable` replace
browser elements such as `div`, `p`, and `button`. `StyleSheet.create` holds
the styles for those native components.

### Props

Props are inputs passed from a parent component to a child. For example,
`App.js` passes `user`, `employee`, and `onOpen` to
`EmployeeAccountScreen`. The account screen can display the employee's name
and call `onOpen('Leave')` when the Leave row is pressed, without knowing how
the parent performs navigation.

### State

State is information that can change while the app runs. `useState` creates
state, and its setter requests a re-render:

```js
const [loading, setLoading] = useState(false)
```

When an asynchronous request starts, a screen may set `loading` to `true`.
When it finishes, the screen updates its data or error and sets `loading` back
to `false`. React renders the UI that matches the latest values.

### Effects and callbacks

- `useEffect` runs work associated with a component lifecycle, such as loading
  the current session when the app starts or loading a screen's data.
- `useCallback` keeps a function reference stable when passing it through
  components or using it as an effect dependency.
- `useRef` stores a value that should persist between renders without itself
  triggering a render. It is used for things such as preventing duplicate QR
  scans.

## 3. Understand navigation next

Navigation is provided by React Navigation. `NavigationContainer` owns the
navigation state. Navigators define the screens and how users move between
them.

### Root navigation and roles

In `App.js`, the root native stack chooses between:

- **Authentication** when there is no signed-in user.
- **Employee Workspace** for employee accounts.
- **Admin Tabs** for Admin/HR accounts.

The role is read from the signed-in user's `role_name`. Employee and Admin/HR
navigation are separate so a role does not receive another role's screens.

### Employee bottom tabs

The employee workspace in `App.js` has three bottom tabs:

1. **Home** renders the existing employee dashboard.
2. **Check In** renders the existing QR attendance screen.
3. **Account** renders `EmployeeAccountScreen` inside a nested native stack.

The nested Account stack opens Leave, Payslips, Documents, Performance, Assets,
Announcements, Holidays, and Settings without creating extra bottom tabs.
`openEmployeeScreen` is a small routing helper used by Home shortcuts: it
sends attendance to the Check In tab and other services into the Account
stack.

### Admin/HR navigation

[`AdminNavigation.js`](./AdminNavigation.js) owns the Admin/HR experience. It
has its own Home, Employees, Attendance, and More tabs. The More tab contains
another stack for tools such as Leave Management, Payroll, Reports,
Announcements, Holidays, Asset Tracking, and Settings.

## 4. Follow a sign-in request

The sign-in form and `handleSubmit` are in `App.js`.

1. The form stores the email and password in React state.
2. `handleSubmit` checks that required fields have been entered.
3. It calls either `login` or `adminLogin` from [`api.js`](./api.js), depending
   on the selected portal.
4. On success, the returned user is saved with `setUser`.
5. That state change makes React render the appropriate authenticated
   workspace.
6. On failure, the caught error message is shown in the sign-in form.

The app also calls `getCurrentSession` when it starts. This allows an existing
server session to restore the signed-in workspace instead of asking the user
to sign in again.

Logout follows the reverse path: the user confirms the action, `logout` calls
the API, and a successful response clears the signed-in user state.

## 5. How the API layer works

[`api.js`](./api.js) is the bridge between screens and the PHP backend. UI
components should call a named function such as `fetchEmployeeDashboard()`
instead of constructing API requests throughout the UI.

The shared `requestApi` helper:

1. Builds a URL from `EXPO_PUBLIC_API_BASE_URL`.
2. Adds the mobile session header and stored session cookie on native devices.
3. Sends the request and parses its JSON response.
4. Converts HTTP errors or `{ success: false }` responses into JavaScript
   errors for the screen to display.

On native devices, the session identifier is stored with Expo SecureStore.
`api.js` handles the mobile-specific request details; the PHP API remains
responsible for authentication and authorization.

The mobile app talks to PHP endpoints. It must not connect directly to MySQL.
For local development, configure the API URL in an ignored local environment
file such as `.env.local`, then restart Expo so the value is included in the
bundle. The correct host depends on whether the app runs on an Android
emulator, iOS simulator, or physical phone. See [`README.md`](./README.md) for
setup guidance. Use HTTPS outside local development.

## 6. Where the employee data comes from

`AuthenticatedView` in `App.js` owns the employee dashboard data. It loads
`employee_dashboard.php` through `fetchEmployeeDashboard` and passes relevant
parts of the result to the employee screens.

For example:

- `dashboard.profile.employee` provides employee details.
- `dashboard.profile.attendance` provides attendance records.
- `dashboard.profile.leave_history` provides leave summaries.
- `dashboard.profile.payroll` provides payslip data.
- `dashboard.announcements` and `dashboard.holidays` provide organization
  updates.
- `dashboard.assets` provides assigned assets.

The screen components receive these values as props. After an operation that
changes server data, the parent can pass a refresh callback so a screen can
reload the dashboard and display updated information.

The dashboard also compares some results between refreshes. If new
announcements, holidays, documents, or performance reviews appear, it can show
an in-app notice. This is refresh-based; the current API does not provide
realtime push updates.

## 7. A closer look at employee screens

### Home

The Home tab is rendered in `App.js`. It includes the personalized greeting,
work schedule, attendance snapshot, leave and pay summaries, announcements,
holidays, performance summaries, and quick actions. Quick actions use
navigation callbacks to open existing screens rather than duplicating their
features.

### Check In

[`EmployeeAttendanceScreen.js`](./EmployeeAttendanceScreen.js) owns the camera
permission and QR scanning interaction. It calls `scanAttendanceQr` from
`api.js`, which posts the scanned token to `attendance_scan.php`.

The server validates the QR and decides whether that scan records check-in or
check-out. The app displays success or error feedback, then asks the parent to
refresh attendance data. The screen also shows today's status, work schedule,
and recent attendance history.

### Account

[`EmployeeAccountScreen.js`](./EmployeeAccountScreen.js) is the service hub.
It shows a basic profile summary and groups the existing screens as Requests,
My Records, and Updates. It also links to profile details, password change,
preferences, and sign-out.

Employee profile editing is not currently offered in this app: the existing
profile API restricts profile changes to Admin/HR. The Account screen therefore
shows employee information without adding an unauthorized edit operation.

### Settings

[`EmployeeSettingsScreen.js`](./EmployeeSettingsScreen.js) contains profile
details, security/password change, notification preferences, appearance,
regional preferences, and activity history. Password changes use the server
API. Display preferences are stored on the current device; they do not enable
email, SMS, or scheduled reminders.

`initialSection` lets the Account screen open Settings directly at the
appropriate section, such as Security for Change password.

### Other employee service screens

These are separate components so each service can have its own UI and state:

| Screen | File | Main purpose |
|---|---|---|
| Leave | [`EmployeeLeaveScreen.js`](./EmployeeLeaveScreen.js) | View leave requests and submit a request |
| Payslips | [`EmployeePayslipsScreen.js`](./EmployeePayslipsScreen.js) | View payroll history and payslip details |
| Documents | [`EmployeeDocumentsScreen.js`](./EmployeeDocumentsScreen.js) | View and open employee documents |
| Performance | [`EmployeePerformanceScreen.js`](./EmployeePerformanceScreen.js) | Review feedback and goals |
| My Assets | [`EmployeeAssetsScreen.js`](./EmployeeAssetsScreen.js) | View assigned company assets |
| Announcements | [`EmployeeAnnouncementsScreen.js`](./EmployeeAnnouncementsScreen.js) | Read organization announcements |
| Public Holidays | [`EmployeeHolidaysScreen.js`](./EmployeeHolidaysScreen.js) | View upcoming holidays |

[`EmployeeProfilePhoto.js`](./EmployeeProfilePhoto.js) is a reusable visual
component for employee photos and initials. It is shared by the dashboard,
Account, and settings views.

## 8. Loading, empty, error, and success states

When making or changing a screen, check all of these conditions:

- **Loading:** show progress while a request or camera operation is in progress.
- **Empty:** explain when there are no records yet; do not make an empty list
  look like a failed request.
- **Error:** display a useful message and, where possible, a retry action.
- **Success:** confirm completed actions such as a QR scan, leave submission,
  or password change.

Most screen actions use `try`/`catch`/`finally`: show an error in `catch`, and
clear busy/loading state in `finally`. Do not hide API errors with a fake
success state.

## 9. Styling and responsive layout

React Native styles are JavaScript objects, not CSS files. Screens commonly
define a `colors` object and a `StyleSheet.create` result in the same file.
Reusable design choices include navy headings, blue actions, white cards,
light backgrounds, borders, rounded corners, and icon components from
`lucide-react-native`.

Layouts use flexible values such as `flex: 1`, `flexWrap`, and `minWidth: 0`
so content can fit different Android screen widths. `SafeAreaView` and
scrollable content help keep controls accessible on devices with system
insets and smaller screens.

## 10. Run and validate the app

From the `mobile` directory:

```sh
npm install
npm run start
```

Useful related commands:

```sh
npm run android
npm run lint
```

Set the API URL before launching and restart Expo after changing environment
configuration. Make sure a physical phone and the development computer can
reach each other over the network.

For a UI change, a useful validation sequence is:

1. Run `npm run lint`.
2. Run the app on the target device or emulator.
3. Test the affected tab and its return/back behavior.
4. Test loading, empty, error, and success states where applicable.
5. Confirm the related API-backed action still works for the correct role.

## 11. Suggested learning path through the source

Read these in order:

1. [`index.js`](./index.js) — how Expo starts the app.
2. [`App.js`](./App.js) — authentication, role selection, dashboard data, and
   employee navigation.
3. [`EmployeeAccountScreen.js`](./EmployeeAccountScreen.js) — a smaller
   screen showing props, reusable components, and navigation callbacks.
4. [`EmployeeAttendanceScreen.js`](./EmployeeAttendanceScreen.js) — screen
   state, camera permissions, async actions, and API error handling.
5. [`api.js`](./api.js) — request handling, sessions, and endpoint functions.
6. A service screen such as [`EmployeeLeaveScreen.js`](./EmployeeLeaveScreen.js)
   or [`EmployeeSettingsScreen.js`](./EmployeeSettingsScreen.js) — forms,
   validation, and local screen state.
7. [`AdminNavigation.js`](./AdminNavigation.js) — the separate Admin/HR
   navigation and management tools.

The React Native documentation is useful for `View`, `Text`, `Pressable`,
`StyleSheet`, and hooks. The project uses Expo SDK 57; use documentation for
the matching SDK version when working with Expo-specific APIs.
