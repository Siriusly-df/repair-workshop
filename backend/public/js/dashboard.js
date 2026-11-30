const STATS_URL = '/api/stats';

const STATUS_NAMES = {
    'Pending': 'Очікує виконання',
    'In Progress': 'У процесі',
    'Completed': 'Завершено',
    'Cancelled': 'Скасовано'
};

const STATUS_CLASSES = {
    'Pending': 'status-pending',
    'In Progress': 'status-progress',
    'Completed': 'status-completed',
    'Cancelled': 'status-cancelled'
};

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;

    return element;
}

function formatMoney(value) {
    return `${Number(value).toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн`;
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('uk-UA');
}

function daysSince(date) {
    const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
    return Math.max(days, 0);
}

function daysLabel(days) {
    if (days === 0) return 'сьогодні';

    const lastTwo = days % 100;
    const last = days % 10;

    if (lastTwo >= 11 && lastTwo <= 14) return `${days} днів тому`;
    if (last === 1) return `${days} день тому`;
    if (last >= 2 && last <= 4) return `${days} дні тому`;
    return `${days} днів тому`;
}

function getMonthName(offset = 0) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() + offset);

    return date.toLocaleDateString('uk-UA', { month: 'long' });
}

function renderSummary(summary) {
    const currentMonth = getMonthName(0);
    const previousMonth = getMonthName(-1);

    document.getElementById('stat-pending').textContent = summary.pending;
    document.getElementById('stat-progress').textContent = summary.in_progress;

    document.getElementById('stat-completed-label').textContent = `Завершено за ${currentMonth}`;
    document.getElementById('stat-completed').textContent = summary.completed_month;
    document.getElementById('stat-completed-prev').textContent =
        `${previousMonth}: ${summary.completed_prev_month}`;

    document.getElementById('stat-revenue-label').textContent = `Виручка за ${currentMonth}`;
    document.getElementById('stat-revenue').textContent = formatMoney(summary.revenue_month);
    document.getElementById('stat-revenue-prev').textContent =
        `${previousMonth}: ${formatMoney(summary.revenue_prev_month)}`;
}

function renderUnassigned(orders) {
    const list = document.getElementById('unassigned-list');
    const counter = document.getElementById('unassigned-count');

    list.replaceChildren();
    counter.textContent = orders.length;
    counter.classList.toggle('is-warning', orders.length > 0);

    if (orders.length === 0) {
        list.appendChild(createElement('li', 'empty-state', 'Усі активні замовлення мають майстра'));
        return;
    }

    orders.forEach(order => {
        const item = createElement('li', 'unassigned-item');

        const top = createElement('div', 'unassigned-top');
        top.append(
            createElement('span', 'unassigned-id', `№ ${order.order_id}`),
            createElement('span', 'unassigned-device', order.device)
        );

        const days = daysSince(order.received_at);
        const age = createElement('span', 'unassigned-age', daysLabel(days));
        if (days >= 3) age.classList.add('is-overdue');
        top.appendChild(age);

        item.append(
            top,
            createElement('div', 'unassigned-problem', order.problem_description),
            createElement('div', 'unassigned-client', order.client_name)
        );

        list.appendChild(item);
    });
}

function renderTechnicians(technicians) {
    const list = document.getElementById('technician-load');
    list.replaceChildren();

    if (technicians.length === 0) {
        list.appendChild(createElement('li', 'empty-state', 'Майстрів ще не додано'));
        return;
    }

    const maxActive = Math.max(...technicians.map(t => t.active_orders), 1);

    technicians.forEach(technician => {
        const item = createElement('li', 'load-item');

        const info = createElement('div', 'load-info');
        info.append(
            createElement('span', 'load-name', technician.full_name),
            createElement('span', 'load-spec', technician.specialization)
        );

        const bar = createElement('div', 'load-bar');
        const fill = createElement('div', 'load-fill');
        fill.style.width = `${(technician.active_orders / maxActive) * 100}%`;
        bar.appendChild(fill);

        const numbers = createElement('div', 'load-numbers');
        numbers.append(
            createElement('strong', null, technician.active_orders),
            createElement('span', null, `завершено: ${technician.completed_month}`)
        );

        item.append(info, bar, numbers);
        list.appendChild(item);
    });
}

function renderRecentOrders(orders) {
    const body = document.getElementById('recent-orders');
    body.replaceChildren();

    if (orders.length === 0) {
        const row = createElement('tr');
        const cell = createElement('td', null, 'Замовлень поки немає');
        cell.colSpan = 5;
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }

    orders.forEach(order => {
        const row = createElement('tr');

        const statusCell = createElement('td');
        statusCell.appendChild(createElement(
            'span',
            `order-status ${STATUS_CLASSES[order.status] || ''}`,
            STATUS_NAMES[order.status] || order.status
        ));

        row.append(
            createElement('td', null, order.order_id),
            createElement('td', null, order.client_name),
            createElement('td', null, order.device),
            statusCell,
            createElement('td', null, formatDate(order.received_at))
        );

        body.appendChild(row);
    });
}

async function loadDashboard() {
    document.getElementById('today').textContent = new Date().toLocaleDateString('uk-UA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    try {
        const response = await fetch(STATS_URL);

        if (!response.ok) {
            throw new Error('Помилка завантаження статистики');
        }

        const stats = await response.json();

        renderSummary(stats.summary);
        renderUnassigned(stats.unassigned_orders);
        renderTechnicians(stats.technicians);
        renderRecentOrders(stats.recent_orders);

    } catch (error) {
        console.error(error);
        document.getElementById('dashboard-error').hidden = false;
    }
}

loadDashboard();
