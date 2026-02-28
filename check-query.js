#!/usr/bin/env node
const path = require('path')
const fs = require('fs')

function loadEnv() {
    const envPath = path.join(process.cwd(), '.env.local')
    const envContent = fs.readFileSync(envPath, 'utf-8')
    const lines = envContent.split('\n')
    lines.forEach((line) => {
        if (!line.trim() || line.trim().startsWith('#')) return
        const eqIdx = line.indexOf('=')
        if (eqIdx === -1) return
        const key = line.substring(0, eqIdx).trim()
        let value = line.substring(eqIdx + 1).trim()
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
        }
        if (!process.env[key]) {
            process.env[key] = value
        }
    })
}

loadEnv()

const { createClient } = require('@supabase/supabase-js')
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function check() {
    // Get the user
    const { data: user } = await supabase
        .from('users')
        .select('id, name, rating')
        .eq('name', 'ksriharshit3')
        .single()
    
    console.log(`\n👤 User: ${user.name}`)
    console.log(`   Current rating: ${user.rating}\n`)
    
    // Count total entries
    const { data: allHistory } = await supabase
        .from('rating_history')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id)
    
    console.log(`📊 Total rating_history entries: ${allHistory.length}`)
    
    // Simulate the exact query from the page
    console.log(`\n🔍 Simulating query: .order('created_at', { ascending: false }).limit(60)`)
    const { data: queryResult } = await supabase
        .from('rating_history')
        .select('id, rating, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(60)
    
    console.log(`   Returns ${queryResult.length} entries`)
    console.log(`\n   First 5 (as returned - newest first):`)
    queryResult.slice(0, 5).forEach((h, i) => {
        const date = new Date(h.created_at).toLocaleDateString()
        const time = new Date(h.created_at).toLocaleTimeString()
        console.log(`     ${i+1}. rating: ${h.rating} (${date} ${time})`)
    })
    
    console.log(`\n   Last 5 (as returned - oldest in the 60):`)
    queryResult.slice(-5).forEach((h, i) => {
        const date = new Date(h.created_at).toLocaleDateString()
        const time = new Date(h.created_at).toLocaleTimeString()
        console.log(`     ${queryResult.length - 4 + i}. rating: ${h.rating} (${date} ${time})`)
    })
    
    // After reverse
    const reversed = [...queryResult].reverse()
    console.log(`\n   After .reverse() - first 5 (oldest first):`)
    reversed.slice(0, 5).forEach((h, i) => {
        const date = new Date(h.created_at).toLocaleDateString()
        const time = new Date(h.created_at).toLocaleTimeString()
        console.log(`     ${i+1}. rating: ${h.rating} (${date} ${time})`)
    })
    
    console.log(`\n   After .reverse() - last 5 (newest last):`)
    reversed.slice(-5).forEach((h, i) => {
        const date = new Date(h.created_at).toLocaleDateString()
        const time = new Date(h.created_at).toLocaleTimeString()
        console.log(`     ${reversed.length - 4 + i}. rating: ${h.rating} (${date} ${time})`)
    })
}

check().catch(err => {
    console.error('❌ Error:', err.message)
    process.exit(1)
})
