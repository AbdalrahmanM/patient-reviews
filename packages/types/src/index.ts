export type Locale = 'tr' | 'ar' | 'en';

export type TextDirection = 'ltr' | 'rtl';

export type ServiceHealthStatus = 'ok' | 'degraded' | 'unavailable';

declare const correlationIdBrand: unique symbol;

export type CorrelationId = string & { readonly [correlationIdBrand]: 'CorrelationId' };

export interface ApiSuccess<TData, TMeta = never> {
  readonly data: TData;
  readonly meta?: TMeta;
}

export interface ApiFieldError {
  readonly code: string;
  readonly field: string;
}

export interface ApiError {
  readonly error: {
    readonly code: string;
    readonly correlationId: CorrelationId;
    readonly fieldErrors?: readonly ApiFieldError[];
    readonly message: string;
  };
}
