import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../utils/supabase/client'
import { projectId, publicAnonKey } from '../utils/supabase/info'

interface User {
  id: string
  email: string
  name: string
  role: string
}

interface Progress {
  userId: string
  framework: number
  rights: number
  duties: number
  quizzes: Record<string, any[]>
  totalQuizzes: number
  averageScore: number
  badges: string[]
  createdAt: string
  updatedAt?: string
}

interface AuthContextType {
  user: User | null
  progress: Progress | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (email: string, password: string, name: string, role: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
  updateProgress: (section: string, progressValue: number) => Promise<void>
  submitQuiz: (quizType: string, score: number, totalQuestions: number, answers: any[], timeSpent: number) => Promise<any>
  refreshProgress: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const session = await supabase.auth.getSession()
    const token = session.data.session?.access_token || publicAnonKey

    const response = await fetch(`https://${projectId}.supabase.co/functions/v1/server/make-server-9ea2f3eb${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(error || 'API request failed')
    }

    return response.json()
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      
      if (error) {
        return { success: false, error: error.message }
      }

      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email!,
          name: data.user.user_metadata.name,
          role: data.user.user_metadata.role
        })
        await fetchProgress()
      }

      return { success: true }
    } catch (error) {
      return { success: false, error: 'Sign in failed' }
    }
  }

  const signUp = async (email: string, password: string, name: string, role: string) => {
    try {
      // Use direct Supabase Auth signup
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            role
          },
          emailRedirectTo: undefined
        }
      })

      if (error) {
        return { success: false, error: error.message }
      }

      // Check if user already exists
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return { success: false, error: 'This email is already registered. Please sign in instead.' }
      }

      // If successful, automatically sign in
      if (data.user && data.session) {
        setUser({
          id: data.user.id,
          email: data.user.email!,
          name,
          role
        })
        
        // Initialize progress locally without backend
        setProgress({
          userId: data.user.id,
          framework: 0,
          rights: 0,
          duties: 0,
          quizzes: {},
          totalQuizzes: 0,
          averageScore: 0,
          badges: [],
          createdAt: new Date().toISOString()
        })

        return { success: true }
      }

      // Email confirmation might be required
      return { success: true }
    } catch (error: any) {
      console.error('Sign up error:', error)
      return { success: false, error: error.message || 'Sign up failed. Please try again.' }
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProgress(null)
  }

  const fetchProgress = async () => {
    try {
      const progressData = await apiCall('/user/progress')
      setProgress(progressData)
    } catch (error) {
      console.error('Failed to fetch progress:', error)
      // Initialize with default progress if backend fails
      const session = await supabase.auth.getSession()
      if (session.data.session?.user) {
        setProgress({
          userId: session.data.session.user.id,
          framework: 0,
          rights: 0,
          duties: 0,
          quizzes: {},
          totalQuizzes: 0,
          averageScore: 0,
          badges: [],
          createdAt: new Date().toISOString()
        })
      }
    }
  }

  const updateProgress = async (section: string, progressValue: number) => {
    try {
      const updatedProgress = await apiCall('/user/progress', {
        method: 'POST',
        body: JSON.stringify({ section, progress: progressValue }),
      })
      setProgress(updatedProgress)
    } catch (error) {
      console.error('Failed to update progress:', error)
      // Update locally if backend fails
      if (progress) {
        const updated = { ...progress }
        if (section in updated) {
          updated[section as keyof typeof updated] = Math.max(updated[section as keyof typeof updated] as number, progressValue)
        }
        updated.updatedAt = new Date().toISOString()
        setProgress(updated)
      }
    }
  }

  const submitQuiz = async (quizType: string, score: number, totalQuestions: number, answers: any[], timeSpent: number) => {
    try {
      const result = await apiCall('/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({ quizType, score, totalQuestions, answers, timeSpent }),
      })
      setProgress(result.progress)
      return result
    } catch (error) {
      console.error('Failed to submit quiz:', error)
      // Handle locally if backend fails
      if (progress) {
        const percentage = (score / totalQuestions) * 100
        const quizResult = {
          score,
          totalQuestions,
          percentage,
          answers,
          timeSpent,
          completedAt: new Date().toISOString()
        }

        const updated = { ...progress }
        if (!updated.quizzes[quizType]) {
          updated.quizzes[quizType] = []
        }
        updated.quizzes[quizType].push(quizResult)

        const allQuizzes = Object.values(updated.quizzes).flat()
        updated.totalQuizzes = allQuizzes.length
        updated.averageScore = allQuizzes.reduce((sum: number, quiz: any) => sum + quiz.percentage, 0) / allQuizzes.length

        // Award badges
        if (percentage === 100 && !updated.badges.includes('Perfect Score')) {
          updated.badges.push('Perfect Score')
        }
        if (percentage >= 90 && !updated.badges.includes('Excellence')) {
          updated.badges.push('Excellence')
        }
        if (updated.totalQuizzes >= 10 && !updated.badges.includes('Quiz Master')) {
          updated.badges.push('Quiz Master')
        }

        updated.updatedAt = new Date().toISOString()
        setProgress(updated)

        return {
          result: quizResult,
          progress: updated,
          newBadges: updated.badges
        }
      }
      throw error
    }
  }

  const refreshProgress = async () => {
    if (user) {
      await fetchProgress()
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email!,
            name: session.user.user_metadata.name,
            role: session.user.user_metadata.role
          })
          await fetchProgress()
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null)
        setProgress(null)
      } else if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email!,
          name: session.user.user_metadata.name,
          role: session.user.user_metadata.role
        })
        await fetchProgress()
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      progress,
      isLoading,
      signIn,
      signUp,
      signOut,
      updateProgress,
      submitQuiz,
      refreshProgress
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}