import { PERMISSION_CODES } from '@/app/core/constants/common';
import { enumData } from '@/app/core/constants/enums';
import { toUtcDateIso } from '@/app/core/constants/helpers';
import { Contract } from '@/app/core/models';
import { PageBase } from '@/app/shared/page-base';
import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Ký điện tử qua nhà cung cấp eContract, hiện trong trang chi tiết hợp đồng. */
@Component({
  standalone: false,
  selector: 'app-contract-esign',
  templateUrl: './contract-esign.component.html',
})
export class ContractESignComponent extends PageBase {
  @Input({ required: true }) contract!: Contract;
  @Output() changed = new EventEmitter<void>();

  readonly canSign = this.can(PERMISSION_CODES.HR_CONTRACT_SIGN);
  recordVisible = false;
  nationalId = '';
  signDate: Date | null = new Date();
  fileUrl = '';

  get unsigned(): boolean {
    return (
      this.contract.status === enumData.CONTRACT_STATUS.DRAFT.value ||
      this.contract.status === enumData.CONTRACT_STATUS.PENDING_SIGN.value
    );
  }

  get waiting(): boolean {
    return this.contract.eSignStatus === 'SENT' || this.contract.eSignStatus === 'PARTIAL';
  }

  pdf(): void {
    this.download(
      this.api.E_CONTRACT.PDF,
      { id: this.contract.id },
      `${this.contract.code || 'hop-dong'}.pdf`,
    );
  }

  send(): void {
    this.act(this.api.E_CONTRACT.SEND);
  }

  refresh(): void {
    this.act(this.api.E_CONTRACT.REFRESH);
  }

  openRecord(): void {
    this.nationalId = this.contract.nationalId || '';
    this.fileUrl = this.contract.fileUrl || '';
    this.signDate = new Date();
    this.recordVisible = true;
  }

  record(): void {
    this.save(
      this.api.E_CONTRACT.RECORD,
      {
        id: this.contract.id,
        nationalId: this.nationalId.trim(),
        fileUrl: this.fileUrl.trim() || null,
        signDate: this.signDate ? toUtcDateIso(this.signDate) : null,
      },
      () => {
        this.recordVisible = false;
        this.changed.emit();
      },
    );
  }

  private act(url: string): void {
    this.save(url, { id: this.contract.id }, () => this.changed.emit());
  }
}
