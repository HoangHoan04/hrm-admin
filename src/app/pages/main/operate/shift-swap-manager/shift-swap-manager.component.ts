import { PERMISSION_CODES } from '@/app/core/constants/common';
import { PagedResult } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface Swap {
  id: string;
  code: string;
  employeeCode: string;
  employeeName?: string;
  workDate: string;
  shiftText?: string;
  peerCode: string;
  peerName?: string;
  peerWorkDate?: string;
  peerShiftText?: string;
  reason: string;
  status: string;
  reviewNote?: string;
}

@Component({
  standalone: false,
  selector: 'app-shift-swap-manager',
  templateUrl: './shift-swap-manager.component.html',
})
export class ShiftSwapManagerComponent extends PageBase implements OnInit {
  readonly canApprove = this.can(PERMISSION_CODES.OPERATE_SHIFT_SWAP_APPROVE);
  readonly statuses = ['SUBMITTED', 'WAITING_PEER', 'APPROVED', 'REJECTED', 'CANCELLED'];
  readonly colors: Record<string, string> = {
    SUBMITTED: 'orange',
    APPROVED: 'green',
    REJECTED: 'red',
  };
  readonly pageSize = 20;

  status: string | null = 'SUBMITTED';
  rows: Swap[] = [];
  total = 0;
  pageIndex = 1;
  rejecting: Swap | null = null;
  note = '';

  ngOnInit(): void {
    this.reload();
  }

  search(): void {
    this.pageIndex = 1;
    this.reload();
  }

  reload(): void {
    this.load<PagedResult<Swap>>(
      this.api.SHIFT_SWAP.PAGINATION,
      { status: this.status, pageIndex: this.pageIndex, pageSize: this.pageSize },
      (res) => {
        this.rows = res.items;
        this.total = res.totalCount;
      },
    );
  }

  openReject(row: Swap): void {
    this.note = '';
    this.rejecting = row;
  }

  review(row: Swap, approve: boolean): void {
    this.save(
      this.api.SHIFT_SWAP.REVIEW,
      { id: row.id, approve, note: approve ? null : this.note },
      () => {
        this.rejecting = null;
        this.reload();
      },
    );
  }
}
