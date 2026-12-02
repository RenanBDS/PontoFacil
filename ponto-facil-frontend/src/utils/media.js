const UPLOADS_URL = import.meta.env.VITE_UPLOADS_URL || `${window.location.protocol}//${window.location.hostname}:3000`

export function getProfilePictureUrl(filename) {
  return `${UPLOADS_URL}/uploads/profiles/${filename}`
}


export function getEmployeePictureUrl(filename) {
  if (!filename) return ''
  return `${UPLOADS_URL}/uploads/employees/${filename}`
}

export function getTimeRecordPictureUrl(filename) {
  if (!filename) return ''
  return `${UPLOADS_URL}/uploads/time-records/${filename}`
}
