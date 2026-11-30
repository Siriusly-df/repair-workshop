const clientCard = document.getElementById('client-card');
const cardName = document.getElementById('card-name');
const cardContacts = document.getElementById('card-contacts');
const cardBody = document.getElementById('card-body');
const cardClose = document.getElementById('card-close');

const CARD_STATUS_NAMES = {
    'Pending': 'Очікує виконання',
    'In Progress': 'У процесі',
    'Completed': 'Завершено',
    'Cancelled': 'Скасовано'
};

const CARD_STATUS_CLASSES = {
    'Pending': 'status-pending',
    'In Progress': 'status-progress',
    'Completed': 'status-completed',
    'Cancelled': 'status-cancelled'
};

function cardElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;

    return element;
}

function cardMoney(value) {
    return `${Number(value).toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн`;
}

function cardDate(date) {
    return date ? new Date(date).toLocaleDateString('uk-UA') : '—';
}

function renderCardSummary(summary) {
    const grid = cardElement('div', 'card-summary');

    [
        ['Пристроїв', summary.devices_count],
        ['Звернень', summary.orders_count],
        ['Активних', summary.active_orders],
        ['Сплачено за ремонти', cardMoney(summary.total_spent)]
    ].forEach(([label, value]) => {
        const item = cardElement('div', 'card-summary-item');
        item.append(
            cardElement('span', 'card-summary-label', label),
            cardElement('strong', 'card-summary-value', value)
        );
        grid.appendChild(item);
    });

    return grid;
}

function renderCardDevices(devices) {
    const section = cardElement('section', 'card-section');
    section.appendChild(cardElement('h3', null, 'Пристрої'));

    if (devices.length === 0) {
        section.appendChild(cardElement('div', 'card-empty', 'У клієнта немає зареєстрованих пристроїв'));
        return section;
    }

    const list = cardElement('div', 'card-devices');

    devices.forEach(device => {
        const item = cardElement('div', 'card-device');
        item.append(
            cardElement('span', 'card-device-type', device.device_type),
            cardElement('strong', null, `${device.brand} ${device.model}`),
            cardElement('span', 'card-device-meta',
                `S/N: ${device.serial_number || '—'} · ремонтів: ${device.orders_count}`)
        );
        list.appendChild(item);
    });

    section.appendChild(list);
    return section;
}

function renderCardOrders(orders) {
    const section = cardElement('section', 'card-section');
    section.appendChild(cardElement('h3', null, 'Історія ремонтів'));

    if (orders.length === 0) {
        section.appendChild(cardElement('div', 'card-empty', 'Клієнт ще не звертався до майстерні'));
        return section;
    }

    const wrapper = cardElement('div', 'card-table-wrapper');
    const table = cardElement('table', 'card-table');

    const head = cardElement('thead');
    const headRow = cardElement('tr');
    ['№', 'Пристрій', 'Несправність', 'Майстер', 'Статус', 'Прийнято', 'Завершено', 'Сума']
        .forEach(title => headRow.appendChild(cardElement('th', null, title)));
    head.appendChild(headRow);

    const body = cardElement('tbody');

    orders.forEach(order => {
        const row = cardElement('tr');

        const statusCell = cardElement('td');
        statusCell.appendChild(cardElement(
            'span',
            `order-status ${CARD_STATUS_CLASSES[order.status] || ''}`,
            CARD_STATUS_NAMES[order.status] || order.status
        ));

        row.append(
            cardElement('td', null, order.order_id),
            cardElement('td', null, `${order.brand} ${order.model}`),
            cardElement('td', 'card-problem', order.problem_description),
            cardElement('td', null, order.technician_name || 'Не призначено'),
            statusCell,
            cardElement('td', null, cardDate(order.received_at)),
            cardElement('td', null, cardDate(order.completed_at)),
            cardElement('td', 'card-sum', cardMoney(order.total_cost))
        );

        body.appendChild(row);
    });

    table.append(head, body);
    wrapper.appendChild(table);
    section.appendChild(wrapper);

    return section;
}

async function openClientCard(clientId) {
    cardName.textContent = 'Картка клієнта';
    cardContacts.replaceChildren();
    cardBody.replaceChildren(cardElement('div', 'card-loading', 'Завантаження...'));

    clientCard.showModal();

    try {
        const response = await fetch(`/api/clients/${clientId}/details`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Не вдалося завантажити картку клієнта');
        }

        const { client, devices, orders, summary } = data;

        cardName.textContent = client.full_name;
        cardContacts.append(
            cardElement('span', null, client.phone),
            cardElement('span', null, client.email || 'email не вказано'),
            cardElement('span', null, `клієнт з ${cardDate(client.created_at)}`)
        );

        cardBody.replaceChildren(
            renderCardSummary(summary),
            renderCardDevices(devices),
            renderCardOrders(orders)
        );

    } catch (error) {
        console.error(error);
        cardBody.replaceChildren(cardElement('div', 'card-error', error.message));
    }
}

cardClose.addEventListener('click', () => clientCard.close());

clientCard.addEventListener('click', event => {
    if (event.target === clientCard) {
        clientCard.close();
    }
});
