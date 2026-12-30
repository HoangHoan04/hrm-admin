import { PERMISSION_CODES } from '@/app/core/constants/common';
import { enumData } from '@/app/core/constants/enums';
import { OutboxMessage, PagedResult } from '@/app/core/models';
import { ApiService, I18nMessageService } from '@/app/core/services';
import { PermissionService } from '@/app/core/services/permission.service';
import { StaticTranslateService } from '@/app/core/services/static-translate.service';
import {
  CommonFilterActions,
  FilterAction,
  FilterConfig,
  FilterField,
} from '@/app/shared/components/filter-custom/filter-custom.types';
import {
  PaginationConfig,
  RowAction,
  TableColumn,
} from '@/app/shared/components/table-custom/table-custom.types';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';

const CHANNELS = [
  { value: 'EMAIL', label: 'system.notificationTemplate.channelEmail' },
  { value: 'SMS', label: 'system.notificationTemplate.channelSms' },
  { value: 'ZALO', label: 'system.notificationTemplate.channelZalo' },
  { value: 'PUSH', label: 'system.outbox.channelPush' },
  { value: 'WEBHOOK', label: 'system.webhook.entityName' },
];

const STATUSES = [
  { value: 'PENDING', label: 'system.outbox.statusPending' },
  { value: 'SENT', label: 'system.outbox.statusSent' },
  { value: 'FAILED', label: 'system.outbox.statusFailed' },
];

const labelOf = (options: { value: string; label: string }[], value: string): string => {
  const option = options.find((o) => o.value === value);
  return option ? StaticTranslateService.instant(option.label) : value;
};

@Component({
  standalone: false,
  selector: 'app-outbox-log',
  templateUrl: './outbox-log.component.html',
  styleUrls: [],
})
export class OutboxLogComponent implements OnInit {
  data: OutboxMessage[] = [];
  loading = false;
  pagination: PaginationConfig = {
    current: enumData.PAGE.PAGE_INDEX,
    pageSize: enumData.PAGE.PAGE_SIZE,
    total: enumData.PAGE.TOTAL,
    showTotal: true,
  };
  filters: Record<string, any> = { search: '', channel: null, status: null };
  filterConfig: FilterConfig = {
    show: true,
    collapsible: true,
    defaultOpen: true,
    title: 'common.filter.title',
    actionsAlign: 'center',
  };
  filterFields: FilterField[] = [
    {
      key: 'search',
      label: 'common.filter.search',
      type: 'input',
      placeholder: 'system.outbox.searchPlaceholder',
      col: 8,
      allowClear: true,
    },
    {
      key: 'channel',
      label: 'system.outbox.channel',
      type: 'select',
      col: 8,
      allowClear: true,
      options: CHANNELS,
    },
    {
      key: 'status',
      label: 'system.outbox.status',
      type: 'select',
      col: 8,
      allowClear: true,
      options: STATUSES,
    },
  ];
  filterActions: FilterAction[] = [
    CommonFilterActions.search(() => this.onFilterSearch(), this.loading),
    CommonFilterActions.clear(() => this.onFilterClear()),
  ];
  columns: TableColumn[] = [
    { field: 'createdAt', header: 'common.fields.createdAt', type: 'datetime' },
    {
      field: 'channel',
      header: 'system.outbox.channel',
      type: 'tag',
      render: (v: string) => labelOf(CHANNELS, v),
    },
    { field: 'recipient', header: 'system.outbox.recipient', type: 'text' },
    { field: 'subject', header: 'system.outbox.subject', type: 'text' },
    { field: 'eventType', header: 'system.outbox.eventType', type: 'text' },
    {
      field: 'status',
      header: 'system.outbox.status',
      type: 'badge',
      render: (v: string) => labelOf(STATUSES, v),
      badgeSeverity: (v: string) =>
        v === 'SENT' ? 'success' : v === 'FAILED' ? 'danger' : 'warning',
    },
    { field: 'attempts', header: 'system.outbox.attempts', type: 'number' },
    { field: 'sentAt', header: 'system.outbox.sentAt', type: 'datetime' },
    { field: 'lastError', header: 'system.outbox.lastError', type: 'text' },
  ];
  rowActions: RowAction[] = [
    {
      key: 'retry',
      icon: 'redo',
      tooltip: 'system.outbox.retry',
      severity: 'info',
      visible: (r: OutboxMessage) =>
        r.status === 'FAILED' && this.permissionSvc.has(PERMISSION_CODES.INTEGRATIONS_MANAGE),
      onClick: (r) => this.retry(r),
    },
  ];

  constructor(
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
    private readonly apiService: ApiService,
    private readonly permissionSvc: PermissionService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.cdr.markForCheck();
    this.apiService
      .post<PagedResult<OutboxMessage>>(this.apiService.INTEGRATIONS.OUTBOX_PAGINATION, {
        pageIndex: this.pagination.current,
        pageSize: this.pagination.pageSize,
        search: (this.filters['search'] || '').trim() || undefined,
        channel: this.filters['channel'] || undefined,
        status: this.filters['status'] || undefined,
      })
      .subscribe({
        next: (res) => {
          this.data = res.items;
          this.pagination.total = res.totalCount;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.message.error(this.i18n.loadListFailed('system.outbox.entityName', err.error));
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  onFiltersChange(filters: Record<string, any>): void {
    this.filters = filters;
  }

  onFilterSearch(): void {
    this.pagination.current = 1;
    this.loadData();
  }

  onFilterClear(): void {
    this.filters = { search: '', channel: null, status: null };
    this.pagination.current = 1;
    this.loadData();
  }

  onPageChange(e: { page: number; pageSize: number }): void {
    this.pagination.current = e.page;
    this.pagination.pageSize = e.pageSize;
    this.loadData();
  }

  private retry(item: OutboxMessage): void {
    this.apiService
      .post<boolean>(this.apiService.INTEGRATIONS.OUTBOX_RETRY, { id: item.id })
      .subscribe({
        next: () => {
          this.message.success(this.i18n.instant('system.outbox.retrySuccess'));
          this.loadData();
        },
        error: (err: any) => this.message.error(this.i18n.genericError(err.error)),
      });
  }
}
