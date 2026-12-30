import { PERMISSION_CODES } from '@/app/core/constants/common';
import { toDateOnlyOrNull } from '@/app/core/constants/helpers';
import { PagedResult, SelectBoxDto } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

export interface ProcessTask {
  id: string;
  title: string;
  description?: string;
  assignee: string;
  assigneeName?: string;
  dueDate: string;
  action: string;
  doneAt?: string;
  note?: string;
  isOverdue: boolean;
}

interface ProcessRow {
  id: string;
  employeeCode: string;
  employeeName?: string;
  kind: string;
  anchorDate: string;
  status: string;
  total: number;
  done: number;
  overdue: number;
  tasks?: ProcessTask[];
  openAssets?: string[];
}

interface TemplateItem {
  title: string;
  description?: string | null;
  assignee: string;
  assigneeEmployeeId?: string | null;
  dueOffsetDays: number;
}

interface ProcessTemplate {
  id?: string;
  name: string;
  kind: string;
  positionMasterId?: string | null;
  positionName?: string;
  companyId?: string | null;
  isActive: boolean;
  items: TemplateItem[];
}

@Component({
  standalone: false,
  selector: 'app-process-manager',
  templateUrl: './process-manager.component.html',
})
export class ProcessManagerComponent extends PageBase implements OnInit {
  readonly kinds = ['ONBOARDING', 'OFFBOARDING'];
  readonly statuses = ['OPEN', 'DONE', 'CANCELLED'];
  readonly assignees = ['EMPLOYEE', 'MANAGER', 'HR', 'PERSON'];
  readonly canManage = this.can(PERMISSION_CODES.HR_PROCESS_MANAGE);

  rows: ProcessRow[] = [];
  total = 0;
  pageIndex = 1;
  readonly pageSize = 20;
  kind: string | null = null;
  status: string | null = 'OPEN';
  selected: ProcessRow | null = null;

  templates: ProcessTemplate[] = [];
  editing: ProcessTemplate | null = null;
  positions: SelectBoxDto[] = [];
  employees: SelectBoxDto[] = [];

  startVisible = false;
  start: { employeeId: string | null; kind: string; date: Date | null } = {
    employeeId: null,
    kind: 'ONBOARDING',
    date: null,
  };

  ngOnInit(): void {
    this.reload();
    this.loadTemplates();
    if (this.canManage) {
      this.loadEmployees((items) => (this.employees = items));
      this.api.post<SelectBoxDto[]>(this.api.POSITION_MASTER.SELECT_BOX, {}).subscribe({
        next: (items) => (this.positions = items),
        error: () => {},
      });
    }
  }

  search(): void {
    this.pageIndex = 1;
    this.reload();
  }

  reload(): void {
    this.load<PagedResult<ProcessRow>>(
      this.api.EMPLOYEE_PROCESS.PAGINATION,
      {
        pageIndex: this.pageIndex,
        pageSize: this.pageSize,
        kind: this.kind,
        status: this.status,
      },
      (res) => {
        this.rows = res.items;
        this.total = res.totalCount;
      },
    );
  }

  open(id: string): void {
    this.load<ProcessRow>(this.api.EMPLOYEE_PROCESS.DETAIL, { id }, (row) => (this.selected = row));
  }

  toggle(task: ProcessTask, done: boolean): void {
    this.saving = true;
    this.api
      .post(this.api.EMPLOYEE_PROCESS.COMPLETE_TASK, { id: task.id, done, note: task.note || null })
      .subscribe({
        next: () => {
          this.saving = false;
          this.open(this.selected!.id);
          this.reload();
        },
        error: (err) => {
          this.saving = false;
          this.message.error(this.i18n.genericError(err.error));
          this.open(this.selected!.id);
        },
      });
  }

  cancel(): void {
    this.save(this.api.EMPLOYEE_PROCESS.CANCEL, { id: this.selected!.id }, () => {
      this.selected = null;
      this.reload();
    });
  }

  submitStart(): void {
    this.save<string>(
      this.api.EMPLOYEE_PROCESS.START,
      {
        employeeId: this.start.employeeId,
        kind: this.start.kind,
        date: toDateOnlyOrNull(this.start.date),
      },
      (id) => {
        this.startVisible = false;
        this.reload();
        this.open(id);
      },
    );
  }

  addTemplate(): void {
    this.editing = {
      name: '',
      kind: 'ONBOARDING',
      positionMasterId: null,
      isActive: true,
      items: [this.newItem()],
    };
  }

  editTemplate(template: ProcessTemplate): void {
    this.editing = { ...template, items: template.items.map((x) => ({ ...x })) };
  }

  addItem(): void {
    this.editing!.items = [...this.editing!.items, this.newItem()];
  }

  removeItem(index: number): void {
    this.editing!.items = this.editing!.items.filter((_, i) => i !== index);
  }

  moveItem(index: number, step: number): void {
    const items = [...this.editing!.items];
    const [item] = items.splice(index, 1);
    items.splice(index + step, 0, item);
    this.editing!.items = items;
  }

  saveTemplate(): void {
    this.save(this.api.EMPLOYEE_PROCESS.SAVE_TEMPLATE, this.editing, () => {
      this.editing = null;
      this.loadTemplates();
    });
  }

  deleteTemplate(template: ProcessTemplate): void {
    this.save(this.api.EMPLOYEE_PROCESS.DELETE_TEMPLATE, { id: template.id }, () =>
      this.loadTemplates(),
    );
  }

  private newItem(): TemplateItem {
    return { title: '', assignee: 'HR', assigneeEmployeeId: null, dueOffsetDays: 0 };
  }

  private loadTemplates(): void {
    this.load<ProcessTemplate[]>(
      this.api.EMPLOYEE_PROCESS.TEMPLATES,
      {},
      (items) => (this.templates = items),
    );
  }
}
