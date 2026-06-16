const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '/api';

function getAuthHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── Khảo sát ẩn danh (định danh bằng MST): dùng surveyToken nếu có ──
function svToken(): string | null {
  return typeof window !== 'undefined' ? localStorage.getItem('surveyToken') : null;
}
function svHdr(): Record<string, string> {
  const t = svToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}
export function saveSurveyToken(t: string) { localStorage.setItem('surveyToken', t); }
export function clearSurveyToken() { localStorage.removeItem('surveyToken'); }

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message ?? `HTTP ${res.status}`);
  }
  return data as T;
}

export interface RateSupportRecord {
  id: string;
  loanStatus: string;
  contractNumber: string | null;
  contractDate: string | null;
  bankCommitment: string | null;
  bankName: string;
  bankNameOther: string | null;
  bankBranch: string;
  projectName: string;
  loanPurpose: string[];
  loanPurposeNote: string | null;
  loanTotal: string;
  loanInnovationPart: string;
  loanInterestRate: number;
  loanTermMonths: number;
  loanSupportEstimate: string;
}

export interface VoucherProductRecord {
  id: string;
  voucherRole: string;
  productIndex: number;
  productName: string | null;
  techPriorityGroup: string[];
  productHasLegal: string | null;
  productLegalFiles: string[];
  productHasCommercialPlan: string | null;
  productInnovationDesc: string | null;
  productCatalogueFile: string | null;
  productEligible: boolean;
}

export interface InnovationTaskRecord {
  id: string;
  taskType: string;
  tag: string;
  taskName: string;
  taskSummary: string;
  taskOutputs: string[];
  taskOutputsDetail: string | null;
  taskImpact: string;
  taskTotalCost: string;
  taskSelfFund: string;
  taskFundRequest: string;
}

export interface InnovationActivityRecord {
  id: string;
  tag: string;
  activityName: string;
  activityScope: string | null;
  activityBeneficiaries: string[];
  activityDesc: string | null;
  kpiOrgsSupported: number;
  kpiParticipants: number;
  kpiTechConnected: number;
  kpiEcosystemImpact: string | null;
  activityTotalCost: string;
  activitySelfFund: string;
  activityFundRequest: string;
}

export interface Submission {
  id: string;
  surveyYear: number;
  status: string;
  needs: string[];
  trackingCode: string | null;
  commitmentChecked: boolean;
  rateSupports: RateSupportRecord[];
  voucherProducts: VoucherProductRecord[];
  innovationTasks: InnovationTaskRecord[];
  innovationActivities: InnovationActivityRecord[];
  feedback: unknown | null;
}

export const api = {
  auth: {
    register: (body: { email: string; password: string }) =>
      request<{ message: string }>('POST', '/auth/register', body),
    verifyEmail: (token: string) =>
      request<{ message: string }>('POST', '/auth/verify-email', { token }),
    resendVerification: (email: string) =>
      request<{ message: string }>('POST', '/auth/resend-verification', { email }),
    login: (body: { email: string; password: string }) =>
      request<{ accessToken: string; refreshToken: string }>('POST', '/auth/login', body),
    me: () => request<{ id: string; email: string; role: string }>('GET', '/auth/me'),
    forgotPassword: (email: string) =>
      request<{ message: string }>('POST', '/auth/forgot-password', { email }),
    resetPassword: (body: { token: string; newPassword: string }) =>
      request<{ message: string }>('POST', '/auth/reset-password', body),
  },
  organizations: {
    create: (body: unknown) => request<unknown>('POST', '/organizations', body),
    me: () => request<unknown>('GET', '/organizations/me'),
    update: (id: string, body: unknown) => request<unknown>('PUT', `/organizations/${id}`, body),
    lookup: (taxCode: string) =>
      request<{
        taxCode: string;
        orgName: string;
        addressDetail: string | null;
        provinceCode: string | null;
        alreadyRegistered: boolean;
      } | null>('GET', `/organizations/lookup?taxCode=${encodeURIComponent(taxCode)}`),
  },
  publicSurvey: {
    start: (body: unknown) =>
      request<{ surveyToken: string; submission: Submission }>('POST', '/public/survey/start', body),
    resume: (body: { taxCode: string; trackingCode: string }) =>
      request<{ surveyToken: string; submission: Submission }>('POST', '/public/survey/resume', body),
  },
  submissions: {
    me: (year = 2027) =>
      svToken()
        ? request<Submission>('GET', '/public/survey/current', undefined, svHdr())
        : request<Submission>('GET', `/submissions/me?year=${year}`),
    updateNeeds: (id: string, needs: string[]) =>
      svToken()
        ? request<Submission>('PATCH', '/public/survey/needs', { needs }, svHdr())
        : request<Submission>('PATCH', `/submissions/${id}/needs`, { needs }),
    saveDraft: (id: string) =>
      svToken()
        ? request<{ id: string; status: string }>('GET', '/public/survey/current', undefined, svHdr())
        : request<{ id: string; status: string }>('POST', `/submissions/${id}/save-draft`),
    addRateSupport: (id: string, body: unknown) =>
      svToken()
        ? request<{ record: RateSupportRecord; warnings: string[] }>('POST', '/public/survey/rate-support', body, svHdr())
        : request<{ record: RateSupportRecord; warnings: string[] }>('POST', `/submissions/${id}/rate-support`, body),
    updateRateSupport: (id: string, rsId: string, body: unknown) =>
      svToken()
        ? request<{ record: RateSupportRecord; warnings: string[] }>('PATCH', `/public/survey/rate-support/${rsId}`, body, svHdr())
        : request<{ record: RateSupportRecord; warnings: string[] }>('PATCH', `/submissions/${id}/rate-support/${rsId}`, body),
    deleteRateSupport: (id: string, rsId: string) =>
      svToken()
        ? request<unknown>('DELETE', `/public/survey/rate-support/${rsId}`, undefined, svHdr())
        : request<unknown>('DELETE', `/submissions/${id}/rate-support/${rsId}`),
    addVoucher: (id: string, body: unknown) =>
      svToken()
        ? request<VoucherProductRecord>('POST', '/public/survey/voucher', body, svHdr())
        : request<VoucherProductRecord>('POST', `/submissions/${id}/voucher`, body),
    updateVoucher: (id: string, vpId: string, body: unknown) =>
      svToken()
        ? request<VoucherProductRecord>('PATCH', `/public/survey/voucher/${vpId}`, body, svHdr())
        : request<VoucherProductRecord>('PATCH', `/submissions/${id}/voucher/${vpId}`, body),
    deleteVoucher: (id: string, vpId: string) =>
      svToken()
        ? request<unknown>('DELETE', `/public/survey/voucher/${vpId}`, undefined, svHdr())
        : request<unknown>('DELETE', `/submissions/${id}/voucher/${vpId}`),
    addTask: (id: string, body: unknown) =>
      svToken()
        ? request<InnovationTaskRecord>('POST', '/public/survey/task', body, svHdr())
        : request<InnovationTaskRecord>('POST', `/submissions/${id}/task`, body),
    updateTask: (id: string, taskId: string, body: unknown) =>
      svToken()
        ? request<InnovationTaskRecord>('PATCH', `/public/survey/task/${taskId}`, body, svHdr())
        : request<InnovationTaskRecord>('PATCH', `/submissions/${id}/task/${taskId}`, body),
    deleteTask: (id: string, taskId: string) =>
      svToken()
        ? request<unknown>('DELETE', `/public/survey/task/${taskId}`, undefined, svHdr())
        : request<unknown>('DELETE', `/submissions/${id}/task/${taskId}`),
    addActivity: (id: string, body: unknown) =>
      svToken()
        ? request<InnovationActivityRecord>('POST', '/public/survey/activity', body, svHdr())
        : request<InnovationActivityRecord>('POST', `/submissions/${id}/activity`, body),
    updateActivity: (id: string, actId: string, body: unknown) =>
      svToken()
        ? request<InnovationActivityRecord>('PATCH', `/public/survey/activity/${actId}`, body, svHdr())
        : request<InnovationActivityRecord>('PATCH', `/submissions/${id}/activity/${actId}`, body),
    deleteActivity: (id: string, actId: string) =>
      svToken()
        ? request<unknown>('DELETE', `/public/survey/activity/${actId}`, undefined, svHdr())
        : request<unknown>('DELETE', `/submissions/${id}/activity/${actId}`),
    submit: (id: string, commitmentChecked: boolean) =>
      svToken()
        ? request<Submission>('POST', '/public/survey/submit', {}, svHdr())
        : request<Submission>('POST', `/submissions/${id}/submit`, { commitmentChecked }),
    uploadVoucherFiles: async (
      submissionId: string,
      vpId: string,
      fileType: 'legal' | 'catalogue',
      files: File[],
    ): Promise<VoucherProductRecord> => {
      const form = new FormData();
      files.forEach((f) => form.append('files', f));
      const res = await fetch(
        `${API_BASE}/submissions/${submissionId}/voucher/${vpId}/upload?fileType=${fileType}`,
        { method: 'POST', headers: getAuthHeader(), body: form },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? `HTTP ${res.status}`);
      return data as VoucherProductRecord;
    },
  },
  catalog: {
    list: (type: string) =>
      request<{ code: string; label: string; meta?: unknown }[]>('GET', `/catalog/${type}`),
  },
};

export function saveTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

export function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

/** Định dạng tiền VNĐ (số nguyên, phân cách hàng nghìn bằng dấu chấm) */
export function formatVnd(amount: number | bigint | string): string {
  const n = typeof amount === 'string' ? BigInt(amount) : BigInt(amount);
  return n.toLocaleString('vi-VN');
}
