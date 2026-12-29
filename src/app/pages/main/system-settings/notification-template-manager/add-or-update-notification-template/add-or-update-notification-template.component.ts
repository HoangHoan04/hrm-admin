import { ROUTES_CONFIG } from '@/app/core/constants/common';
import { NotificationTemplate } from '@/app/core/models';
import { ApiService, I18nMessageService } from '@/app/core/services';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  standalone: false,
  selector: 'app-add-or-update-notification-template',
  templateUrl: './add-or-update-notification-template.component.html',
  styleUrls: [],
})
export class AddOrUpdateNotificationTemplateComponent implements OnInit {
  id: string | null = null;
  isEdit = false;
  loading = false;
  submitting = false;
  validateForm!: FormGroup;
  channelOptions = [
    { value: 'EMAIL', labelKey: 'system.notificationTemplate.channelEmail' },
    { value: 'SMS', labelKey: 'system.notificationTemplate.channelSms' },
    { value: 'ZALO', labelKey: 'system.notificationTemplate.channelZalo' },
  ];

  readonly codeOptions = [
    'LEAVE',
    'OVERTIME',
    'ATTENDANCE',
    'PAYSLIP',
    'CONTRACT',
    'RECRUITMENT',
    'PERFORMANCE',
    'SYSTEM',
    'ANNOUNCEMENT',
  ];
  readonly variables = ['title', 'content', 'employeeName', 'employeeCode', 'date']
    .map((v) => `{{${v}}}`)
    .join(', ');
  readonly zaloBodyExample = '{"ten_nhan_vien": "{{employeeName}}", "noi_dung": "{{content}}"}';

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
    private readonly apiService: ApiService,
  ) {}

  ngOnInit(): void {
    this.validateForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(50)]],
      channel: ['EMAIL', [Validators.required]],
      subject: ['', [Validators.maxLength(255)]],
      externalTemplateId: ['', [Validators.maxLength(100)]],
      body: ['', [Validators.required]],
      isActive: [true],
      note: [''],
    });
    this.validateForm.get('channel')!.valueChanges.subscribe((channel) => {
      const control = this.validateForm.get('externalTemplateId')!;
      control.setValidators(
        channel === 'ZALO'
          ? [Validators.required, Validators.maxLength(100)]
          : [Validators.maxLength(100)],
      );
      control.updateValueAndValidity();
    });
    this.id = this.route.snapshot.paramMap.get('id');
    this.isEdit = !!this.id;
    if (this.isEdit && this.id) this.loadDetail(this.id);
  }

  get isZalo(): boolean {
    return this.validateForm.get('channel')!.value === 'ZALO';
  }

  loadDetail(id: string): void {
    this.loading = true;
    this.apiService
      .post<NotificationTemplate>(this.apiService.NOTIFICATION_TEMPLATE.DETAIL, { id })
      .subscribe({
        next: (item) => {
          this.validateForm.patchValue(item);
          this.validateForm.get('code')!.disable();
          this.loading = false;
        },
        error: (err: any) => {
          this.message.error(this.i18n.loadDetailFailed(err.error));
          this.goBack();
        },
      });
  }

  goBack(): void {
    this.router.navigate([ROUTES_CONFIG.SETTING_SYSTEM.children.NOTIFICATION_TEMPLATE.path]);
  }

  submitForm(): void {
    if (this.validateForm.invalid) {
      Object.values(this.validateForm.controls).forEach((c) => {
        c.markAsDirty();
        c.updateValueAndValidity({ onlySelf: true });
      });
      return;
    }
    this.submitting = true;
    const payload = this.validateForm.getRawValue();
    const endpoint = this.isEdit
      ? this.apiService.NOTIFICATION_TEMPLATE.UPDATE
      : this.apiService.NOTIFICATION_TEMPLATE.CREATE;
    const body = this.isEdit ? { ...payload, id: this.id } : payload;
    this.apiService.post<any>(endpoint, body).subscribe({
      next: () => {
        this.message.success(this.isEdit ? this.i18n.updateSuccess() : this.i18n.createSuccess());
        this.goBack();
      },
      error: (err: any) => {
        this.message.error(this.i18n.genericError(err.error));
        this.submitting = false;
      },
    });
  }
}
