import React, { createContext, useContext, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()
  const socketRef = useRef(null)

  useEffect(() => {
    if (!isAuthenticated) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      return
    }

    const SOCKET_URL = import.meta.env.VITE_API_URL 
      ? import.meta.env.VITE_API_URL.replace(/\/api\/v1\/?$/, '') 
      : 'http://localhost:5050'

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 20,
      reconnectionDelay: 1000,
      withCredentials: true
    })

    socketRef.current = socket

    socket.on('connect', () => {
      console.log('[RealTime Sync] Connected to Socket.IO server')
    })

    const syncDomain = (keys = []) => {
      keys.forEach(key => {
        queryClient.invalidateQueries({ queryKey: [key] })
        queryClient.refetchQueries({ queryKey: [key] })
        window.dispatchEvent(new CustomEvent(`socket:${key}`))
      })
    }

    // Comprehensive real-time event listeners across the ERP
    const eventsMap = {
      'subject:created': ['subjects', 'dashboard'],
      'subject:updated': ['subjects', 'dashboard'],
      'subject:deleted': ['subjects', 'dashboard'],
      'subjects:updated': ['subjects', 'dashboard'],

      'student:created': ['students', 'dashboard', 'users'],
      'student:updated': ['students', 'dashboard', 'users'],
      'student:deleted': ['students', 'dashboard', 'users'],
      'students:updated': ['students', 'dashboard', 'users'],

      'teacher:created': ['teachers', 'dashboard', 'users'],
      'teacher:updated': ['teachers', 'dashboard', 'users'],
      'teacher:deleted': ['teachers', 'dashboard', 'users'],
      'teachers:updated': ['teachers', 'dashboard', 'users'],

      'user:created': ['users', 'user', 'sessions', 'dashboard'],
      'user:updated': ['users', 'user', 'sessions', 'dashboard'],
      'user:deleted': ['users', 'user', 'sessions', 'dashboard'],
      'users:updated': ['users', 'user', 'sessions', 'dashboard'],

      'session-created': ['sessions', 'users', 'user', 'dashboard'],
      'session-ended': ['sessions', 'users', 'user', 'dashboard'],
      'session-replaced': ['sessions', 'users', 'user', 'dashboard'],
      'sessions:updated': ['sessions', 'users', 'user', 'dashboard'],

      'attendance:updated': ['attendance', 'dashboard'],
      'homework:created': ['homework', 'dashboard'],
      'homework:updated': ['homework', 'dashboard'],
      'homework:deleted': ['homework', 'dashboard'],

      'fee:updated': ['fees', 'student-fees', 'dashboard'],
      'fees:updated': ['fees', 'student-fees', 'dashboard'],

      'announcement:updated': ['announcements', 'dashboard'],
      'announcements:updated': ['announcements', 'dashboard'],

      'timetable:updated': ['timetable', 'periods', 'dashboard'],
      'exam:updated': ['exams', 'dashboard'],
      'resource:updated': ['resources', 'dashboard'],
      'dashboard:updated': ['dashboard', 'users', 'students', 'teachers', 'subjects', 'fees']
    }

    Object.entries(eventsMap).forEach(([eventName, keys]) => {
      socket.on(eventName, () => syncDomain(keys))
    })

    return () => {
      if (socket) {
        socket.disconnect()
        socketRef.current = null
      }
    }
  }, [isAuthenticated, queryClient])

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => useContext(SocketContext)
