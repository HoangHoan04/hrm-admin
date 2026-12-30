import { PERMISSION_CODES } from '@/app/core/constants/common';
import { toDateOnlyOrNull } from '@/app/core/constants/helpers';
import { SelectBoxDto } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface Demand {
  shiftMasterId: string | null;
  shiftName?: string;
  branchId?: string | null;
  branchName?: string;
  departmentId?: string | null;
  departmentName?: string;
  counts: number[];
}

interface PlanResult {
  saved: boolean;
  rows: {
    workDate: string;
    shiftName: string;
    employeeCode: string;
    employeeName?: string;
    registered: boolean;
  }[];
  gaps: { workDate: string; shiftName: string; place?: string; required: number; filled: number }[];
}

interface Registration {
  id: string;
  workDate: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  status: string;
  note?: string;
  employeeCode: string;
  employeeName?: string;
}

@Component({
  standalone: false,
  selector: 'app-shift-plan-manager',
  templateUrl: './shift-plan-manager.component.html',
})
export class ShiftPlanManagerComponent extends PageBase implements OnInit {
  readonly canPlan = this.can(PERMISSION_CODES.OPERATE_WORK_SCHEDULE_CREATE);

  shifts: SelectBoxDto[] = [];
  branches: SelectBoxDto[] = [];
  departments: SelectBoxDto[] = [];
  demands: Demand[] = [];
  editing: Demand | null = null;
  registrations: Registration[] = [];

  range: Date[] = [this.day(1), this.day(7)];
  branchId: string | null = null;
  departmentId: string | null = null;
  onlyRegistered = false;
  result: PlanResult | null = null;

  ngOnInit(): void {
    this.reloadDemands();
    this.reloadRegistrations();
    this.options(this.api.SHIFT_MASTER.SELECT_BOX, (items) => (this.shifts = items));
    this.options(this.api.BRANCH.SELECT_BOX, (items) => (this.branches = items));
    this.options(this.api.DEPARTMENT.SELECT_BOX, (items) => (this.departments = items));
  }

  addDemand(): void {
    this.editing = {
      shiftMasterId: null,
      branchId: null,
      departmentId: null,
      counts: [1, 1, 1, 1, 1, 0, 0],
    };
  }

  editDemand(row: Demand): void {
    this.editing = { ...row, counts: [...row.counts] };
  }

  saveDemand(): void {
    this.save(this.api.SHIFT_PLAN.SAVE_DEMAND, this.editing, () => {
      this.editing = null;
      this.reloadDemands();
    });
  }

  removeDemand(row: Demand): void {
    this.save(this.api.SHIFT_PLAN.SAVE_DEMAND, { ...row, counts: row.counts.map(() => 0) }, () =>
      this.reloadDemands(),
    );
  }

  plan(save: boolean): void {
    this.load<PlanResult>(
      this.api.SHIFT_PLAN.RUN,
      {
        from: toDateOnlyOrNull(this.range[0]),
        to: toDateOnlyOrNull(this.range[1]),
        branchId: this.branchId,
        departmentId: this.departmentId,
        onlyRegistered: this.onlyRegistered,
        save,
      },
      (res) => {
        this.result = res;
        if (save) {
          this.reloadRegistrations();
        }
      },
    );
  }

  private reloadDemands(): void {
    this.load<Demand[]>(this.api.SHIFT_PLAN.DEMANDS, {}, (rows) => (this.demands = rows));
  }

  private reloadRegistrations(): void {
    this.load<Registration[]>(
      this.api.SHIFT_PLAN.REGISTRATIONS,
      { from: toDateOnlyOrNull(this.day(0)), to: toDateOnlyOrNull(this.day(30)) },
      (rows) => (this.registrations = rows),
    );
  }

  private options(url: string, done: (items: SelectBoxDto[]) => void): void {
    this.api.post<SelectBoxDto[]>(url, {}).subscribe({
      next: (items) => {
        done(items);
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  private day(offset: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date;
  }
}
