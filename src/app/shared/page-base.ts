import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Directive, inject } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Observable } from 'rxjs';
import { SelectBoxDto } from '../core/models';
import { ApiService, I18nMessageService, PermissionService } from '../core/services';
import { downloadBlob, extractFileName } from '../core/utils/file.util';

/** Phần chung của các trang: gọi API có trạng thái chờ và báo lỗi, tải file, kiểm tra quyền. */
@Directive()
export abstract class PageBase {
  protected readonly api = inject(ApiService);
  protected readonly i18n = inject(I18nMessageService);
  protected readonly message = inject(NzMessageService);
  protected readonly cdr = inject(ChangeDetectorRef);
  private readonly permissions = inject(PermissionService);

  loading = false;
  saving = false;

  protected can(code: string): boolean {
    return this.permissions.has(code);
  }

  protected load<T>(url: string, body: any, done: (result: T) => void): void {
    this.loading = true;
    this.run(this.api.post<T>(url, body), done, () => (this.loading = false));
  }

  protected save<T>(url: string, body: any, done: (result: T) => void): void {
    this.saving = true;
    this.run(
      this.api.post<T>(url, body),
      (result) => {
        this.message.success(this.i18n.instant('common.messages.saved'));
        done(result);
      },
      () => (this.saving = false),
    );
  }

  protected download(url: string, body: any, fallbackName: string): void {
    this.saving = true;
    this.api.postBlob(url, body).subscribe({
      next: (res) => {
        downloadBlob(
          res.body!,
          extractFileName(res.headers.get('content-disposition'), fallbackName),
        );
        this.saving = false;
        this.cdr.markForCheck();
      },
      error: async (err: HttpErrorResponse) => {
        const text = err.error instanceof Blob ? await err.error.text() : '';
        let message: unknown = text;
        try {
          message = JSON.parse(text);
        } catch {
          // Máy chủ trả câu chữ thường
        }
        this.message.error(this.i18n.genericError(message));
        this.saving = false;
        this.cdr.markForCheck();
      },
    });
  }

  protected loadEmployees(done: (items: SelectBoxDto[]) => void): void {
    this.api.post<SelectBoxDto[]>(this.api.EMPLOYEE.SELECT_BOX, {}).subscribe({
      next: (items) => {
        done(items.map((x) => ({ ...x, name: x.code ? `${x.code} - ${x.name}` : x.name })));
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  private run<T>(request: Observable<T>, done: (result: T) => void, finish: () => void): void {
    request.subscribe({
      next: (result) => {
        finish();
        done(result);
        this.cdr.markForCheck();
      },
      error: (err: HttpErrorResponse) => {
        finish();
        this.message.error(this.i18n.genericError(err.error));
        this.cdr.markForCheck();
      },
    });
  }
}
