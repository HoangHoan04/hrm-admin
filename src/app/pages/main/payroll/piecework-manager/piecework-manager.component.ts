import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult, SelectBoxDto } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { parseDateText, parseNumberText, parsePasted } from '@/app/shared/paste.util';
import { Component, OnInit } from '@angular/core';

interface WorkRow {
  id: string;
  employeeCode: string;
  employeeName?: string;
  workDate: string;
  rateCode: string;
  rateName: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface CommissionRow {
  id: string;
  employeeCode: string;
  employeeName?: string;
  source: string;
  reference?: string;
  baseAmount: number;
  amount: number;
  note?: string;
}

interface Rate {
  id?: string;
  code: string;
  name: string;
  unit?: string;
  unitPrice: number | null;
  isActive: boolean;
}

@Component({
  standalone: false,
  selector: 'app-piecework-manager',
  templateUrl: './piecework-manager.component.html',
})
export class PieceworkManagerComponent extends PageBase implements OnInit {
  readonly canManage = this.can(PERMISSION_CODES.PAYROLL_PIECEWORK_MANAGE);
  readonly pageSize = 20;

  month = new Date();
  employeeId: string | null = null;
  employees: SelectBoxDto[] = [];
  work: WorkRow[] = [];
  workTotal = 0;
  workPage = 1;
  commissions: CommissionRow[] = [];
  commissionTotal = 0;
  commissionPage = 1;
  rates: Rate[] = [];
  rate: Rate | null = null;
  pasteKind: 'work' | 'commission' | null = null;
  pasted = '';

  ngOnInit(): void {
    this.search();
    this.reloadRates();
    this.loadEmployees((items) => (this.employees = items));
  }

  search(): void {
    this.workPage = this.commissionPage = 1;
    this.reloadWork();
    this.reloadCommissions();
  }

  reloadWork(): void {
    this.load<PagedResult<WorkRow>>(
      this.api.PIECEWORK.PAGINATION,
      this.query(this.workPage),
      (res) => {
        this.work = res.items;
        this.workTotal = res.totalCount;
      },
    );
  }

  reloadCommissions(): void {
    this.load<PagedResult<CommissionRow>>(
      this.api.PIECEWORK.COMMISSIONS,
      this.query(this.commissionPage),
      (res) => {
        this.commissions = res.items;
        this.commissionTotal = res.totalCount;
      },
    );
  }

  removeWork(row: WorkRow): void {
    this.save(this.api.PIECEWORK.DELETE, { id: row.id }, () => this.reloadWork());
  }

  addRate(): void {
    this.rate = { code: '', name: '', unit: '', unitPrice: null, isActive: true };
  }

  editRate(row: Rate): void {
    this.rate = { ...row };
  }

  saveRate(): void {
    this.save(this.api.PIECEWORK.SAVE_RATE, this.rate, () => {
      this.rate = null;
      this.reloadRates();
    });
  }

  openPaste(kind: 'work' | 'commission'): void {
    this.pasted = '';
    this.pasteKind = kind;
  }

  parsed(): string[][] {
    return parsePasted(this.pasted);
  }

  submitPaste(): void {
    if (this.pasteKind === 'work') {
      const rows = this.parsed().map(([employeeCode, date, rateCode, quantity, note]) => ({
        employeeCode,
        workDate: parseDateText(date),
        rateCode,
        quantity: parseNumberText(quantity),
        note,
      }));
      this.save(this.api.PIECEWORK.ADD, rows, () => {
        this.pasteKind = null;
        this.reloadWork();
      });
      return;
    }

    const rows = this.parsed().map(([employeeCode, base, amount, note]) => ({
      employeeCode,
      baseAmount: parseNumberText(base),
      amount: parseNumberText(amount),
      note,
    }));
    this.save<{ unmatched: string[] }>(
      this.api.PIECEWORK.IMPORT_COMMISSIONS,
      { ...this.period(), rows },
      (res) => {
        this.pasteKind = null;
        if (res.unmatched.length) {
          this.message.warning(
            this.i18n.instant('piecework.unmatched', { codes: res.unmatched.join(', ') }),
            { nzDuration: 10000 },
          );
        }
        this.reloadCommissions();
      },
    );
  }

  private reloadRates(): void {
    this.load<Rate[]>(this.api.PIECEWORK.RATES, {}, (rows) => (this.rates = rows));
  }

  private period() {
    return { year: this.month.getFullYear(), month: this.month.getMonth() + 1 };
  }

  private query(pageIndex: number) {
    return { ...this.period(), employeeId: this.employeeId, pageIndex, pageSize: this.pageSize };
  }
}
