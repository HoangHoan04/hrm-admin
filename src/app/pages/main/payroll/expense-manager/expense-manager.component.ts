import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult, SelectBoxDto } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface Claim {
  id: string;
  code: string;
  employeeCode: string;
  employeeName?: string;
  departmentName?: string;
  title: string;
  destination?: string;
  fromDate: string;
  toDate: string;
  totalAmount: number;
  approvedAmount?: number;
  status: string;
  payWithSalary: boolean;
  payYear?: number;
  payMonth?: number;
  reviewNote?: string;
}

interface Detail {
  claim: Claim;
  items: {
    category: string;
    spentOn: string;
    description?: string;
    amount: number;
    invoiceNumber?: string;
    invoiceUrl?: string;
    warnings: string[];
  }[];
}

interface Limit {
  id?: string;
  category: string;
  positionMasterId?: string | null;
  positionName?: string;
  maxPerDay: number | null;
}

@Component({
  standalone: false,
  selector: 'app-expense-manager',
  templateUrl: './expense-manager.component.html',
})
export class ExpenseManagerComponent extends PageBase implements OnInit {
  readonly canApprove = this.can(PERMISSION_CODES.PAYROLL_EXPENSE_APPROVE);
  readonly canManage = this.can(PERMISSION_CODES.PAYROLL_EXPENSE_MANAGE);
  readonly statuses = ['SUBMITTED', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED'];
  readonly categories = ['TRANSPORT', 'HOTEL', 'MEAL', 'PER_DIEM', 'CLIENT', 'OTHER'];
  readonly colors: Record<string, string> = {
    SUBMITTED: 'orange',
    APPROVED: 'blue',
    PAID: 'green',
    REJECTED: 'red',
  };
  readonly pageSize = 20;

  status: string | null = 'SUBMITTED';
  keyword = '';
  rows: Claim[] = [];
  total = 0;
  pageIndex = 1;
  detail: Detail | null = null;
  approvedAmount: number | null = null;
  note = '';
  limits: Limit[] = [];
  limit: Limit | null = null;
  positions: SelectBoxDto[] = [];

  ngOnInit(): void {
    this.reload();
    this.reloadLimits();
    this.api.post<SelectBoxDto[]>(this.api.POSITION_MASTER.SELECT_BOX, {}).subscribe({
      next: (items) => (this.positions = items),
      error: () => {},
    });
  }

  search(): void {
    this.pageIndex = 1;
    this.reload();
  }

  reload(): void {
    this.load<PagedResult<Claim>>(
      this.api.EXPENSE.PAGINATION,
      {
        status: this.status,
        search: this.keyword,
        pageIndex: this.pageIndex,
        pageSize: this.pageSize,
      },
      (res) => {
        this.rows = res.items;
        this.total = res.totalCount;
      },
    );
  }

  open(row: Claim): void {
    this.note = '';
    this.approvedAmount = row.approvedAmount ?? row.totalAmount;
    this.load<Detail>(this.api.EXPENSE.DETAIL, { id: row.id }, (res) => (this.detail = res));
  }

  review(approve: boolean): void {
    this.save(
      this.api.EXPENSE.REVIEW,
      {
        id: this.detail!.claim.id,
        approve,
        approvedAmount: approve ? this.approvedAmount : null,
        note: this.note,
      },
      () => this.done(),
    );
  }

  pay(): void {
    this.save(this.api.EXPENSE.PAY, { id: this.detail!.claim.id }, () => this.done());
  }

  addLimit(): void {
    this.limit = { category: 'HOTEL', positionMasterId: null, maxPerDay: null };
  }

  editLimit(row: Limit): void {
    this.limit = { ...row };
  }

  saveLimit(): void {
    this.save(this.api.EXPENSE.SAVE_LIMIT, this.limit, () => {
      this.limit = null;
      this.reloadLimits();
    });
  }

  removeLimit(row: Limit): void {
    this.save(this.api.EXPENSE.SAVE_LIMIT, { ...row, maxPerDay: 0 }, () => this.reloadLimits());
  }

  private done(): void {
    this.detail = null;
    this.reload();
  }

  private reloadLimits(): void {
    this.load<Limit[]>(this.api.EXPENSE.LIMITS, {}, (rows) => (this.limits = rows));
  }
}
