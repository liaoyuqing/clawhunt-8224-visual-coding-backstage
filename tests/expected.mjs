// 种子数据的期望值（由规则模块实算并冻结；仅用于测试，不参与运行时渲染）。
import { pathToFileURL } from "node:url";

export const EXPECTED = {
  asOf: "2026-03-16",
  totalItems: 60,
  counts: { available: 30, onloan: 26, repair: 4 },
  availableRate: 50,
  activeLoans: 18,
  activeItems: 26,
  overdueLoans: 5,
  dueThisWeekLoans: 8,
  closedLoans: 12,
  onTimeClosed: 9,
  onTimeRate: 75,
  accruedFeeTotal: 190,
  overdueIds: ["L-2026-013", "L-2026-014", "L-2026-015", "L-2026-016", "L-2026-017"],
  dueThisWeekIds: ["L-2026-018", "L-2026-019", "L-2026-020", "L-2026-021", "L-2026-022", "L-2026-023", "L-2026-024", "L-2026-025"],
  categories: [
    { category: "灯具", typeLabel: "道具", total: 8, available: 4, onloan: 3, repair: 1 },
    { category: "家具", typeLabel: "道具", total: 10, available: 2, onloan: 7, repair: 1 },
    { category: "器皿", typeLabel: "道具", total: 8, available: 3, onloan: 5, repair: 0 },
    { category: "乐器", typeLabel: "道具", total: 6, available: 5, onloan: 0, repair: 1 },
    { category: "箱包", typeLabel: "道具", total: 4, available: 4, onloan: 0, repair: 0 },
    { category: "外套", typeLabel: "服装", total: 8, available: 3, onloan: 4, repair: 1 },
    { category: "裙装", typeLabel: "服装", total: 8, available: 5, onloan: 3, repair: 0 },
    { category: "衬衫", typeLabel: "服装", total: 4, available: 3, onloan: 1, repair: 0 },
    { category: "配饰", typeLabel: "服装", total: 4, available: 1, onloan: 3, repair: 0 }
  ],
  csvFilename: "clawhunt-8224-loans-2026-03-16.csv",
  csvColumns: ["借单号", "借用人", "剧目用途", "借出日期", "到期日", "借单状态", "在借件数", "借出总件数", "押金合计", "截至统计日应收逾期费", "明细"]
};
// 直接执行本文件时输出冻结基线；被测试导入时不打印，保持 TAP 输出干净。
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify({
    asOf: EXPECTED.asOf, totalItems: EXPECTED.totalItems, counts: EXPECTED.counts,
    activeLoans: EXPECTED.activeLoans, activeItems: EXPECTED.activeItems,
    overdueLoans: EXPECTED.overdueLoans, dueThisWeekLoans: EXPECTED.dueThisWeekLoans,
    closedLoans: EXPECTED.closedLoans, onTimeClosed: EXPECTED.onTimeClosed, onTimeRate: EXPECTED.onTimeRate.toFixed(1),
    availableRate: EXPECTED.availableRate.toFixed(1), accruedFeeTotal: EXPECTED.accruedFeeTotal,
    overdueIds: EXPECTED.overdueIds, dueThisWeekIds: EXPECTED.dueThisWeekIds, csvFilename: EXPECTED.csvFilename
  }, null, 2));
}
