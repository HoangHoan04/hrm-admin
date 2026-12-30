import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import {
  AuthSession,
  CoreApp,
  CoreInfo,
  SsoProvider,
  SsoStart,
  SsoStatus,
  TwoFactorSetup,
} from '../models/system/settings.models';
import { ApiService } from './api.service';
import { PermissionService } from './permission.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly KEY_USER = 'auth_user';
  private readonly KEY_EMAIL = 'auth_email';
  private readonly KEY_TOKEN = 'auth_token';
  private readonly KEY_REFRESH_TOKEN = 'auth_refresh_token';
  private readonly KEY_SSO_STATE = 'auth_sso_state';
  private readonly KEY_ROLE = 'auth_role';
  private readonly KEY_USER_ID = 'auth_user_id';

  constructor(
    private readonly apiService: ApiService,
    private readonly permissionService: PermissionService,
  ) {}

  get isLoggedIn(): boolean {
    return !!sessionStorage.getItem(this.KEY_TOKEN);
  }

  get currentUser(): string | null {
    return sessionStorage.getItem(this.KEY_USER);
  }

  get currentEmail(): string | null {
    return sessionStorage.getItem(this.KEY_EMAIL);
  }

  get currentRole(): string | null {
    return sessionStorage.getItem(this.KEY_ROLE);
  }

  get currentUserId(): string | null {
    return sessionStorage.getItem(this.KEY_USER_ID);
  }

  get token(): string | null {
    return sessionStorage.getItem(this.KEY_TOKEN);
  }

  get refreshToken(): string | null {
    return sessionStorage.getItem(this.KEY_REFRESH_TOKEN);
  }

  login(identifier: string, password: string, code2fa?: string): Observable<any> {
    const payload = {
      email: identifier,
      password,
      code2fa: code2fa || null,
    };
    return this.apiService
      .post<any>(this.apiService.AUTH.LOGIN, payload)
      .pipe(tap((res) => this.applyLoginResponse(res)));
  }

  getSsoStatus(): Observable<SsoStatus> {
    return this.apiService.get<SsoStatus>(this.apiService.AUTH.SSO_STATUS);
  }

  startSso(provider: SsoProvider): Observable<SsoStart> {
    return this.apiService
      .post<SsoStart>(this.apiService.AUTH.SSO_START(provider), {})
      .pipe(tap((res) => sessionStorage.setItem(this.KEY_SSO_STATE, res.state)));
  }

  /** So sánh state trả về với state của chính trình duyệt này; mỗi state chỉ dùng được một lần. */
  consumeSsoState(state: string): boolean {
    const expected = sessionStorage.getItem(this.KEY_SSO_STATE);
    sessionStorage.removeItem(this.KEY_SSO_STATE);
    return !!expected && expected === state;
  }

  completeSso(provider: SsoProvider, code: string, state: string): Observable<any> {
    return this.apiService
      .post<any>(this.apiService.AUTH.SSO_CALLBACK(provider), { code, state, platform: 'WEB' })
      .pipe(tap((res) => this.applyLoginResponse(res)));
  }

  verifySsoTwoFactor(ticket: string, code2fa: string): Observable<any> {
    return this.apiService
      .post<any>(this.apiService.AUTH.SSO_VERIFY_2FA, { ticket, code2fa, platform: 'WEB' })
      .pipe(tap((res) => this.applyLoginResponse(res)));
  }

  getCoreInfo(): Observable<CoreInfo> {
    return this.apiService.get<CoreInfo>(this.apiService.CORE.INFO);
  }

  /** Rời trang sang Core; HrmApi nhận kết quả rồi trả về /auth/core. */
  startCoreLogin(): void {
    window.location.assign(this.apiService.CORE.START);
  }

  redeemCoreTicket(ticket: string): Observable<any> {
    return this.apiService
      .postWithCookie<any>(this.apiService.CORE.TICKET, { ticket, platform: 'WEB' })
      .pipe(tap((res) => this.applyLoginResponse(res)));
  }

  getCoreApps(): Observable<CoreApp[]> {
    return this.apiService.get<CoreApp[]>(this.apiService.CORE.APPS);
  }

  setupTwoFactor(): Observable<TwoFactorSetup> {
    return this.apiService.post<TwoFactorSetup>(this.apiService.AUTH.TWO_FA_SETUP, {});
  }

  enableTwoFactor(code: string): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.TWO_FA_ENABLE, { code });
  }

  disableTwoFactor(code: string, password: string): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.TWO_FA_DISABLE, { code, password });
  }

  listSessions(): Observable<AuthSession[]> {
    return this.apiService.get<AuthSession[]>(this.apiService.AUTH.SESSIONS_LIST);
  }

  revokeSession(id: string): Observable<any> {
    return this.apiService.delete<any>(`${this.apiService.AUTH.SESSIONS_REVOKE}/${id}`);
  }

  logout(): void {
    const rfToken = this.refreshToken;
    if (rfToken) {
      this.apiService.post<any>(this.apiService.AUTH.LOGOUT, { refreshToken: rfToken }).subscribe({
        next: () => {},
        error: () => {},
      });
    }
    sessionStorage.removeItem(this.KEY_TOKEN);
    sessionStorage.removeItem(this.KEY_REFRESH_TOKEN);
    sessionStorage.removeItem(this.KEY_USER);
    sessionStorage.removeItem(this.KEY_EMAIL);
    sessionStorage.removeItem(this.KEY_ROLE);
    sessionStorage.removeItem(this.KEY_USER_ID);
    this.permissionService.clear();
  }

  refreshTokens(refreshToken: string): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.REFRESH, { refreshToken }).pipe(
      tap((res) => {
        const token = res?.accessToken || res?.token;
        const newRefreshToken = res?.refreshToken || refreshToken;
        if (token) {
          sessionStorage.setItem(this.KEY_TOKEN, token);
          sessionStorage.setItem(this.KEY_REFRESH_TOKEN, newRefreshToken);
          const user = res.user;
          if (user) {
            const userName = user.fullName || user.email || res.username;
            if (userName) sessionStorage.setItem(this.KEY_USER, userName);
            if (user.email) sessionStorage.setItem(this.KEY_EMAIL, user.email);
            if (user.role) sessionStorage.setItem(this.KEY_ROLE, user.role);
            if (user.id) sessionStorage.setItem(this.KEY_USER_ID, user.id);

            const roles = user.role ? [user.role] : Array.isArray(res.roles) ? res.roles : [];
            this.permissionService.setAuthContext({
              roles,
              permissions: Array.isArray(res.permissions) ? res.permissions : [],
              type: user.role ?? res.type ?? this.permissionService.userType,
            });
          }
        }
      }),
    );
  }

  changePassword(body: any): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.CHANGE_PASSWORD, body);
  }

  forgotPassword(email: string): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.FORGOT_PASSWORD, { email });
  }

  verifyResetOtp(email: string, otp: string): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.VERIFY_RESET_OTP, { email, otp });
  }

  resetPasswordWithOtp(body: {
    email: string;
    otp: string;
    newPassword: string;
    confirmNewPassword: string;
  }): Observable<any> {
    return this.apiService.post<any>(this.apiService.AUTH.RESET_PASSWORD, body);
  }

  getInfoUser(): Observable<any> {
    return this.apiService.get<any>(this.apiService.AUTH.ME).pipe(
      tap((user) => {
        if (!user) return;
        const userName = user.fullName || user.email || user.username;
        if (userName) sessionStorage.setItem(this.KEY_USER, userName);
        if (user.email) sessionStorage.setItem(this.KEY_EMAIL, user.email);
        if (user.role) sessionStorage.setItem(this.KEY_ROLE, user.role);
        if (user.id) sessionStorage.setItem(this.KEY_USER_ID, user.id);

        const roles = user.role ? [user.role] : Array.isArray(user.roles) ? user.roles : [];
        this.permissionService.setAuthContext({
          roles,
          permissions: Array.isArray(user.permissions) ? user.permissions : [],
          type: user.role ?? user.type ?? this.permissionService.userType,
        });
      }),
    );
  }

  private applyLoginResponse(res: any): void {
    if (!res || res.requiresTwoFactor) return;
    const token = res.accessToken || res.token;
    if (token) {
      sessionStorage.setItem(this.KEY_TOKEN, token);
      if (res.refreshToken) sessionStorage.setItem(this.KEY_REFRESH_TOKEN, res.refreshToken);

      const user = res.user;
      const userName = user?.fullName || user?.email || res.username;
      const userEmail = user?.email || res.email;
      const userRole = user?.role || res.role;
      const userId = user?.id || res.userId;

      if (userName) sessionStorage.setItem(this.KEY_USER, userName);
      if (userEmail) sessionStorage.setItem(this.KEY_EMAIL, userEmail);
      if (userRole) sessionStorage.setItem(this.KEY_ROLE, userRole);
      if (userId) sessionStorage.setItem(this.KEY_USER_ID, userId);

      const roles = userRole ? [userRole] : Array.isArray(res.roles) ? res.roles : [];
      this.permissionService.setAuthContext({
        roles,
        permissions: Array.isArray(res.permissions) ? res.permissions : [],
        type: userRole ?? res.type ?? null,
      });
    }
  }
}
