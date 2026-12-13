
import { Platform } from 'react-native'
import { fetch as expoFetch } from 'expo/fetch'
import { File, UploadType } from 'expo-file-system'
import * as SecureStore from 'expo-secure-store'

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '')
const SESSION_COOKIE_NAME = 'EMSSESSID'
const SESSION_COOKIE_STORAGE_KEY = 'employee-management-session-cookie'

async function storeSessionCookie(response) {
  if (Platform.OS === 'web') return

  const sessionId = response.headers.get('x-ems-session')
  if (sessionId) {
    await SecureStore.setItemAsync(SESSION_COOKIE_STORAGE_KEY, sessionId)
  }
}

async function getSessionCookie() {
  if (Platform.OS === 'web') return null
  return SecureStore.getItemAsync(SESSION_COOKIE_STORAGE_KEY)
}

function buildApiUrl(path) {
  if (!API_BASE_URL) {
    throw new Error('Set EXPO_PUBLIC_API_BASE_URL to the Employee_Management_api URL before making API requests.')
  }

  if (!path) {
    return API_BASE_URL
  }

  const normalizedPath = String(path).replace(/^\/+/, '')
  return `${API_BASE_URL}/${normalizedPath}`
}

async function requestApi(path, options = {}, fetchImpl = fetch) {
  const sessionCookie = await getSessionCookie()
  const response = await fetchImpl(buildApiUrl(path), {
    credentials: 'include',
    ...options,
    headers: {
      ...options.headers,
      ...(Platform.OS === 'web' ? {} : {
        'X-EMS-Mobile': '1',
        ...(sessionCookie ? { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` } : {}),
      }),
    },
  })
  await storeSessionCookie(response)

  let payload
  const hasJsonBody = response.headers.get('content-type')?.includes('application/json') ?? false

  if (response.status === 204) {
    payload = {}
  } else if (hasJsonBody) {
    try {
      payload = await response.json()
    } catch {
      throw new Error(`The API returned an invalid JSON response (HTTP ${response.status}).`)
    }
  } else {
    try {
      const text = await response.text()
      payload = text ? JSON.parse(text) : {}
    } catch {
      throw new Error(`The API returned an invalid response (HTTP ${response.status}).`)
    }
  }

  if (!response.ok) {
    throw new Error(payload?.message || `The request failed (HTTP ${response.status}).`)
  }

  if (payload && Object.prototype.hasOwnProperty.call(payload, 'success') && payload.success !== true) {
    throw new Error(payload.message || `The request failed (HTTP ${response.status}).`)
  }

  return payload
}

export async function getCurrentSession() {
  const payload = await requestApi('session.php')
  return payload.user
}

export async function login(email, password) {
  const payload = await requestApi('login.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return payload.user
}

export async function adminLogin(email, password) {
  const payload = await requestApi('admin_login.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return payload.user
}

export function registerEmployee(registration) {
  return requestApi('register.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      first_name: registration.firstName,
      last_name: registration.lastName,
      email: registration.email,
      password: registration.password,
      password_confirmation: registration.passwordConfirmation,
      phone: registration.phone,
      gender: registration.gender,
      date_of_birth: registration.dateOfBirth,
      address: registration.address,
    }),
  })
}

export async function logout() {
  const result = await requestApi('session.php', { method: 'DELETE' })
  if (Platform.OS !== 'web') {
    await SecureStore.deleteItemAsync(SESSION_COOKIE_STORAGE_KEY)
  }
  return result
}

export async function fetchEmployeeDashboard() {
  const payload = await requestApi('employee_dashboard.php')
  if (!Array.isArray(payload.data?.assets)) {
    throw new Error('The employee dashboard API returned invalid asset data.')
  }
  return payload.data
}

export function acknowledgeEmployeeAsset(assignmentId) {
  return requestApi('asset_acknowledgement.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assignment_id: assignmentId }),
  })
}

export function scanAttendanceQr(token) {
  return requestApi('attendance_scan.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
}

export async function fetchEmployeeLeaveRequests() {
  const payload = await requestApi('leave_requests.php')
  if (!Array.isArray(payload.data)) {
    throw new Error('The leave requests API returned invalid record data.')
  }
  return payload.data
}

export function submitEmployeeLeaveRequest(request) {
  return requestApi('leave_requests.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
}

async function fetchAdminRecords(endpoint) {
  const pageSize = 100
  const records = []
  let total = 0

  do {
    const payload = await requestApi(`${endpoint}.php?limit=${pageSize}&offset=${records.length}`)
    if (!Array.isArray(payload.data)) {
      throw new Error(`The ${endpoint} API returned invalid record data.`)
    }

    records.push(...payload.data)
    total = Number.isSafeInteger(Number(payload.total)) ? Number(payload.total) : records.length
    if (payload.data.length === 0) break
  } while (records.length < total)

  return records
}

export async function fetchAdminDashboard() {
  const [employees, departments, attendance] = await Promise.all([
    fetchAdminRecords('employees'),
    fetchAdminRecords('departments'),
    fetchAdminRecords('attendance'),
  ])
  return {
    employees: employees.filter(
      (employee) => String(employee.registration_status || '').toLowerCase() === 'approved',
    ),
    departments,
    attendance,
  }
}

export async function fetchAdminEmployeeProfile(employeeId) {
  const [employeePayload, profilePayload] = await Promise.all([
    requestApi(`employees.php?id=${encodeURIComponent(employeeId)}`),
    requestApi(`employee_profile.php?id=${encodeURIComponent(employeeId)}`),
  ])
  if (!employeePayload.data || !profilePayload.data
    || !Array.isArray(profilePayload.data.departments)
    || !Array.isArray(profilePayload.data.positions)) {
    throw new Error('The employee profile API returned incomplete profile data.')
  }

  return {
    ...profilePayload.data,
    employee: employeePayload.data,
  }
}

export async function fetchAccountSettings() {
  const payload = await requestApi('account_settings.php')
  if (!payload.data?.profile || !Array.isArray(payload.data.activity)) {
    throw new Error('The account settings API returned incomplete account data.')
  }
  return payload.data
}

export function changeAccountPassword(currentPassword, newPassword, confirmNewPassword) {
  return requestApi('change_password.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
      confirm_new_password: confirmNewPassword,
    }),
  })
}

function appendUploadFile(formData, fieldName, file) {
  if (!file?.uri || !file.name) {
    throw new Error('The selected file is not available for upload.')
  }

  const uploadFile = new File(file.uri)
  formData.append(fieldName, uploadFile, file.name)
}

export function uploadAdminEmployeePhoto(employeeId, file) {
  const formData = new FormData()
  formData.append('employee_id', String(employeeId))
  appendUploadFile(formData, 'photo', file)
  return requestApi('employee_photo.php', { method: 'POST', body: formData }, expoFetch)
}

export function uploadAdminProfilePhoto(file) {
  const formData = new FormData()
  appendUploadFile(formData, 'photo', file)
  return requestApi('admin_profile_photo.php', { method: 'POST', body: formData }, expoFetch)
}

export function deleteAdminProfilePhoto() {
  return requestApi('admin_profile_photo.php', { method: 'DELETE' })
}

export async function fetchAdminProfilePhoto(photoUrl) {
  const headers = {}
  const sessionCookie = await getSessionCookie()
  if (Platform.OS !== 'web') {
    if (!sessionCookie) {
      throw new Error('Please sign out and sign in again to view your profile photo.')
    }
    headers.Cookie = `${SESSION_COOKIE_NAME}=${sessionCookie}`
    headers['X-EMS-Mobile'] = '1'
  }

  const response = await fetch(buildApiUrl(photoUrl), {
    credentials: 'include',
    headers,
  })
  await storeSessionCookie(response)
  if (!response.ok) {
    let message = `Unable to load your profile photo (HTTP ${response.status}).`
    try {
      const payload = await response.json()
      if (typeof payload.message === 'string') message = payload.message
    } catch {
      // Keep the HTTP error when the server does not return a JSON error payload.
    }
    throw new Error(message)
  }

  return {
    bytes: new Uint8Array(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || 'application/octet-stream',
  }
}

export async function uploadAdminEmployeeDocument(employeeId, documentType, file) {
  if (!file?.uri || !file.name) {
    throw new Error('The selected file is not available for upload.')
  }

  const sessionCookie = Platform.OS === 'web'
    ? null
    : await SecureStore.getItemAsync(SESSION_COOKIE_STORAGE_KEY)
  if (!sessionCookie) {
    throw new Error('Please sign out and sign in again before uploading documents.')
  }

  const uploadFile = new File(file.uri)
  const result = await uploadFile.upload(buildApiUrl('employee_documents.php'), {
    httpMethod: 'POST',
    uploadType: UploadType.MULTIPART,
    fieldName: 'file',
    mimeType: file.mimeType || 'application/octet-stream',
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    parameters: {
      employee_id: String(employeeId),
      document_type: documentType,
    },
  })

  let payload
  try {
    payload = JSON.parse(result.body)
  } catch {
    throw new Error(`The document upload returned an invalid response (HTTP ${result.status}).`)
  }

  if (result.status < 200 || result.status >= 300 || payload.success !== true) {
    throw new Error(payload.message || `The document upload failed (HTTP ${result.status}).`)
  }

  return payload
}

export function deleteAdminEmployeeDocument(documentId) {
  return requestApi(`employee_documents.php?id=${encodeURIComponent(documentId)}`, { method: 'DELETE' })
}

async function fetchEmployeeFile(path) {
  const sessionCookie = await getSessionCookie()
  const response = await fetch(buildApiUrl(path), {
    credentials: 'include',
    headers: Platform.OS === 'web' ? {} : {
      'X-EMS-Mobile': '1',
      ...(sessionCookie ? { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` } : {}),
    },
  })
  await storeSessionCookie(response)
  if (!response.ok) {
    let message = `Unable to download the employee file (HTTP ${response.status}).`
    try {
      const payload = await response.json()
      if (typeof payload.message === 'string') message = payload.message
    } catch {
      // Keep the HTTP error when the server does not return a JSON error payload.
    }
    throw new Error(message)
  }
  const contentType = response.headers.get('content-type') || 'application/octet-stream'
  if (contentType.includes('application/json')) {
    let message = 'The employee file endpoint returned an unexpected response.'
    try {
      const payload = await response.json()
      if (typeof payload.message === 'string') message = payload.message
    } catch {
      throw new Error(message)
    }
    throw new Error(message)
  }
  return {
    bytes: new Uint8Array(await response.arrayBuffer()),
    contentType,
  }
}

export function getEmployeeDocumentFileUrl(documentId) {
  return buildApiUrl(`employee_file.php?kind=document&document_id=${encodeURIComponent(documentId)}`)
}

export function fetchEmployeeDocumentFile(documentId) {
  return fetchEmployeeFile(`employee_file.php?kind=document&document_id=${encodeURIComponent(documentId)}`)
}

export function fetchEmployeePhotoFile(employeeId) {
  return fetchEmployeeFile(`employee_file.php?kind=photo&employee_id=${encodeURIComponent(employeeId)}`)
}

export function fetchAdminEmployeeFile(kind, identifier) {
  const query = kind === 'photo'
    ? `kind=photo&employee_id=${encodeURIComponent(identifier)}`
    : `kind=document&document_id=${encodeURIComponent(identifier)}`
  return fetchEmployeeFile(`employee_file.php?${query}`)
}

export function saveAdminEmployeeProfile(employeeId, profile) {
  return requestApi(`employee_profile.php?id=${encodeURIComponent(employeeId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })
}

export function changeAdminEmployeeStatus(employeeId, employmentStatus) {
  return requestApi('employee_status.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employee_id: employeeId, employment_status: employmentStatus }),
  })
}

const adminSections = {
  'Leave Management': 'leave_requests',
  Payroll: 'payroll',
  Announcements: 'announcements',
  Holidays: 'public_holidays',
  'Asset Tracking': 'assets',
}

export async function fetchAdminSection(section) {
  if (section === 'Reports') {
    const payload = await requestApi('reports.php')
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      throw new Error('The reports API returned invalid summary data.')
    }
    return payload.data
  }

  if (section === 'Payroll') {
    const [payroll, salaryHistory, employees] = await Promise.all([
      fetchAdminRecords('payroll'),
      fetchAdminRecords('employee_salary_history'),
      fetchAdminRecords('employees'),
    ])
    return {
      payroll,
      salaryHistory,
      employees: employees.filter(
        (employee) => String(employee.registration_status || '').toLowerCase() === 'approved',
      ),
    }
  }

  if (section === 'Leave Management') {
    const [leaveRequests, leaveTypes, employees] = await Promise.all([
      fetchAdminRecords('leave_requests'),
      fetchAdminRecords('leave_types'),
      fetchAdminRecords('employees'),
    ])
    return {
      leaveRequests,
      leaveTypes,
      employees: employees.filter(
        (employee) => String(employee.registration_status || '').toLowerCase() === 'approved',
      ),
    }
  }

  if (section === 'Asset Tracking') {
    const [assets, assignments, employees] = await Promise.all([
      fetchAdminRecords('assets'),
      fetchAdminRecords('asset_assignments'),
      fetchAdminRecords('employees'),
    ])
    return {
      assets,
      assignments,
      employees: employees.filter(
        (employee) => String(employee.registration_status || '').toLowerCase() === 'approved',
      ),
    }
  }

  const endpoint = adminSections[section]
  if (!endpoint) throw new Error(`Unknown admin section: ${section}`)
  return fetchAdminRecords(endpoint)
}

export function createAdminEmployeeSalaryHistory(record) {
  return requestApi('employee_salary_history.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  })
}

export function requestAdminPayrollOperation(operation, values) {
  return requestApi('payroll.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation, ...values }),
  })
}

export function createAdminRecord(endpoint, record) {
  return requestApi(`${endpoint}.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  })
}

export function assignAdminAsset(assignment) {
  return requestApi('asset_assignments.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assignment),
  })
}

export function createAdminAsset(asset) {
  return requestApi('assets.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(asset),
  })
}

export function returnAdminAsset(assignmentId, returnDetails) {
  return requestApi(`asset_assignments.php?id=${encodeURIComponent(assignmentId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(returnDetails),
  })
}

export function updateAdminRecord(endpoint, id, record) {
  return requestApi(`${endpoint}.php?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  })
}

export function deleteAdminRecord(endpoint, id) {
  return requestApi(`${endpoint}.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}