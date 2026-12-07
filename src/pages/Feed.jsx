import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { db } from '../lib/db'
import { ListSkeleton } from '../components/LoadingSkeleton'
import Modal from '../components/Modal'
import {
    ChevronUp, Send, Image as ImageIcon, X, Loader2,
    MessageCircle, Trash2, Camera, ChevronLeft, ChevronRight
} from 'lucide-react'

const TAGS = [
    'Tree Planting',
    'Recycling',
    'Cycling',
    'Veg Diet',
    'Energy Saving',
    'Reuse',
    'Climate Action',
    'Water Saving'
]

const CAMPUS_LOCATIONS = [
    'Campus Quad',
    'Main Canteen',
    'Main Library',
    'Hostel Block',
    'Science Block',
    'Sports Complex',
    'Auditorium'
]

function parseJsonArray(raw) {
    if (!raw) return []
    if (Array.isArray(raw)) return raw.filter(Boolean)
    if (typeof raw === 'string') {
        const trimmed = raw.trim()
        if (!trimmed) return []
        try {
            const parsed = JSON.parse(trimmed)
            if (Array.isArray(parsed)) return parsed.filter(Boolean)
        } catch {
            // Fall through to comma split
        }
        return trimmed.split(',').map(s => s.trim()).filter(Boolean)
    }
    return []
}

// Strip non-ASCII characters (like legacy emojis) so tag pills stay clean text
function cleanLabel(text) {
    if (!text) return ''
    return String(text).replace(/[^\x20-\x7E]/g, '').trim() || String(text)
}

function getPostImages(post) {
    const media = parseJsonArray(post.media_urls)
    if (media.length > 0) return media
    return post.image_url ? [post.image_url] : []
}

function formatTimeAgo(dateStr) {
    if (!dateStr) return ''
    const diffMs = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return new Date(dateStr).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

function getPollStatus(endsAt) {
    if (!endsAt) return { closed: false, label: 'Open' }
    const diff = new Date(endsAt).getTime() - Date.now()
    if (Number.isNaN(diff)) return { closed: false, label: 'Open' }
    if (diff <= 0) return { closed: true, label: 'Closed' }
    const days = Math.ceil(diff / 86400000)
    if (days <= 1) {
        const hrs = Math.max(1, Math.ceil(diff / 3600000))
        return { closed: false, label: `${hrs}h left` }
    }
    return { closed: false, label: `${days}d left` }
}

export default function Feed() {
    const { user, profile, updateProfile } = useAuth()
    const toast = useToast()

    const [posts, setPosts] = useState([])
    const [loading, setLoading] = useState(true)

    // Composer state
    const [composerMode, setComposerMode] = useState('poll') // 'poll' | 'proposal' | 'story' | 'tip'
    const [newPost, setNewPost] = useState('')
    const [pollQuestion, setPollQuestion] = useState('')
    const [pollOptions, setPollOptions] = useState(['', ''])
    const [pollDurationDays, setPollDurationDays] = useState('7')
    const [selectedTags, setSelectedTags] = useState([])
    const [showTagPicker, setShowTagPicker] = useState(false)
    const [location, setLocation] = useState('')
    const [imageFiles, setImageFiles] = useState([])
    const [isDragging, setIsDragging] = useState(false)
    const [posting, setPosting] = useState(false)

    // Feed filtering, sorting & interaction state
    const [feedFilter, setFeedFilter] = useState('all') // 'all' | 'polls' | 'proposals' | 'photos' | 'mine'
    const [sortBy, setSortBy] = useState('recent') // 'recent' | 'top' | 'discussed'
    const [topicFilter, setTopicFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')
    const [commentText, setCommentText] = useState({})
    const [expandedComments, setExpandedComments] = useState({})
    const [revealPollResults, setRevealPollResults] = useState({})
    const [votingPostId, setVotingPostId] = useState(null)
    const [lightbox, setLightbox] = useState(null)

    const fileInputRef = useRef(null)
    const cameraInputRef = useRef(null)

    useEffect(() => {
        loadPosts()
    }, [])

    async function loadPosts() {
        try {
            const allPosts = await db.getAll('posts')
            const sorted = (allPosts || [])
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 50)

            if (sorted.length === 0) {
                setPosts([])
                setLoading(false)
                return
            }

            const postIds = new Set(sorted.map(p => p.id))

            const [allLikesRaw, allCommentsRaw, allVotesRaw, allProfilesRaw] = await Promise.all([
                db.getAll('post_likes').catch(() => []),
                db.getAll('post_comments').catch(() => []),
                db.getAll('post_poll_votes').catch(() => []),
                db.getAll('profiles').catch(() => [])
            ])

            const allLikes = (allLikesRaw || []).filter(l => postIds.has(l.post_id))
            const allComments = (allCommentsRaw || []).filter(c => postIds.has(c.post_id))
            const allVotes = (allVotesRaw || []).filter(v => postIds.has(v.post_id))
            const profileMap = (allProfilesRaw || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {})

            const enriched = sorted.map(post => ({
                ...post,
                profiles: profileMap[post.user_id],
                post_likes: allLikes.filter(l => l.post_id === post.id),
                post_comments: allComments
                    .filter(c => c.post_id === post.id)
                    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
                    .map(c => ({ ...c, profiles: profileMap[c.user_id] })),
                poll_votes: allVotes.filter(v => v.post_id === post.id)
            }))

            setPosts(enriched)
        } catch (err) {
            console.error('Feed load error:', err)
        } finally {
            setLoading(false)
        }
    }

    function appendImages(fileList) {
        const incoming = Array.from(fileList || [])
        if (incoming.length === 0) return

        const remaining = 4 - imageFiles.length
        if (remaining <= 0) {
            toast.warning('You can attach up to 4 photos per post')
            return
        }

        const valid = []
        for (const file of incoming.slice(0, remaining)) {
            if (!file.type.startsWith('image/')) {
                toast.warning(`${file.name} is not an image file`)
                continue
            }
            if (file.size > 15 * 1024 * 1024) {
                toast.warning(`${file.name} exceeds 15MB limit`)
                continue
            }
            valid.push(file)
        }

        valid.forEach(file => {
            const reader = new FileReader()
            reader.onload = (ev) => {
                setImageFiles(prev => {
                    if (prev.length >= 4) return prev
                    return [...prev, { file, preview: ev.target.result, name: file.name }]
                })
            }
            reader.readAsDataURL(file)
        })
    }

    function handleImageSelect(e) {
        appendImages(e.target.files)
        e.target.value = ''
    }

    function removeImage(index) {
        setImageFiles(prev => prev.filter((_, idx) => idx !== index))
    }

    function addPollOption() {
        if (pollOptions.length >= 5) {
            toast.warning('Polls can have up to 5 options')
            return
        }
        setPollOptions(prev => [...prev, ''])
    }

    function updatePollOption(index, value) {
        setPollOptions(prev => prev.map((opt, idx) => (idx === index ? value : opt)))
    }

    function removePollOption(index) {
        if (pollOptions.length <= 2) return
        setPollOptions(prev => prev.filter((_, idx) => idx !== index))
    }

    async function handlePost(e) {
        e.preventDefault()

        const trimmedOptions = pollOptions.map(o => o.trim()).filter(Boolean)
        if (composerMode === 'poll') {
            if (!pollQuestion.trim()) {
                toast.warning('Enter a poll question first')
                return
            }
            if (trimmedOptions.length < 2) {
                toast.warning('Add at least 2 poll options')
                return
            }
        } else if (!newPost.trim() && imageFiles.length === 0) {
            toast.warning('Write your proposal, update, or attach photos first')
            return
        }

        setPosting(true)
        try {
            let uploadedUrls = []
            if (imageFiles.length > 0) {
                const uploads = await Promise.all(
                    imageFiles.map((item, idx) => {
                        const fileName = `${user.id}-${Date.now()}-${idx}-${item.name}`
                        return db.upload('post_images', fileName, item.file)
                    })
                )
                uploadedUrls = uploads.map(u => u?.url).filter(Boolean)
                if (uploadedUrls.length !== imageFiles.length) {
                    toast.error('One or more photos failed to upload — please retry')
                    setPosting(false)
                    return
                }
            }

            const days = Number(pollDurationDays)
            const pollEndsAt = composerMode === 'poll' && days > 0
                ? new Date(Date.now() + days * 86400000).toISOString()
                : null

            await db.insert('posts', {
                user_id: user.id,
                student_id: profile?.student_id,
                post_type: composerMode,
                content: newPost.trim() || (composerMode === 'poll' ? 'Cast your vote below.' : 'Shared a campus eco update.'),
                image_url: uploadedUrls[0] || null,
                media_urls: uploadedUrls.length > 0 ? JSON.stringify(uploadedUrls) : null,
                location: location || null,
                poll_question: composerMode === 'poll' ? pollQuestion.trim() : null,
                poll_options: composerMode === 'poll' ? JSON.stringify(trimmedOptions) : null,
                poll_ends_at: pollEndsAt,
                tags: selectedTags,
                points_awarded: 5
            })

            const newPoints = (profile?.eco_points || 0) + 5
            await updateProfile({ eco_points: newPoints })
            toast.success(
                composerMode === 'poll'
                    ? 'Poll published (+5 EcoPoints)'
                    : composerMode === 'proposal'
                        ? 'Proposal posted for voting (+5 EcoPoints)'
                        : 'Post shared (+5 EcoPoints)'
            )

            setNewPost('')
            setPollQuestion('')
            setPollOptions(['', ''])
            setPollDurationDays('7')
            setSelectedTags([])
            setShowTagPicker(false)
            setLocation('')
            setImageFiles([])
            await loadPosts()
        } catch (err) {
            toast.error(err.message || 'Failed to publish post')
        } finally {
            setPosting(false)
        }
    }

    async function handleVote(post, optionIndex) {
        if (!user?.id) return
        if (getPollStatus(post.poll_ends_at).closed) {
            toast.warning('This poll is closed')
            return
        }
        setVotingPostId(post.id)
        try {
            await db.insert('post_poll_votes', {
                post_id: post.id,
                user_id: user.id,
                option_index: optionIndex
            })
            await loadPosts()
            toast.success('Vote recorded')
        } catch (err) {
            toast.error(err.message || 'Could not record vote')
        } finally {
            setVotingPostId(null)
        }
    }

    async function deleteMyPost(postId) {
        try {
            await db.remove('posts', postId)
            toast.success('Post removed')
            setPosts(prev => prev.filter(p => p.id !== postId))
        } catch (err) {
            toast.error(err.message || 'Failed to delete post')
        }
    }

    async function toggleSupport(post) {
        const supported = post.post_likes?.some(l => l.user_id === user.id)
        try {
            if (supported) {
                const like = post.post_likes.find(l => l.user_id === user.id)
                await db.remove('post_likes', like.id)
            } else {
                await db.insert('post_likes', { post_id: post.id, user_id: user.id })
            }
            await loadPosts()
        } catch (err) {
            toast.error(err.message)
        }
    }

    async function addComment(postId) {
        const text = commentText[postId]
        if (!text?.trim()) return
        try {
            await db.insert('post_comments', {
                post_id: postId,
                user_id: user.id,
                student_id: profile?.student_id,
                comment: text.trim()
            })
            setCommentText(prev => ({ ...prev, [postId]: '' }))
            await loadPosts()
        } catch (err) {
            toast.error(err.message)
        }
    }

    async function deleteComment(commentId) {
        try {
            await db.remove('post_comments', commentId)
            await loadPosts()
        } catch (err) {
            toast.error(err.message)
        }
    }

    function sharePostSummary(post) {
        const summary = post.poll_question
            ? `EcoVibe Poll: ${post.poll_question}\n${post.content || ''}`
            : `EcoVibe by ${post.profiles?.name || 'Eco Student'}: ${post.content || ''}`
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(summary.trim())
            toast.success('Copied to clipboard')
        }
    }

    function toggleTag(tag) {
        setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
    }

    function jumpToPoll(pollId) {
        setFeedFilter('all')
        setTopicFilter('')
        setSearchQuery('')
        setTimeout(() => {
            document.getElementById(`feed-post-${pollId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 60)
    }

    const activePolls = posts.filter(p => (p.post_type === 'poll' || !!p.poll_question) && parseJsonArray(p.poll_options).length >= 2)
    const proposals = posts.filter(p => p.post_type === 'proposal')
    const photoPostsCount = posts.filter(p => getPostImages(p).length > 0).length
    const totalVotesCast = posts.reduce((sum, p) => sum + (p.poll_votes?.length || 0), 0)
    const totalUpvotes = posts.reduce((sum, p) => sum + (p.post_likes?.length || 0), 0)
    const myVotedPollsCount = activePolls.filter(p => p.poll_votes?.some(v => v.user_id === user?.id)).length
    const participationPct = activePolls.length > 0 ? Math.round((myVotedPollsCount / activePolls.length) * 100) : 0

    const filteredPosts = posts
        .filter(post => {
            const isPoll = post.post_type === 'poll' || !!post.poll_question
            const images = getPostImages(post)
            const isProposal = post.post_type === 'proposal'

            if (feedFilter === 'polls' && !isPoll) return false
            if (feedFilter === 'proposals' && !isProposal) return false
            if (feedFilter === 'photos' && images.length === 0) return false
            if (feedFilter === 'mine' && post.user_id !== user?.id) return false

            const postTags = parseJsonArray(post.tags).map(cleanLabel)
            if (topicFilter && !postTags.some(t => t.toLowerCase() === topicFilter.toLowerCase())) {
                return false
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase()
                const haystack = [
                    post.content,
                    post.poll_question,
                    post.location,
                    post.profiles?.name,
                    post.student_id,
                    ...postTags
                ].filter(Boolean).join(' ').toLowerCase()
                if (!haystack.includes(q)) return false
            }
            return true
        })
        .sort((a, b) => {
            if (sortBy === 'top') {
                const scoreA = (a.poll_votes?.length || 0) + (a.post_likes?.length || 0)
                const scoreB = (b.poll_votes?.length || 0) + (b.post_likes?.length || 0)
                if (scoreB !== scoreA) return scoreB - scoreA
            } else if (sortBy === 'discussed') {
                const commDiff = (b.post_comments?.length || 0) - (a.post_comments?.length || 0)
                if (commDiff !== 0) return commDiff
            }
            return new Date(b.created_at) - new Date(a.created_at)
        })

    const filterTabs = [
        { key: 'all', label: 'All', count: posts.length },
        { key: 'polls', label: 'Polls', count: activePolls.length },
        { key: 'proposals', label: 'Proposals', count: proposals.length },
        { key: 'photos', label: 'Photos', count: photoPostsCount },
        { key: 'mine', label: 'My Activity', count: posts.filter(p => p.user_id === user?.id).length }
    ]

    if (loading) return <ListSkeleton rows={4} />

    return (
        <div className="mx-auto max-w-5xl pb-8">
            {/* Page Header */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-[28px]">
                        Campus Polls &amp; Feed
                    </h1>
                    <p className="mt-1 text-sm text-[#64748b]">
                        Vote on campus sustainability decisions, upvote student proposals, and share photo updates.
                    </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-[#bbf7d0] bg-[#ecfdf5] px-3.5 py-1.5 text-xs font-semibold text-[#065f46]">
                    {activePolls.length} Active {activePolls.length === 1 ? 'Poll' : 'Polls'} · +5 EcoPoints per post
                </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                {/* Main Stream */}
                <div className="space-y-5 lg:col-span-8">
                    {/* Composer Card */}
                    <section
                        className={`rounded-3xl border bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition sm:p-6 ${
                            isDragging ? 'border-2 border-dashed border-[#059669] bg-[#f0fdf4]' : 'border-[#e7eee9]'
                        }`}
                        onDragOver={e => {
                            e.preventDefault()
                            setIsDragging(true)
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={e => {
                            e.preventDefault()
                            setIsDragging(false)
                            appendImages(e.dataTransfer.files)
                        }}
                    >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="inline-flex flex-wrap rounded-xl bg-[#f2f6f3] p-1">
                                {[
                                    { key: 'poll', label: 'Campus Poll' },
                                    { key: 'proposal', label: 'Proposal' },
                                    { key: 'story', label: 'Photo Update' },
                                    { key: 'tip', label: 'Green Tip' }
                                ].map(tab => {
                                    const active = composerMode === tab.key
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setComposerMode(tab.key)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                active
                                                    ? 'bg-white text-[#065f46] shadow-xs'
                                                    : 'text-[#64748b] hover:text-[#0f172a]'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    )
                                })}
                            </div>

                            <select
                                value={location}
                                onChange={e => setLocation(e.target.value)}
                                aria-label="Campus location"
                                className="rounded-xl border border-[#dbe5df] bg-[#fafdfb] px-3 py-1.5 text-xs font-medium text-[#334155] outline-none transition focus:border-[#065f46]"
                            >
                                <option value="">Location (optional)</option>
                                {CAMPUS_LOCATIONS.map(loc => (
                                    <option key={loc} value={loc}>{loc}</option>
                                ))}
                            </select>
                        </div>

                        <form onSubmit={handlePost} className="space-y-4">
                            {composerMode === 'poll' && (
                                <div className="space-y-3 rounded-2xl border border-[#d1fae5] bg-[#f8fcf9] p-4">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                        <div className="flex-1">
                                            <label className="mb-1.5 block text-xs font-semibold text-[#065f46]">
                                                Poll Question *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Ask students to vote on a campus action..."
                                                value={pollQuestion}
                                                onChange={e => setPollQuestion(e.target.value)}
                                                className="w-full rounded-xl border border-[#dbe5df] bg-white px-3.5 py-2.5 text-sm text-[#0f172a] outline-none transition placeholder:text-[#94a3b8]"
                                            />
                                        </div>

                                        <div className="sm:w-36">
                                            <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                                                Duration
                                            </label>
                                            <select
                                                value={pollDurationDays}
                                                onChange={e => setPollDurationDays(e.target.value)}
                                                className="w-full rounded-xl border border-[#dbe5df] bg-white px-3 py-2.5 text-xs font-medium text-[#334155] outline-none"
                                            >
                                                <option value="3">3 days</option>
                                                <option value="7">7 days</option>
                                                <option value="14">14 days</option>
                                                <option value="0">No expiry</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-[#475569]">
                                                Voting Options ({pollOptions.length}/5)
                                            </span>
                                            {pollOptions.length < 5 && (
                                                <button
                                                    type="button"
                                                    onClick={addPollOption}
                                                    className="text-xs font-semibold text-[#059669] hover:text-[#065f46]"
                                                >
                                                    + Add Option
                                                </button>
                                            )}
                                        </div>

                                        {pollOptions.map((opt, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <span className="w-5 text-center text-xs font-semibold text-[#94a3b8]">
                                                    {idx + 1}.
                                                </span>
                                                <input
                                                    type="text"
                                                    placeholder={`Choice ${idx + 1}`}
                                                    value={opt}
                                                    onChange={e => updatePollOption(idx, e.target.value)}
                                                    className="w-full rounded-xl border border-[#dbe5df] bg-white px-3 py-2 text-xs text-[#0f172a] outline-none sm:text-sm"
                                                />
                                                {pollOptions.length > 2 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removePollOption(idx)}
                                                        className="rounded-lg border border-[#e2e8e4] bg-white p-2 text-[#64748b] transition hover:border-red-200 hover:text-red-600"
                                                        aria-label="Remove option"
                                                    >
                                                        <X size={14} strokeWidth={1.6} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="flex items-start gap-3">
                                <div
                                    className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white sm:flex"
                                    style={{ background: 'linear-gradient(135deg, #0b7a53, #065f46)' }}
                                >
                                    {profile?.name?.charAt(0)?.toUpperCase() || 'S'}
                                </div>
                                <textarea
                                    rows={composerMode === 'poll' ? 2 : 3}
                                    placeholder={
                                        composerMode === 'poll'
                                            ? 'Add optional context or details for voters...'
                                            : composerMode === 'proposal'
                                                ? 'Pitch a sustainability improvement idea for students to upvote and discuss...'
                                                : composerMode === 'tip'
                                                    ? 'Share a practical sustainability habit or reuse tip for campus...'
                                                    : 'Share a campus sustainability update or drop photos here...'
                                    }
                                    value={newPost}
                                    onChange={e => setNewPost(e.target.value)}
                                    className="w-full resize-y rounded-2xl border border-[#dbe5df] bg-[#fafdfb] px-4 py-3 text-sm text-[#0f172a] outline-none transition placeholder:text-[#94a3b8] focus:bg-white"
                                />
                            </div>

                            {imageFiles.length > 0 && (
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                    {imageFiles.map((img, idx) => (
                                        <div
                                            key={idx}
                                            className="relative aspect-square overflow-hidden rounded-xl border border-[#bbf7d0] bg-[#f8fafc]"
                                        >
                                            <img
                                                src={img.preview}
                                                alt={img.name}
                                                className="h-full w-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeImage(idx)}
                                                title="Remove image"
                                                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                                            >
                                                <X size={13} strokeWidth={1.75} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(showTagPicker || selectedTags.length > 0) && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {TAGS.map(tag => {
                                        const active = selectedTags.includes(tag)
                                        return (
                                            <button
                                                key={tag}
                                                type="button"
                                                onClick={() => toggleTag(tag)}
                                                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                                    active
                                                        ? 'bg-[#065f46] text-white'
                                                        : 'border border-[#e2e8e4] bg-[#f8faf9] text-[#475569] hover:border-[#86efac] hover:text-[#065f46]'
                                                }`}
                                            >
                                                {tag}
                                            </button>
                                        )
                                    })}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#eef2ef] pt-3.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={handleImageSelect}
                                    />
                                    <input
                                        ref={cameraInputRef}
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="hidden"
                                        onChange={handleImageSelect}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                            imageFiles.length > 0
                                                ? 'border-[#86efac] bg-[#dcfce7] text-[#166534]'
                                                : 'border-[#e2e8e4] bg-[#f8faf9] text-[#475569] hover:bg-[#eff5f1]'
                                        }`}
                                    >
                                        <ImageIcon size={15} strokeWidth={1.6} />
                                        <span>{imageFiles.length > 0 ? `Photos (${imageFiles.length}/4)` : 'Add Photos'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => cameraInputRef.current?.click()}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e8e4] bg-[#f8faf9] px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#eff5f1]"
                                    >
                                        <Camera size={15} strokeWidth={1.6} />
                                        <span className="hidden sm:inline">Camera</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setShowTagPicker(prev => !prev)}
                                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                            showTagPicker || selectedTags.length > 0
                                                ? 'border-[#bbf7d0] bg-[#ecfdf5] text-[#065f46]'
                                                : 'border-[#e2e8e4] bg-[#f8faf9] text-[#475569] hover:bg-[#eff5f1]'
                                        }`}
                                    >
                                        Topics{selectedTags.length > 0 ? ` (${selectedTags.length})` : ''}
                                    </button>

                                    {imageFiles.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setImageFiles([])}
                                            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={posting}
                                    className="eco-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                                >
                                    {posting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} strokeWidth={1.75} />}
                                    {posting
                                        ? 'Publishing...'
                                        : composerMode === 'poll'
                                            ? 'Launch Poll'
                                            : composerMode === 'proposal'
                                                ? 'Post Proposal'
                                                : composerMode === 'tip'
                                                    ? 'Share Tip'
                                                    : 'Publish'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Filter, Sort & Search Bar */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-[#e7eee9] bg-white p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                                {filterTabs.map(t => {
                                    const active = feedFilter === t.key
                                    return (
                                        <button
                                            key={t.key}
                                            type="button"
                                            onClick={() => setFeedFilter(t.key)}
                                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                                active
                                                    ? 'bg-[#065f46] text-white'
                                                    : 'bg-[#f4f7f5] text-[#475569] hover:bg-[#e8f0eb] hover:text-[#0f172a]'
                                            }`}
                                        >
                                            {t.label} <span className={active ? 'text-[#a7f3d0]' : 'text-[#94a3b8]'}>{t.count}</span>
                                        </button>
                                    )
                                })}
                            </div>

                            <select
                                value={sortBy}
                                onChange={e => setSortBy(e.target.value)}
                                aria-label="Sort feed"
                                className="rounded-xl border border-[#dbe5df] bg-[#fafdfb] px-3 py-1.5 text-xs font-semibold text-[#334155] outline-none"
                            >
                                <option value="recent">Sort: Newest</option>
                                <option value="top">Sort: Most Voted</option>
                                <option value="discussed">Sort: Most Discussed</option>
                            </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                placeholder="Search polls, proposals, or locations..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="flex-1 rounded-xl border border-[#dbe5df] bg-[#fafdfb] px-3.5 py-1.5 text-xs text-[#0f172a] outline-none placeholder:text-[#94a3b8]"
                            />
                            {topicFilter && (
                                <button
                                    type="button"
                                    onClick={() => setTopicFilter('')}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ecfdf5] px-3 py-1.5 text-xs font-semibold text-[#065f46]"
                                >
                                    {topicFilter} <X size={12} strokeWidth={1.75} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Posts & Polls Stream */}
                    {filteredPosts.length > 0 ? (
                        <div className="space-y-4">
                            {filteredPosts.map(post => {
                                const supported = post.post_likes?.some(l => l.user_id === user?.id)
                                const supportCount = post.post_likes?.length || 0
                                const commentCount = post.post_comments?.length || 0
                                const showComments = expandedComments[post.id]
                                const isMine = post.user_id === user?.id
                                const images = getPostImages(post)
                                const rawTags = parseJsonArray(post.tags).map(cleanLabel)

                                const pollOpts = parseJsonArray(post.poll_options)
                                const isPoll = (post.post_type === 'poll' || !!post.poll_question) && pollOpts.length >= 2
                                const isProposal = post.post_type === 'proposal'
                                const isTip = post.post_type === 'tip'
                                const pollVotes = post.poll_votes || []
                                const myVote = pollVotes.find(v => v.user_id === user?.id)
                                const totalVotes = pollVotes.length
                                const pollStatus = getPollStatus(post.poll_ends_at)
                                const showResults = myVote !== undefined || pollStatus.closed || !!revealPollResults[post.id]

                                // Compute winning/leading vote count
                                const optionCounts = pollOpts.map((_, idx) =>
                                    pollVotes.filter(v => Number(v.option_index) === idx).length
                                )
                                const maxVotes = Math.max(0, ...optionCounts)

                                return (
                                    <article
                                        id={`feed-post-${post.id}`}
                                        key={post.id}
                                        className={`rounded-3xl border bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.035)] transition hover:border-[#cfe5d7] sm:p-6 ${
                                            isProposal
                                                ? 'border-[#e2ede6] border-l-4 border-l-[#065f46]'
                                                : isTip
                                                    ? 'border-[#e2ede6] border-l-4 border-l-[#10b981]'
                                                    : 'border-[#e7eee9]'
                                        }`}
                                    >
                                        <div className="flex gap-3.5 sm:gap-4">
                                            {/* Left Upvote / Support Rail */}
                                            <button
                                                type="button"
                                                onClick={() => toggleSupport(post)}
                                                title={supported ? 'Remove upvote' : 'Upvote'}
                                                className={`flex h-fit w-12 shrink-0 flex-col items-center justify-center rounded-2xl border py-2.5 transition ${
                                                    supported
                                                        ? 'border-[#059669] bg-[#ecfdf5] text-[#065f46]'
                                                        : 'border-[#e7eee9] bg-[#fafdfb] text-[#64748b] hover:border-[#86efac] hover:text-[#065f46]'
                                                }`}
                                            >
                                                <ChevronUp size={17} strokeWidth={2.2} />
                                                <span className="text-xs font-bold leading-none">{supportCount}</span>
                                            </button>

                                            {/* Main Post Body */}
                                            <div className="min-w-0 flex-1">
                                                {/* Author Header */}
                                                <div className="mb-3 flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div
                                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                                            style={{ background: 'linear-gradient(135deg, #0b7a53, #065f46)' }}
                                                        >
                                                            {post.profiles?.name?.charAt(0)?.toUpperCase() || 'S'}
                                                        </div>
                                                        <div>
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-sm font-semibold text-[#0f172a]">
                                                                    {post.profiles?.name || 'Eco Student'}
                                                                </span>
                                                                {isPoll && (
                                                                    <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065f46]">
                                                                        Poll · {pollStatus.label}
                                                                    </span>
                                                                )}
                                                                {isProposal && (
                                                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                                        Proposal
                                                                    </span>
                                                                )}
                                                                {isTip && (
                                                                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                                                        Eco Tip
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#64748b]">
                                                                <span>{formatTimeAgo(post.created_at)}</span>
                                                                <span>·</span>
                                                                <span>{post.student_id || 'ECO'}</span>
                                                                {post.location && (
                                                                    <>
                                                                        <span>·</span>
                                                                        <span className="font-medium text-[#059669]">{post.location}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {isMine && (
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteMyPost(post.id)}
                                                            title="Delete your post"
                                                            className="rounded-xl p-1.5 text-[#94a3b8] transition hover:bg-red-50 hover:text-red-600"
                                                        >
                                                            <Trash2 size={15} strokeWidth={1.6} />
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Poll Block */}
                                                {isPoll && (
                                                    <div className="mb-3.5 rounded-2xl border border-[#d1fae5] bg-[#f8fcf9] p-4">
                                                        <p className="mb-3 text-sm font-bold text-[#0f172a] sm:text-[15px]">
                                                            {post.poll_question}
                                                        </p>
                                                        <div className="space-y-2">
                                                            {pollOpts.map((optionText, idx) => {
                                                                const count = optionCounts[idx]
                                                                const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
                                                                const isSelected = myVote && Number(myVote.option_index) === idx
                                                                const isLeading = totalVotes > 0 && count === maxVotes
                                                                const isBusy = votingPostId === post.id

                                                                return (
                                                                    <button
                                                                        key={idx}
                                                                        type="button"
                                                                        disabled={isBusy || pollStatus.closed}
                                                                        onClick={() => handleVote(post, idx)}
                                                                        className={`relative w-full overflow-hidden rounded-xl border text-left transition ${
                                                                            isSelected
                                                                                ? 'border-[#059669] bg-white shadow-xs'
                                                                                : 'border-[#dbe5df] bg-white hover:border-[#86efac]'
                                                                        } ${pollStatus.closed ? 'cursor-default' : 'cursor-pointer'}`}
                                                                    >
                                                                        {showResults && (
                                                                            <div
                                                                                className="pointer-events-none absolute inset-y-0 left-0 transition-all duration-300"
                                                                                style={{
                                                                                    width: `${pct}%`,
                                                                                    background: isSelected
                                                                                        ? 'rgba(16, 185, 129, 0.20)'
                                                                                        : isLeading
                                                                                            ? 'rgba(16, 185, 129, 0.13)'
                                                                                            : 'rgba(148, 163, 184, 0.12)'
                                                                                }}
                                                                            />
                                                                        )}
                                                                        <div className="relative flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm">
                                                                            <span className="flex items-center gap-2.5 font-medium text-[#0f172a]">
                                                                                <span
                                                                                    className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                                                                                        isSelected
                                                                                            ? 'border-[#059669] bg-[#059669]'
                                                                                            : 'border-[#cbd5e1] bg-white'
                                                                                    }`}
                                                                                />
                                                                                <span>{optionText}</span>
                                                                            </span>

                                                                            {showResults && (
                                                                                <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#065f46]">
                                                                                    {isLeading && (
                                                                                        <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                                                                                            {pollStatus.closed ? 'Winner' : 'Leading'}
                                                                                        </span>
                                                                                    )}
                                                                                    <span>
                                                                                        {pct}% <span className="font-normal text-[#64748b]">({count})</span>
                                                                                    </span>
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </button>
                                                                )
                                                            })}
                                                        </div>

                                                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748b]">
                                                            <span>
                                                                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                                                                {!pollStatus.closed && ` · Tap an option to ${myVote ? 'switch vote' : 'vote'}`}
                                                            </span>
                                                            {myVote === undefined && !pollStatus.closed && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setRevealPollResults(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                                                                    className="font-semibold text-[#059669] hover:underline"
                                                                >
                                                                    {showResults ? 'Hide results' : 'View results'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Content / Context */}
                                                {post.content && (
                                                    <p className="mb-3 whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                                                        {post.content}
                                                    </p>
                                                )}

                                                {/* Single or Multi-Image Gallery */}
                                                {images.length === 1 && (
                                                    <div className="mb-3 overflow-hidden rounded-2xl border border-[#eef2ef] bg-[#f8fafc]">
                                                        <img
                                                            src={images[0]}
                                                            alt="Post attachment"
                                                            onClick={() => setLightbox({ images, index: 0, author: post.profiles?.name || 'Eco Student' })}
                                                            className="max-h-96 w-full cursor-pointer object-cover transition hover:opacity-95"
                                                        />
                                                    </div>
                                                )}

                                                {images.length > 1 && (
                                                    <div className="mb-3 grid grid-cols-2 gap-2">
                                                        {images.map((src, idx) => (
                                                            <div
                                                                key={idx}
                                                                className="aspect-[4/3] overflow-hidden rounded-xl border border-[#eef2ef] bg-[#f8fafc]"
                                                            >
                                                                <img
                                                                    src={src}
                                                                    alt={`Attachment ${idx + 1}`}
                                                                    onClick={() => setLightbox({ images, index: idx, author: post.profiles?.name || 'Eco Student' })}
                                                                    className="h-full w-full cursor-pointer object-cover transition hover:scale-[1.02]"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {/* Topic Tags */}
                                                {rawTags.length > 0 && (
                                                    <div className="mb-3 flex flex-wrap gap-1.5">
                                                        {rawTags.map(t => (
                                                            <button
                                                                key={t}
                                                                type="button"
                                                                onClick={() => setTopicFilter(prev => prev === t ? '' : t)}
                                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                                                    topicFilter.toLowerCase() === t.toLowerCase()
                                                                        ? 'bg-[#065f46] text-white'
                                                                        : 'bg-[#ecfdf5] text-[#065f46] hover:bg-[#d1fae5]'
                                                                }`}
                                                            >
                                                                {t}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}

                                                {/* Footer Actions */}
                                                <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-2.5">
                                                    <div className="flex items-center gap-4">
                                                        <button
                                                            type="button"
                                                            onClick={() => setExpandedComments(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748b] transition hover:text-[#0f172a]"
                                                        >
                                                            <MessageCircle size={15} strokeWidth={1.6} />
                                                            <span>{commentCount} {commentCount === 1 ? 'Comment' : 'Comments'}</span>
                                                        </button>
                                                        <span className="text-xs text-[#94a3b8]">
                                                            {supportCount} {supportCount === 1 ? 'upvote' : 'upvotes'}
                                                        </span>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => sharePostSummary(post)}
                                                        className="text-xs font-semibold text-[#64748b] transition hover:text-[#065f46]"
                                                    >
                                                        Share
                                                    </button>
                                                </div>

                                                {/* Comments */}
                                                {showComments && (
                                                    <div className="mt-3 space-y-2 border-t border-[#f4f7f5] pt-3">
                                                        {post.post_comments?.map(c => (
                                                            <div
                                                                key={c.id}
                                                                className="flex items-start justify-between gap-2.5 rounded-2xl bg-[#f6faf7] px-3.5 py-2.5 text-xs"
                                                            >
                                                                <div className="leading-relaxed">
                                                                    <span className="font-semibold text-[#0f172a]">
                                                                        {c.profiles?.name || c.student_id || 'Student'}{' '}
                                                                    </span>
                                                                    <span className="text-[#475569]">{c.comment}</span>
                                                                </div>
                                                                {c.user_id === user?.id && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => deleteComment(c.id)}
                                                                        className="shrink-0 text-[#94a3b8] hover:text-red-500"
                                                                        aria-label="Delete comment"
                                                                    >
                                                                        <X size={13} strokeWidth={1.6} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ))}
                                                        <div className="flex gap-2 pt-1">
                                                            <input
                                                                type="text"
                                                                placeholder="Join the discussion..."
                                                                value={commentText[post.id] || ''}
                                                                onChange={e => setCommentText(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                                onKeyDown={e => e.key === 'Enter' && addComment(post.id)}
                                                                className="w-full rounded-xl border border-[#dbe5df] bg-white px-3.5 py-2 text-xs text-[#0f172a] outline-none sm:text-sm"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => addComment(post.id)}
                                                                className="eco-btn shrink-0 px-3.5 py-2"
                                                                aria-label="Send comment"
                                                            >
                                                                <Send size={14} strokeWidth={1.75} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="rounded-3xl border border-[#e7eee9] bg-white px-6 py-12 text-center shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
                            <p className="text-sm font-medium text-[#64748b]">
                                {searchQuery || feedFilter !== 'all' || topicFilter
                                    ? 'No polls or posts match your current filter.'
                                    : 'No polls or posts yet. Launch the first campus poll above.'}
                            </p>
                            {(searchQuery || feedFilter !== 'all' || topicFilter) && (
                                <button
                                    type="button"
                                    onClick={() => { setSearchQuery(''); setFeedFilter('all'); setTopicFilter('') }}
                                    className="mt-3 text-xs font-semibold text-[#065f46] hover:underline"
                                >
                                    Reset filters
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Voting Rail */}
                <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
                    {/* Your Voting Progress */}
                    <div className="rounded-3xl border border-[#e7eee9] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.035)]">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold text-[#0f172a]">Voting &amp; Participation</h2>
                            <span className="text-xs font-bold text-[#059669]">{participationPct}%</span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748b]">
                            You voted in {myVotedPollsCount} of {activePolls.length} campus polls
                        </p>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e8f0eb]">
                            <div
                                className="h-full rounded-full bg-[#059669] transition-all duration-300"
                                style={{ width: `${participationPct}%` }}
                            />
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                            {[
                                { label: 'Polls', value: activePolls.length },
                                { label: 'Poll Votes', value: totalVotesCast },
                                { label: 'Proposals', value: proposals.length },
                                { label: 'Upvotes', value: totalUpvotes }
                            ].map(stat => (
                                <div key={stat.label} className="rounded-2xl bg-[#f6faf7] p-3">
                                    <p className="text-xl font-bold text-[#065f46]">{stat.value}</p>
                                    <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">{stat.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Open Polls Checklist */}
                    {activePolls.length > 0 && (
                        <div className="rounded-3xl border border-[#e7eee9] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.035)]">
                            <h2 className="text-sm font-bold text-[#0f172a]">Open Campus Polls</h2>
                            <p className="mt-0.5 text-xs text-[#64748b]">Tap to jump and cast your vote</p>
                            <div className="mt-3.5 space-y-2.5">
                                {activePolls.slice(0, 5).map(poll => {
                                    const votes = poll.poll_votes?.length || 0
                                    const hasVoted = poll.poll_votes?.some(v => v.user_id === user?.id)
                                    const status = getPollStatus(poll.poll_ends_at)
                                    return (
                                        <button
                                            key={poll.id}
                                            type="button"
                                            onClick={() => jumpToPoll(poll.id)}
                                            className="w-full rounded-2xl border border-[#e7eee9] bg-[#fafdfb] p-3 text-left transition hover:border-[#86efac] hover:bg-[#f2fbf5]"
                                        >
                                            <p className="line-clamp-2 text-xs font-semibold text-[#0f172a]">
                                                {poll.poll_question}
                                            </p>
                                            <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                                <span className="text-[#64748b]">
                                                    {votes} {votes === 1 ? 'vote' : 'votes'} · {status.label}
                                                </span>
                                                <span className={`font-semibold ${hasVoted ? 'text-[#059669]' : 'text-amber-700'}`}>
                                                    {hasVoted ? 'Voted' : 'Pending'}
                                                </span>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* Topic Filters */}
                    <div className="rounded-3xl border border-[#e7eee9] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.035)]">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold text-[#0f172a]">Browse Topics</h2>
                            {topicFilter && (
                                <button
                                    type="button"
                                    onClick={() => setTopicFilter('')}
                                    className="text-xs font-semibold text-[#059669] hover:underline"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {TAGS.map(tag => {
                                const active = topicFilter.toLowerCase() === tag.toLowerCase()
                                return (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => setTopicFilter(prev => prev === tag ? '' : tag)}
                                        className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                            active
                                                ? 'bg-[#065f46] text-white'
                                                : 'bg-[#f4f7f5] text-[#475569] hover:bg-[#ecfdf5] hover:text-[#065f46]'
                                        }`}
                                    >
                                        {tag}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </aside>
            </div>

            {/* Image Lightbox Modal */}
            <Modal
                isOpen={!!lightbox}
                onClose={() => setLightbox(null)}
                title={lightbox ? `Photo by ${lightbox.author}` : 'Photo Preview'}
                size="lg"
            >
                {lightbox && (
                    <div className="space-y-3">
                        <div className="relative overflow-hidden rounded-xl bg-[#0f172a]/5">
                            <img
                                src={lightbox.images[lightbox.index]}
                                alt="Full view"
                                className="mx-auto max-h-[68vh] w-full object-contain"
                            />
                            {lightbox.images.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setLightbox(prev => ({
                                            ...prev,
                                            index: (prev.index - 1 + prev.images.length) % prev.images.length
                                        }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                                    >
                                        <ChevronLeft size={18} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setLightbox(prev => ({
                                            ...prev,
                                            index: (prev.index + 1) % prev.images.length
                                        }))}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                </>
                            )}
                        </div>
                        {lightbox.images.length > 1 && (
                            <p className="text-center text-xs font-medium text-[#64748b]">
                                Photo {lightbox.index + 1} of {lightbox.images.length}
                            </p>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    )
}
