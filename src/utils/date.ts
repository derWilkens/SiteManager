export function getQuarterStart(year: number, quarter: number): Date {
  // quarter is 1, 2, 3, or 4
  const month = (quarter - 1) * 3;
  return new Date(year, month, 1, 0, 0, 0, 0);
}

export function getQuarterEnd(year: number, quarter: number): Date {
  const month = (quarter - 1) * 3 + 2;
  // Use day 0 of next month to get the last day of the target month
  const date = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return date;
}

export function getQuarterFromDate(date: Date | string): { year: number, quarter: number } {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth();
  const quarter = Math.floor(month / 3) + 1;
  return { year, quarter };
}

export function formatQuarter(year: number, quarter: number): string {
  return `Q${quarter} ${year}`;
}

export function formatQuarterFromDate(date: Date | string): string {
  const { year, quarter } = getQuarterFromDate(date);
  return formatQuarter(year, quarter);
}

export function getAllQuartersBetween(start: Date, end: Date): { year: number, quarter: number }[] {
  const startQ = getQuarterFromDate(start);
  const endQ = getQuarterFromDate(end);
  
  const quarters = [];
  let currentYear = startQ.year;
  let currentQuarter = startQ.quarter;
  
  while (currentYear < endQ.year || (currentYear === endQ.year && currentQuarter <= endQ.quarter)) {
    quarters.push({ year: currentYear, quarter: currentQuarter });
    
    currentQuarter++;
    if (currentQuarter > 4) {
      currentQuarter = 1;
      currentYear++;
    }
  }
  
  return quarters;
}
