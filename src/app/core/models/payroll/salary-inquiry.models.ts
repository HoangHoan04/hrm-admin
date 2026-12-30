export interface SalaryInquiryMessage {
  id: string;
  senderName: string;
  fromEmployee: boolean;
  content: string;
  createdAt: string;
}

export interface SalaryInquiry {
  id: string;
  salaryId: string;
  periodCode: string;
  employeeId: string;
  employeeCode?: string | null;
  employeeName?: string | null;
  lineItemId?: string | null;
  itemName?: string | null;
  itemAmount?: number | null;
  status: string;
  createdAt: string;
  lastMessageAt: string;
  resolvedAt?: string | null;
  messages: SalaryInquiryMessage[];
}
