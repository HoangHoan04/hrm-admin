import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface Alert {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName?: string;
  workDate: string;
  kind: string;
  detail: string;
  status: string;
  reviewNote?: string;
}

interface PunchLog {
  id: string;
  at: string;
  isCheckIn: boolean;
  deviceName?: string;
  latitude: number | null;
  longitude: number | null;
  isMocked: boolean;
}

@Component({
  standalone: false,
  selector: 'app-punch-alert-manager',
  templateUrl: './punch-alert-manager.component.html',
})
export class PunchAlertManagerComponent extends PageBase implements OnInit {
  readonly canReview = this.can(PERMISSION_CODES.OPERATE_PUNCH_ALERT_REVIEW);
  readonly statuses = ['NEW', 'CONFIRMED', 'DISMISSED'];
  readonly kinds = [
    'MOCKED_LOCATION',
    'SHARED_DEVICE',
    'IMPOSSIBLE_TRAVEL',
    'REPEATED_COORDINATES',
  ];
  readonly colors: Record<string, string> = { NEW: 'orange', CONFIRMED: 'red' };
  readonly pageSize = 20;

  status: string | null = 'NEW';
  kind: string | null = null;
  rows: Alert[] = [];
  total = 0;
  pageIndex = 1;
  current: Alert | null = null;
  logs: PunchLog[] = [];
  note = '';

  ngOnInit(): void {
    this.reload();
  }

  search(): void {
    this.pageIndex = 1;
    this.reload();
  }

  reload(): void {
    this.load<PagedResult<Alert>>(
      this.api.PUNCH_ALERT.PAGINATION,
      {
        status: this.status,
        kind: this.kind,
        pageIndex: this.pageIndex,
        pageSize: this.pageSize,
      },
      (res) => {
        this.rows = res.items;
        this.total = res.totalCount;
      },
    );
  }

  open(row: Alert): void {
    this.current = row;
    this.note = row.reviewNote ?? '';
    this.logs = [];
    this.load<PunchLog[]>(
      this.api.PUNCH_ALERT.LOGS,
      { employeeId: row.employeeId, workDate: row.workDate },
      (logs) => (this.logs = logs),
    );
  }

  mapUrl(log: PunchLog): string {
    return `https://www.google.com/maps?q=${log.latitude},${log.longitude}`;
  }

  review(confirmed: boolean): void {
    this.save(
      this.api.PUNCH_ALERT.REVIEW,
      { id: this.current!.id, confirmed, note: this.note },
      () => {
        this.current = null;
        this.reload();
      },
    );
  }
}
