const API_URL = '/api/clients';

const clientsTable = document.getElementById('clients-table');
const clientForm = document.getElementById('client-form');
const addClientBtn = document.getElementById('add-client-btn');
const cancelBtn = document.getElementById('cancel-btn');

const fullNameInput = document.getElementById('full_name');
const phoneInput = document.getElementById('phone');
const emailInput = document.getElementById('email');
const clientSearch = document.getElementById('client-search');

let clients = [];
let editingClientId = null;


function renderClients(clientsToRender = clients) {
    clientsTable.innerHTML = '';

    if (clientsToRender.length === 0) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');

        cell.colSpan = 5;
        cell.textContent = clients.length === 0
            ? 'Клієнтів поки немає'
            : 'Клієнтів не знайдено';

        row.appendChild(cell);
        clientsTable.appendChild(row);
        return;
    }

    clientsToRender.forEach(client => {
        const row = document.createElement('tr');

        [
            client.client_id,
            client.full_name,
            client.phone,
            client.email || '—'
        ].forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionsCell = document.createElement('td');

        const cardButton = document.createElement('button');
        cardButton.type = 'button';
        cardButton.className = 'card-btn';
        cardButton.dataset.id = client.client_id;
        cardButton.textContent = 'Картка';

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'edit-btn';
        editButton.dataset.id = client.client_id;
        editButton.textContent = 'Редагувати';

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'delete-btn';
        deleteButton.dataset.id = client.client_id;
        deleteButton.textContent = 'Видалити';

        actionsCell.append(cardButton, editButton, deleteButton);
        row.appendChild(actionsCell);
        clientsTable.appendChild(row);
    });
}


function filterClients() {
    const searchValue = clientSearch.value.trim().toLowerCase();

    const filteredClients = clients.filter(client => {
        const fullName = client.full_name.toLowerCase();
        const phone = client.phone.toLowerCase();

        return fullName.includes(searchValue) ||
               phone.includes(searchValue);
    });

    renderClients(filteredClients);
}

async function loadClients() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Не вдалося завантажити клієнтів');
        }

        clients = await response.json();

        filterClients();
    } catch (error) {
        console.error(error);

        clientsTable.innerHTML = `
            <tr>
                <td colspan="5">Помилка завантаження клієнтів</td>
            </tr>
        `;
    }
}

addClientBtn.addEventListener('click', () => {
    editingClientId = null;

    clientForm.reset();
    clientForm.querySelector('h3').textContent = 'Новий клієнт';
    clientForm.hidden = false;
});

cancelBtn.addEventListener('click', () => {
    clientForm.hidden = true;
    clientForm.reset();
    editingClientId = null;
});

clientForm.addEventListener('submit', async event => {
    event.preventDefault();

    const clientData = {
        full_name: fullNameInput.value.trim(),
        phone: phoneInput.value.trim(),
        email: emailInput.value.trim() || null
    };

    const url = editingClientId
        ? `${API_URL}/${editingClientId}`
        : API_URL;

    const method = editingClientId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(clientData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Помилка збереження клієнта');
        }

        showToast(editingClientId ? 'Дані клієнта оновлено' : 'Клієнта додано');

        clientForm.reset();
        clientForm.hidden = true;
        editingClientId = null;
        clientForm.querySelector('h3').textContent = 'Новий клієнт';

        await loadClients();

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
    }
});

clientsTable.addEventListener('click', async event => {
    const button = event.target.closest('button[data-id]');

    if (!button) return;

    const clientId = button.dataset.id;

    const client = clients.find(
        item => item.client_id === Number(clientId)
    );

    if (!client) return;

    if (button.classList.contains('card-btn')) {
        openClientCard(clientId);
        return;
    }

    if (button.classList.contains('edit-btn')) {
        editingClientId = clientId;

        fullNameInput.value = client.full_name;
        phoneInput.value = client.phone;
        emailInput.value = client.email || '';

        clientForm.querySelector('h3').textContent = 'Редагування клієнта';
        clientForm.hidden = false;

        return;
    }

    if (button.classList.contains('delete-btn')) {
        const confirmed = await showConfirm({
            title: 'Видалити клієнта?',
            message: `${client.full_name} буде видалений без можливості відновлення.`,
            confirmText: 'Видалити',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${clientId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Помилка видалення клієнта');
            }

            showToast('Клієнта видалено');
            await loadClients();

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }
    }
});

clientSearch.addEventListener('input', filterClients);

loadClients();
