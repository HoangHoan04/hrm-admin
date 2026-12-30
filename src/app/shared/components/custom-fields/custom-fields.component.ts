import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { CustomField } from '../../../core/models/system/settings.models';
import { ApiService } from '../../../core/services/api.service';

/** Các trường do công ty tự thêm trên Core. Chưa nối Core hoặc chưa khai trường nào thì không hiện gì. */
@Component({
  standalone: false,
  selector: 'app-custom-fields',
  templateUrl: './custom-fields.component.html',
})
export class CustomFieldsComponent implements OnInit {
  @Input({ required: true }) entity!: string;
  @Input() values: Record<string, any> = {};
  @Input() readonly = false;

  fields: CustomField[] = [];
  submitted = false;

  constructor(
    private readonly api: ApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.api.get<CustomField[]>(this.api.CORE.CUSTOM_FIELDS, { entity: this.entity }).subscribe({
      next: (fields) => {
        this.fields = fields || [];
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  /** Giá trị để gửi lên máy chủ; null nghĩa là form không có phần này và máy chủ giữ nguyên giá trị cũ. */
  collect(): Record<string, any> | null {
    if (!this.fields.length) return null;
    return Object.fromEntries(this.fields.map((f) => [f.code, this.values[f.code] ?? null]));
  }

  get valid(): boolean {
    this.submitted = true;
    return !this.fields.some((f) => this.missing(f));
  }

  missing(field: CustomField): boolean {
    const value = this.values[field.code];
    return (
      field.required &&
      (value === null ||
        value === undefined ||
        value === '' ||
        (Array.isArray(value) && !value.length))
    );
  }

  setDate(code: string, date: Date | null): void {
    this.values[code] = date
      ? [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, '0'),
          String(date.getDate()).padStart(2, '0'),
        ].join('-')
      : null;
  }

  isEmpty(field: CustomField): boolean {
    const value = this.values[field.code];
    return value === null || value === undefined || value === '';
  }

  display(field: CustomField): string {
    const value = this.values[field.code];
    if (this.isEmpty(field)) return '---';
    const label = (v: any) => field.options.find((o) => o.value === v)?.label || v;
    if (field.type === 'multiselect') return (value as any[]).map(label).join(', ');
    if (field.type === 'select') return label(value);
    if (field.type === 'number' || field.type === 'money')
      return Number(value).toLocaleString('vi-VN');
    if (field.type === 'date') return String(value).split('-').reverse().join('/');
    return String(value);
  }
}
