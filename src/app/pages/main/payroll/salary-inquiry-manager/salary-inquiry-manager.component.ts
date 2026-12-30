import { PERMISSION_CODES } from '@/app/core/constants/common';
import { enumData } from '@/app/core/constants/enums';
import { EmployeeSelectBoxDto, PagedResult, SalaryInquiry } from '@/app/core/models';
import { ApiService, I18nMessageService, PermissionService } from '@/app/core/services';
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

type InquiryRow = SalaryInquiry & {
  employeeDisplay: string;
  itemDisplay: string;
  statusLabel: string;
};

@Component({
  standalone: false,
  selector: 'app-salary-inquiry-manager',
  templateUrl: './salary-inquiry-manager.component.html',
  styleUrls: [],
})
export class SalaryInquiryManagerComponent implements OnInit {
  readonly RESOLVED = enumData.SALARY_INQUIRY_STATUS.RESOLVED.value;

  data: InquiryRow[] = [];
  loading = false;
  submitting = false;
  selected: SalaryInquiry | null = null;
  reply = '';
  canReply = false;

  pagination: PaginationConfig = {
    current: enumData.PAGE.PAGE_INDEX,
    pageSize: enumData.PAGE.PAGE_SIZE,
    total: enumData.PAGE.TOTAL,
    showTotal: true,
  };

  filters: Record<string, any> = { employeeId: null, status: null };

  filterConfig: FilterConfig = {
    show: true,
    collapsible: true,
    defaultOpen: true,
    title: 'common.filter.title',
    actionsAlign: 'center',
  };

  filterFields: FilterField[] = [
    {
      key: 'employeeId',
      label: 'salary.employeeName',
      type: 'select',
      placeholder: 'salary.filterEmployee',
      col: 8,
      allowClear: true,
      options: [],
    },
    {
      key: 'status',
      label: 'salary.status',
      type: 'select',
      placeholder: 'salary.filterStatus',
      col: 8,
      allowClear: true,
      options: Object.values(enumData.SALARY_INQUIRY_STATUS).map((item) => ({
        label: item.labelKey,
        value: item.value,
      })),
    },
  ];

  filterActions: FilterAction[] = [
    CommonFilterActions.search(() => this.onFilterSearch(), this.loading),
    CommonFilterActions.clear(() => this.onFilterClear()),
  ];

  columns: TableColumn[] = [
    { field: 'employeeDisplay', header: 'salary.employeeName', type: 'text' },
    { field: 'periodCode', header: 'salary.period', type: 'text' },
    { field: 'itemDisplay', header: 'salary.inquiry.item', type: 'text' },
    { field: 'statusLabel', header: 'salary.status', type: 'text' },
    { field: 'lastMessageAt', header: 'salary.inquiry.lastMessageAt', type: 'datetime' },
  ];

  rowActions: RowAction[] = [
    {
      key: 'view',
      icon: 'message',
      tooltip: 'salary.inquiry.open',
      severity: 'primary',
      onClick: (record) => this.open(record),
    },
  ];

  constructor(
    private readonly message: NzMessageService,
    private readonly i18n: I18nMessageService,
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef,
    private readonly permissionSvc: PermissionService,
  ) {}

  ngOnInit(): void {
    this.canReply = this.permissionSvc.has(PERMISSION_CODES.PAYROLL_INQUIRY_REPLY);
    this.apiService
      .post<EmployeeSelectBoxDto[]>(this.apiService.EMPLOYEE.SELECT_BOX, {})
      .subscribe({
        next: (items) => {
          const field = this.filterFields.find((f) => f.key === 'employeeId');
          if (field) {
            field.options = items.map((item) => ({
              label: item.code ? `${item.code} - ${item.name}` : item.name,
              value: item.id,
            }));
          }
          this.cdr.markForCheck();
        },
      });
    this.loadData();
  }

  loadData(): void {
    this.setLoading(true);
    this.apiService
      .post<PagedResult<SalaryInquiry>>(this.apiService.SALARY_INQUIRY.PAGINATION, {
        pageIndex: this.pagination.current,
        pageSize: this.pagination.pageSize,
        employeeId: this.filters['employeeId'] || null,
        status: this.filters['status'] || null,
      })
      .subscribe({
        next: (res) => {
          this.data = res.items.map((item) => ({
            ...item,
            employeeDisplay: this.employeeLabel(item),
            itemDisplay: item.itemName || this.i18n.instant('salary.inquiry.wholePayslip'),
            statusLabel: this.statusLabel(item.status),
          }));
          this.pagination.total = res.totalCount;
          this.setLoading(false);
        },
        error: (err: any) => {
          this.message.error(this.i18n.loadListFailed('salary.inquiry.entityName', err.error));
          this.setLoading(false);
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
    this.filters = { employeeId: null, status: null };
    this.onFilterSearch();
  }

  onPageChange(event: { page: number; pageSize: number }): void {
    this.pagination.current = event.page;
    this.pagination.pageSize = event.pageSize;
    this.loadData();
  }

  open(item: SalaryInquiry): void {
    this.selected = item;
    this.reply = '';
  }

  close(): void {
    this.selected = null;
  }

  sendReply(): void {
    const content = this.reply.trim();
    if (!content) return;
    this.submit(this.apiService.SALARY_INQUIRY.REPLY, { content });
  }

  resolve(): void {
    this.submit(this.apiService.SALARY_INQUIRY.RESOLVE, {});
  }

  employeeLabel(item: SalaryInquiry): string {
    return [item.employeeCode, item.employeeName].filter(Boolean).join(' - ') || '-';
  }

  statusLabel(status: string): string {
    const meta = Object.values(enumData.SALARY_INQUIRY_STATUS).find((x) => x.value === status);
    return meta ? this.i18n.instant(meta.labelKey) : status;
  }

  private submit(url: string, body: Record<string, any>): void {
    if (!this.selected) return;
    this.submitting = true;
    this.apiService.post<SalaryInquiry>(url, { id: this.selected.id, ...body }).subscribe({
      next: (item) => {
        this.selected = item;
        this.reply = '';
        this.submitting = false;
        this.loadData();
      },
      error: (err: any) => {
        this.message.error(this.i18n.genericError(err.error));
        this.submitting = false;
        this.cdr.markForCheck();
      },
    });
  }

  private setLoading(loading: boolean): void {
    this.loading = loading;
    const search = this.filterActions.find((a) => a.key === 'search');
    if (search) search.loading = loading;
    this.cdr.markForCheck();
  }
}
