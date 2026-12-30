import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult, SendTestResult, SmsGatewayConfig } from '@/app/core/models';
import { ApiService, I18nMessageService } from '@/app/core/services';
import { PermissionService } from '@/app/core/services/permission.service';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  standalone: false,
  selector: 'app-sms-config',
  templateUrl: './sms-config.component.html',
  styleUrls: [],
})
export class SmsConfigComponent implements OnInit {
  loading = false;
  submitting = false;
  testing = false;
  canManage = false;
  validateForm!: FormGroup;
  testForm!: FormGroup;
  detailId: string | null = null;

  constructor(
    private readonly fb: FormBuilder,
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
    private readonly apiService: ApiService,
    private readonly permissionSvc: PermissionService,
  ) {}

  ngOnInit(): void {
    this.canManage = this.permissionSvc.has(PERMISSION_CODES.INTEGRATIONS_MANAGE);
    this.validateForm = this.fb.group({
      provider: ['ESMS', [Validators.required]],
      apiUrl: ['', [Validators.maxLength(1000)]],
      apiKey: ['', [Validators.required, Validators.maxLength(500)]],
      secretKey: ['', [Validators.maxLength(500)]],
      senderId: ['', [Validators.maxLength(80)]],
      isActive: [true],
      note: [''],
    });
    this.testForm = this.fb.group({
      phoneNumber: ['', [Validators.required]],
      message: ['THOHO HRM: tin nhan thu', [Validators.required]],
    });
    this.applyProviderRules(this.validateForm.get('provider')!.value);
    this.validateForm.get('provider')!.valueChanges.subscribe((v) => this.applyProviderRules(v));
    if (!this.canManage) {
      this.validateForm.disable();
      this.testForm.disable();
    }
    this.loadLatest();
  }

  get isEsms(): boolean {
    return this.validateForm.get('provider')!.value === 'ESMS';
  }

  /** eSMS cần Secret Key và Brandname; cổng HTTP khác cần địa chỉ API. */
  private applyProviderRules(provider: string): void {
    const esms = provider === 'ESMS';
    const rules: Record<string, [boolean, number]> = {
      apiUrl: [!esms, 1000],
      secretKey: [esms, 500],
      senderId: [esms, 80],
    };
    Object.entries(rules).forEach(([name, [required, max]]) => {
      const control = this.validateForm.get(name)!;
      control.setValidators(
        required ? [Validators.required, Validators.maxLength(max)] : [Validators.maxLength(max)],
      );
      control.updateValueAndValidity({ emitEvent: false });
    });
  }

  loadLatest(): void {
    this.loading = true;
    this.apiService
      .post<PagedResult<SmsGatewayConfig>>(this.apiService.SMS_GATEWAY_CONFIG.PAGINATION, {
        pageIndex: 1,
        pageSize: 1,
      })
      .subscribe({
        next: (res) => {
          const item = res?.items?.[0];
          if (item) {
            this.detailId = item.id;
            this.apiService
              .post<SmsGatewayConfig>(this.apiService.SMS_GATEWAY_CONFIG.DETAIL, { id: item.id })
              .subscribe({
                next: (detail) => {
                  this.validateForm.patchValue(detail);
                  this.loading = false;
                },
                error: (err: any) => {
                  this.message.error(this.i18n.loadDetailFailed(err.error));
                  this.loading = false;
                },
              });
          } else {
            this.detailId = null;
            this.loading = false;
          }
        },
        error: (err: any) => {
          this.message.error(this.i18n.genericError(err.error));
          this.loading = false;
        },
      });
  }

  submitForm(): void {
    if (!this.canManage || this.validateForm.invalid) {
      Object.values(this.validateForm.controls).forEach((c) => {
        c.markAsDirty();
        c.updateValueAndValidity({ onlySelf: true });
      });
      return;
    }
    this.submitting = true;
    const payload = this.validateForm.getRawValue();
    const endpoint = this.detailId
      ? this.apiService.SMS_GATEWAY_CONFIG.UPDATE
      : this.apiService.SMS_GATEWAY_CONFIG.CREATE;
    const body = this.detailId ? { ...payload, id: this.detailId } : payload;
    this.apiService.post<any>(endpoint, body).subscribe({
      next: (id) => {
        if (!this.detailId && id) this.detailId = id;
        this.message.success(this.detailId ? this.i18n.updateSuccess() : this.i18n.createSuccess());
        this.submitting = false;
        this.loadLatest();
      },
      error: (err: any) => {
        this.message.error(this.i18n.genericError(err.error));
        this.submitting = false;
      },
    });
  }

  sendTest(): void {
    if (!this.canManage || this.testForm.invalid) return;
    if (!this.detailId) {
      this.message.warning(this.i18n.instant('system.integrations.saveFirst'));
      return;
    }
    this.testing = true;
    const payload = {
      configId: this.detailId,
      ...this.testForm.getRawValue(),
    };
    this.apiService
      .post<SendTestResult>(this.apiService.SMS_GATEWAY_CONFIG.SEND_TEST, payload)
      .subscribe({
        next: (res) => {
          this.message.success(res.message);
          this.testing = false;
        },
        error: (err: any) => {
          this.message.error(this.i18n.genericError(err.error));
          this.testing = false;
        },
      });
  }
}
