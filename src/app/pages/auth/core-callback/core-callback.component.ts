import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';

/** Trang HrmApi trả người dùng về sau khi đăng nhập trên Core. */
@Component({
  standalone: false,
  selector: 'app-core-callback',
  template: `
    <div class="login-container">
      @if (errorMessage) {
        <div class="alert-wrapper">
          <nz-alert nzType="error" [nzMessage]="errorMessage" nzShowIcon></nz-alert>
        </div>
        <button nz-button nzBlock nzSize="large" type="button" (click)="backToLogin()">
          {{ 'auth.backToLogin' | translate }}
        </button>
      } @else {
        <div class="login-header">
          <nz-spin nzSimple nzSize="large"></nz-spin>
          <p class="header-subtitle">{{ 'auth.ssoProcessing' | translate }}</p>
        </div>
      }
    </div>
  `,
  styleUrls: ['../login/login.component.scss'],
})
export class CoreCallbackComponent implements OnInit {
  errorMessage: string | null = null;

  constructor(
    private readonly router: Router,
    private readonly auth: AuthService,
    private readonly translate: TranslateService,
  ) {}

  ngOnInit(): void {
    // Vé nằm sau dấu # nên không vào nhật ký máy chủ; xóa ngay để không nằm lại trong lịch sử trình duyệt.
    const params = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(window.history.state, '', window.location.pathname);

    const ticket = params.get('ticket');
    if (!ticket) {
      this.errorMessage = params.get('error') || this.translate.instant('auth.ssoFailed');
      return;
    }

    const returnUrl = params.get('returnUrl') || '/';
    this.auth.redeemCoreTicket(ticket).subscribe({
      next: () =>
        this.router.navigateByUrl(/^\/(?![/\\])/.test(returnUrl) ? returnUrl : '/', {
          replaceUrl: true,
        }),
      error: (err) => {
        const body = err?.error;
        this.errorMessage =
          body?.message ||
          (typeof body === 'string' && body) ||
          this.translate.instant('auth.ssoFailed');
      },
    });
  }

  backToLogin(): void {
    this.router.navigateByUrl('/auth/login');
  }
}
