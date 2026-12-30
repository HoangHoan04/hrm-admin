/** Tách nội dung dán từ Excel (hoặc CSV) thành các ô, bỏ dòng trống. */
export function parsePasted(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(line.includes('\t') ? '\t' : ';').map((cell) => cell.trim()));
}

/** Đọc số kiểu Việt Nam: 1.234.567,5; cũng nhận 1,234,567.5 và 12.5. */
export function parseNumberText(text: string | undefined): number {
  const value = (text ?? '').replace(/\s|đ/g, '');
  const comma = value.lastIndexOf(',');
  const dot = value.lastIndexOf('.');
  const decimal = Math.max(comma, dot);
  const mark = value[decimal];
  const many = decimal >= 0 && value.split(mark).length > 2;
  const grouped = /^-?\d{1,3}([.,]\d{3})+$/.test(value) && (comma < 0 || dot < 0);
  if (decimal < 0 || many || grouped) {
    return Number(value.replace(/[.,]/g, '')) || 0;
  }
  return (
    Number(
      `${value.slice(0, decimal).replace(/[.,]/g, '')}.${value.slice(decimal + 1).replace(/[.,]/g, '')}`,
    ) || 0
  );
}

/** Đọc ngày dd/MM/yyyy hoặc yyyy-MM-dd, trả yyyy-MM-dd; sai thì null. */
export function parseDateText(text: string | undefined): string | null {
  const value = (text ?? '').trim();
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  const iso = local
    ? `${local[3]}-${local[2].padStart(2, '0')}-${local[1].padStart(2, '0')}`
    : value;
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) ? iso : null;
}
