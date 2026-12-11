// Pricing & payment details — safe to import from the browser.
export type Plan = 'standard' | 'premium'
export const PRICES: Record<Plan, number> = { standard: 2, premium: 5 }
export const LIMITS: Record<Plan, number> = { standard: 3, premium: 9 }
export const PLAN_LABEL: Record<Plan, string> = { standard: 'Standard', premium: 'Premium' }

export const BANKS = [
  {
    id: 'alfalah', title: 'Bank Alfalah', region: 'Pakistan · pay in PKR',
    rows: [
      ['Account holder', 'Nasir ali riaz'],
      ['Bank', 'Alfalah Bank'],
      ['Account number', '55785002403134'],
      ['IBAN', 'PK90ALFH5578005002403134'],
      ['BIC / SWIFT', 'ALFHPKKA578'],
    ],
  },
  {
    id: 'clearbank', title: 'Clear Bank', region: 'United Kingdom · pay in GBP',
    rows: [
      ['Account holder', 'Nasir Ali Riaz'],
      ['Bank', 'Clear Bank (based in GB)'],
      ['Account type', 'Checking (Current)'],
      ['Account number', '00775942'],
      ['Sort code', '040972'],
      ['IBAN', 'GB25CLRB04097200775942'],
      ['BIC / SWIFT', 'CLRBGB22XXX'],
      ['Bank address', '133 Houndsditch, LONDON, EC3A 7BX'],
    ],
  },
] as const
