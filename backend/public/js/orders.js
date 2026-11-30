const API_URL = '/api';

const orderForm = document.getElementById('order-form');
const orderIdInput = document.getElementById('order-id');
const deviceSelect = document.getElementById('device');
const technicianSelect = document.getElementById('technician');
const problemDescription = document.getElementById('problem-description');
const partsCostInput = document.getElementById('parts-cost');
const statusSelect = document.getElementById('status');

const serviceSelect = document.getElementById('service');
const serviceQuantityInput = document.getElementById('service-quantity');
const addServiceBtn = document.getElementById('add-service-btn');
const selectedServicesContainer = document.getElementById('selected-services');

const totalCostElement = document.getElementById('total-cost');

const ordersTableBody = document.getElementById('orders-table-body');
const searchInput = document.getElementById('search-order');
const statusFilter = document.getElementById('filter-status');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');


let devices = [];
let technicians = [];
let availableServices = [];
let orders = [];
let selectedServices = [];

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function formatPrice(value) {
    return `${Number(value || 0).toFixed(2)} грн`;
}

async function fetchData(url, options = {}) {
    const response = await fetch(url, options);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || 'Помилка виконання запиту');
    }

    return data;
}

async function loadDevices() {
    try {
        devices = await fetchData(`${API_URL}/devices`);

        deviceSelect.innerHTML = `
            <option value="">Оберіть пристрій</option>
        `;

        devices.forEach(device => {
            const option = document.createElement('option');

            option.value = device.device_id;
            option.textContent =
                `${device.brand} ${device.model} (${device.device_type}) — ${device.client_name}`;

            option.dataset.search = device.serial_number || '';

            deviceSelect.appendChild(option);
        });

        fillDeviceTypes(devices);

    } catch (error) {
        console.error('Помилка завантаження пристроїв:', error);
        showToast('Не вдалося завантажити список пристроїв', 'error');
    }
}

async function loadTechnicians() {
    try {
        technicians = await fetchData(`${API_URL}/technicians`);

        technicianSelect.innerHTML = `
            <option value="">Не призначено</option>
        `;

        technicians.forEach(technician => {
            const option = document.createElement('option');

            option.value = technician.technician_id;

            if (technician.is_active) {
                option.textContent = technician.full_name;
            } else {
                option.textContent = `${technician.full_name} (звільнений)`;
                option.hidden = true;
            }

            technicianSelect.appendChild(option);
        });

    } catch (error) {
        console.error('Помилка завантаження майстрів:', error);
        showToast('Не вдалося завантажити список майстрів', 'error');
    }
}

async function loadAvailableServices() {
    try {
        availableServices = await fetchData(`${API_URL}/services`);

        serviceSelect.innerHTML = `
            <option value="">Оберіть послугу</option>
        `;

        availableServices.forEach(service => {
            const option = document.createElement('option');

            option.value = service.service_id;
            option.textContent =
                `${service.service_name} — ${formatPrice(service.base_price)}`;

            serviceSelect.appendChild(option);
        });

    } catch (error) {
        console.error('Помилка завантаження послуг:', error);
        showToast('Не вдалося завантажити список послуг', 'error');
    }
}

function addService() {
    const serviceId = Number(serviceSelect.value);
    const quantity = Number(serviceQuantityInput.value);

    if (!serviceId) {
        showToast('Оберіть послугу зі списку', 'warning');
        return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
        showToast('Вкажіть коректну кількість послуг', 'warning');
        return;
    }

    const service = availableServices.find(
        item => Number(item.service_id) === serviceId
    );

    if (!service) {
        showToast('Послугу не знайдено', 'error');
        return;
    }

    const existingService = selectedServices.find(
        item => item.service_id === serviceId
    );

    if (existingService) {
        existingService.quantity += quantity;
    } else {
        selectedServices.push({
            service_id: serviceId,
            service_name: service.service_name,
            quantity,
            unit_price: Number(service.base_price)
        });
    }

    serviceSelect.value = '';
    serviceQuantityInput.value = 1;

    renderSelectedServices();
    calculateTotal();
}

function renderSelectedServices() {
    if (selectedServices.length === 0) {
        selectedServicesContainer.innerHTML = `
            <p class="empty-services">
                Послуги ще не додані
            </p>
        `;

        return;
    }

    selectedServicesContainer.innerHTML = selectedServices.map(service => `
        <div class="selected-service">
            <div class="selected-service-info">
                <strong>${escapeHTML(service.service_name)}</strong>

                <span>
                    ${service.quantity} × ${formatPrice(service.unit_price)}
                    = ${formatPrice(service.quantity * service.unit_price)}
                </span>
            </div>

            <button
                type="button"
                class="remove-service-btn btn-danger"
                data-service-id="${service.service_id}"
            >
                Видалити
            </button>
        </div>
    `).join('');
}

function removeService(serviceId) {
    selectedServices = selectedServices.filter(
        service => service.service_id !== Number(serviceId)
    );

    renderSelectedServices();
    calculateTotal();
}

function calculateTotal() {
    const partsCost = Number(partsCostInput.value) || 0;

    const servicesCost = selectedServices.reduce((total, service) => {
        return total + service.quantity * service.unit_price;
    }, 0);

    totalCostElement.textContent = formatPrice(partsCost + servicesCost);
}

function getStatusName(status) {
    const statuses = {
        'Pending': 'Очікує виконання',
        'In Progress': 'У процесі',
        'Completed': 'Завершено',
        'Cancelled': 'Скасовано'
    };

    return statuses[status] || status;
}

function getStatusClass(status) {
    const classes = {
        'Pending': 'status-pending',
        'In Progress': 'status-progress',
        'Completed': 'status-completed',
        'Cancelled': 'status-cancelled'
    };

    return classes[status] || '';
}

function formatDate(date) {
    if (!date) return '—';

    return new Date(date).toLocaleDateString('uk-UA');
}

const STATUS_ORDER = {
    'Pending': 1,
    'In Progress': 2,
    'Completed': 3,
    'Cancelled': 4
};

function renderStatusOptions(currentStatus) {
    return Object.keys(STATUS_ORDER).map(status => `
        <option value="${status}" ${status === currentStatus ? 'selected' : ''}>
            ${getStatusName(status)}
        </option>
    `).join('');
}

async function changeOrderStatus(select) {
    const orderId = Number(select.dataset.id);
    const order = orders.find(item => item.order_id === orderId);

    if (!order) return;

    const newStatus = select.value;
    const oldStatus = order.status;

    if (newStatus === 'Cancelled') {
        const confirmed = await showConfirm({
            title: `Скасувати замовлення №${orderId}?`,
            message: 'Замовлення отримає статус «Скасовано». За потреби статус можна буде змінити назад.',
            confirmText: 'Скасувати замовлення',
            cancelText: 'Ні',
            variant: 'warning'
        });

        if (!confirmed) {
            select.value = oldStatus;
            return;
        }
    }

    select.disabled = true;

    try {
        const result = await fetchData(`${API_URL}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        order.status = result.order.status;
        order.completed_at = result.order.completed_at;

        if (Number(orderIdInput.value) === orderId) {
            statusSelect.value = order.status;
        }

        renderOrders();
        showToast(`Замовлення №${orderId}: ${getStatusName(order.status)}`);

    } catch (error) {
        console.error('Помилка зміни статусу:', error);
        showToast(error.message, 'error');

        select.value = oldStatus;
        select.disabled = false;
    }
}

async function loadOrders() {
    try {
        orders = await fetchData(`${API_URL}/orders`);
        renderOrders();

    } catch (error) {
        console.error('Помилка завантаження замовлень:', error);

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="8">Не вдалося завантажити замовлення</td>
            </tr>
        `;
    }
}

function renderOrders() {
    const searchValue = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredOrders = orders.filter(order => {
        const deviceName =
            `${order.brand} ${order.model} ${order.device_type}`;

        const searchText = [
            order.client_name,
            order.client_phone,
            deviceName,
            order.problem_description,
            order.technician_name
        ].join(' ').toLowerCase();

        const matchesSearch = searchText.includes(searchValue);

        const matchesStatus =
            !selectedStatus || order.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filteredOrders.length === 0) {
        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="8">Замовлень не знайдено</td>
            </tr>
        `;

        return;
    }

    ordersTableBody.innerHTML = filteredOrders.map(order => {
        const total =
            Number(order.parts_cost || 0) +
            Number(order.services_cost || 0);

        return `
            <tr>
                <td>${order.order_id}</td>

                <td>
                    ${escapeHTML(order.client_name)}
                </td>

                <td>
                    ${escapeHTML(order.brand)}
                    ${escapeHTML(order.model)}
                </td>

                <td>
                    ${escapeHTML(order.technician_name || 'Не призначено')}
                </td>

                <td>
                    ${formatDate(order.received_at)}
                </td>

                <td data-sort-value="${STATUS_ORDER[order.status] ?? ''}">
                    <select
                        class="status-select ${getStatusClass(order.status)}"
                        data-id="${order.order_id}"
                        aria-label="Статус замовлення №${order.order_id}"
                    >
                        ${renderStatusOptions(order.status)}
                    </select>
                </td>

                <td>${formatPrice(total)}</td>

                <td>
                    <div class="order-actions">
                        <button
                            type="button"
                            class="edit-order-btn"
                            data-id="${order.order_id}"
                        >
                            Редагувати
                        </button>

                        <button
                            type="button"
                            class="delete-order-btn"
                            data-id="${order.order_id}"
                        >
                            Видалити
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

async function saveOrder(event) {
    event.preventDefault();

    const orderId = orderIdInput.value;

    const partsCost = Number(partsCostInput.value);

    if (!Number.isFinite(partsCost) || partsCost < 0) {
        showToast('Вкажіть коректну вартість запчастин', 'warning');
        return;
    }

    const orderData = {
        device_id: Number(deviceSelect.value),
        technician_id: technicianSelect.value
            ? Number(technicianSelect.value)
            : null,
        problem_description: problemDescription.value.trim(),
        parts_cost: partsCost,
        status: statusSelect.value,

        services: selectedServices.map(service => ({
            service_id: service.service_id,
            quantity: service.quantity,
            unit_price: service.unit_price
        }))
    };

    if (!orderData.device_id || !orderData.problem_description) {
        showToast('Оберіть пристрій та опишіть проблему', 'warning');
        return;
    }

    try {
        submitBtn.disabled = true;

        if (orderId) {
            await fetchData(`${API_URL}/orders/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            showToast('Замовлення оновлено');
        } else {
            await fetchData(`${API_URL}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            showToast('Замовлення створено');
        }

        resetForm();
        await loadOrders();

    } catch (error) {
        console.error('Помилка збереження замовлення:', error);
        showToast(error.message, 'error');

    } finally {
        submitBtn.disabled = false;
    }
}

async function editOrder(orderId) {
    try {
        const order = await fetchData(`${API_URL}/orders/${orderId}`);

        orderIdInput.value = order.order_id;
        deviceSelect.value = order.device_id;
        technicianSelect.value = order.technician_id || '';

        problemDescription.value = order.problem_description;
        partsCostInput.value = Number(order.parts_cost || 0);
        statusSelect.value = order.status;

        selectedServices = (order.services || []).map(service => ({
            service_id: Number(service.service_id),
            service_name: service.service_name,
            quantity: Number(service.quantity),
            unit_price: Number(service.unit_price)
        }));

        renderSelectedServices();
        calculateTotal();

        formTitle.textContent = 'Редагування замовлення';
        submitBtn.textContent = 'Зберегти зміни';
        cancelEditBtn.hidden = false;

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    } catch (error) {
        console.error('Помилка завантаження замовлення:', error);
        showToast(error.message, 'error');
    }
}

async function deleteOrder(orderId) {
    const confirmed = await showConfirm({
        title: `Видалити замовлення №${orderId}?`,
        message: 'Замовлення разом із переліком послуг буде видалене без можливості відновлення.',
        confirmText: 'Видалити',
        variant: 'danger'
    });

    if (!confirmed) return;

    try {
        await fetchData(`${API_URL}/orders/${orderId}`, {
            method: 'DELETE'
        });

        showToast('Замовлення видалено');

        await loadOrders();

    } catch (error) {
        console.error('Помилка видалення замовлення:', error);
        showToast(error.message, 'error');
    }
}

function resetForm() {
    orderForm.reset();

    orderIdInput.value = '';
    partsCostInput.value = 0;
    serviceQuantityInput.value = 1;

    selectedServices = [];

    renderSelectedServices();
    calculateTotal();

    formTitle.textContent = 'Створення замовлення';
    submitBtn.textContent = 'Створити замовлення';
    cancelEditBtn.hidden = true;

    closeQuickAdd();
}

addServiceBtn.addEventListener('click', addService);

selectedServicesContainer.addEventListener('click', event => {
    const button = event.target.closest('.remove-service-btn');

    if (!button) return;

    removeService(button.dataset.serviceId);
});

partsCostInput.addEventListener('input', calculateTotal);

orderForm.addEventListener('submit', saveOrder);

cancelEditBtn.addEventListener('click', resetForm);

searchInput.addEventListener('input', renderOrders);

statusFilter.addEventListener('change', renderOrders);

resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    statusFilter.value = '';

    renderOrders();
});

ordersTableBody.addEventListener('change', event => {
    const select = event.target.closest('.status-select');

    if (select) {
        changeOrderStatus(select);
    }
});

ordersTableBody.addEventListener('click', event => {
    const editButton = event.target.closest('.edit-order-btn');
    const deleteButton = event.target.closest('.delete-order-btn');

    if (editButton) {
        editOrder(editButton.dataset.id);
    }

    if (deleteButton) {
        deleteOrder(deleteButton.dataset.id);
    }
});

async function init() {
    if (!window.isAdmin) {
        document.querySelector('#page-header h1').textContent = 'Мої замовлення';
        document.querySelector('#page-header p').textContent =
            'Замовлення, призначені вам. Змінюйте статус прямо в таблиці';

        await loadOrders();
        return;
    }

    await Promise.all([
        loadDevices(),
        loadTechnicians(),
        loadAvailableServices(),
        loadQuickClients()
    ]);

    await loadOrders();

    renderSelectedServices();
    calculateTotal();
}

init();
