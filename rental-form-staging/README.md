# BAIL OUT rental form staging

This is an unlinked test preview and a test-only Google Apps Script implementation. **Do not replace either existing Google Form or publish this web app to anonymous customers yet.** No payment information or real customer details should be entered during testing.

## Set up the test in the BAIL OUT account

1. Open the private **BAIL OUT Rental Form Settings** Google Sheet created for this project.
2. Select Extensions → Apps Script. Keep the project bound to the settings workbook. Do not modify the existing rental approvals script.
3. In Code.gs, replace the default sample code with the contents of this folder's Code.gs.
4. Create an HTML file named Index and paste the full contents of the repository's rental-form-preview.html file.
5. Save, select setup_ in the function drop-down, and click Run. Review/authorize the requested Google Sheets access as the BAIL OUT owner. The script reads settings and writes synthetic test rows only.
6. Deploy → Test deployments → Web app → open the test URL as the owner. If a regular deployment is necessary, use only yourself as access during staging. Do NOT select public/anonymous access at this point.
7. Check both equipment types, both locations, prices and the date-limited holiday offer. Use fictional contact details. Submit a test. Confirm a TEST ONLY row appears in the private Test Requests tab, with no name, email, phone or address.
8. Change a display label or test rate in the settings workbook, reload the test form, and verify the change. Restore the approved rate/label. Test a second request and duplicate submission prevention.

## Before launch

- Inspect and preserve the existing Form Responses 1 / Form Responses 2 schemas, Apps Script approval handlers/triggers, calendar target, confirmation emails, Google Ads Lead Tracking and conversion diagnostics.
- Implement the live adapter after confirming those handlers. A programmatic Sheets write does not by itself run the old form-submit workflow. Do not assume ordinary spreadsheet writes trigger Google Form approvals.
- Confirm precise contractual pricing. The existing signed agreement advertises $100 per additional ton; the holiday offer is $60 per additional ton. Existing agreement is for confirmed rentals. Keep final electronic signing separate until the business approves the updated agreement and any promotional exception.
- Add server-side validation for all live fields, abuse/rate limiting, idempotency, data handling/retention, tested notification and approval logic, and verification of a real conversion only after a successful live submission. Do not send test rows to Google Ads.
- Confirm both rental request types using dummy orders with the existing process and verify the approval, calendar, emails and ads integration before changing the public links.
- Keep the existing Google Forms live during the transition. The preview has no link from the existing public navigation.

Configuration tab layout: headers in row 5, data starts at B6. Keep stable IDs and core question types unchanged. Use the rental pricing, promotions, locations, equipment and questions tabs to manage allowed choices. TEST is the only accepted mode in this script.
