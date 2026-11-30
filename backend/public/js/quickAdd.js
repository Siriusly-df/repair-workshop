const quickAddToggle = document.getElementById('quick-add-toggle');
const quickAddPanel = document.getElementById('quick-add-panel');
const quickAddError = document.getElementById('quick-add-error');
const quickAddSave = document.getElementById('quick-add-save');
const quickAddCancel = document.getElementById('quick-add-cancel');

const quickExistingClient = document.getElementById('quick-existing-client');
const quickNewClient = document.getElementById('quick-new-client');
const quickClientSelect = document.getElementById('quick-client-select');

const quickClientName = document.getElementById('quick-client-name');
const quickClientPhone = document.getElementById('quick-client-phone');
const quickClientEmail = document.getElementById('quick-client-email');

const quickDeviceType = document.getElementById('quick-device-type');
const quickDeviceBrand = document.getElementById('quick-device-brand');
const quickDeviceModel = document.getElementById('quick-device-model');
const quickDeviceSerial = document.getElementById('quick-device-serial');

const deviceTypesList = document.getElementById('device-types');

function getQuickClientMode() {
    return document.querySelector('input[name="quick-client-mode"]:checked').value;
}

function setQuickClientMode(mode) {
    document.querySelector(`input[name="quick-client-mode"][value="${mode}"]`).checked = true;

    quickExistingClient.hidden = mode !== 'existing';
    quickNewClient.hidden = mode !== 'new';
}

function showQuickError(message) {
    quickAddError.textContent = message;
    quickAddError.hidden = false;
}

async function loadQuickClients() {
    try {
        const response = await fetch('/api/clients');
        const clients = await response.json();

        if (!response.ok) throw new Error(clients.message);

        quickClientSelect.replaceChildren(new Option('Оберіть клієнта', ''));

        clients
            .slice()
            .sort((a, b) => a.full_name.localeCompare(b.full_name, 'uk'))
            .forEach(client => {
                quickClientSelect.appendChild(
                    new Option(`${client.full_name} (${client.phone})`, client.client_id)
                );
            });

    } catch (error) {
        console.error('Помилка завантаження клієнтів:', error);
    }
}

function fillDeviceTypes(deviceList) {
    const types = [...new Set(deviceList.map(device => device.device_type))]
        .sort((a, b) => a.localeCompare(b, 'uk'));

    deviceTypesList.replaceChildren(...types.map(type => new Option(type)));
}

function clearQuickFields() {
    [
        quickClientName, quickClientPhone, quickClientEmail,
        quickDeviceType, quickDeviceBrand, quickDeviceModel, quickDeviceSerial
    ].forEach(input => { input.value = ''; });

    quickClientSelect.value = '';
    quickAddError.hidden = true;
    setQuickClientMode('existing');
}

function openQuickAdd() {
    clearQuickFields();
    quickAddPanel.hidden = false;
    quickAddToggle.hidden = true;
    quickClientSelect.focus();
}

function closeQuickAdd() {
    quickAddPanel.hidden = true;
    quickAddToggle.hidden = false;
    clearQuickFields();
}

async function saveQuickAdd() {
    quickAddError.hidden = true;

    const body = {
        device_type: quickDeviceType.value.trim(),
        brand: quickDeviceBrand.value.trim(),
        model: quickDeviceModel.value.trim(),
        serial_number: quickDeviceSerial.value.trim() || null
    };

    const mode = getQuickClientMode();

    if (mode === 'existing') {
        if (!quickClientSelect.value) {
            showQuickError('Оберіть клієнта');
            return;
        }

        body.client_id = Number(quickClientSelect.value);
    } else {
        const fullName = quickClientName.value.trim();
        const phone = quickClientPhone.value.trim();

        if (!fullName || !phone) {
            showQuickError('Вкажіть ПІБ і телефон нового клієнта');
            return;
        }

        body.client = {
            full_name: fullName,
            phone,
            email: quickClientEmail.value.trim() || null
        };
    }

    if (!body.device_type || !body.brand || !body.model) {
        showQuickError('Вкажіть тип, виробника та модель пристрою');
        return;
    }

    try {
        quickAddSave.disabled = true;

        const response = await fetch('/api/devices/quick', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || 'Не вдалося додати пристрій');
        }

        await loadDevices();

        if (data.client) {
            await loadQuickClients();
        }

        deviceSelect.value = data.device.device_id;
        closeQuickAdd();

        deviceSelect.classList.add('just-added');
        setTimeout(() => deviceSelect.classList.remove('just-added'), 1500);

        problemDescription.focus();

    } catch (error) {
        console.error('Помилка швидкого додавання:', error);
        showQuickError(error.message);

    } finally {
        quickAddSave.disabled = false;
    }
}

quickAddToggle.addEventListener('click', openQuickAdd);
quickAddCancel.addEventListener('click', closeQuickAdd);
quickAddSave.addEventListener('click', saveQuickAdd);

document.querySelectorAll('input[name="quick-client-mode"]').forEach(radio => {
    radio.addEventListener('change', () => setQuickClientMode(getQuickClientMode()));
});

quickAddPanel.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
        event.preventDefault();
        saveQuickAdd();
    }
});
