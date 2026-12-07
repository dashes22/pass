(function() {
    // Получаем элементы формы входа
    const loginInput = document.getElementById('loginInput');
    const passwordInput = document.getElementById('passwordInput');
    const confirmPasswordInput = document.getElementById('confirmPasswordInput');
    const confirmPasswordField = document.getElementById('confirmPasswordField');
    const registerBtn = document.getElementById('registerBtn');
    const loginBtn = document.getElementById('loginBtn');
    const statusMsg = document.getElementById('statusMessage');
    
    // Получаем элементы для профиля
    const authBlock = document.getElementById('authBlock');
    const profileBlock = document.getElementById('profileBlock');
    const userLoginDisplay = document.getElementById('userLoginDisplay');
    const logoutBtn = document.getElementById('logoutBtn');

    let statusTimeout = null;

    // --- БЛОК РАБОТЫ С ТОКЕНАМИ ---
    async function refreshAccessToken() {
        try {
            const response = await fetch('http://localhost:3000/refresh', {
                method: 'POST',
                credentials: 'include' 
            });
            const data = await response.json();
            if (data.success && data.accessToken) {
                localStorage.setItem('accessToken', data.accessToken);
                return data.accessToken;
            }
            return null;
        } catch (error) {
            return null;
        }
    }

    async function fetchWithAuth(url, options = {}) {
        let accessToken = localStorage.getItem('accessToken');
        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${accessToken}`
        };
        options.credentials = 'include';

        let response = await fetch(url, options);

        if (response.status === 401) {
            const newToken = await refreshAccessToken();
            if (newToken) {
                options.headers['Authorization'] = `Bearer ${newToken}`;
                response = await fetch(url, options);
            } else {
                localStorage.removeItem('accessToken');
            }
        }
        return response;
    }

    // --- UI ---
    function setStatus(text, isError) {
        if (statusTimeout) clearTimeout(statusTimeout);
        statusMsg.textContent = text;
        statusMsg.style.color = isError ? '#d32f2f' : '#2e7d32';
        statusTimeout = setTimeout(() => {
            statusMsg.textContent = '';
            statusMsg.style.color = '#2a7de1';
        }, 4000);
    }

    function showConfirmPasswordField() {
        if (confirmPasswordField) confirmPasswordField.style.display = 'block';
    }

    function hideConfirmPasswordField() {
        if (confirmPasswordField) confirmPasswordField.style.display = 'none';
        if (confirmPasswordInput) confirmPasswordInput.value = '';
    }

    // --- ЛОГИКА ВХОДА/РЕГИСТРАЦИИ ---
    async function sendRequest(action, login, password) {
        try {
            const response = await fetch('http://localhost:3000/' + action, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ login: login, password: password })
            });
            const data = await response.json();
            
            if (data.success) {
                setStatus(data.message, false);
                loginInput.value = '';
                passwordInput.value = '';
                
                if (action === 'register') {
                    hideConfirmPasswordField();
                } else if (action === 'login') {
                    localStorage.setItem('accessToken', data.accessToken);
                    // Перезагружаем страницу, чтобы сработала проверка при загрузке
                    setTimeout(() => window.location.reload(), 500);
                }
            } else {
                setStatus(data.message, true);
            }
        } catch (error) {
            setStatus('Ошибка соединения с сервером', true);
        }
    }

    function handleLogin() {
        const login = loginInput.value.trim();
        const password = passwordInput.value.trim();
        if (!login || !password) return setStatus('Заполните оба поля', true);
        hideConfirmPasswordField();
        sendRequest('login', login, password);
    }

    async function handleRegister() {
        const login = loginInput.value.trim();
        const password = passwordInput.value.trim();
        if (!login || !password) return setStatus('Заполните оба поля', true);
        if (login.length < 3) return setStatus('Логин должен содержать минимум 3 символа', true);
        
        if (confirmPasswordField && confirmPasswordField.style.display === 'none') {
            const available = await fetch('http://localhost:3000/check-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ login: login })
            }).then(r => r.json()).then(d => d.success && d.available === true);
            
            if (!available) return setStatus('Пользователь с таким логином уже существует', true);
            showConfirmPasswordField();
            setStatus('Логин свободен. Повторите пароль для подтверждения', false);
            return;
        }
        const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value.trim() : '';
        if (password !== confirmPassword) return setStatus('Пароли не совпадают', true);
        
        sendRequest('register', login, password);
    }

    // --- ОБРАБОТЧИКИ ---
    loginBtn.addEventListener('click', handleLogin);
    registerBtn.addEventListener('click', handleRegister);

    loginInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleLogin(); } });
    passwordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleLogin(); } });
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleRegister(); } });
    }
    loginInput.addEventListener('input', () => {
        if (confirmPasswordField && confirmPasswordField.style.display !== 'none') hideConfirmPasswordField();
    });

    // Обработчик кнопки "Выйти"
    logoutBtn.addEventListener('click', async () => {
        try {
            await fetch('http://localhost:3000/logout', { method: 'POST', credentials: 'include' });
            localStorage.removeItem('accessToken');
            window.location.reload();
        } catch (error) {
            console.error('Ошибка при выходе', error);
        }
    });

    // =========================================================
    // ПРОВЕРКА АВТОРИЗАЦИИ ПРИ ЗАГРУЗКЕ СТРАНИЦЫ
    // =========================================================
    (async function checkAuthOnLoad() {
        const token = localStorage.getItem('accessToken');
        
        if (token) {
            const response = await fetchWithAuth('http://localhost:3000/profile');
            
            if (response.ok) {
                const data = await response.json();
                // Скрываем форму, показываем профиль
                if (authBlock) authBlock.style.display = 'none';
                if (profileBlock) profileBlock.style.display = 'block';
                if (userLoginDisplay) userLoginDisplay.textContent = data.login;
            } else {
                // Если токен мертв, чистим и показываем форму
                localStorage.removeItem('accessToken');
                if (authBlock) authBlock.style.display = 'block';
                if (profileBlock) profileBlock.style.display = 'none';
            }
        }
    })();

})();