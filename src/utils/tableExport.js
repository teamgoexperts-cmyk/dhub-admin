const escapeExcelCell = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const normalizeCellValue = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).join(', ');
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return value ?? '';
};

export const exportRowsToExcel = ({ rows, columns, fileName }) => {
  const headerCells = columns.map((column) => `<th>${escapeExcelCell(column.label)}</th>`).join('');
  const bodyRows = rows
    .map((row, index) => {
      const cells = columns
        .map((column) => {
          const rawValue = typeof column.value === 'function' ? column.value(row, index) : row[column.value];
          return `<td>${escapeExcelCell(normalizeCellValue(rawValue))}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  const html = `<html><head><meta charset="UTF-8"></head><body><table border="1"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
