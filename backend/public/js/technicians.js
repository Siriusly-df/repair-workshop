const API_URL = '/api/technicians';

const techniciansTable = document.getElementById('technicians-table');

const technicianForm = document.getElementById('technician-form');
const addTechnicianBtn = document.getElementById('add-technician-btn');
const cancelTechnicianBtn = document.getElementById('cancel-technician-btn');

const technicianName = document.getElementById('technician-name');
const technicianPhone = document.getElementById('technician-phone');
const technicianEmail = document.getElementById('technician-email');
const technicianSpecialization = document.getElementById('technician-specialization');

const technicianSearch = document.getElementById('technician-search');
const filterSpecialization = document.getElementById('filter-specialization');
const filterActive = document.getElementById('filter-active');
const resetTechnicianFilters = document.getElementById('reset-technician-filters');
const techniciansCount = document.getElementById('technicians-count');

let editingTechnicianId = null;
let allTechnicians = [];

async function loadTechnicians() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Не вдалося завантажити список майстрів');
        }

        allTechnicians = await response.json();

        updateSpecializationFilter();
        filterTechnicians();

    } catch (error) {
        console.error(error);

        techniciansTable.innerHTML = `
            <tr>
                <td colspan="8">Помилка завантаження майстрів</td>
            </tr>
        `;
    }
}

function updateSpecializationFilter() {
    const selectedSpecialization = filterSpecialization.value;

    const specializations = [...new Set(
        allTechnicians
            .map(technician => technician.specialization)
            .filter(Boolean)
    )];

    filterSpecialization.innerHTML =
        '<option value="">Усі спеціалізації</option>';

    specializations.sort().forEach(specialization => {
        const option = document.createElement('option');

        option.value = specialization;
        option.textContent = specialization;

        filterSpecialization.appendChild(option);
    });

    filterSpecialization.value = selectedSpecialization;
}

function filterTechnicians() {
    const searchValue = technicianSearch.value.trim().toLowerCase();
    const selectedSpecialization = filterSpecialization.value;

    const filteredTechnicians = allTechnicians.filter(technician => {
        const searchableText = [
            technician.full_name,
            technician.phone,
            technician.email,
            technician.specialization
        ].join(' ').toLowerCase();

        const matchesSearch = searchableText.includes(searchValue);

        const matchesSpecialization =
            !selectedSpecialization ||
            technician.specialization === selectedSpecialization;

        const matchesActive =
            !filterActive.value ||
            (filterActive.value === 'active' && technician.is_active) ||
            (filterActive.value === 'dismissed' && !technician.is_active);

        return matchesSearch && matchesSpecialization && matchesActive;
    });

    renderTechnicians(filteredTechnicians);
}

function renderTechnicians(technicians) {
    techniciansTable.innerHTML = '';

    const activeCount = allTechnicians.filter(technician => technician.is_active).length;

    techniciansCount.textContent =
        `Знайдено майстрів: ${technicians.length} із ${allTechnicians.length} ` +
        `(працюють: ${activeCount}, звільнені: ${allTechnicians.length - activeCount})`;

    if (technicians.length === 0) {
        techniciansTable.innerHTML = `
            <tr>
                <td colspan="8">Майстрів не знайдено</td>
            </tr>
        `;
        return;
    }

    technicians.forEach(technician => {
        const row = document.createElement('tr');
        const id = technician.technician_id;

        if (!technician.is_active) {
            row.classList.add('is-dismissed');
        }

        const statusButton = technician.is_active
            ? `<button class="dismiss-btn" data-id="${id}">Звільнити</button>`
            : `<button class="restore-btn" data-id="${id}">Відновити</button>`;

        const deleteButton = technician.orders_count === 0
            ? `<button class="delete-btn" data-id="${id}">Видалити</button>`
            : '';

        row.innerHTML = `
            <td>${id}</td>
            <td>${escapeHTML(technician.full_name)}</td>
            <td>${escapeHTML(technician.phone)}</td>
            <td>${escapeHTML(technician.email || '—')}</td>
            <td>${escapeHTML(technician.specialization)}</td>
            <td data-sort-value="${technician.account ? technician.account.login : ''}">
                ${renderAccountCell(technician)}
            </td>
            <td data-sort-value="${technician.is_active ? 1 : 2}">
                <span class="technician-status ${technician.is_active ? 'is-active' : 'is-dismissed'}">
                    ${technician.is_active ? 'Працює' : 'Звільнений'}
                </span>
                ${technician.active_orders > 0
                    ? `<span class="technician-load">активних замовлень: ${technician.active_orders}</span>`
                    : ''}
            </td>
            <td>
                <div class="table-actions">
                    <button class="edit-btn" data-id="${id}">
                        Редагувати
                    </button>
                    ${statusButton}
                    ${deleteButton}
                </div>
            </td>
        `;

        techniciansTable.appendChild(row);
    });
}

function renderAccountCell(technician) {
    const id = technician.technician_id;

    if (technician.account) {
        return `
            <div class="account-cell">
                <span class="account-login">${escapeHTML(technician.account.login)}</span>
                <button class="account-btn password-btn" data-id="${id}">Новий пароль</button>
            </div>
        `;
    }

    if (!technician.is_active) {
        return '<span class="account-none">—</span>';
    }

    return `
        <div class="account-cell">
            <span class="account-none">немає</span>
            <button class="account-btn create-account-btn" data-id="${id}">Створити</button>
        </div>
    `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

technicianSearch.addEventListener('input', filterTechnicians);
filterSpecialization.addEventListener('change', filterTechnicians);
filterActive.addEventListener('change', filterTechnicians);

resetTechnicianFilters.addEventListener('click', () => {
    technicianSearch.value = '';
    filterSpecialization.value = '';
    filterActive.value = '';

    filterTechnicians();
});

addTechnicianBtn.addEventListener('click', () => {
    editingTechnicianId = null;

    technicianForm.reset();
    technicianForm.querySelector('h3').textContent = 'Новий майстер';

    technicianForm.hidden = false;
});

cancelTechnicianBtn.addEventListener('click', () => {
    technicianForm.hidden = true;
    technicianForm.reset();
    editingTechnicianId = null;
});

technicianForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const technicianData = {
        full_name: technicianName.value.trim(),
        phone: technicianPhone.value.trim(),
        email: technicianEmail.value.trim() || null,
        specialization: technicianSpecialization.value.trim()
    };

    const url = editingTechnicianId
        ? `${API_URL}/${editingTechnicianId}`
        : API_URL;

    const method = editingTechnicianId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(technicianData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Помилка збереження майстра');
        }

        showToast(
            editingTechnicianId
                ? 'Дані майстра оновлено'
                : 'Майстра додано'
        );

        technicianForm.reset();
        technicianForm.hidden = true;
        editingTechnicianId = null;

        technicianForm.querySelector('h3').textContent = 'Новий майстер';

        await loadTechnicians();

    } catch (error) {
        console.error(error);
        showToast(error.message, 'error');
    }
});

const accountDialog = document.getElementById('account-dialog');
const accountForm = document.getElementById('account-form');
const accountTitle = document.getElementById('account-dialog-title');
const accountSubtitle = document.getElementById('account-dialog-subtitle');
const accountLoginGroup = document.getElementById('account-login-group');
const accountLogin = document.getElementById('account-login');
const accountPassword = document.getElementById('account-password');
const accountPasswordConfirm = document.getElementById('account-password-confirm');
const accountError = document.getElementById('account-error');
const accountSubmit = document.getElementById('account-submit');
const accountCancel = document.getElementById('account-cancel');

let accountState = null;

const TRANSLIT = {
    а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z',
    и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
    р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
    щ: 'shch', ь: '', ю: 'iu', я: 'ia', "'": '', '’': ''
};

function suggestLogin(fullName) {
    const surname = (fullName || '').trim().split(/\s+/)[0].toLowerCase();

    return [...surname]
        .map(char => TRANSLIT[char] ?? char)
        .join('')
        .replace(/[^a-z0-9._-]/g, '');
}

function openAccountDialog(technician, mode) {
    accountState = { id: technician.technician_id, mode };

    accountForm.reset();
    accountError.hidden = true;

    const isCreate = mode === 'create';

    accountTitle.textContent = isCreate ? 'Створення облікового запису' : 'Новий пароль';
    accountSubtitle.textContent = isCreate
        ? `Майстер: ${technician.full_name}`
        : `Майстер: ${technician.full_name} · логін: ${technician.account.login}`;

    accountLoginGroup.hidden = !isCreate;
    accountSubmit.textContent = isCreate ? 'Створити' : 'Змінити пароль';

    if (isCreate) {
        accountLogin.value = suggestLogin(technician.full_name);
    }

    accountDialog.showModal();
    (isCreate ? accountLogin : accountPassword).focus();
}

function closeAccountDialog() {
    accountState = null;

    if (accountDialog.open) {
        accountDialog.close();
    }
}

function showAccountError(message) {
    accountError.textContent = message;
    accountError.hidden = false;
}

accountCancel.addEventListener('click', closeAccountDialog);

accountDialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeAccountDialog();
});

accountDialog.addEventListener('click', event => {
    if (event.target === accountDialog) {
        closeAccountDialog();
    }
});

accountForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!accountState) return;

    const { id, mode } = accountState;
    const isCreate = mode === 'create';

    const login = accountLogin.value.trim();
    const password = accountPassword.value;

    if (isCreate && !/^[a-zA-Z0-9._-]{3,50}$/.test(login)) {
        showAccountError('Логін: від 3 до 50 символів — латинські літери, цифри, крапка, дефіс або підкреслення');
        return;
    }

    if (password.length < 6) {
        showAccountError('Пароль повинен містити щонайменше 6 символів');
        return;
    }

    if (password !== accountPasswordConfirm.value) {
        showAccountError('Паролі не збігаються');
        return;
    }

    accountSubmit.disabled = true;

    try {
        const response = await fetch(
            isCreate ? `${API_URL}/${id}/account` : `${API_URL}/${id}/account/password`,
            {
                method: isCreate ? 'POST' : 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(isCreate ? { login, password } : { password })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Не вдалося зберегти обліковий запис');
        }

        closeAccountDialog();
        showToast(data.message);

        await loadTechnicians();

    } catch (error) {
        console.error(error);
        showAccountError(error.message);
    } finally {
        accountSubmit.disabled = false;
    }
});

techniciansTable.addEventListener('click', async (event) => {
    const createAccountButton = event.target.closest('.create-account-btn');
    const passwordButton = event.target.closest('.password-btn');

    if (createAccountButton || passwordButton) {
        const id = Number((createAccountButton || passwordButton).dataset.id);
        const technician = allTechnicians.find(item => item.technician_id === id);

        if (technician) {
            openAccountDialog(technician, createAccountButton ? 'create' : 'password');
        }

        return;
    }

    const editButton = event.target.closest('.edit-btn');
    const deleteButton = event.target.closest('.delete-btn');
    const dismissButton = event.target.closest('.dismiss-btn');
    const restoreButton = event.target.closest('.restore-btn');

    if (dismissButton || restoreButton) {
        const id = Number((dismissButton || restoreButton).dataset.id);
        const technician = allTechnicians.find(item => item.technician_id === id);

        if (!technician) return;

        const isActive = Boolean(restoreButton);

        const confirmed = await showConfirm(
            isActive
                ? {
                    title: 'Відновити майстра?',
                    message: `${technician.full_name} знову з'явиться у списку для призначення на замовлення.`,
                    confirmText: 'Відновити'
                }
                : {
                    title: 'Звільнити майстра?',
                    message: `${technician.full_name} більше не буде доступний для нових замовлень. ` +
                        'В історії старих замовлень він залишиться.',
                    confirmText: 'Звільнити',
                    variant: 'warning'
                }
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${id}/active`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ is_active: isActive })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Не вдалося змінити статус майстра');
            }

            showToast(data.message);
            await loadTechnicians();

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }

        return;
    }

    if (editButton) {
        const id = Number(editButton.dataset.id);

        const technician = allTechnicians.find(
            item => item.technician_id === id
        );

        if (!technician) return;

        editingTechnicianId = id;

        technicianName.value = technician.full_name;
        technicianPhone.value = technician.phone;
        technicianEmail.value = technician.email || '';
        technicianSpecialization.value = technician.specialization;

        technicianForm.querySelector('h3').textContent =
            'Редагування майстра';

        technicianForm.hidden = false;
    }

    if (deleteButton) {
        const id = deleteButton.dataset.id;
        const technician = allTechnicians.find(item => item.technician_id === Number(id));

        const confirmed = await showConfirm({
            title: 'Видалити майстра?',
            message: technician?.account
                ? `Майстер буде видалений без можливості відновлення разом з обліковим записом «${technician.account.login}».`
                : 'Майстер буде видалений без можливості відновлення.',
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
                throw new Error(data.message || 'Помилка видалення майстра');
            }

            showToast('Майстра видалено');

            await loadTechnicians();

        } catch (error) {
            console.error(error);
            showToast(error.message, 'error');
        }
    }
});

loadTechnicians();
