/** Endpoint API của module Tài chính (tương đối với `env.apiBasePath`, khớp `/api/v1/finance/...`). */
export const FINANCE_API_ENDPOINTS = {
  invoiceTypes: "/finance/invoice-types",
  /**
   * Dựng endpoint API `invoiceTypeReplace` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  invoiceTypeReplace: (id: string) => `/finance/invoice-types/${id}/replace`,
  platforms: "/finance/platforms",
  platformSeed: "/finance/platforms/seed-defaults",
  /**
   * Dựng endpoint API `platformTaxRates` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  platformTaxRates: (id: string) => `/finance/platforms/${id}/tax-rates`,
  /**
   * Dựng endpoint API `platformTaxRate` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param rateId - Khóa chính `rateId` dùng để định vị bản ghi liên quan.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  platformTaxRate: (id: string, rateId: string) => `/finance/platforms/${id}/tax-rates/${rateId}`,
  /**
   * Dựng endpoint API `platformTaxRateResolve` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  platformTaxRateResolve: (id: string) => `/finance/platforms/${id}/tax-rate`,
  rules: "/finance/rules",
  ruleTest: "/finance/rules/test",
  incomes: "/finance/incomes",
  incomeExport: "/finance/incomes/export",
  incomeReclassify: "/finance/incomes/reclassify",
  incomeRecalculateTax: "/finance/incomes/recalculate-tax",
  /**
   * Dựng endpoint API `incomeRefreshRate` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  incomeRefreshRate: (id: string) => `/finance/incomes/${id}/refresh-rate`,
  invoices: "/finance/invoices",
  reportExport: "/finance/reports/export",
  reportSummary: "/finance/reports/summary",
  reportMonthly: "/finance/reports/monthly",
  sepayConnection: "/finance/sepay/connection",
  sepayConnectionTest: "/finance/sepay/connection/test",
  sepaySecretRotate: "/finance/sepay/connection/rotate-secret",
  sepayPreview: "/finance/sepay/preview",
  sepayImport: "/finance/sepay/import",
} as const;
