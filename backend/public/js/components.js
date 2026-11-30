function loadSidebar() {
    const container = document.querySelector('#sidebar-container');
    const appRoot = new URL('../', document.currentScript.src);

    if (!container) {
        console.error('Не знайдено контейнер бокового меню');
        return;
    }

    const links = [
        {
            path: 'index.html',
            label: 'Головна',
            adminOnly: true,
            icon: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'
        },
        {
            path: 'pages/clients.html',
            label: 'Клієнти',
            icon: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 5v1"/>'
        },
        {
            path: 'pages/devices.html',
            label: 'Пристрої',
            icon: '<rect x="4" y="3" width="16" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>'
        },
        {
            path: 'pages/technicians.html',
            label: 'Майстри',
            adminOnly: true,
            icon: '<circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0M19 8l2 2-4 4-2-2z"/>'
        },
        {
            path: 'pages/services.html',
            label: 'Послуги',
            adminOnly: true,
            icon: '<path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L15 12l-3-3z"/>'
        },
        {
            path: 'pages/orders.html',
            label: 'Замовлення',
            icon: '<path d="M8 4h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M9 9h8M9 13h8M9 17h5M4 8H3m1 4H3m1 4H3"/>'
        }
    ];

    const user = window.currentUser;
    const visibleLinks = links.filter(link => !link.adminOnly || window.isAdmin);

    const navigation = visibleLinks.map(link => {
        const href = new URL(link.path, appRoot);
        const isCurrentPage =
            window.location.pathname === href.pathname ||
            (link.path === 'index.html' &&
                window.location.pathname === appRoot.pathname);

        return `
            <a href="${href.href}"${isCurrentPage ? ' class="is-active" aria-current="page"' : ''}>
                <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    ${link.icon}
                </svg>
                <span>${link.label}</span>
                ${isCurrentPage ? '<span class="nav-current-indicator" aria-hidden="true"></span>' : ''}
            </a>
        `;
    }).join('');

    container.innerHTML = `
        <aside class="sidebar" aria-label="Бокова панель">
            <a class="sidebar-brand" href="${new URL('index.html', appRoot).href}">
                <span class="brand-mark" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m14.7 6.3 3 3M5 19l7.2-7.2M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L15 12l-3-3z"/>
                    </svg>
                </span>
                <span class="brand-copy">
                    <strong>Repair Workshop</strong>
                    <small>СЕРВІСНИЙ ЦЕНТР</small>
                </span>
            </a>
            <div class="sidebar-section-label">МЕНЮ</div>
            <nav aria-label="Основна навігація">
                ${navigation}
            </nav>
            <div class="sidebar-footer">
                <div class="sidebar-user">
                    <span class="user-avatar" aria-hidden="true"></span>
                    <span class="user-info">
                        <strong class="user-name"></strong>
                        <small class="user-role"></small>
                    </span>
                </div>
                <button type="button" class="logout-btn" id="logout-btn">Вийти</button>
            </div>
        </aside>
    `;

    if (user) {
        const initials = user.name
            .split(' ')
            .slice(0, 2)
            .map(part => part[0])
            .join('')
            .toUpperCase();

        container.querySelector('.user-avatar').textContent = initials;
        container.querySelector('.user-name').textContent = user.name;
        container.querySelector('.user-role').textContent =
            user.role === 'admin' ? `логін: ${user.login}` : 'Майстер';
    }

    container.querySelector('#logout-btn').addEventListener('click', async () => {
        const confirmed = typeof showConfirm === 'function'
            ? await showConfirm({
                title: 'Вийти із системи?',
                message: 'Щоб продовжити роботу, потрібно буде знову ввести логін і пароль.',
                confirmText: 'Вийти'
            })
            : true;

        if (confirmed) {
            window.logout();
        }
    });
}

loadSidebar();