import { useEffect, useState } from 'react'
import { Image, Platform, StyleSheet, Text, View } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { fetchEmployeePhotoFile } from './api'

function imageExtension(contentType) {
  if (contentType.includes('png')) return 'png'
  if (contentType.includes('webp')) return 'webp'
  return 'jpg'
}

export default function EmployeeProfilePhoto({ employee, size = 46 }) {
  const employeeId = employee?.employee_id
  const photoUrl = employee?.photo_url
  const photoKey = employeeId && photoUrl ? `${employeeId}:${photoUrl}` : ''
  const name = [employee?.first_name, employee?.last_name].filter(Boolean).join(' ')
  const [photoResult, setPhotoResult] = useState({ key: '', uri: '' })

  useEffect(() => {
    let active = true
    let localFile
    let objectUrl

    if (!employeeId || !photoUrl) {
      return () => { active = false }
    }

    async function loadPhoto() {
      try {
        const { bytes, contentType } = await fetchEmployeePhotoFile(employeeId)
        if (!active) return

        if (Platform.OS === 'web') {
          objectUrl = URL.createObjectURL(new Blob([bytes], { type: contentType }))
          setPhotoResult({ key: photoKey, uri: objectUrl })
          return
        }

        localFile = new File(Paths.cache, `employee-profile-${employeeId}-${Date.now()}.${imageExtension(contentType)}`)
        localFile.write(bytes)
        if (active) setPhotoResult({ key: photoKey, uri: localFile.uri })
      } catch {
        if (active) setPhotoResult({ key: photoKey, uri: '' })
      }
    }

    loadPhoto()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
      if (localFile?.exists) localFile.delete()
    }
  }, [employeeId, photoKey, photoUrl])

  const avatarSize = { width: size, height: size, borderRadius: size / 2 }
  const initial = name.trim().charAt(0).toUpperCase() || 'E'
  const photoUri = photoResult.key === photoKey ? photoResult.uri : ''

  return (
    <View style={[styles.avatar, avatarSize]}>
      {photoUri ? (
        <Image accessibilityLabel={`${name || 'Employee'} profile photo`} resizeMode="cover" source={{ uri: photoUri }} style={[styles.photo, avatarSize]} />
      ) : (
        <Text style={[styles.initial, { fontSize: Math.round(size * 0.4) }]}>{initial}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#e0f2fe' },
  photo: { position: 'absolute', top: 0, left: 0 },
  initial: { color: '#0369a1', fontWeight: '700' },
})
