import { BaseDto } from '../common.models';

export interface LegalRateConfig extends BaseDto {
  year: number;
  socialInsuranceEmployeeRate: number;
  socialInsuranceEmployerRate: number;
  healthInsuranceRate: number;
  unemploymentRate: number;
  personalDeduction: number;
  dependentDeduction: number;
  note?: string;
}

export interface NotificationTemplate extends BaseDto {
  code: string;
  channel: string;
  subject?: string;
  body: string;
  /** Mã mẫu ZNS bên Zalo, chỉ dùng khi kênh là ZALO. */
  externalTemplateId?: string;
  isActive: boolean;
  note?: string;
}

export interface ApiClientKey extends BaseDto {
  name: string;
  keyPrefix: string;
  companyId?: string | null;
  isActive: boolean;
  expiresAt?: string | null;
  note?: string;
  plaintextKey?: string;
}

export interface WebhookSubscription extends BaseDto {
  name: string;
  url: string;
  eventTypes: string;
  secret?: string;
  isActive: boolean;
  note?: string;
}

export interface SystemRetentionConfig extends BaseDto {
  softDeleteRetentionDays: number;
  isPurgeEnabled: boolean;
  note?: string;
}

export interface IpAllowlistEntry extends BaseDto {
  cidrOrIp: string;
  note?: string;
  isActive: boolean;
}

export interface AuthSession {
  id: string;
  platform: string;
  deviceName?: string;
  ipAddress?: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  isCurrent?: boolean;
}

export interface SsoProviderStatus {
  enabled: boolean;
}

export interface SsoStatus {
  google: SsoProviderStatus;
  microsoft: SsoProviderStatus;
}

export type SsoProvider = 'google' | 'microsoft';

export interface SsoStart {
  authorizationUrl: string;
  state: string;
}

export interface TwoFactorSetup {
  secret: string;
  otpAuthUri: string;
}

export interface ReportSchedule extends BaseDto {
  code: string;
  name: string;
  reportType: string;
  cronHint: string;
  emailTo: string;
  isActive: boolean;
  lastRunAt?: string | null;
  note?: string;
}

export interface ComplianceSummary {
  expiringContractCount: number;
  expiringFileCount: number;
  pendingTransferCount: number;
  withinDays: number;
}

export interface SmsGatewayConfig extends BaseDto {
  provider: string;
  apiUrl?: string;
  apiKey: string;
  secretKey?: string;
  senderId?: string;
  isActive: boolean;
  note?: string;
}

export interface ZaloOaConfig extends BaseDto {
  oaId: string;
  appId: string;
  secretKey: string;
  accessToken?: string;
  refreshToken?: string;
  accessTokenExpiresAt?: string | null;
  isActive: boolean;
  note?: string;
}

export interface IntegrationAdapterStatus {
  code: string;
  name: string;
  enabled: boolean;
  configured: boolean;
  detail?: string;
}

export interface IntegrationStatusResult {
  adapters: IntegrationAdapterStatus[];
  checkedAt: string;
}

export interface SendTestResult {
  message: string;
}

export interface OutboxMessage {
  id: string;
  channel: string;
  recipient: string;
  subject?: string;
  eventType?: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  attempts: number;
  nextAttemptAt?: string | null;
  sentAt?: string | null;
  lastError?: string | null;
  createdAt: string;
}

export interface PunchImportResult {
  totalRows: number;
  imported: number;
  skipped: number;
  errors: string[];
}

/** Đăng nhập bằng Core và các phân hệ khác của hệ sinh thái. */
export interface CoreInfo {
  enabled: boolean;
  url?: string | null;
  logoutUrl?: string | null;
}

export interface CoreApp {
  code: string;
  name: string;
  icon?: string | null;
  color?: string | null;
  url: string;
}

/** Trường do công ty tự khai trên Core. */
export interface CustomField {
  code: string;
  label: string;
  type: string;
  required: boolean;
  options: { value: string; label?: string | null }[];
  min?: number | null;
  max?: number | null;
  maxLength?: number | null;
  help?: string | null;
  section?: string | null;
}
