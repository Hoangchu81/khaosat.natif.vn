import { Injectable } from '@nestjs/common';
import { Workbook, Worksheet } from 'exceljs';

type ExportType = 'ALL' | 'RATE' | 'VOUCHER' | 'TASK' | 'ACTIVITY' | 'BIEU_3_2' | 'BIEU_2_1';

const HEADER_FILL = '1F55A4';
const MONEY = '#,##0';

// BigInt / Prisma Decimal / string -> number (an toàn cho exceljs)
function num(v: any): number {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'number') return v;
  if (typeof v === 'object' && typeof v.toString === 'function') return Number(v.toString());
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

const NEED_LABEL: Record<string, string> = {
  RATE: 'Hỗ trợ lãi suất', VOUCHER: 'Voucher', TASK: 'Nhiệm vụ ĐMST', ACTIVITY: 'Hoạt động ĐMST',
};
const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Nháp', SUBMITTED: 'Chờ duyệt', UNDER_REVIEW: 'Đang duyệt',
  NEED_MORE_INFO: 'Cần bổ sung', ACCEPTED: 'Chấp thuận', REJECTED: 'Từ chối',
};

@Injectable()
export class ExportService {
  async exportSubmissions(submissions: any[], exportType: ExportType = 'ALL') {
    const workbook = new Workbook();
    workbook.creator = 'Quỹ Đổi mới công nghệ quốc gia (NATIF)';
    workbook.created = new Date();

    // Sheet tổng quan luôn đứng đầu
    this.addOverviewSheet(workbook, submissions, exportType);

    if (['ALL', 'RATE'].includes(exportType)) this.addRateSupportSheet(workbook, submissions);
    if (['ALL', 'VOUCHER'].includes(exportType)) this.addVoucherSheet(workbook, submissions);
    if (['ALL', 'TASK', 'BIEU_3_2'].includes(exportType)) this.addTaskSheet(workbook, submissions);
    if (['ALL', 'ACTIVITY', 'BIEU_2_1'].includes(exportType)) this.addActivitySheet(workbook, submissions);

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as any;
  }

  // ─── Định dạng header + tiện ích chung ───
  private styleSheet(sheet: Worksheet, title: string, colCount: number) {
    sheet.spliceRows(1, 0, []); // chèn dòng tiêu đề
    const titleRow = sheet.getRow(1);
    titleRow.getCell(1).value = title;
    titleRow.getCell(1).font = { bold: true, size: 14, color: { argb: HEADER_FILL } };
    titleRow.height = 22;
    sheet.mergeCells(1, 1, 1, colCount);

    const headerRow = sheet.getRow(2);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { bottom: { style: 'thin' }, right: { style: 'thin' } };
    });
    headerRow.height = 30;
    sheet.views = [{ state: 'frozen', ySplit: 2 }];
    sheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: colCount } };
  }

  private addTotalsRow(sheet: Worksheet, moneyKeys: string[], labelKey: string) {
    const row: any = { [labelKey]: 'TỔNG CỘNG' };
    for (const k of moneyKeys) {
      let sum = 0;
      sheet.eachRow((r, i) => { if (i > 2) sum += num(r.getCell(k).value); });
      row[k] = sum;
    }
    const added = sheet.addRow(row);
    added.font = { bold: true };
    added.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF3FB' } }; });
  }

  // ─── Sheet 1: Tổng quan ───
  private addOverviewSheet(workbook: Workbook, submissions: any[], exportType: string) {
    const sheet = workbook.addWorksheet('Tổng quan');
    const subs = submissions.filter((s) => s.status !== 'DRAFT');

    let rate = 0, voucher = 0, task = 0, activity = 0;
    let fundRate = 0, fundTask = 0, fundActivity = 0;
    for (const s of subs) {
      rate += (s.rateSupports || []).length;
      voucher += (s.voucherProducts || []).length;
      task += (s.innovationTasks || []).length;
      activity += (s.innovationActivities || []).length;
      for (const r of s.rateSupports || []) fundRate += num(r.loanSupportEstimate);
      for (const t of s.innovationTasks || []) fundTask += num(t.taskFundRequest);
      for (const a of s.innovationActivities || []) fundActivity += num(a.activityFundRequest);
    }
    let fundVoucher = 0;
    for (const s of subs) for (const v of s.voucherProducts || []) fundVoucher += num(v.voucherDiscount) * num(v.voucherQuantity);

    sheet.columns = [
      { key: 'a', width: 34 }, { key: 'b', width: 16 }, { key: 'c', width: 24 },
    ];
    sheet.addRow(['BÁO CÁO KHẢO SÁT NHU CẦU NATIF 2027']);
    sheet.getRow(1).getCell(1).font = { bold: true, size: 16, color: { argb: HEADER_FILL } };
    sheet.addRow(['Quỹ Đổi mới công nghệ quốc gia']);
    sheet.addRow([`Ngày xuất: ${new Date().toLocaleString('vi-VN')}`]);
    sheet.addRow([`Tổng số hồ sơ đã nộp: ${subs.length}`]);
    sheet.addRow([]);

    const hdr = sheet.addRow(['Loại nhu cầu', 'Số khoản kê khai', 'Tổng đề nghị Quỹ (VNĐ)']);
    hdr.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
      c.alignment = { horizontal: 'center' };
    });
    sheet.addRow(['2.1 Hỗ trợ lãi suất', rate, fundRate]);
    sheet.addRow(['2.2 Voucher hỗ trợ', voucher, fundVoucher]);
    sheet.addRow(['2.3 Nhiệm vụ ĐMST', task, fundTask]);
    sheet.addRow(['2.4 Hoạt động ĐMST', activity, fundActivity]);
    const tot = sheet.addRow(['TỔNG CỘNG', rate + voucher + task + activity, fundRate + fundVoucher + fundTask + fundActivity]);
    tot.font = { bold: true };
    sheet.getColumn('c').numFmt = MONEY;
  }

  private addRateSupportSheet(workbook: Workbook, submissions: any[]) {
    const sheet = workbook.addWorksheet('2.1 Hỗ trợ lãi suất');
    sheet.columns = [
      { header: 'Mã hồ sơ', key: 'tracking', width: 22 },
      { header: 'MST', key: 'taxCode', width: 14 },
      { header: 'Tên doanh nghiệp', key: 'orgName', width: 30 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Ngân hàng', key: 'bankName', width: 18 },
      { header: 'Tên dự án', key: 'projectName', width: 30 },
      { header: 'Tổng vay (VNĐ)', key: 'loanTotal', width: 18 },
      { header: 'Phần ĐMST (VNĐ)', key: 'loanInnovationPart', width: 18 },
      { header: 'Lãi suất HĐ (%)', key: 'loanInterestRate', width: 14 },
      { header: 'Thời hạn (tháng)', key: 'loanTermMonths', width: 14 },
      { header: 'Hỗ trợ ước tính (VNĐ)', key: 'loanSupportEstimate', width: 20 },
      { header: 'Nhãn pháp lý', key: 'tag', width: 22 },
    ];
    for (const sub of submissions) {
      if (sub.status === 'DRAFT') continue;
      for (const rs of sub.rateSupports || []) {
        sheet.addRow({
          tracking: sub.trackingCode || `#${sub.id}`,
          taxCode: sub.organization?.taxCode,
          orgName: sub.organization?.orgName,
          status: STATUS_LABEL[sub.status] || sub.status,
          bankName: rs.bankName === 'OTHER' ? rs.bankNameOther : rs.bankName,
          projectName: rs.projectName,
          loanTotal: num(rs.loanTotal),
          loanInnovationPart: num(rs.loanInnovationPart),
          loanInterestRate: num(rs.loanInterestRate),
          loanTermMonths: num(rs.loanTermMonths),
          loanSupportEstimate: num(rs.loanSupportEstimate),
          tag: rs.tag,
        });
      }
    }
    ['loanTotal', 'loanInnovationPart', 'loanSupportEstimate'].forEach((k) => sheet.getColumn(k).numFmt = MONEY);
    this.styleSheet(sheet, '2.1 — Hỗ trợ lãi suất vay (NĐ268/2025)', 12);
    this.addTotalsRow(sheet, ['loanTotal', 'loanInnovationPart', 'loanSupportEstimate'], 'projectName');
  }

  private addVoucherSheet(workbook: Workbook, submissions: any[]) {
    const sheet = workbook.addWorksheet('2.2 Voucher');
    sheet.columns = [
      { header: 'Mã hồ sơ', key: 'tracking', width: 22 },
      { header: 'MST', key: 'taxCode', width: 14 },
      { header: 'Tên doanh nghiệp', key: 'orgName', width: 30 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Vai trò', key: 'voucherRole', width: 16 },
      { header: 'Tên sản phẩm', key: 'productName', width: 30 },
      { header: 'Nhóm công nghệ', key: 'techGroup', width: 24 },
      { header: 'Giá niêm yết (VNĐ)', key: 'listedPrice', width: 18 },
      { header: 'Giảm giá/voucher (VNĐ)', key: 'voucherDiscount', width: 20 },
      { header: 'Số lượng voucher', key: 'voucherQuantity', width: 14 },
      { header: 'Dự toán hỗ trợ (VNĐ)', key: 'budget', width: 20 },
      { header: 'Đủ điều kiện', key: 'productEligible', width: 12 },
      { header: 'Đã cam kết', key: 'commitment', width: 12 },
      { header: 'Nhãn pháp lý', key: 'tag', width: 20 },
    ];
    for (const sub of submissions) {
      if (sub.status === 'DRAFT') continue;
      for (const vp of sub.voucherProducts || []) {
        const disc = num(vp.voucherDiscount), qty = num(vp.voucherQuantity);
        sheet.addRow({
          tracking: sub.trackingCode || `#${sub.id}`,
          taxCode: sub.organization?.taxCode,
          orgName: sub.organization?.orgName,
          status: STATUS_LABEL[sub.status] || sub.status,
          voucherRole: vp.voucherRole,
          productName: vp.productName,
          techGroup: Array.isArray(vp.techPriorityGroup) ? vp.techPriorityGroup.join(', ') : '',
          listedPrice: num(vp.listedPrice),
          voucherDiscount: disc,
          voucherQuantity: qty,
          budget: disc * qty,
          productEligible: vp.productEligible ? 'Có' : 'Không',
          commitment: vp.supplierCommitment ? 'Có' : 'Không',
          tag: vp.tag,
        });
      }
    }
    ['listedPrice', 'voucherDiscount', 'budget'].forEach((k) => sheet.getColumn(k).numFmt = MONEY);
    this.styleSheet(sheet, '2.2 — Voucher hỗ trợ tài chính (NĐ268/2025)', 14);
    this.addTotalsRow(sheet, ['budget'], 'productName');
  }

  private addTaskSheet(workbook: Workbook, submissions: any[]) {
    const sheet = workbook.addWorksheet('2.3 Nhiệm vụ ĐMST');
    sheet.columns = [
      { header: 'Mã hồ sơ', key: 'tracking', width: 22 },
      { header: 'MST', key: 'taxCode', width: 14 },
      { header: 'Tên doanh nghiệp', key: 'orgName', width: 30 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Loại nhiệm vụ', key: 'taskType', width: 20 },
      { header: 'Tên nhiệm vụ', key: 'taskName', width: 30 },
      { header: 'Tổng chi phí (VNĐ)', key: 'taskTotalCost', width: 18 },
      { header: 'Vốn đối ứng (VNĐ)', key: 'taskSelfFund', width: 18 },
      { header: 'Đề nghị Quỹ (VNĐ)', key: 'taskFundRequest', width: 18 },
      { header: 'Nhãn pháp lý', key: 'tag', width: 22 },
    ];
    for (const sub of submissions) {
      if (sub.status === 'DRAFT') continue;
      for (const task of sub.innovationTasks || []) {
        sheet.addRow({
          tracking: sub.trackingCode || `#${sub.id}`,
          taxCode: sub.organization?.taxCode,
          orgName: sub.organization?.orgName,
          status: STATUS_LABEL[sub.status] || sub.status,
          taskType: task.taskType,
          taskName: task.taskName,
          taskTotalCost: num(task.taskTotalCost),
          taskSelfFund: num(task.taskSelfFund),
          taskFundRequest: num(task.taskFundRequest),
          tag: task.tag,
        });
      }
    }
    ['taskTotalCost', 'taskSelfFund', 'taskFundRequest'].forEach((k) => sheet.getColumn(k).numFmt = MONEY);
    this.styleSheet(sheet, '2.3 — Nhiệm vụ đổi mới sáng tạo', 10);
    this.addTotalsRow(sheet, ['taskTotalCost', 'taskSelfFund', 'taskFundRequest'], 'taskName');
  }

  private addActivitySheet(workbook: Workbook, submissions: any[]) {
    const sheet = workbook.addWorksheet('2.4 Hoạt động ĐMST');
    sheet.columns = [
      { header: 'Mã hồ sơ', key: 'tracking', width: 22 },
      { header: 'MST', key: 'taxCode', width: 14 },
      { header: 'Tên DN/Tổ chức', key: 'orgName', width: 30 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Tên hoạt động', key: 'activityName', width: 30 },
      { header: 'Phạm vi', key: 'activityScope', width: 14 },
      { header: 'Tổng chi phí (VNĐ)', key: 'activityTotalCost', width: 18 },
      { header: 'Vốn đối ứng (VNĐ)', key: 'activitySelfFund', width: 18 },
      { header: 'Đề nghị Quỹ (VNĐ)', key: 'activityFundRequest', width: 18 },
      { header: 'KPI Tổ chức', key: 'kpiOrgsSupported', width: 12 },
      { header: 'KPI Người tham gia', key: 'kpiParticipants', width: 16 },
      { header: 'Nhãn pháp lý', key: 'tag', width: 22 },
    ];
    for (const sub of submissions) {
      if (sub.status === 'DRAFT') continue;
      for (const act of sub.innovationActivities || []) {
        sheet.addRow({
          tracking: sub.trackingCode || `#${sub.id}`,
          taxCode: sub.organization?.taxCode,
          orgName: sub.organization?.orgName,
          status: STATUS_LABEL[sub.status] || sub.status,
          activityName: act.activityName,
          activityScope: act.activityScope,
          activityTotalCost: num(act.activityTotalCost),
          activitySelfFund: num(act.activitySelfFund),
          activityFundRequest: num(act.activityFundRequest),
          kpiOrgsSupported: num(act.kpiOrgsSupported),
          kpiParticipants: num(act.kpiParticipants),
          tag: act.tag,
        });
      }
    }
    ['activityTotalCost', 'activitySelfFund', 'activityFundRequest'].forEach((k) => sheet.getColumn(k).numFmt = MONEY);
    this.styleSheet(sheet, '2.4 — Hoạt động ĐMST & Khởi nghiệp sáng tạo (NĐ265/2025)', 12);
    this.addTotalsRow(sheet, ['activityTotalCost', 'activitySelfFund', 'activityFundRequest'], 'activityName');
  }
}
