(function () {
    const DATE_PATTERN = /^(\d{2})\.(\d{2})\.(\d{4})$/;
    const NUMBER_PATTERN = /^[+-]?[\d\s ]+([.,]\d+)?(\s*грн)?$/;

    function getCellValue(row, columnIndex) {
        const cell = row.cells[columnIndex];
        if (!cell) return '';

        if (cell.dataset.sortValue !== undefined) {
            return cell.dataset.sortValue;
        }

        return cell.textContent.trim();
    }

    function isEmptyValue(value) {
        return value === '' || value === '—' || value === 'Не призначено';
    }

    function parseNumber(value) {
        return Number(
            value
                .replace(/грн/g, '')
                .replace(/[\s ]/g, '')
                .replace(',', '.')
        );
    }

    function parseDate(value) {
        const [, day, month, year] = value.match(DATE_PATTERN);
        return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
    }

    function detectType(values) {
        const filled = values.filter(value => !isEmptyValue(value));

        if (filled.length === 0) return 'text';
        if (filled.every(value => DATE_PATTERN.test(value))) return 'date';
        if (filled.every(value => NUMBER_PATTERN.test(value))) return 'number';

        return 'text';
    }

    function isPlaceholderRow(row) {
        return row.cells.length === 1 && row.cells[0].colSpan > 1;
    }

    function setupTable(table) {
        const tbody = table.tBodies[0];
        const headers = Array.from(table.tHead.rows[0].cells);

        let sortColumn = null;
        let sortDirection = null; // 'asc' | 'desc' | null
        let isSorting = false;

        function rememberOriginalOrder() {
            Array.from(tbody.rows).forEach((row, index) => {
                if (row.dataset.originalIndex === undefined) {
                    row.dataset.originalIndex = index;
                }
            });
        }

        function updateIndicators() {
            headers.forEach((header, index) => {
                if (!header.classList.contains('sortable')) return;

                const direction = index === sortColumn ? sortDirection : null;

                header.classList.toggle('sorted-asc', direction === 'asc');
                header.classList.toggle('sorted-desc', direction === 'desc');
                header.setAttribute(
                    'aria-sort',
                    direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'
                );
            });
        }

        function applySort() {
            const rows = Array.from(tbody.rows);

            if (rows.length < 2 || rows.some(isPlaceholderRow)) return;

            rememberOriginalOrder();

            let sorted;

            if (sortColumn === null || sortDirection === null) {
                sorted = rows.sort((a, b) =>
                    Number(a.dataset.originalIndex) - Number(b.dataset.originalIndex)
                );
            } else {
                const values = rows.map(row => getCellValue(row, sortColumn));
                const type = detectType(values);
                const factor = sortDirection === 'asc' ? 1 : -1;

                sorted = rows
                    .map((row, index) => ({ row, value: values[index] }))
                    .sort((a, b) => {
                        const aEmpty = isEmptyValue(a.value);
                        const bEmpty = isEmptyValue(b.value);

                        if (aEmpty && bEmpty) return 0;
                        if (aEmpty) return 1;
                        if (bEmpty) return -1;

                        if (type === 'number') {
                            return (parseNumber(a.value) - parseNumber(b.value)) * factor;
                        }

                        if (type === 'date') {
                            return (parseDate(a.value) - parseDate(b.value)) * factor;
                        }

                        return a.value.localeCompare(b.value, 'uk', { numeric: true }) * factor;
                    })
                    .map(item => item.row);
            }

            isSorting = true;
            sorted.forEach(row => tbody.appendChild(row));
            observer.takeRecords(); 
            isSorting = false;
        }

        const observer = new MutationObserver(() => {
            if (isSorting) return;
            rememberOriginalOrder();
            applySort();
        });

        observer.observe(tbody, { childList: true });

        headers.forEach((header, index) => {
            if (header.textContent.trim() === 'Дії' || header.classList.contains('no-sort')) {
                return;
            }

            header.classList.add('sortable');
            header.tabIndex = 0;
            header.title = 'Сортувати';

            const toggle = () => {
                if (sortColumn !== index) {
                    sortColumn = index;
                    sortDirection = 'asc';
                } else if (sortDirection === 'asc') {
                    sortDirection = 'desc';
                } else {
                    sortColumn = null;
                    sortDirection = null;
                }

                updateIndicators();
                applySort();
            };

            header.addEventListener('click', toggle);
            header.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggle();
                }
            });
        });

        updateIndicators();
        rememberOriginalOrder();
    }

    document.querySelectorAll('table.sortable-table').forEach(setupTable);
})();
