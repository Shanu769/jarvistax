# Jarvis tax estimators

## Current deployment and integration status — December 14, 2026

The estimator is live on the existing Jarvis website. Production deployment `dpl_9vo1cY7acRuRZspCMvpia8zAiER7` is READY, with code commit `836bfb5fc03e6ed62068beb00dbebd778bf8a8f9`. Public estimator HTML, JS and shared engine return 200 with correct MIME types. Live browser verification produced the expected $1,230 federal refund for a synthetic single-filer $80,000 W-2 / $10,000 payments scenario.

Local verification passed 19 calculation/API tests, 35 estimator layouts across seven widths, seven mocked submit/download workflows, PDF parsing, automated WCAG A/AA checks on all three steps, 54 existing-page responsive checks, and internal-link/schema checks.

**The live Google Sheet delivery is blocked and is not verified complete.** Two clearly labeled synthetic integration requests were durably saved privately but returned 503 because the existing Apps Script endpoint returned HTML rather than JSON. Longer timeouts did not fix it. Safe server logs show a JSON SyntaxError; no credentials or client fields are logged. The second test submission ID is `33c971aa-58a8-4e4f-8aa6-ae5c5de39891`; its synthetic retry payload is in temporary QA storage only. Do not create more duplicate test leads; reuse the submission UUID when retrying after repair.

The existing Sheet opens in the browser as `shanmukhshanu769@gmail.com`. Opening Apps Script through Extensions showed an account-related error, then selected `dreamscriptmusic@gmail.com` and required fresh sign-in. Ownership of the script has not been established. Automatic approval review rejected requesting that account's password because it differs from the authorized Sheet account. No credential prompt was sent, and the mismatched sign-in tab was closed. The owner has been asked which account owns the web app. A separate Google Drive connector reconnection request is also pending.

Next: establish the authorized script-owning account, inspect the existing `doPost` deployment/error and Sheet access, repair without broadening sharing, retry the same QA UUID, and verify the complete result-table row in Inquiries. Do not claim automatic Sheet sync works until that succeeds. The website currently reports a delayed-confirmation error if Sheet sync fails; PDF unlocking requires confirmed submission. Existing records and Sheet sharing were not changed.

Integrated route: `/resources/tax-estimators`. Detailed mode: `?mode=detailed`.
Resources order: Tax Estimators, Refund & Payment Center, Blogs.

## Calculation contract

`ui/tax-engine.mjs` is shared between browser and server. Version `2026.1` models an individual US citizen/full-year resident federal planning estimate for tax year 2026, with the standard deduction. All monetary inputs are USD annual totals. It validates status/state, finite bounded amounts, dividend subsets and detailed-row limits. It does not determine filing-status or deduction eligibility.

- Uses IRS Rev. Proc. 2025-32 federal rate schedules, standard deductions, age additions, preferential capital-gain thresholds, student-loan phaseouts and maximum nonrefundable child credit.
- Qualified dividends are part of ordinary dividends. Capital gains/losses are netted; ordinary capital-loss deduction capped at $3,000/$1,500 MFS. Special 25%/28% gains are excluded.
- SE tax uses 92.35% of net profit, the $400 net-earnings threshold, the $184,500 2026 Social Security wage base per spouse, and Medicare tax. Half regular SE tax is deducted. Additional Medicare is separate.
- Uses entered Social Security and Medicare wages, not an assumption that W-2 box 1 equals boxes 3/5. Do not double-count RSUs already in W-2 wages.
- NIIT and Additional Medicare are simplified planning calculations. NIIT assumes positive rental income is investment income; exceptions, allocable expenses and special adjustments require review.
- Nonrefundable dependent credits require a user eligibility confirmation. Refundable ACTC/EITC are excluded. The tool does not infer eligibility from child counts.
- QBI uses a user-confirmed eligible amount after related adjustments, at 20%, subject to the taxable-income/net-capital-gain cap, only below the simplified income threshold. Phase-in, W-2 wage/property rules, SSTBs, carryovers, REIT/PTP treatment and the new minimum deduction are excluded.
- Business/rental losses are recorded for review, not automatically deducted. Positive K-1 income is a preliminary ordinary pass-through assumption; special character and SE classification require review. S corporation owner wages belong in W-2 income. Entity-level tax, basis, passive-loss limits and reasonable compensation are excluded.
- The additional age-based standard deduction is included. The separate enhanced senior deduction is explicitly excluded, along with other Schedule 1-A deductions, AMT, itemized deductions, foreign tax/treaty rules, Social Security benefit calculations, refundable/education/energy credits, penalties and local taxes.
- Nonresident/dual-status, dependent filers and MFS filers whose spouse itemizes receive a review-required result instead of a federal tax/refund number.
- All 50 states and DC can be selected. **There is no automatic state-bracket engine.** A state comparison appears only when the user supplies a separately calculated state liability. Unknown state amounts display “Review needed”, never a misleading zero.

Sources are linked on the page and in the PDF. Before changing tax-year constants or exclusions, verify official IRS/state guidance, update model version and tests, and change visible assumptions together. Do not market this as a complete return calculation or a CPA-reviewed result.

## Submission and data handling

Calculations stay in page memory. No estimator data is put in local/session storage, analytics, URLs or public files. Reset/close clears unsubmitted entries. This does not erase previously submitted requests.

The report form requires first/last name, email, valid phone and consent. It POSTs to the existing same-origin `/api/consultations` endpoint with `service: planning`, a v4 UUID and normalized estimator inputs. The server independently validates and recalculates; client-supplied result amounts are not trusted.

The existing private Vercel Blob stores the contact record plus normalized inputs, model version, complete result table, warnings and consent. The existing server-only `GOOGLE_SHEET_WEBHOOK_URL` and `GOOGLE_SHEET_WEBHOOK_SECRET` send it to the established Inquiries tab. No new Sheet, public endpoint secret, browser credential or broader sharing is introduced.

The existing Sheet columns are preserved: `situation` identifies the estimator/year/mode, `plan` identifies quick/detailed, and `message` contains the complete calculation table. The summary remains within 2,000 characters; optional extra context is added only if it fits. Full normalized inputs stay in the private record. Existing UUID-based retry/deduplication behavior remains in use. A 201 response is returned only after the Sheet webhook confirms `{ok:true}`. On delayed confirmation the client keeps its UUID for retry. The client does not promise email delivery or a particular follow-up deadline.

After successful submission, a client-generated PDF downloads, with a re-download option and a CSV of the result table. PDF content is text only, no scripts. A failed save does not present success or unlock the report.

## Validation

Run `node --test tests/tax-engine.test.mjs tests/consultations.test.mjs` and `npm run build`.
Browser checks must cover details/numbers/results, quick/detailed modes, unsupported filer handling, invalid amounts, mandatory contact/consent, safe retry, correct Resources order and PDF/table downloads at phone/tablet/desktop sizes. Keep synthetic production verification leads clearly identified as QA. Never use real client tax data for a deployment test.
