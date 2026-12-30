import { PageBase } from '@/app/shared/page-base';
import { Component, OnInit } from '@angular/core';

interface EContractConfig {
  name: string;
  apiUrl: string;
  apiKey: string;
  webhookSecret: string;
  isActive: boolean;
}

@Component({
  standalone: false,
  selector: 'app-econtract-config',
  templateUrl: './econtract-config.component.html',
})
export class EContractConfigComponent extends PageBase implements OnInit {
  config: EContractConfig = {
    name: '',
    apiUrl: '',
    apiKey: '',
    webhookSecret: '',
    isActive: true,
  };
  readonly webhookUrl = this.api.E_CONTRACT.WEBHOOK;

  ngOnInit(): void {
    this.reload();
  }

  submit(): void {
    this.save(this.api.E_CONTRACT.SAVE_CONFIG, this.config, () => this.reload());
  }

  private reload(): void {
    this.load<EContractConfig | null>(this.api.E_CONTRACT.CONFIG, {}, (config) => {
      if (config) this.config = config;
    });
  }
}
