import { AuthSession } from '@/app/core/models';
import { AuthService, I18nMessageService } from '@/app/core/services';
import { Component, OnInit } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';

/** Các phiên đăng nhập của chính người dùng, mở từ menu tài khoản nên ai cũng xem được. */
@Component({
  standalone: false,
  selector: 'app-sessions-list',
  templateUrl: './sessions-list.component.html',
})
export class SessionsListComponent implements OnInit {
  sessions: AuthSession[] = [];
  loading = false;

  constructor(
    private readonly auth: AuthService,
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.auth.listSessions().subscribe({
      next: (items) => {
        this.sessions = items ?? [];
        this.loading = false;
      },
      error: (err: any) => {
        this.message.error(this.i18n.loadListFailed('system.sessions.entityName', err.error));
        this.loading = false;
      },
    });
  }

  /** Phiên trên web lưu nguyên User-Agent, rút gọn lại thành trình duyệt và hệ điều hành. */
  deviceLabel(session: AuthSession): string {
    const name = session.deviceName;
    if (!name?.startsWith('Mozilla/')) return name || session.platform;
    const find = (rules: [RegExp, string][]) => rules.find(([rule]) => rule.test(name))?.[1];
    const browser = find([
      [/Edg\//, 'Edge'],
      [/OPR\//, 'Opera'],
      [/Firefox\//, 'Firefox'],
      [/Chrome\//, 'Chrome'],
      [/Safari\//, 'Safari'],
    ]);
    const os = find([
      [/Android/, 'Android'],
      [/iPhone|iPad/, 'iOS'],
      [/Windows/, 'Windows'],
      [/Mac OS X/, 'macOS'],
      [/Linux/, 'Linux'],
    ]);
    return [browser, os].filter(Boolean).join(' · ') || session.platform;
  }

  revoke(session: AuthSession): void {
    this.auth.revokeSession(session.id).subscribe({
      next: () => {
        this.message.success(this.i18n.instant('system.sessions.revokeSuccess'));
        this.load();
      },
      error: (err: any) => this.message.error(this.i18n.genericError(err.error)),
    });
  }
}
