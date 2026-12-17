const DEVICE_ID_KEY = 'pomodoro-device-id'

function getDeviceId() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY)
  if (!deviceId) {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    deviceId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(DEVICE_ID_KEY, deviceId)
  }
  return deviceId
}

export function projectFetch(url, options = {}) {
  const headers = new Headers(options.headers)
  headers.set('X-Device-Id', getDeviceId())
  return fetch(url, { ...options, headers })
}