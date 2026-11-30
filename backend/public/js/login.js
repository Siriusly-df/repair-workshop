const TOKEN_KEY = 'rw_token';
const USER_KEY = 'rw_user';

const loginForm = document.getElementById('login-form');
const loginInput = document.getElementById('login');
const passwordInput = document.getElementById('password');
const loginButton = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const loginNotice = document.getElementById('login-notice');

function homePageFor(user) {
    return user.role === 'admin' ? 'index.html' : 'pages/orders.html';
}

try {
    const savedUser = JSON.parse(localStorage.getItem(USER_KEY));

    if (localStorage.getItem(TOKEN_KEY) && savedUser) {
        window.location.replace(homePageFor(savedUser));
    }
} catch {
    localStorage.removeItem(USER_KEY);
}

if (new URLSearchParams(window.location.search).has('expired')) {
    loginNotice.textContent = 'Сесія завершилась. Увійдіть знову, щоб продовжити роботу.';
    loginNotice.hidden = false;
}

function showError(message) {
    loginError.textContent = message;
    loginError.hidden = false;
}

[loginInput, passwordInput].forEach(input => {
    input.addEventListener('input', () => {
        loginError.hidden = true;
        input.classList.remove('is-invalid');
    });
});

loginForm.addEventListener('submit', async event => {
    event.preventDefault();

    const login = loginInput.value.trim();
    const password = passwordInput.value;

    if (!login || !password) {
        if (!login) loginInput.classList.add('is-invalid');
        if (!password) passwordInput.classList.add('is-invalid');

        showError('Введіть логін і пароль');
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = 'Вхід…';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ login, password })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || 'Не вдалося увійти');
        }

        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));

        window.location.replace(homePageFor(data.user));

    } catch (error) {
        showError(error.message);
        passwordInput.value = '';
        passwordInput.focus();

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = 'Увійти';
    }
});
