import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SsoProvider } from '../../../core/models/system/settings.models';
import { AuthService } from '../../../core/services/auth.service';

/** Trang Google hoặc Microsoft trả người dùng về sau khi đăng nhập. */
@Component({
  standalone: false,
  selector: 'app-sso-callback',
  templateUrl: './sso-callback.component.html',
  styleUrls: ['../login/login.component.scss'],
})
export class SsoCallbackComponent implements OnInit {
  loading = true;
  errorMessage: string | null = null;
  ticket: string | null = null;
  twoFactorCode = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly auth: AuthService,
    private readonly translate: TranslateService,
  ) {}

  ngOnInit(): void {
    const provider = this.route.snapshot.paramMap.get('provider') as SsoProvider;
    const { code, state, error } = this.route.snapshot.queryParams;
    const stateMatches = this.auth.consumeSsoState(state ?? '');

    if (error) {
      this.fail(null, error === 'access_denied' ? 'auth.ssoCancelled' : 'auth.ssoFailed');
      return;
    }
    if (!stateMatches) {
      this.fail(null, 'auth.ssoStateMismatch');
      return;
    }
    if (!code) {
      this.fail(null, 'auth.ssoFailed');
      return;
    }

    this.auth.completeSso(provider, code, state).subscribe({
      next: (res) => {
        if (res?.requiresTwoFactor) {
          this.ticket = res.ticket;
          this.loading = false;
          return;
        }
        this.finish(res);
      },
      error: (err) => this.fail(err, 'auth.ssoFailed'),
    });
  }

  submitTwoFactor(): void {
    const code = this.twoFactorCode.trim();
    if (!/^\d{6}$/.test(code)) {
      this.errorMessage = this.translate.instant('auth.twoFactorCodeRequired');
      return;
    }
    this.errorMessage = null;
    this.loading = true;
    this.auth.verifySsoTwoFactor(this.ticket!, code).subscribe({
      next: (res) => this.finish(res),
      error: (err) => this.fail(err, 'auth.twoFactorInvalid'),
    });
  }

  backToLogin(): void {
    this.router.navigateByUrl('/auth/login');
  }

  private finish(res: any): void {
    // Thay địa chỉ để mã đăng nhập không nằm lại trong lịch sử trình duyệt.
    this.router.navigateByUrl(res?.mustChangePassword ? '/auth/change-password' : '/', {
      replaceUrl: true,
    });
  }

  private fail(err: any, fallbackKey: string): void {
    this.loading = false;
    const body = err?.error;
    this.errorMessage =
      body?.message || (typeof body === 'string' && body) || this.translate.instant(fallbackKey);
  }
}
