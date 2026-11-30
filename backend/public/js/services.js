const API_URL = '/api/services';

const servicesTable = document.getElementById('services-table');

const serviceForm = document.getElementById('service-form');
const addServiceBtn = document.getElementById('add-service-btn');
const cancelServiceBtn = document.getElementById('cancel-service-btn');

const serviceName = document.getElementById('service-name');
const serviceDescription = document.getElementById('service-description');
const servicePrice = document.getElementById('service-price');

const serviceSearch = document.getElementById('service-search');
const filterPrice = document.getElementById('filter-price');
const resetServiceFilters = document.getElementById('reset-service-filters');
const servicesCount = document.getElementById('services-count');

let allServices = [];
let editingServiceId = null;

async function loadServices() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Не вдалося завантажити список послуг');
        }

        allServices = await response.json();

        filterServices();

    } catch (error) {
        console.error(error);

        servicesTable.innerHTML = `
            <tr>
                <td colspan="5">Помилка завантаження послуг</td>
            </tr>
        `;
    }
}

function filterServices() {
    const searchValue = serviceSearch.value.trim().toLowerCase();
    const selectedPrice = filterPrice.value;

    const filteredServices = allServices.filter(service => {
        const matchesSearch = service.service_name
            .toLowerCase()
            .includes(searchValue);

        let matchesPrice = true;

        if (selectedPrice) {
            const [minPrice, maxPrice] = selectedPrice.split('-').map(Number);

            if (selectedPrice === '1000-999999') {
                matchesPrice = Number(service.base_price) > 1000;
            } else {
                matchesPrice =
                    Number(service.base_price) >= minPrice &&
                    Number(service.base_price) <= maxPrice;
            }
        }

        return matchesSearch && matchesPrice;
    });

    renderServices(filteredServices);
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function renderServices(services) {
    servicesTable.innerHTML = '';

    servicesCount.textContent =
        `Знайдено послуг: ${services.length} із ${allServices.length}`;

    if (services.length === 0) {
        servicesTable.innerHTML = `
            <tr>
                <td colspan="5">Послуг не знайдено</td>
            </tr>
        `;
        return;
    }

    services.forEach(service => {
        const row = document.createElement('tr');

        row.innerHTML = `
            <td>${service.service_id}</td>
            <td>${escapeHTML(service.service_name)}</td>
            <td>${escapeHTML(service.description || '—')}</td>
            <td>${Number(service.base_price).toFixed(2)} грн</td>
            <td>
                <button class="edit-btn" data-id="${service.service_id}">
                    Редагувати
                </button>

                <button class="delete-btn" data-id="${service.service_id}">
                    Видалити
                </button>
            </td>
        `;

        servicesTable.appendChild(row);
    });
}

serviceSearch.addEventListener('input', filterServices);
filterPrice.addEventListener('change', filterServices);

resetServiceFilters.addEventListener('click', () => {
    serviceSearch.value = '';
    filterPrice.value = '';

    filterServices();
});

addServiceBtn.addEventListener('click', () => {
    editingServiceId = null;

    serviceForm.reset();
    serviceForm.querySelector('h3').textContent = 'Нова послуга';

    serviceForm.hidden = false;
});

cancelServiceBtn.addEventListener('click', () => {
    serviceForm.hidden = true;
    serviceForm.reset();
    editingServiceId = null;
});

serviceForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const serviceData = {
        service_name: serviceName.value.trim(),
        description: serviceDescription.value.trim(),
        base_price: Number(servicePrice.value)
    };

    if (
        !serviceData.service_name ||
        servicePrice.value === '' ||
        !Number.isFinite(serviceData.base_price) ||
        serviceData.base_price < 0
    ) {
        showToast('Перевірте правильність введених даних', 'warning');
        return;
    }

    const url = editingServiceId
        ? `${API_URL}/${editingServiceId}`
        : API_URL;

    const method = editingServiceId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(serviceData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Помилка збереження послуги');
        }

        showToast(
            editingServiceId
                ? 'Послугу оновлено'
                : 'Послугу додано'
        );

        serviceForm.reset();
        serviceForm.hidden = true;
        editingServiceId = null;

        serviceForm.querySelector('h3').textContent = 'Нова послуга';

        await loadServices();

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
    }
});

servicesTable.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.edit-btn');
    const deleteButton = event.target.closest('.delete-btn');

    if (editButton) {
        const id = Number(editButton.dataset.id);

        const service = allServices.find(
            item => item.service_id === id
        );

        if (!service) return;

        editingServiceId = id;

        serviceName.value = service.service_name;
        serviceDescription.value = service.description || '';
        servicePrice.value = service.base_price;

        serviceForm.querySelector('h3').textContent =
            'Редагування послуги';

        serviceForm.hidden = false;
    }

    if (deleteButton) {
        const id = deleteButton.dataset.id;

        const confirmed = await showConfirm({
            title: 'Видалити послугу?',
            message: 'Послуга буде видалена з каталогу без можливості відновлення.',
            confirmText: 'Видалити',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Помилка видалення послуги');
            }

            showToast('Послугу видалено');

            await loadServices();

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }
    }
});

loadServices();
