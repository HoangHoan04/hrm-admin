import { PayrollPeriod, PayrollReview } from '@/app/core/models';
import { ApiService, I18nMessageService } from '@/app/core/services';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';

/** So sánh kỳ lương với kỳ trước và liệt kê điểm bất thường; mở từ nút chốt kỳ thì cho chốt luôn tại đây. */
@Component({
  standalone: false,
  selector: 'app-payroll-review',
  templateUrl: './payroll-review.component.html',
  styleUrls: [],
})
export class PayrollReviewComponent implements OnChanges {
  @Input() period: PayrollPeriod | null = null;
  @Input() canFinalize = false;
  @Output() closed = new EventEmitter<void>();
  @Output() finalized = new EventEmitter<void>();

  loading = false;
  submitting = false;
  ignoreIssues = false;
  thresholdPercent = 20;
  review: PayrollReview | null = null;

  readonly totalRows: {
    key: 'employees' | 'gross' | 'overtime' | 'insurance' | 'pit' | 'deduction' | 'net';
  }[] = [
    { key: 'employees' },
    { key: 'gross' },
    { key: 'overtime' },
    { key: 'insurance' },
    { key: 'pit' },
    { key: 'deduction' },
    { key: 'net' },
  ];

  constructor(
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['period']) {
      this.review = null;
      this.ignoreIssues = false;
      if (this.period) this.load();
    }
  }

  load(): void {
    const period = this.period;
    if (!period) return;
    this.loading = true;
    this.apiService
      .post<PayrollReview>(this.apiService.SALARY.REVIEW_PERIOD, {
        ...period,
        thresholdPercent: this.thresholdPercent ?? 20,
      })
      .subscribe({
        next: (review) => {
          if (period !== this.period) return;
          this.review = review;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.message.error(this.i18n.genericError(err.error));
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  finalize(): void {
    if (!this.period) return;
    this.submitting = true;
    this.apiService
      .post<number>(this.apiService.SALARY.FINALIZE_PERIOD, {
        ...this.period,
        ignoreIssues: this.ignoreIssues,
      })
      .subscribe({
        next: (count) => {
          this.message.success(this.i18n.instant('salary.finalizeSuccess', { count }));
          this.submitting = false;
          this.finalized.emit();
        },
        error: (err: any) => {
          this.message.error(this.i18n.genericError(err.error));
          this.submitting = false;
          this.cdr.markForCheck();
        },
      });
  }

  employeeLabel(item: { employeeCode?: string | null; employeeName?: string | null }): string {
    return [item.employeeCode, item.employeeName].filter(Boolean).join(' - ') || '-';
  }
}
