const API_URL = '/api/devices';
const CLIENTS_API_URL = '/api/clients';

const devicesTable = document.getElementById('devices-table');

const deviceForm = document.getElementById('device-form');
const addDeviceBtn = document.getElementById('add-device-btn');
const cancelDeviceBtn = document.getElementById('cancel-device-btn');

const deviceClient = document.getElementById('device-client');
const deviceType = document.getElementById('device-type');
const deviceBrand = document.getElementById('device-brand');
const deviceModel = document.getElementById('device-model');
const deviceSerial = document.getElementById('device-serial');


const deviceSearch = document.getElementById('device-search');
const filterDeviceType = document.getElementById('filter-device-type');
const filterDeviceBrand = document.getElementById('filter-device-brand');
const filterDeviceClient = document.getElementById('filter-device-client');
const resetDeviceFilters = document.getElementById('reset-device-filters');
const devicesCount = document.getElementById('devices-count');

let editingDeviceId = null;
let allDevices = [];

async function loadClients() {
    try {
        const response = await fetch(CLIENTS_API_URL);

        if (!response.ok) {
            throw new Error('Не вдалося завантажити клієнтів');
        }

        const clients = await response.json();

        deviceClient.innerHTML = '<option value="">Оберіть клієнта</option>';

        clients
            .slice()
            .sort((a, b) => a.full_name.localeCompare(b.full_name, 'uk'))
            .forEach(client => {
                const option = document.createElement('option');

                option.value = client.client_id;
                option.textContent = `${client.full_name} (${client.phone})`;

                deviceClient.appendChild(option);
            });

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
    }
}

async function loadDevices() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Не вдалося завантажити пристрої');
        }

        allDevices = await response.json();

        updateFilterOptions();
        filterDevices();

    } catch (error) {
        console.error(error);

        devicesTable.innerHTML = `
            <tr>
                <td colspan="7">Помилка завантаження пристроїв</td>
            </tr>
        `;
    }
}

function updateFilterOptions() {
    const selectedType = filterDeviceType.value;
    const selectedBrand = filterDeviceBrand.value;
    const selectedClient = filterDeviceClient.value;

    const types = [...new Set(
        allDevices.map(device => device.device_type).filter(Boolean)
    )];

    const brands = [...new Set(
        allDevices.map(device => device.brand).filter(Boolean)
    )];

    const clients = [...new Map(
        allDevices.map(device => [
            device.client_id,
            {
                id: device.client_id,
                name: device.client_name
            }
        ])
    ).values()];

    filterDeviceType.innerHTML = '<option value="">Усі типи пристроїв</option>';
    filterDeviceBrand.innerHTML = '<option value="">Усі виробники</option>';
    filterDeviceClient.innerHTML = '<option value="">Усі клієнти</option>';

    types.sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        filterDeviceType.appendChild(option);
    });

    brands.sort().forEach(brand => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand;
        filterDeviceBrand.appendChild(option);
    });

    clients.sort((a, b) => a.name.localeCompare(b.name)).forEach(client => {
        const option = document.createElement('option');
        option.value = client.id;
        option.textContent = client.name;
        filterDeviceClient.appendChild(option);
    });

    filterDeviceType.value = selectedType;
    filterDeviceBrand.value = selectedBrand;
    filterDeviceClient.value = selectedClient;
}

function filterDevices() {
    const searchValue = deviceSearch.value.trim().toLowerCase();
    const selectedType = filterDeviceType.value;
    const selectedBrand = filterDeviceBrand.value;
    const selectedClient = filterDeviceClient.value;

    const filteredDevices = allDevices.filter(device => {
        const searchableText = [
            device.client_name,
            device.device_type,
            device.brand,
            device.model,
            device.serial_number
        ].join(' ').toLowerCase();

        const matchesSearch = searchableText.includes(searchValue);
        const matchesType = !selectedType || device.device_type === selectedType;
        const matchesBrand = !selectedBrand || device.brand === selectedBrand;
        const matchesClient = !selectedClient ||
            String(device.client_id) === selectedClient;

        return matchesSearch &&
            matchesType &&
            matchesBrand &&
            matchesClient;
    });

    renderDevices(filteredDevices);
}

function renderDevices(devices) {
    devicesTable.innerHTML = '';

    devicesCount.textContent =
        `Знайдено пристроїв: ${devices.length} із ${allDevices.length}`;

    if (devices.length === 0) {
        devicesTable.innerHTML = `
            <tr>
                <td colspan="7">Пристроїв не знайдено</td>
            </tr>
        `;
        return;
    }

    devices.forEach(device => {
        const row = document.createElement('tr');

        row.innerHTML = `
            <td>${device.device_id}</td>
            <td>${device.client_name}</td>
            <td>${device.device_type}</td>
            <td>${device.brand}</td>
            <td>${device.model}</td>
            <td>${device.serial_number || '—'}</td>
            <td>
                <button class="edit-btn" data-id="${device.device_id}">
                    Редагувати
                </button>

                <button class="delete-btn" data-id="${device.device_id}">
                    Видалити
                </button>
            </td>
        `;

        devicesTable.appendChild(row);
    });
}

deviceSearch.addEventListener('input', filterDevices);
filterDeviceType.addEventListener('change', filterDevices);
filterDeviceBrand.addEventListener('change', filterDevices);
filterDeviceClient.addEventListener('change', filterDevices);

resetDeviceFilters.addEventListener('click', () => {
    deviceSearch.value = '';
    filterDeviceType.value = '';
    filterDeviceBrand.value = '';
    filterDeviceClient.value = '';

    filterDevices();
});

addDeviceBtn.addEventListener('click', async () => {
    editingDeviceId = null;

    deviceForm.reset();
    deviceForm.querySelector('h3').textContent = 'Новий пристрій';

    await loadClients();

    deviceForm.hidden = false;
});

cancelDeviceBtn.addEventListener('click', () => {
    deviceForm.hidden = true;
    deviceForm.reset();
    editingDeviceId = null;
});

deviceForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const deviceData = {
        client_id: Number(deviceClient.value),
        device_type: deviceType.value.trim(),
        brand: deviceBrand.value.trim(),
        model: deviceModel.value.trim(),
        serial_number: deviceSerial.value.trim() || null
    };

    const url = editingDeviceId
        ? `${API_URL}/${editingDeviceId}`
        : API_URL;

    const method = editingDeviceId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(deviceData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Помилка збереження пристрою');
        }

        showToast(
            editingDeviceId
                ? 'Дані пристрою оновлено'
                : 'Пристрій додано'
        );

        deviceForm.reset();
        deviceForm.hidden = true;
        editingDeviceId = null;

        deviceForm.querySelector('h3').textContent = 'Новий пристрій';

        await loadDevices();

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
    }
});

devicesTable.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.edit-btn');
    const deleteButton = event.target.closest('.delete-btn');

    if (editButton) {
        const id = editButton.dataset.id;

        try {
            const device = allDevices.find(
                item => item.device_id === Number(id)
            );

            if (!device) return;

            editingDeviceId = id;

            await loadClients();

            deviceClient.value = device.client_id;
            deviceType.value = device.device_type;
            deviceBrand.value = device.brand;
            deviceModel.value = device.model;
            deviceSerial.value = device.serial_number || '';

            deviceForm.querySelector('h3').textContent = 'Редагування пристрою';
            deviceForm.hidden = false;

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }
    }

    if (deleteButton) {
        const id = deleteButton.dataset.id;

        const confirmed = await showConfirm({
            title: 'Видалити пристрій?',
            message: 'Пристрій буде видалений без можливості відновлення.',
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
                throw new Error(data.message || 'Помилка видалення пристрою');
            }

            showToast('Пристрій видалено');

            await loadDevices();

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }
    }
});

loadClients();
loadDevices();
