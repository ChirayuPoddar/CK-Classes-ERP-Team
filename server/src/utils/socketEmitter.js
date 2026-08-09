let ioInstance = null

const setIo = (io) => {
  ioInstance = io
}

const emitEvent = (event, data) => {
  try {
    if (ioInstance) {
      ioInstance.emit(event, data)
    }
  } catch (err) {
    console.error(`[SocketEmitter] Error emitting ${event}:`, err)
  }
}

module.exports = {
  setIo,
  emitEvent,
  notifySessionCreated: (data) => {
    emitEvent('session-created', data)
    emitEvent('sessions:updated', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifySessionEnded: (data) => {
    emitEvent('session-ended', data)
    emitEvent('sessions:updated', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifySessionReplaced: (data) => {
    emitEvent('session-replaced', data)
    emitEvent('sessions:updated', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  
  // Subject Events
  notifySubjectCreated: (data) => {
    emitEvent('subject:created', data)
    emitEvent('subjects:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifySubjectUpdated: (data) => {
    emitEvent('subject:updated', data)
    emitEvent('subjects:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifySubjectDeleted: (data) => {
    emitEvent('subject:deleted', data)
    emitEvent('subjects:updated', data)
    emitEvent('dashboard:updated', data)
  },

  // Student Events
  notifyStudentCreated: (data) => {
    emitEvent('student:created', data)
    emitEvent('students:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyStudentUpdated: (data) => {
    emitEvent('student:updated', data)
    emitEvent('students:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyStudentDeleted: (data) => {
    emitEvent('student:deleted', data)
    emitEvent('students:updated', data)
    emitEvent('dashboard:updated', data)
  },

  // Teacher Events
  notifyTeacherCreated: (data) => {
    emitEvent('teacher:created', data)
    emitEvent('teachers:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyTeacherUpdated: (data) => {
    emitEvent('teacher:updated', data)
    emitEvent('teachers:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyTeacherDeleted: (data) => {
    emitEvent('teacher:deleted', data)
    emitEvent('teachers:updated', data)
    emitEvent('dashboard:updated', data)
  },

  // User Events
  notifyUserCreated: (data) => {
    emitEvent('user:created', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyUserUpdated: (data) => {
    emitEvent('user:updated', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyUserDeleted: (data) => {
    emitEvent('user:deleted', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },

  // General Category Notifiers
  notifyUsersUpdated: (data) => emitEvent('users:updated', data),
  notifyDashboardUpdated: (data) => emitEvent('dashboard:updated', data),
  notifyStudentsUpdated: (data) => emitEvent('students:updated', data),
  notifyTeachersUpdated: (data) => emitEvent('teachers:updated', data),
  notifySubjectsUpdated: (data) => emitEvent('subjects:updated', data),
  notifyAttendanceUpdated: (data) => emitEvent('attendance:updated', data),
  notifyHomeworkUpdated: (data) => emitEvent('homework:updated', data),
  notifyFeesUpdated: (data) => emitEvent('fees:updated', data),
  notifySessionsUpdated: (data) => {
    emitEvent('sessions:updated', data)
    emitEvent('users:updated', data)
    emitEvent('dashboard:updated', data)
  },
  notifyAnnouncementsUpdated: (data) => emitEvent('announcements:updated', data),
  notifyResourcesUpdated: (data) => {
    emitEvent('resources:updated', data)
    emitEvent('resource:updated', data)
    emitEvent('dashboard:updated', data)
  }
}
