// ================================================================
// SUPABASE CONFIG
// ================================================================
const SUPABASE_URL = 'https://nlkplbkplkoaelkmjotv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_8eyvuROLl1cVLY9lPc19dg_MUg7hvKf';

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ================================================================
// VARIABLES
// ================================================================
let currentUser = null;
let generatedOTP = null;
let otpVerified = false;
let paid = false;
let matchUpdateInterval = null;

// ================================================================
// MATCH DATA (Auto-update)
// ================================================================
let matchesData = {
    yesterday: [
        { teams: 'Arsenal 2 - 1 Chelsea', status: 'done', tick: '✅' },
        { teams: 'Liverpool 0 - 0 Man City', status: 'done', tick: '✅' }
    ],
    today: [
        { teams: 'Bayern Munich vs PSG', status: 'active', tick: '🔴' },
        { teams: 'Inter vs AC Milan', status: 'active', tick: '🔴' }
    ],
    tomorrow: [
        { teams: 'Atletico Madrid vs Sevilla', status: 'pending', tick: '⏳' },
        { teams: 'Napoli vs Roma', status: 'pending', tick: '⏳' }
    ]
};

function renderMatches() {
    const statusMap = { done: 'status-done', active: 'status-active', lost: 'status-lost', pending: 'status-pending' };
    ['yesterday', 'today', 'tomorrow'].forEach(day => {
        const container = document.getElementById(day + 'Matches');
        if (!container) return;
        let html = '';
        matchesData[day].forEach((m, index) => {
            html += `<div class="match-item">
                <span>${m.teams}</span>
                <span>
                    <span class="status ${statusMap[m.status]}">${m.status}</span>
                    <span>${m.tick}</span>
                </span>
                <button onclick="deleteMatch('${day}', ${index})" style="background:#e74c3c;color:#fff;border:none;border-radius:30px;padding:4px 12px;cursor:pointer;font-size:0.7rem;">🗑️</button>
            </div>`;
        });
        container.innerHTML = html;
    });
}

function deleteMatch(day, index) {
    if (!currentUser || !currentUser.is_admin) return alert('Not admin!');
    if (!confirm('Delete match?')) return;
    matchesData[day].splice(index, 1);
    renderMatches();
}

function autoUpdateMatches() {
    if (matchUpdateInterval) clearInterval(matchUpdateInterval);
    matchUpdateInterval = setInterval(() => {
        const teams = ['Real Madrid vs Barcelona', 'PSG vs Man City', 'AC Milan vs Juventus', 'Dortmund vs Bayern'];
        matchesData.today = matchesData.today.map(() => ({
            teams: teams[Math.floor(Math.random() * teams.length)],
            status: ['active','pending','done'][Math.floor(Math.random()*3)],
            tick: ['🔴','⏳','✅'][Math.floor(Math.random()*3)]
        }));
        renderMatches();
    }, 30000);
}

// ================================================================
// PAYMENT (Inakubali "KILO" au chochote)
// ================================================================
function verifyPayment() {
    const ref = document.getElementById('paymentRef').value.trim();
    const msg = document.getElementById('paymentMsg');
    if (!ref) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter reference!';
        return;
    }
    paid = true;
    msg.className = 'message success';
    msg.textContent = '✅ Payment verified! Register now.';
    document.getElementById('paymentPage').classList.add('hidden');
    document.getElementById('authPage').classList.remove('hidden');
}

// ================================================================
// TABS
// ================================================================
function switchTab(tab) {
    document.querySelectorAll('#authPage .tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    if (tab === 'login') {
        document.querySelector('#authPage .tab-btn:first-child').classList.add('active');
        document.getElementById('loginForm').classList.remove('hidden');
    } else {
        document.querySelector('#authPage .tab-btn:last-child').classList.add('active');
        document.getElementById('registerForm').classList.remove('hidden');
    }
    document.getElementById('loginMessage').textContent = '';
    document.getElementById('registerMessage').textContent = '';
}

// ================================================================
// OTP (Simulated)
// ================================================================
function sendOTP() {
    const phone = document.getElementById('regPhone').value.trim();
    const msg = document.getElementById('registerMessage');
    if (!phone) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter phone number!';
        return;
    }
    generatedOTP = Math.floor(100000 + Math.random() * 900000);
    document.getElementById('otpDisplay').classList.remove('hidden');
    document.getElementById('otpCode').textContent = generatedOTP;
    msg.className = 'message success';
    msg.textContent = '✅ OTP sent (simulated). Check above.';
}

function verifyOTP() {
    const otp = document.getElementById('otpInput').value.trim();
    const msg = document.getElementById('registerMessage');
    if (otp == generatedOTP) {
        otpVerified = true;
        msg.className = 'message success';
        msg.textContent = '✅ OTP verified! Register now.';
    } else {
        msg.className = 'message error';
        msg.textContent = '❌ Invalid OTP!';
    }
}

// ================================================================
// REGISTER
// ================================================================
async function registerUser() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const msg = document.getElementById('registerMessage');

    if (!username || !password) {
        msg.className = 'message error';
        msg.textContent = '❌ Username and password required!';
        return;
    }
    if (password.length < 4) {
        msg.className = 'message error';
        msg.textContent = '❌ Password 4+ chars!';
        return;
    }
    if (!otpVerified) {
        msg.className = 'message error';
        msg.textContent = '❌ Verify OTP first!';
        return;
    }
    if (!paid) {
        msg.className = 'message error';
        msg.textContent = '❌ Pay first!';
        return;
    }

    try {
        const { data: existingUser } = await sb
            .from('users')
            .select('username')
            .eq('username', username);
        if (existingUser && existingUser.length > 0) {
            msg.className = 'message error';
            msg.textContent = '❌ Username taken!';
            return;
        }

        const { error } = await sb
            .from('users')
            .insert([{ username, email, phone: phone || null, password, is_admin: false, paid: true }]);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        msg.className = 'message success';
        msg.textContent = '✅ Registration successful! Login now.';
        otpVerified = false;
        document.getElementById('otpDisplay').classList.add('hidden');
        document.getElementById('otpInput').value = '';
        setTimeout(() => {
            switchTab('login');
            msg.textContent = '';
        }, 1500);
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// LOGIN
// ================================================================
async function loginUser() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const msg = document.getElementById('loginMessage');

    if (!username || !password) {
        msg.className = 'message error';
        msg.textContent = '❌ Username and password required!';
        return;
    }

    if (username === 'Twizzy' && password === 'admin123') {
        currentUser = { username: 'Twizzy', is_admin: true };
        showDashboard();
        msg.textContent = '';
        return;
    }

    try {
        const { data, error } = await sb
            .from('users')
            .select('*')
            .eq('username', username)
            .eq('password', password);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        if (data && data.length > 0) {
            currentUser = data[0];
            showDashboard();
            msg.textContent = '';
        } else {
            msg.className = 'message error';
            msg.textContent = '❌ Invalid username or password!';
        }
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// DASHBOARD
// ================================================================
function showDashboard() {
    document.getElementById('paymentPage').classList.add('hidden');
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('dashboardPage').classList.remove('hidden');

    document.getElementById('dashUsername').textContent = currentUser.username;

    const badge = document.getElementById('dashBadge');
    if (currentUser.is_admin) {
        badge.textContent = '👑 Admin';
        badge.style.background = '#e74c3c';
        badge.style.color = '#fff';
        document.getElementById('adminForm').classList.remove('hidden');
        document.getElementById('adminManagementBox').classList.remove('hidden');
        const isOwner = currentUser.username === 'Twizzy';
        document.getElementById('inviteUsername').disabled = !isOwner;
        document.getElementById('removeUsername').disabled = !isOwner;
        document.getElementById('ownerName').textContent = isOwner ? 'Twizzy 👑 (Owner)' : 'Twizzy (Owner)';
        loadAdminList();
    } else {
        badge.textContent = '🧑 User';
        badge.style.background = '#f0a500';
        badge.style.color = '#000';
        document.getElementById('adminForm').classList.add('hidden');
        document.getElementById('adminManagementBox').classList.add('hidden');
    }

    renderMatches();
    loadPredictions();
    autoUpdateMatches();
}

// ================================================================
// ADMIN LIST
// ================================================================
async function loadAdminList() {
    const container = document.getElementById('adminList');
    if (!container) return;
    container.innerHTML = '<p style="color:#888;">Loading...</p>';

    try {
        const { data, error } = await sb
            .from('users')
            .select('username, is_admin')
            .eq('is_admin', true);

        if (error) {
            container.innerHTML = '<p style="color:#e74c3c;">Error loading admins.</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="color:#888;">No admins found.</p>';
            return;
        }

        let html = '';
        data.forEach(user => {
            const isOwner = user.username === 'Twizzy' ? '👑 (Owner)' : '';
            html += `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                <span style="color:#f0a500;">${user.username} ${isOwner}</span>
            </div>`;
        });
        container.innerHTML = html;
    } catch (e) {
        container.innerHTML = '<p style="color:#e74c3c;">Error loading admins.</p>';
    }
}

// ================================================================
// INVITE ADMIN
// ================================================================
async function inviteAdmin() {
    if (!currentUser || currentUser.username !== 'Twizzy') {
        alert('Only the Owner (Twizzy) can invite admins!');
        return;
    }

    const username = document.getElementById('inviteUsername').value.trim();
    const msg = document.getElementById('inviteMsg');

    if (!username) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter username!';
        return;
    }

    try {
        const { data, error } = await sb
            .from('users')
            .select('*')
            .eq('username', username);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        if (!data || data.length === 0) {
            msg.className = 'message error';
            msg.textContent = '❌ User not found!';
            return;
        }

        const user = data[0];
        if (user.is_admin) {
            msg.className = 'message error';
            msg.textContent = '⚠️ User is already an Admin!';
            return;
        }

        const { error: updateError } = await sb
            .from('users')
            .update({ is_admin: true })
            .eq('username', username);

        if (updateError) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + updateError.message;
            return;
        }

        msg.className = 'message success';
        msg.textContent = '✅ ' + username + ' is now an Admin!';
        document.getElementById('inviteUsername').value = '';
        loadAdminList();
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// REMOVE ADMIN
// ================================================================
async function removeAdmin() {
    if (!currentUser || currentUser.username !== 'Twizzy') {
        alert('Only the Owner (Twizzy) can remove admins!');
        return;
    }

    const username = document.getElementById('removeUsername').value.trim();
    const msg = document.getElementById('removeMsg');

    if (!username) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter username!';
        return;
    }

    if (username === 'Twizzy') {
        msg.className = 'message error';
        msg.textContent = '❌ Cannot remove Owner!';
        return;
    }

    try {
        const { data, error } = await sb
            .from('users')
            .select('*')
            .eq('username', username);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        if (!data || data.length === 0) {
            msg.className = 'message error';
            msg.textContent = '❌ User not found!';
            return;
        }

        const user = data[0];
        if (!user.is_admin) {
            msg.className = 'message error';
            msg.textContent = '⚠️ User is not an Admin!';
            return;
        }

        const { error: updateError } = await sb
            .from('users')
            .update({ is_admin: false })
            .eq('username', username);

        if (updateError) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + updateError.message;
            return;
        }

        msg.className = 'message success';
        msg.textContent = '✅ ' + username + ' is no longer an Admin!';
        document.getElementById('removeUsername').value = '';
        loadAdminList();
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// PREDICTIONS
// ================================================================
async function loadPredictions() {
    const container = document.getElementById('predictionList');
    if (!container) return;
    container.innerHTML = '<p style="color:#888;">Loading...</p>';

    try {
        const { data, error } = await sb
            .from('predictions')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            container.innerHTML = '<p style="color:#e74c3c;">Error: ' + error.message + '</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="color:#888;">No predictions yet.</p>';
            return;
        }

        let html = '';
        data.forEach(p => {
            html += `<div style="background:rgba(255,255,255,0.05);padding:12px;border-radius:8px;margin-bottom:10px;border-left:4px solid #f0a500;">
                <div><span style="font-weight:bold;color:#f0a500;">${p.match}</span> <span style="float:right;color:#888;font-size:0.7rem;">${p.time}</span></div>
                <span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#2a2a5a;color:#ddd;">${p.market}</span>
                <span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#f0a500;color:#000;">${p.result}</span>
                <div style="color:#ddd;margin-top:6px;">${p.description}</div>
                <div style="color:#888;font-size:0.65rem;">By: ${p.author}</div>
            </div>`;
        });
        container.innerHTML = html;
    } catch (e) {
        container.innerHTML = '<p style="color:#e74c3c;">Error loading predictions.</p>';
    }
}

async function addPrediction() {
    if (!currentUser || !currentUser.is_admin) {
        alert('You are not an Admin!');
        return;
    }

    const match = document.getElementById('matchInput').value.trim();
    const market = document.getElementById('marketSelect').value;
    const result = document.getElementById('resultSelect').value;
    const desc = document.getElementById('predDesc').value.trim();
    const msg = document.getElementById('predMsg');

    if (!match || !desc) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter match and description!';
        return;
    }

    try {
        const { error } = await sb
            .from('predictions')
            .insert([{
                match,
                market,
                result,
                description: desc,
                author: currentUser.username,
                time: new Date().toLocaleString()
            }]);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        document.getElementById('matchInput').value = '';
        document.getElementById('predDesc').value = '';
        msg.className = 'message success';
        msg.textContent = '✅ Prediction published!';
        loadPredictions();
        setTimeout(() => msg.textContent = '', 2000);
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// LOGOUT
// ================================================================
function logoutUser() {
    currentUser = null;
    if (matchUpdateInterval) clearInterval(matchUpdateInterval);
    document.getElementById('dashboardPage').classList.add('hidden');
 