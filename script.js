/* =========================================
   1. AUTHENTICATION LOGIC (Login & Signup)
   ========================================= */

// --- HANDLE SIGN UP ---
const signupForm = document.getElementById('signupForm');
const successModal = document.getElementById('successModal');

if (signupForm) {
    signupForm.addEventListener('submit', function(e) {
        e.preventDefault(); 
        const fullname = document.getElementById('fullname').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirm_password').value;

        if (password !== confirm) { alert("Passwords do not match!"); return; }

        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        if (users.some(user => user.email === email)) { alert("This email is already registered!"); return; }

        users.push({ fullname, email, password });
        localStorage.setItem('smartSaverUsers', JSON.stringify(users));

        if (successModal) { successModal.style.display = "flex"; }
        else { alert("Account created! Please log in."); window.location.href = 'index.html'; }
    });
}
function goToLogin() { window.location.href = 'index.html'; }

// --- HANDLE LOGIN ---
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        const validUser = users.find(user => user.email === email && user.password === password);

        if (validUser) {
            localStorage.setItem('currentUser', JSON.stringify(validUser));
            window.location.href = 'dashboard.html';
        } else {
            alert("Invalid email or password!");
        }
    });
}

/* =========================================
   2. DASHBOARD LOGIC
   ========================================= */

if (document.getElementById('goalsContainer')) {
    // A. CHECK SECURITY
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) { alert("You must log in first!"); window.location.href = 'index.html'; }

    // B. SET UP STORAGE KEYS
    const goalsKey = `goals_${currentUser.email}`;
    const historyKey = `history_${currentUser.email}`; 
    const spentKey = `spent_${currentUser.email}`;     
    const spentHistoryKey = `spentHist_${currentUser.email}`; // NEW: Tracks history of spending over time

    // C. DOM Elements
    const goalsContainer = document.getElementById('goalsContainer');
    const modal = document.getElementById('addGoalModal');
    const openBtn = document.getElementById('openModalBtn');
    const closeBtn = document.getElementById('closeModalBtn');
    const goalForm = document.getElementById('goalForm');
    const congratsModal = document.getElementById('congratsModal');

    // D. MODAL LOGIC
    openBtn.onclick = () => modal.style.display = "flex";
    closeBtn.onclick = () => modal.style.display = "none";
    window.onclick = (event) => { 
        if (event.target == modal) modal.style.display = "none"; 
        if (event.target == document.getElementById('quizModal')) closeQuiz();
        if (event.target == congratsModal) congratsModal.style.display = "none";
    };

    // E. LOAD DATA
    let goals = JSON.parse(localStorage.getItem(goalsKey)) || [];
    let balanceHistory = JSON.parse(localStorage.getItem(historyKey)) || []; 
    let totalSpentAmount = parseFloat(localStorage.getItem(spentKey)) || 0;
    let spendingHistory = JSON.parse(localStorage.getItem(spentHistoryKey)) || [];
    
    renderGoals();
    trackSavingsHistory(); 
    trackSpendingHistory();

    // F. CREATE GOAL
    goalForm.addEventListener('submit', function(e) {
        e.preventDefault(); 
        const name = document.getElementById('goalName').value;
        const target = parseFloat(document.getElementById('targetAmount').value);
        const current = parseFloat(document.getElementById('currentAmount').value);

        goals.push({ id: Date.now(), name, target, current, completed: (current >= target) });
        
        saveGoalData();
        trackSavingsHistory();
        
        goalForm.reset();
        modal.style.display = "none"; 
    });

    // G. HELPER FUNCTIONS
    function saveGoalData() {
        localStorage.setItem(goalsKey, JSON.stringify(goals));
        renderGoals();
    }

    // Records savings data and draws the green chart
    function trackSavingsHistory() {
        const totalSavings = goals.reduce((sum, goal) => sum + goal.current, 0);
        
        const savedEl = document.getElementById('totalSavedEl');
        if(savedEl) savedEl.innerText = '₱' + totalSavings.toLocaleString();

        const now = new Date();
        const dateStr = now.toLocaleDateString() + ' ' + now.getHours() + ':' + now.getMinutes();
        
        balanceHistory.push({ label: dateStr, value: totalSavings });
        if(balanceHistory.length > 20) balanceHistory.shift(); 

        localStorage.setItem(historyKey, JSON.stringify(balanceHistory));
        drawLineChart('savingsChart', balanceHistory, '#10b981', 'rgba(16, 185, 129, 0.1)', 'Save money to build chart!');
    }

    // Records spending data and draws the orange chart
    function trackSpendingHistory() {
        const spentEl = document.getElementById('totalSpentEl');
        if(spentEl) spentEl.innerText = '₱' + totalSpentAmount.toLocaleString();

        const now = new Date();
        const dateStr = now.toLocaleDateString() + ' ' + now.getHours() + ':' + now.getMinutes();
        
        spendingHistory.push({ label: dateStr, value: totalSpentAmount });
        if(spendingHistory.length > 20) spendingHistory.shift(); 

        localStorage.setItem(spentHistoryKey, JSON.stringify(spendingHistory));
        drawLineChart('spendingChart', spendingHistory, '#f59e0b', 'rgba(245, 158, 11, 0.1)', 'Spend money to build chart!');
    }

    function renderGoals() {
        goalsContainer.innerHTML = ''; 
        if (goals.length === 0) {
            goalsContainer.innerHTML = `
                <div style="text-align:center; padding: 2rem; color:var(--text-muted);">
                    <p>Hi ${currentUser.fullname}! No goals yet. Click the button above.</p>
                </div>`;
            return;
        }

        goals.forEach(goal => {
            let percent = (goal.current / goal.target) * 100;
            if(percent > 100) percent = 100;
            
            let displayPercent = percent > 0 ? Math.round(percent) + '%' : '';

            const card = document.createElement('div');
            card.classList.add('goal-card');
            if(goal.completed) card.classList.add('completed');
            
            card.innerHTML = `
                <button class="btn-delete" onclick="deleteGoal(${goal.id})">&times;</button>
                <div class="goal-header">
                    <span class="goal-title">${goal.name}</span>
                    <span class="goal-amount">₱${goal.current.toLocaleString()} / ₱${goal.target.toLocaleString()}</span>
                </div>
                
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${percent}%;">
                        ${displayPercent}
                    </div>
                </div>

                <div class="card-actions">
                    <button class="btn-action btn-deposit" onclick="addFunds(${goal.id})">+ Add</button>
                    <button class="btn-action btn-withdraw" onclick="withdrawFunds(${goal.id})">- Spend</button>
                    <button class="btn-action btn-edit" onclick="editGoal(${goal.id})">✎ Edit</button>
                </div>
            `;
            goalsContainer.appendChild(card);
        });
    }

    // H. ACTIONS
    window.addFunds = function(id) {
        const amountStr = prompt("How much money do you want to add?");
        const amount = parseFloat(amountStr);
        if (!isNaN(amount) && amount > 0) {
            const goal = goals.find(g => g.id === id);
            goal.current += amount; 
            
            if (goal.current >= goal.target && !goal.completed) {
                goal.completed = true;
                showCongrats(goal.name);
            }
            saveGoalData();
            trackSavingsHistory();
        }
    }

    window.withdrawFunds = function(id) {
        const amountStr = prompt("How much do you need to spend/withdraw?");
        const amount = parseFloat(amountStr);
        if (!isNaN(amount) && amount > 0) {
            const goal = goals.find(g => g.id === id);
            
            if (goal.current < amount) {
                alert("Not enough savings in this goal!");
                return;
            }
            
            goal.current -= amount;
            if (goal.current < goal.target) goal.completed = false;

            // Track the spent amount
            totalSpentAmount += amount;
            localStorage.setItem(spentKey, totalSpentAmount);

            saveGoalData();
            trackSavingsHistory();
            trackSpendingHistory(); // Updates the spending chart
        }
    }

    window.editGoal = function(id) {
        const goal = goals.find(g => g.id === id);
        const newName = prompt("Edit Goal Name:", goal.name);
        if (newName) {
            goal.name = newName;
            saveGoalData();
        }
    }

    window.deleteGoal = function(id) {
        if(confirm('Delete this goal?')) {
            goals = goals.filter(goal => goal.id !== id);
            saveGoalData();
            trackSavingsHistory(); 
        }
    }

    // CONGRATS POPUP
    function showCongrats(goalName) {
        const text = document.getElementById('congratsText');
        text.innerText = `You reached your target for "${goalName}"! Amazing work!`;
        congratsModal.style.display = "flex";
    }
    window.closeCongrats = function() { congratsModal.style.display = "none"; }

    // GENERIC CHART LOGIC
    function drawLineChart(canvasId, dataHistory, strokeColor, fillColor, emptyText) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        const width = rect.width;
        const height = rect.height;

        ctx.clearRect(0, 0, width, height);
        ctx.strokeStyle = strokeColor; 
        ctx.lineWidth = 3;
        ctx.fillStyle = fillColor; 

        if (dataHistory.length < 2) {
            ctx.font = "14px Arial";
            ctx.fillStyle = "#9ca3af";
            ctx.textAlign = "center";
            ctx.fillText(emptyText, width/2, height/2);
            return;
        }

        const values = dataHistory.map(h => h.value);
        const maxVal = Math.max(...values, 100); 

        ctx.beginPath();
        const stepX = width / (dataHistory.length - 1);
        
        dataHistory.forEach((point, index) => {
            const x = index * stepX;
            const y = height - ((point.value / maxVal) * (height - 20)) - 10; 

            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
    }

    // --- I. QUIZ LOGIC ---
    const quizModal = document.getElementById('quizModal');
    const openQuizBtn = document.getElementById('openQuizBtn');
    const closeQuizBtn = document.getElementById('closeQuizBtn');
    
    if(openQuizBtn) openQuizBtn.onclick = () => { resetQuiz(); quizModal.style.display = "flex"; };
    if(closeQuizBtn) closeQuizBtn.onclick = () => closeQuiz();
    
    let userAnswers = [];
    window.nextQuizStep = function(currentStep, answer) {
        userAnswers.push(answer);
        document.getElementById(`step${currentStep}`).style.display = "none";
        document.getElementById(`step${currentStep + 1}`).style.display = "block";
    }
    window.finishQuiz = function(answer) {
        userAnswers.push(answer);
        document.getElementById('step3').style.display = "none";
        generateAdvice();
        document.getElementById('quizResult').style.display = "block";
    }
    function generateAdvice() {
        const adviceList = document.getElementById('adviceList');
        adviceList.innerHTML = ''; 
        if (userAnswers[0] === 'A' || userAnswers[0] === 'B') {
            adviceList.innerHTML += `<li><strong>Meal Prep:</strong> Packing lunch saves thousands per month!</li>`;
        } else {
            adviceList.innerHTML += `<li><strong>Meal Prep:</strong> Great job packing your own lunches!</li>`;
        }
        if (userAnswers[1] === 'A' || userAnswers[1] === 'B') {
            adviceList.innerHTML += `<li><strong>Hobbies:</strong> Set up a 'Gaming/Tech' sinking fund goal.</li>`;
        } else {
            adviceList.innerHTML += `<li><strong>Hobbies:</strong> You have great discipline!</li>`;
        }
        if (userAnswers[2] === 'A' || userAnswers[2] === 'B') {
            adviceList.innerHTML += `<li><strong>Habit:</strong> Pay yourself first—save immediately</li>`;
        } else {
            adviceList.innerHTML += `<li><strong>Habit:</strong> Excellent habit! Saving first is key.</li>`;
        }
    }
    window.closeQuiz = function() { quizModal.style.display = "none"; }
    function resetQuiz() {
        userAnswers = [];
        document.getElementById('step1').style.display = "block";
        document.getElementById('step2').style.display = "none";
        document.getElementById('step3').style.display = "none";
        document.getElementById('quizResult').style.display = "none";
    }
}

// LOGOUT
function logout() {
    localStorage.removeItem('currentUser');
    alert("You have been logged out!");
}

/* =========================================
   3. PASSWORD RECOVERY LOGIC
   ========================================= */
const forgotForm = document.getElementById('forgotForm');
if (forgotForm) {
    forgotForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        if (users.some(user => user.email === email)) {
            localStorage.setItem('resetEmail', email);
            alert("Account found! Redirecting...");
            window.location.href = 'reset.html';
        } else { alert("No account found."); }
    });
}
const resetForm = document.getElementById('resetForm');
if (resetForm) {
    resetForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmPassword').value;
        const targetEmail = localStorage.getItem('resetEmail');
        if (!targetEmail) { alert("Error. Start over."); window.location.href = 'forgot.html'; return; }
        if (newPass !== confirmPass) { alert("Passwords do not match!"); return; }
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        const userIndex = users.findIndex(user => user.email === targetEmail);
        if (userIndex !== -1) {
            users[userIndex].password = newPass;
            localStorage.setItem('smartSaverUsers', JSON.stringify(users));
            localStorage.removeItem('resetEmail');
            alert("Password updated! Log in.");
            window.location.href = 'index.html';
        } else { alert("User not found."); }
    });
}