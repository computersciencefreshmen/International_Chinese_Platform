const classroomClosers = new WeakMap()

export function registerClassroomCloser(db, closer) {
  if (!db || typeof closer !== 'function') return
  let closers = classroomClosers.get(db)
  if (!closers) {
    closers = new Set()
    classroomClosers.set(db, closers)
  }
  closers.add(closer)
}

export function unregisterClassroomCloser(db, closer) {
  const closers = classroomClosers.get(db)
  if (!closers) return
  closers.delete(closer)
  if (closers.size === 0) {
    classroomClosers.delete(db)
  }
}

export function notifyClassroomClosed(db, classroomId, details = {}) {
  const closers = classroomClosers.get(db)
  if (!closers || !classroomId) return
  for (const closer of closers) {
    closer(classroomId, details)
  }
}
