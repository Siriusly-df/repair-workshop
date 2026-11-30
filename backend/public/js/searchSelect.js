(function () {
    const MAX_RESULTS = 50;

    function normalize(text) {
        return String(text || '').toLowerCase().replace(/[’ʼ`]/g, "'");
    }

    function digitsOnly(text) {
        return String(text || '').replace(/\D/g, '');
    }

    function matches(option, words) {
        const text = normalize(option.text + ' ' + (option.dataset.search || ''));
        const digits = digitsOnly(text);

        return words.every(word => {
            if (text.includes(word)) return true;

            const wordDigits = digitsOnly(word);
            return wordDigits.length >= 2 && wordDigits.length === word.length && digits.includes(wordDigits);
        });
    }

    function enhance(select) {
        if (select.dataset.searchEnhanced) return;
        select.dataset.searchEnhanced = 'true';

        const wrapper = document.createElement('div');
        wrapper.className = 'ss';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'ss-input';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.placeholder = select.dataset.searchPlaceholder || 'Почніть вводити для пошуку...';
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');

        if (select.id) {
            input.id = `${select.id}-search`;
            document.querySelectorAll(`label[for="${select.id}"]`)
                .forEach(label => { label.htmlFor = input.id; });
        }

        const list = document.createElement('ul');
        list.className = 'ss-list';
        list.setAttribute('role', 'listbox');
        list.hidden = true;

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'ss-toggle';
        toggle.tabIndex = -1;
        toggle.setAttribute('aria-label', 'Показати список');

        select.parentNode.insertBefore(wrapper, select);
        wrapper.append(input, toggle, list, select);

        select.classList.add('ss-native');
        select.tabIndex = -1;

        let activeIndex = -1;
        let shownOptions = [];
        let isOpen = false;

        function selectedOption() {
            const option = select.options[select.selectedIndex];
            return option && option.value !== '' ? option : null;
        }

        function syncInput() {
            const option = selectedOption();
            input.value = option ? option.text : '';
            wrapper.classList.toggle('has-value', Boolean(option));
        }

        const proto = HTMLSelectElement.prototype;

        for (const property of ['value', 'selectedIndex']) {
            const descriptor = Object.getOwnPropertyDescriptor(proto, property);

            Object.defineProperty(select, property, {
                configurable: true,
                get() { return descriptor.get.call(this); },
                set(newValue) {
                    descriptor.set.call(this, newValue);
                    if (!isOpen) syncInput();
                }
            });
        }

        new MutationObserver(() => {
            if (isOpen) render(); else syncInput();
        }).observe(select, { childList: true, subtree: true, characterData: true });

        new MutationObserver(() => {
            wrapper.classList.toggle('just-added', select.classList.contains('just-added'));
            input.disabled = select.disabled;
        }).observe(select, { attributes: true, attributeFilter: ['class', 'disabled'] });

        if (select.form) {
            select.form.addEventListener('reset', () => setTimeout(syncInput));
        }

        select.focus = () => input.focus();

        select.addEventListener('focus', () => input.focus());
        select.addEventListener('invalid', () => wrapper.classList.add('is-invalid'));

        function render() {
            const query = normalize(input.value).trim();
            const words = query ? query.split(/\s+/) : [];
            const current = selectedOption();

            const showAll = !query || (current && input.value === current.text);

            const candidates = [...select.options].filter(option =>
                option.value !== '' && !option.disabled && (showAll || matches(option, words))
            );

            shownOptions = candidates.slice(0, MAX_RESULTS);
            list.replaceChildren();

            if (shownOptions.length === 0) {
                const empty = document.createElement('li');
                empty.className = 'ss-empty';
                empty.textContent = select.options.length > 1 ? 'Нічого не знайдено' : 'Список порожній';
                list.appendChild(empty);
            }

            shownOptions.forEach((option, index) => {
                const item = document.createElement('li');
                item.className = 'ss-option';
                item.setAttribute('role', 'option');
                item.dataset.index = index;
                item.textContent = option.text;

                if (current && option.value === current.value) {
                    item.classList.add('is-selected');
                    item.setAttribute('aria-selected', 'true');
                }

                list.appendChild(item);
            });

            if (candidates.length > MAX_RESULTS) {
                const more = document.createElement('li');
                more.className = 'ss-more';
                more.textContent = `Показано ${MAX_RESULTS} із ${candidates.length} — уточніть пошук`;
                list.appendChild(more);
            }

            const selectedIndex = current
                ? shownOptions.findIndex(option => option.value === current.value)
                : -1;

            setActive(showAll && selectedIndex >= 0 ? selectedIndex : (shownOptions.length ? 0 : -1));
        }

        function setActive(index) {
            activeIndex = index;

            list.querySelectorAll('.ss-option').forEach((item, i) => {
                item.classList.toggle('is-active', i === index);

                if (i === index) {
                    item.scrollIntoView({ block: 'nearest' });
                }
            });
        }

        function open() {
            if (isOpen || input.disabled) return;

            isOpen = true;
            list.hidden = false;
            wrapper.classList.add('is-open');
            input.setAttribute('aria-expanded', 'true');
            render();
        }

        function close() {
            if (!isOpen) return;

            isOpen = false;
            list.hidden = true;
            wrapper.classList.remove('is-open');
            input.setAttribute('aria-expanded', 'false');
        }

        function choose(option) {
            const changed = select.value !== option.value;

            select.value = option.value;
            close();
            syncInput();
            wrapper.classList.remove('is-invalid');

            if (changed) {
                select.dispatchEvent(new Event('input', { bubbles: true }));
                select.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }

        function clearSelection() {
            if (select.value === '') return;

            select.value = '';
            select.dispatchEvent(new Event('input', { bubbles: true }));
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }

        input.addEventListener('focus', () => {
            input.select();
            open();
        });

        input.addEventListener('click', open);

        input.addEventListener('input', () => {
            open();
            render();
        });

        input.addEventListener('keydown', event => {
            switch (event.key) {
                case 'ArrowDown':
                    event.preventDefault();
                    if (!isOpen) { open(); return; }
                    if (shownOptions.length) setActive(Math.min(activeIndex + 1, shownOptions.length - 1));
                    break;

                case 'ArrowUp':
                    event.preventDefault();
                    if (shownOptions.length) setActive(Math.max(activeIndex - 1, 0));
                    break;

                case 'Enter':
                    if (isOpen) {
                        event.preventDefault();
                        if (shownOptions[activeIndex]) choose(shownOptions[activeIndex]);
                    }
                    break;

                case 'Escape':
                    if (isOpen) {
                        event.preventDefault();
                        event.stopPropagation();
                        close();
                        syncInput();
                    }
                    break;

                case 'Tab':
                    close();
                    break;
            }
        });

        list.addEventListener('mousedown', event => {
            event.preventDefault();

            const item = event.target.closest('.ss-option');

            if (item) {
                choose(shownOptions[Number(item.dataset.index)]);
            }
        });

        toggle.addEventListener('mousedown', event => {
            event.preventDefault();

            if (isOpen) {
                close();
                syncInput();
            } else {
                input.focus();
            }
        });

        input.addEventListener('blur', () => {
            close();

            if (input.value.trim() === '') {
                clearSelection();
            }

            syncInput();
        });

        syncInput();
        input.disabled = select.disabled;
    }

    window.enhanceSearchSelect = enhance;

    document.querySelectorAll('select[data-searchable]').forEach(enhance);
})();
