/**
 * EcoTips — Rule-based personalized suggestions
 * Analyzes last 7 days of CO2 logs to provide tips
 */

const TIPS_DATABASE = {
    highTransport: [
        "Try walking for campus distances under 2 km to earn bonus EcoPoints.",
        "Campus cycling is a quick way to keep daily commutes green.",
        "Group campus errands together to cut down extra trips.",
        "Start a carpool group with classmates who live nearby.",
    ],
    highFood: [
        "Try Meatless Mondays at the campus dining hall once a week.",
        "Bring your own reusable steel container or bottle to the canteen.",
        "Cook or share meals in batches to reduce food and packaging waste.",
    ],
    highElectricity: [
        "Switch off room and lab lights before heading out.",
        "Use battery-saver mode on your laptop when studying in the library.",
        "In mild weather, open windows instead of running the AC.",
        "Unplug chargers once your devices finish charging.",
    ],
    lowWaste: [
        "Keep separate dry and wet waste bins in your hostel room.",
        "Compost food scraps at campus composting drop points.",
        "Reuse shipping boxes and carry a cloth bag to the campus store.",
    ],
    general: [
        "Every small sustainability habit adds up across the campus community.",
        "Vote on active campus sustainability polls in the Community Feed.",
        "Join campus drives and vote on polls to earn EcoPoints.",
        "Share your sustainability updates on the feed to inspire peers.",
        "Join an upcoming Eco Drive by scanning the check-in QR code.",
        "Check GreenSwap before buying new textbooks or supplies.",
    ],
}

/**
 * Generate personalized tips based on recent activity logs
 * @param {Array} recentLogs - Recent activity entries
 * @returns {Array<string>} - 3 personalized tip strings
 */
export function generateEcoTips(recentLogs = []) {
    const tips = []

    if (!recentLogs || recentLogs.length === 0) {
        tips.push("Start participating in eco drives and campus polls to unlock tailored eco-tips.")
        tips.push(TIPS_DATABASE.general[0])
        tips.push(TIPS_DATABASE.general[4])
        return tips
    }

    // Analyze patterns
    const transportLogs = recentLogs.filter(l => l.category === 'transport')
    const foodLogs = recentLogs.filter(l => l.category === 'food')
    const electricityLogs = recentLogs.filter(l => l.category === 'electricity')
    const wasteLogs = recentLogs.filter(l => l.category === 'waste')

    const totalTransportCO2 = transportLogs.reduce((s, l) => s + Number(l.co2_kg || 0), 0)
    const totalFoodCO2 = foodLogs.reduce((s, l) => s + Number(l.co2_kg || 0), 0)
    const totalElecCO2 = electricityLogs.reduce((s, l) => s + Number(l.co2_kg || 0), 0)

    // Pick relevant tips
    if (totalTransportCO2 > 2) {
        tips.push(randomPick(TIPS_DATABASE.highTransport))
    }
    if (totalFoodCO2 > 5) {
        tips.push(randomPick(TIPS_DATABASE.highFood))
    }
    if (totalElecCO2 > 1) {
        tips.push(randomPick(TIPS_DATABASE.highElectricity))
    }
    if (wasteLogs.length === 0) {
        tips.push(randomPick(TIPS_DATABASE.lowWaste))
    }

    // Fill remaining with general tips
    while (tips.length < 3) {
        const tip = randomPick(TIPS_DATABASE.general)
        if (!tips.includes(tip)) tips.push(tip)
    }

    return tips.slice(0, 3)
}

function randomPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Optional: Call AI API for more personalized tips
 */
export async function generateAITips(recentLogs) {
    const apiKey = import.meta.env.VITE_AI_API_KEY
    if (!apiKey) return generateEcoTips(recentLogs)

    try {
        const totalCO2 = recentLogs.reduce((s, l) => s + Number(l.co2_kg || 0), 0)
        const categories = recentLogs.map(l => l.category).filter(Boolean)
        const prompt = `Given a college student who emitted ${totalCO2.toFixed(1)} kg CO2 this week from activities: ${[...new Set(categories)].join(', ')}. Give 3 short, actionable sustainability tips. Format as a JSON array of strings.`

        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=' + apiKey, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        })
        const data = await response.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
        const parsed = JSON.parse(text.replace(/```json\n?|\n?```/g, ''))
        if (Array.isArray(parsed) && parsed.length >= 3) return parsed.slice(0, 3)
    } catch {
        // Silently fallback
    }

    return generateEcoTips(recentLogs)
}
