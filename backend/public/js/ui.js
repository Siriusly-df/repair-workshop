(function () {
    const ICONS = {
        danger: '!',
        warning: '!',
        primary: '?',
        success: '✓',
        error: '✕',
        info: 'i'
    };

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined && text !== null) element.textContent = text;

        return element;
    }

    let confirmDialog = null;
    let confirmQueue = Promise.resolve();

    function buildConfirmDialog() {
        const dialog = createElement('dialog', 'ui-confirm');
        dialog.setAttribute('aria-labelledby', 'ui-confirm-title');
        dialog.setAttribute('aria-describedby', 'ui-confirm-message');

        dialog.innerHTML = `
            <div class="ui-confirm-icon" aria-hidden="true"></div>
            <div class="ui-confirm-content">
                <h2 class="ui-confirm-title" id="ui-confirm-title"></h2>
                <p class="ui-confirm-message" id="ui-confirm-message"></p>
            </div>
            <div class="ui-confirm-actions">
                <button type="button" class="ui-btn ui-btn-cancel" data-result="false"></button>
                <button type="button" class="ui-btn ui-btn-confirm" data-result="true"></button>
            </div>
        `;

        document.body.appendChild(dialog);
        return dialog;
    }

    function openConfirm(options) {
        const settings = typeof options === 'string'
            ? { message: options }
            : options;

        const {
            title = 'Підтвердження',
            message = '',
            confirmText = 'Підтвердити',
            cancelText = 'Скасувати',
            variant = 'primary'
        } = settings;

        if (!confirmDialog) {
            confirmDialog = buildConfirmDialog();
        }

        const dialog = confirmDialog;
        const icon = dialog.querySelector('.ui-confirm-icon');
        const confirmButton = dialog.querySelector('.ui-btn-confirm');
        const cancelButton = dialog.querySelector('.ui-btn-cancel');

        dialog.className = `ui-confirm ui-confirm-${variant}`;
        icon.textContent = ICONS[variant] || ICONS.primary;
        dialog.querySelector('.ui-confirm-title').textContent = title;
        dialog.querySelector('.ui-confirm-message').textContent = message;
        confirmButton.textContent = confirmText;
        cancelButton.textContent = cancelText;

        return new Promise(resolve => {
            function finish(result) {
                dialog.removeEventListener('click', onClick);
                dialog.removeEventListener('cancel', onCancel);
                dialog.classList.add('is-closing');

                setTimeout(() => {
                    dialog.classList.remove('is-closing');
                    if (dialog.open) dialog.close();
                    resolve(result);
                }, 120);
            }

            function onClick(event) {
                const button = event.target.closest('button[data-result]');

                if (button) {
                    finish(button.dataset.result === 'true');
                    return;
                }

                if (event.target === dialog) {
                    finish(false);
                }
            }

            function onCancel(event) {
                event.preventDefault();
                finish(false);
            }

            dialog.addEventListener('click', onClick);
            dialog.addEventListener('cancel', onCancel);

            dialog.showModal();

            (variant === 'danger' ? cancelButton : confirmButton).focus();
        });
    }

    window.showConfirm = function (options) {
        const result = confirmQueue.then(() => openConfirm(options));
        confirmQueue = result.catch(() => {});
        return result;
    };

    let toastContainer = null;

    function getToastContainer() {
        if (!toastContainer) {
            toastContainer = createElement('div', 'ui-toasts');
            toastContainer.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastContainer);
        }

        return toastContainer;
    }

    function removeToast(toast) {
        if (toast.classList.contains('is-leaving')) return;

        toast.classList.add('is-leaving');
        setTimeout(() => toast.remove(), 200);
    }

    window.showToast = function (message, type = 'success', options = {}) {
        const {
            title = {
                success: 'Готово',
                error: 'Помилка',
                warning: 'Увага',
                info: 'Інформація'
            }[type],
            duration = type === 'error' ? 6000 : 3500
        } = options;

        const container = getToastContainer();

        while (container.children.length >= 4) {
            container.firstElementChild.remove();
        }

        const toast = createElement('div', `ui-toast ui-toast-${type}`);
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

        const body = createElement('div', 'ui-toast-body');
        body.append(
            createElement('strong', 'ui-toast-title', title),
            createElement('span', 'ui-toast-message', message)
        );

        const closeButton = createElement('button', 'ui-toast-close', '×');
        closeButton.type = 'button';
        closeButton.setAttribute('aria-label', 'Закрити');
        closeButton.addEventListener('click', () => removeToast(toast));

        toast.append(
            createElement('span', 'ui-toast-icon', ICONS[type] || ICONS.info),
            body,
            closeButton
        );

        container.appendChild(toast);

        let timer = setTimeout(() => removeToast(toast), duration);

        toast.addEventListener('mouseenter', () => clearTimeout(timer));
        toast.addEventListener('mouseleave', () => {
            timer = setTimeout(() => removeToast(toast), 1500);
        });

        return toast;
    };
})();
