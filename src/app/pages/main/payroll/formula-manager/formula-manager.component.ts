import { PERMISSION_CODES } from '@/app/core/constants/common';
import { SelectBoxDto } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface Formula {
  id?: string;
  code: string;
  name: string;
  itemType: string;
  expression: string;
  isTaxable: boolean;
  salaryConfigId?: string | null;
  salaryConfigName?: string;
  companyId?: string | null;
  displayOrder: number;
  isActive: boolean;
}

interface Variable {
  code: string;
  name: string;
}

interface TryResult {
  value: number;
  netBefore: number;
  netAfter: number;
  variables: (Variable & { value: number })[];
  warnings: string[];
}

@Component({
  standalone: false,
  selector: 'app-formula-manager',
  templateUrl: './formula-manager.component.html',
})
export class FormulaManagerComponent extends PageBase implements OnInit {
  readonly types = ['INCOME', 'DEDUCTION'];
  readonly canEdit = this.can(PERMISSION_CODES.PAYROLL_CONFIG_UPDATE);

  rows: Formula[] = [];
  variables: Variable[] = [];
  configs: SelectBoxDto[] = [];
  employees: SelectBoxDto[] = [];
  editing: Formula | null = null;
  tried: TryResult | null = null;
  tryEmployeeId: string | null = null;
  tryMonth: Date | null = new Date();

  ngOnInit(): void {
    this.reload();
    this.api.post<{ variables: Variable[] }>(this.api.SALARY_FORMULA.VARIABLES, {}).subscribe({
      next: (res) => (this.variables = res.variables),
      error: () => {},
    });
    this.api.post<SelectBoxDto[]>(this.api.SALARY_CONFIG.SELECT_BOX, {}).subscribe({
      next: (items) => (this.configs = items),
      error: () => {},
    });
    this.loadEmployees((items) => (this.employees = items));
  }

  add(): void {
    this.tried = null;
    this.editing = {
      code: '',
      name: '',
      itemType: 'INCOME',
      expression: '',
      isTaxable: true,
      salaryConfigId: null,
      displayOrder: this.rows.length + 1,
      isActive: true,
    };
  }

  edit(row: Formula): void {
    this.tried = null;
    this.editing = { ...row };
  }

  insert(code: string): void {
    const text = this.editing!.expression;
    this.editing!.expression = text && !/[\s(]$/.test(text) ? `${text} ${code}` : text + code;
  }

  tryFormula(): void {
    this.tried = null;
    this.load<TryResult>(
      this.api.SALARY_FORMULA.TRY,
      {
        formula: this.editing,
        employeeId: this.tryEmployeeId,
        year: this.tryMonth!.getFullYear(),
        month: this.tryMonth!.getMonth() + 1,
      },
      (res) => (this.tried = res),
    );
  }

  submit(): void {
    this.save(this.api.SALARY_FORMULA.SAVE, this.editing, () => {
      this.editing = null;
      this.reload();
    });
  }

  remove(row: Formula): void {
    this.save(this.api.SALARY_FORMULA.DELETE, { id: row.id }, () => this.reload());
  }

  private reload(): void {
    this.load<Formula[]>(this.api.SALARY_FORMULA.LIST, {}, (rows) => (this.rows = rows));
  }
}
