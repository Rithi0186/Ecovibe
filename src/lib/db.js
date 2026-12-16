/**
 * EcoVibe 2.0 - Spring Boot REST API Client & Database Layer
 *
 * Connects directly to Spring Boot backend running on http://localhost:8080/api.
 * Includes resilient offline/mock cache fallback so the frontend remains fully
 * operational even before the Spring Boot process is started.
 */

import { isSupabaseConfigured, supabase } from './supabase'

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const API_BASE = RAW_API_URL
    ? (RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`)
    : '/api'
const BACKEND_ORIGIN = RAW_API_URL ? API_BASE.replace(/\/api$/, '') : ''
const SHOULD_CALL_API = !isSupabaseConfigured && (import.meta.env.DEV || Boolean(RAW_API_URL))

// Initial seed data for fallback mode
const INITIAL_FALLBACK_STORE = {
    profiles: [
        {
            id: 'student-eco-001',
            student_id: 'ECO2026',
            name: 'Eco Student',
            contact_email: 'student@ecovibe.campus',
            department: 'Environmental Science',
            year: 3,
            eco_points: 0,
            streak: 0,
            role: 'student',
            created_at: new Date().toISOString()
        },
        {
            id: 'admin-001',
            student_id: 'ADMIN',
            name: 'Campus Admin',
            contact_email: 'admin@ecovibe.campus',
            department: 'Sustainability Office',
            year: 4,
            eco_points: 0,
            streak: 0,
            role: 'admin',
            created_at: new Date().toISOString()
        }
    ],
    campus_points: [
        { id: '1', name: 'Main Library', description: 'Central campus library', lat: 12.9716, lng: 77.5946, map_x: 45, map_y: 30, icon: 'book-open' },
        { id: '2', name: 'Canteen Block', description: 'Main canteen area', lat: 12.9720, lng: 77.5950, map_x: 60, map_y: 45, icon: 'utensils' },
        { id: '3', name: 'Admin Block', description: 'Administrative offices', lat: 12.9712, lng: 77.5942, map_x: 30, map_y: 20, icon: 'building' },
        { id: '4', name: 'Main Gate', description: 'Primary entrance', lat: 12.9708, lng: 77.5940, map_x: 15, map_y: 50, icon: 'door-open' },
        { id: '5', name: 'Hostel Complex', description: 'Residential area', lat: 12.9724, lng: 77.5954, map_x: 75, map_y: 35, icon: 'home' }
    ],
    rewards: [
        { id: 'r1', title: 'Canteen 10% Off', description: '10% discount on your next canteen meal', points_cost: 100, vendor: 'Campus Canteen', icon: 'utensils', active: true },
        { id: 'r2', title: 'Free Coffee', description: 'One free coffee at the campus café', points_cost: 50, vendor: 'Campus Café', icon: 'coffee', active: true },
        { id: 'r3', title: 'Cafeteria Snack Combo', description: 'Free beverage + snack combo at the main cafeteria', points_cost: 75, vendor: 'Campus Cafeteria', icon: 'utensils', active: true },
        { id: 'r4', title: 'Eco Stationery Kit', description: 'Recycled notebook + bamboo pen set from the campus store', points_cost: 120, vendor: 'Campus Stationery', icon: 'pen-tool', active: true },
        { id: 'r5', title: 'Stationery Coupon', description: '₹50 off on stationery purchases', points_cost: 150, vendor: 'Campus Store', icon: 'pen-tool', active: true },
        { id: 'r6', title: 'Event Pass', description: 'Free entry to the next cultural event', points_cost: 200, vendor: 'Student Council', icon: 'ticket', active: true },
        { id: 'r7', title: 'Plant a Tree', description: 'Tree planted in your name on campus', points_cost: 300, vendor: 'Green Club', icon: 'tree-pine', active: true }
    ],
    badges: [
        { id: 'b1', name: 'First Steps', description: 'Completed your first campus sustainability activity', icon: 'footprints', requirement: 'first_action' },
        { id: 'b2', name: 'Eco Warrior', description: 'Joined 5 campus eco drives', icon: 'shield', requirement: '5_drives' },
        { id: 'b3', name: 'Green Trader', description: 'Made your first swap on GreenSwap', icon: 'repeat', requirement: 'first_swap' },
        { id: 'b4', name: 'Social Butterfly', description: 'Created 5 posts on the feed', icon: 'message-circle', requirement: '5_posts' },
        { id: 'b5', name: 'Point Master', description: 'Earned 500 EcoPoints', icon: 'star', requirement: '500_points' },
        { id: 'b6', name: 'Streak Champion', description: 'Maintained a 7-day streak', icon: 'flame', requirement: '7_streak' },
        { id: 'b7', name: 'Tree Hugger', description: 'Redeemed Plant a Tree reward', icon: 'tree-pine', requirement: 'tree_reward' }
    ],
    eco_drives: [
        { id: 'd1', title: 'Campus Mega Clean-Up Drive', description: 'Join hands to clean up the campus grounds and segregated plastic waste.', date: '2026-12-05', location: 'Campus Central Ground', organizer: 'Green Club', category: 'Cleanup', points: 50, status: 'active', code: 'CLEANUP26' },
        { id: 'd2', title: 'Tree Plantation Campaign', description: 'Plant 100 native saplings along the campus boundary corridor.', date: '2026-12-12', location: 'Sports Complex Perimeter', organizer: 'Eco Council', category: 'Plantation', points: 75, status: 'active', code: 'PLANT100' },
        { id: 'd3', title: 'E-Waste Recycling Drop-off', description: 'Safely dispose of old electronics, cables, batteries, and chargers.', date: '2026-12-18', location: 'Tech Block Foyer', organizer: 'Dept of CS & IT', category: 'Recycling', points: 40, status: 'active', code: 'EWASTE26' }
    ],
    marketplace_listings: [],
    posts: [
        {
            id: 'poll-1',
            user_id: 'admin-001',
            student_id: 'ADMIN',
            post_type: 'poll',
            location: 'Main Canteen',
            poll_question: 'Which campus sustainability initiative should we prioritize this month?',
            poll_options: JSON.stringify([
                'Refillable steel bottle stations near lecture halls',
                'Weekend E-Waste & Textbook Swap Drive',
                'Compost bins at all hostel & canteen exits',
                'Car-free Friday mornings across campus'
            ]),
            poll_ends_at: new Date(Date.now() + 10 * 86400000).toISOString(),
            content: 'Vote below to help shape this month\'s student sustainability calendar.',
            tags: 'Climate Action, Recycling',
            points_awarded: 5,
            created_at: new Date().toISOString()
        },
        {
            id: 'poll-2',
            user_id: 'admin-001',
            student_id: 'ADMIN',
            post_type: 'poll',
            location: 'Main Canteen',
            poll_question: 'How should the Main Canteen cut single-use takeaway packaging?',
            poll_options: JSON.stringify([
                'Refundable steel tiffin deposit system',
                'Flat discount when bringing your own box',
                'Switch all parcels to compostable bagasse'
            ]),
            poll_ends_at: new Date(Date.now() + 7 * 86400000).toISOString(),
            content: 'Canteen committee will review the top-voted option for next semester.',
            tags: 'Reuse, Climate Action',
            points_awarded: 5,
            created_at: new Date(Date.now() - 3600000).toISOString()
        },
        {
            id: 'prop-1',
            user_id: 'student-eco-001',
            student_id: 'ECO2026',
            post_type: 'proposal',
            location: 'Hostel Block',
            content: 'Proposal: Install a self-service bicycle air pump and basic repair stand near the hostel gate so more students can cycle to lectures.',
            tags: 'Cycling, Energy Saving',
            points_awarded: 5,
            created_at: new Date(Date.now() - 7200000).toISOString()
        }
    ],
    post_likes: [],
    post_comments: [],
    post_poll_votes: [],
    co2_logs: [],
    swap_requests: [],
    waste_reports: [],
    drive_participation: [],
    redemptions: [],
    user_badges: []
}

function getLocalStore(table) {
    try {
        const key = `ecovibe_db_${table}`
        const saved = localStorage.getItem(key)
        if (saved) return JSON.parse(saved)
        const initial = INITIAL_FALLBACK_STORE[table] || []
        localStorage.setItem(key, JSON.stringify(initial))
        return initial
    } catch {
        return INITIAL_FALLBACK_STORE[table] || []
    }
}

function setLocalStore(table, data) {
    try {
        localStorage.setItem(`ecovibe_db_${table}`, JSON.stringify(data))
    } catch {
        // Ignore quota
    }
}

async function request(url, options = {}) {
    if (!SHOULD_CALL_API) {
        throw new Error('Static deployment mode')
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2500)
    try {
        const res = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {})
            },
            signal: controller.signal
        })
        clearTimeout(timeout)
        const contentType = res.headers.get('content-type') || ''
        if (!res.ok || !contentType.includes('application/json')) {
            throw new Error(`HTTP ${res.status}`)
        }
        return await res.json()
    } catch (err) {
        clearTimeout(timeout)
        throw err
    }
}

function sanitizeStoragePath(path) {
    return String(path || 'upload')
        .replace(/^\/+/, '')
        .replace(/[^a-zA-Z0-9._/-]/g, '_')
}

export const db = {
    /** Get all rows from a table */
    async getAll(table) {
        if (isSupabaseConfigured) {
            const { data, error } = await supabase.from(table).select('*')
            if (error) throw new Error(error.message)
            return data || []
        }

        try {
            return await request(`${API_BASE}/db/${table}`)
        } catch {
            return getLocalStore(table)
        }
    },

    /** Get a single row by ID */
    async getById(table, id) {
        if (isSupabaseConfigured) {
            const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle()
            if (error) throw new Error(error.message)
            if (data) return data
            if (table === 'profiles') {
                const { data: byStudentId, error: studentErr } = await supabase
                    .from(table)
                    .select('*')
                    .eq('student_id', id)
                    .maybeSingle()
                if (studentErr) throw new Error(studentErr.message)
                return byStudentId || null
            }
            return null
        }

        try {
            return await request(`${API_BASE}/db/${table}/${id}`)
        } catch {
            const list = getLocalStore(table)
            return list.find(item => item.id === id || item.student_id === id) || null
        }
    },

    /** Insert a new row */
    async insert(table, record) {
        const generatedId = record.id || `id-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

        if (isSupabaseConfigured) {
            const supaRecord = { id: generatedId, ...record }
            if (table === 'post_poll_votes') {
                const { data, error } = await supabase
                    .from(table)
                    .upsert(supaRecord, { onConflict: 'post_id,user_id' })
                    .select()
                    .single()
                if (error) throw new Error(error.message)
                return data
            }
            const { data, error } = await supabase
                .from(table)
                .insert(supaRecord)
                .select()
                .single()
            if (error) throw new Error(error.message)
            return data
        }

        const item = {
            id: generatedId,
            created_at: record.created_at || new Date().toISOString(),
            ...record
        }

        try {
            const created = await request(`${API_BASE}/db/${table}`, {
                method: 'POST',
                body: JSON.stringify(item)
            })
            const list = getLocalStore(table)
            setLocalStore(table, [created, ...list.filter(x => x.id !== created.id)])
            return created
        } catch {
            const list = getLocalStore(table)
            if (table === 'post_poll_votes') {
                const existingIdx = list.findIndex(v => v.post_id === item.post_id && v.user_id === item.user_id)
                if (existingIdx >= 0) {
                    const updatedItem = { ...list[existingIdx], option_index: item.option_index }
                    const updatedList = list.map((v, idx) => (idx === existingIdx ? updatedItem : v))
                    setLocalStore(table, updatedList)
                    return updatedItem
                }
            }
            const updated = [item, ...list]
            setLocalStore(table, updated)
            return item
        }
    },

    /** Update a row by ID */
    async update(table, id, updates) {
        if (isSupabaseConfigured) {
            const { data, error } = await supabase
                .from(table)
                .update(updates)
                .eq('id', id)
                .select()
                .single()
            if (error) throw new Error(error.message)
            return data
        }

        try {
            const updated = await request(`${API_BASE}/db/${table}/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            })
            const list = getLocalStore(table)
            setLocalStore(table, list.map(x => x.id === id ? { ...x, ...updated } : x))
            return updated
        } catch {
            const list = getLocalStore(table)
            let updatedItem = null
            const updatedList = list.map(item => {
                if (item.id === id) {
                    updatedItem = { ...item, ...updates }
                    return updatedItem
                }
                return item
            })
            setLocalStore(table, updatedList)
            return updatedItem || updates
        }
    },

    /** Delete a row by ID */
    async remove(table, id) {
        if (isSupabaseConfigured) {
            const { error } = await supabase.from(table).delete().eq('id', id)
            if (error) throw new Error(error.message)
            return
        }

        try {
            await request(`${API_BASE}/db/${table}/${id}`, {
                method: 'DELETE'
            })
        } catch {
            // Local fallback
        }
        const list = getLocalStore(table)
        setLocalStore(table, list.filter(item => item.id !== id))
    },

    /** Delete alias */
    async delete(table, id) {
        return this.remove(table, id)
    },

    /** Query rows with filters */
    async query(table, filterFnOrObj) {
        if (isSupabaseConfigured) {
            let query = supabase.from(table).select('*')
            if (typeof filterFnOrObj === 'object' && filterFnOrObj !== null) {
                Object.entries(filterFnOrObj).forEach(([k, v]) => {
                    if (v !== undefined && v !== null && v !== '') {
                        query = query.eq(k, v)
                    }
                })
            }
            const { data, error } = await query
            if (error) throw new Error(error.message)
            const rows = data || []
            return typeof filterFnOrObj === 'function' ? rows.filter(filterFnOrObj) : rows
        }

        try {
            let url = `${API_BASE}/db/${table}`
            if (typeof filterFnOrObj === 'object' && filterFnOrObj !== null) {
                const queryParams = new URLSearchParams()
                Object.entries(filterFnOrObj).forEach(([k, v]) => {
                    if (v !== undefined && v !== null) queryParams.append(k, String(v))
                })
                const qs = queryParams.toString()
                if (qs) url += `?${qs}`
            }
            const data = await request(url)
            let result = data || []
            if (typeof filterFnOrObj === 'function') {
                return result.filter(filterFnOrObj)
            }
            if (typeof filterFnOrObj === 'object' && filterFnOrObj !== null) {
                return result.filter(item => {
                    return Object.entries(filterFnOrObj).every(([k, v]) => {
                        if (v === undefined || v === null || v === '') return true
                        return String(item[k]) === String(v)
                    })
                })
            }
            return result
        } catch {
            const list = getLocalStore(table)
            if (typeof filterFnOrObj === 'function') {
                return list.filter(filterFnOrObj)
            }
            if (typeof filterFnOrObj === 'object' && filterFnOrObj !== null) {
                return list.filter(item => {
                    return Object.entries(filterFnOrObj).every(([k, v]) => String(item[k]) === String(v))
                })
            }
            return list
        }
    },

    /** Count rows */
    async count(table, filterObj) {
        const results = await this.query(table, filterObj)
        return (results || []).length
    },

    /** Upload a file (Supabase Storage or Spring Boot multipart with compressed Data URL fallback) */
    async upload(bucket, path, file) {
        if (!file) return { url: null, path }

        if (isSupabaseConfigured) {
            try {
                const targetBucket = bucket || 'post_images'
                const cleanPath = sanitizeStoragePath(path || file.name)
                const { data, error } = await supabase.storage
                    .from(targetBucket)
                    .upload(cleanPath, file, {
                        upsert: true,
                        contentType: file.type || 'application/octet-stream'
                    })
                if (!error) {
                    const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(cleanPath)
                    return { data, url: pub?.publicUrl, publicUrl: pub?.publicUrl }
                }
                console.warn('Supabase storage upload warning, using compressed fallback:', error.message)
            } catch (err) {
                console.warn('Supabase upload error, using compressed fallback:', err?.message)
            }
        }

        if (SHOULD_CALL_API) {
            try {
                const formData = new FormData()
                formData.append('file', file)
                formData.append('path', path || file.name)
                formData.append('bucket', bucket || 'uploads')

                const res = await fetch(`${API_BASE}/upload`, {
                    method: 'POST',
                    body: formData
                })
                const contentType = res.headers.get('content-type') || ''
                if (res.ok && contentType.includes('application/json')) {
                    const data = await res.json()
                    const rawUrl = data.url || data.publicUrl
                    const resolvedUrl = rawUrl && rawUrl.startsWith('/') ? `${BACKEND_ORIGIN}${rawUrl}` : rawUrl
                    return { data, url: resolvedUrl, publicUrl: resolvedUrl }
                }
                console.warn('Upload endpoint returned status:', res.status)
            } catch (err) {
                console.warn('Upload endpoint unreachable, using compressed local fallback:', err?.message)
            }
        }

        return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onloadend = () => {
                const rawResult = reader.result
                if (!file.type?.startsWith('image/') || typeof rawResult !== 'string') {
                    resolve({ data: { url: rawResult }, url: rawResult, publicUrl: rawResult })
                    return
                }
                const img = new window.Image()
                img.onload = () => {
                    const maxDim = 900
                    let { width, height } = img
                    if (width > maxDim || height > maxDim) {
                        const scale = Math.min(maxDim / width, maxDim / height)
                        width = Math.round(width * scale)
                        height = Math.round(height * scale)
                    }
                    const canvas = document.createElement('canvas')
                    canvas.width = width
                    canvas.height = height
                    const ctx = canvas.getContext('2d')
                    if (!ctx) {
                        resolve({ data: { url: rawResult }, url: rawResult, publicUrl: rawResult })
                        return
                    }
                    ctx.drawImage(img, 0, 0, width, height)
                    const compressed = canvas.toDataURL('image/jpeg', 0.78)
                    resolve({ data: { url: compressed }, url: compressed, publicUrl: compressed })
                }
                img.onerror = () => {
                    resolve({ data: { url: rawResult }, url: rawResult, publicUrl: rawResult })
                }
                img.src = rawResult
            }
            reader.onerror = () => {
                resolve({ data: { url: null }, url: null })
            }
            reader.readAsDataURL(file)
        })
    },

    /** Get public URL for an uploaded file */
    getPublicUrl(bucket, path) {
        if (!path) return ''
        if (path.startsWith('http') || path.startsWith('data:')) return path
        if (path.startsWith('/')) return `${BACKEND_ORIGIN}${path}`
        return `${BACKEND_ORIGIN}/uploads/${path}`
    },

    /** Reset EcoPoints and streaks on leaderboard */
    async resetLeaderboard() {
        if (isSupabaseConfigured) {
            const { data, error } = await supabase.rpc('ecovibe_reset_leaderboard')
            if (error) throw new Error(error.message)
            return data || { ok: true }
        }

        try {
            return await request(`${API_BASE}/profiles/reset-leaderboard`, { method: 'POST' })
        } catch (err) {
            if (SHOULD_CALL_API) {
                console.warn('Reset leaderboard backend unavailable, resetting locally:', err?.message)
            }
            const list = getLocalStore('profiles').map((profile) => ({
                ...profile,
                eco_points: 0,
                streak: 0
            }))
            setLocalStore('profiles', list)
            return { ok: true, count: list.length }
        }
    }
}
