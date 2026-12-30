import { BaseDto, SelectBoxDto } from '../common.models';

export interface DayOffConfig extends BaseDto {
  code: string;
  name: string;
  description?: string;
  companyId?: string | null;
  companyName?: string;
  defaultDaysPerYear: number;
  isPaid: boolean;
  deductBalance?: boolean;
  requireAttachment?: boolean;
  maxDaysPerRequest?: number | null;
  minNoticeDays?: number;
  allowHourly?: boolean;
  autoAllocate?: boolean;
  seniorityStepYears?: number;
  prorateFirstYear?: boolean;
  carryOverMaxDays?: number;
  carryOverExpiryMonth?: number | null;
  isActive: boolean;
}

export type DayOffConfigSelectBoxDto = SelectBoxDto & {
  companyId?: string | null;
  requireAttachment?: boolean;
  deductBalance?: boolean;
  defaultDaysPerYear?: number;
};
