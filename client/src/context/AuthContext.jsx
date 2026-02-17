import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('alphabit_user')
        return saved ? JSON.parse(saved) : null
    })
    const [token, setToken] = useState(() => {
        return localStorage.getItem('alphabit_token') || null
    })
    const [loading, setLoading] = useState(false)

    const login = async (username, password) => {
        setLoading(true)
        try {
            const res = await fetch('http://localhost:3001/api/users/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Error de login')
            setUser(data.user)
            setToken(data.token)
            localStorage.setItem('alphabit_user', JSON.stringify(data.user))
            localStorage.setItem('alphabit_token', data.token)
            return { success: true }
        } catch (err) {
            return { success: false, error: err.message }
        } finally {
            setLoading(false)
        }
    }

    const register = async (userData) => {
        setLoading(true)
        try {
            const res = await fetch('http://localhost:3001/api/users/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Error al registrarse')

            // Auto-login
            setUser(data.user)
            setToken(data.token)
            localStorage.setItem('alphabit_user', JSON.stringify(data.user))
            localStorage.setItem('alphabit_token', data.token)
            return { success: true }
        } catch (err) {
            return { success: false, error: err.message }
        } finally {
            setLoading(false)
        }
    }

    const logout = async () => {
        try {
            if (token) {
                await fetch('/api/users/logout', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            }
        } catch (err) {
            console.error('Logout error:', err)
        }
        setUser(null)
        setToken(null)
        localStorage.removeItem('alphabit_user')
        localStorage.removeItem('alphabit_token')
    }

    // Helper for authenticated requests
    const authFetch = (url, options = {}) => {
        const fullUrl = url.startsWith('/') ? `http://localhost:3001${url}` : url
        return fetch(fullUrl, {
            ...options,
            headers: {
                ...options.headers,
                'Authorization': token ? `Bearer ${token}` : ''
            }
        })
    }

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, loading, isAuthenticated: !!user, authFetch }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used within AuthProvider')
    return ctx
}
