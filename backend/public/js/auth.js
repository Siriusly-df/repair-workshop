(function () {
    const TOKEN_KEY = 'rw_token';
    const USER_KEY = 'rw_user';

    const appRoot = new URL('../', document.currentScript.src);
    const loginUrl = new URL('login.html', appRoot).href;
    const ordersUrl = new URL('pages/orders.html', appRoot).href;

    function readUser() {
        try {
            return JSON.parse(localStorage.getItem(USER_KEY));
        } catch {
            return null;
        }
    }

    const token = localStorage.getItem(TOKEN_KEY);
    const user = readUser();

    function logout(expired = false) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        window.location.replace(loginUrl + (expired ? '?expired=1' : ''));
    }

    window.logout = logout;

    if (!token || !user) {
        document.documentElement.style.visibility = 'hidden';
        window.location.replace(loginUrl);
        return;
    }

    const isAdmin = user.role === 'admin';

    window.currentUser = user;
    window.isAdmin = isAdmin;

    document.documentElement.classList.add(isAdmin ? 'role-admin' : 'role-technician');

    const page = window.location.pathname.split('/').pop() || 'index.html';
    const adminOnlyPages = ['index.html', 'technicians.html', 'services.html'];

    if (!isAdmin && adminOnlyPages.includes(page)) {
        document.documentElement.style.visibility = 'hidden';
        window.location.replace(ordersUrl);
        return;
    }

    const originalFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
        const url = typeof input === 'string' ? input : input.url;
        const isApi = url.startsWith('/api') || url.startsWith(`${window.location.origin}/api`);

        if (isApi) {
            const headers = new Headers(init.headers || {});
            headers.set('Authorization', `Bearer ${token}`);
            init = { ...init, headers };
        }

        const response = await originalFetch(input, init);

        if (isApi && response.status === 401) {
            logout(true);
        }

        return response;
    };
})();
