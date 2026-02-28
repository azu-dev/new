#!/usr/bin/env node

const path = require('path')
const fs = require('fs')

// Load .env
function loadEnv() {
    const envPath = path.join(process.cwd(), '.env.local')
    if (!fs.existsSync(envPath)) {
        console.error('❌ .env.local not found')
        process.exit(1)
    }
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
    console.log('🔍 Checking rating_history entries...\n')
    
    // Get all users
    const { data: users } = await supabase
        .from('users')
        .select('id, name, rating')
        .order('rating', { ascending: false })
        .limit(5)
    
    for (const user of users) {
        console.log(`\n👤 ${user.name} (ID: ${user.id.slice(0, 8)}...)`)
        console.log(`   Current user.rating: ${user.rating}`)
        
        const { data: history } = await supabase
            .from('rating_history')
            .select('id, rating, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5)
        
        if (history && history.length > 0) {
            console.log(`   Latest 5 rating_history entries:`)
            history.forEach((h, i) => {
                const date = new Date(h.created_at).toLocaleDateString()
                const time = new Date(h.created_at).toLocaleTimeString()
                console.log(`     ${i+1}. rating: ${h.rating} (${date} ${time})`)
            })
        } else {
            console.log(`   ⚠️  No rating_history entries`)
        }
    }
}

check().catch(err => {
    console.error('❌ Error:', err.message)
    process.exit(1)
})
