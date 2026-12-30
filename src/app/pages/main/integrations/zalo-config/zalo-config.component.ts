import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult, SendTestResult, ZaloOaConfig } from '@/app/core/models';
import { ApiService, I18nMessageService } from '@/app/core/services';
import { PermissionService } from '@/app/core/services/permission.service';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  standalone: false,
  selector: 'app-zalo-config',
  templateUrl: './zalo-config.component.html',
  styleUrls: [],
})
export class ZaloConfigComponent implements OnInit {
  loading = false;
  submitting = false;
  testing = false;
  canManage = false;
  validateForm!: FormGroup;
  testForm!: FormGroup;
  detailId: string | null = null;
  accessTokenExpiresAt: string | null = null;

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
      oaId: ['', [Validators.required, Validators.maxLength(80)]],
      appId: ['', [Validators.required, Validators.maxLength(80)]],
      secretKey: ['', [Validators.required, Validators.maxLength(500)]],
      accessToken: [''],
      refreshToken: ['', [Validators.required]],
      isActive: [true],
      note: [''],
    });
    this.testForm = this.fb.group({
      phoneNumber: ['', [Validators.required]],
      templateId: ['', [Validators.required]],
      templateData: ['{}'],
    });
    if (!this.canManage) {
      this.validateForm.disable();
      this.testForm.disable();
    }
    this.loadLatest();
  }

  loadLatest(): void {
    this.loading = true;
    this.apiService
      .post<PagedResult<ZaloOaConfig>>(this.apiService.ZALO_OA_CONFIG.PAGINATION, {
        pageIndex: 1,
        pageSize: 1,
      })
      .subscribe({
        next: (res) => {
          const item = res?.items?.[0];
          if (item) {
            this.detailId = item.id;
            this.apiService
              .post<ZaloOaConfig>(this.apiService.ZALO_OA_CONFIG.DETAIL, { id: item.id })
              .subscribe({
                next: (detail) => {
                  this.validateForm.patchValue(detail);
                  this.accessTokenExpiresAt = detail.accessTokenExpiresAt ?? null;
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
      ? this.apiService.ZALO_OA_CONFIG.UPDATE
      : this.apiService.ZALO_OA_CONFIG.CREATE;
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

  private parseTemplateData(text: string): Record<string, string> | null {
    try {
      const value = JSON.parse(text?.trim() || '{}');
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, String(v)]));
    } catch {
      return null;
    }
  }

  sendTest(): void {
    if (!this.canManage || this.testForm.invalid) return;
    if (!this.detailId) {
      this.message.warning(this.i18n.instant('system.integrations.saveFirst'));
      return;
    }
    const raw = this.testForm.getRawValue();
    const templateData = this.parseTemplateData(raw.templateData);
    if (!templateData) {
      this.message.error(this.i18n.instant('system.integrations.templateDataInvalid'));
      return;
    }
    this.testing = true;
    const payload = {
      configId: this.detailId,
      phoneNumber: raw.phoneNumber,
      templateId: raw.templateId,
      templateData,
    };
    this.apiService
      .post<SendTestResult>(this.apiService.INTEGRATIONS.ZALO_SEND_TEST, payload)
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
