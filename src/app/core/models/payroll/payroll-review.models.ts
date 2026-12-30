export interface PayrollPeriodTotals {
  periodCode: string;
  employees: number;
  gross: number;
  deduction: number;
  net: number;
  overtime: number;
  insurance: number;
  pit: number;
}

export interface PayrollIssue {
  code: string;
  severity: 'ERROR' | 'WARNING';
  employeeId: string;
  employeeCode?: string | null;
  employeeName?: string | null;
  salaryId?: string | null;
  message: string;
}

export interface PayrollItemChange {
  itemName: string;
  itemType: string;
  previous: number;
  current: number;
}

export interface PayrollEmployeeComparison {
  employeeId: string;
  employeeCode?: string | null;
  employeeName?: string | null;
  previousNet?: number | null;
  currentNet?: number | null;
  difference: number;
  differencePercent?: number | null;
  changes: PayrollItemChange[];
}

export interface PayrollReview {
  current: PayrollPeriodTotals;
  previous: PayrollPeriodTotals;
  errorCount: number;
  warningCount: number;
  issues: PayrollIssue[];
  employees: PayrollEmployeeComparison[];
}

export interface PayrollPeriod {
  year: number;
  month: number;
  companyId?: string | null;
}

export interface SendPayslipsResult {
  queued: number;
  alreadySent: number;
  missingEmail: string[];
}
