# Personal Subscription

Open `index.html` to start at the full HyperFileLens homepage. Choose **Pricing** and select **Sign In to Get Started** to try the website-to-product flow. For repeat reviews, open `index.html#/overview` directly. The prototype uses native HTML, CSS, and JavaScript and does not require installation, a build, or a backend. Billing, payment, and resource usage are simulated; the page does not collect payment details.

- **Billing Scenarios** demonstrates usage limits, checkout outcomes, scheduled plan changes, and renewal states. **Organization Membership** sets the member, administrator, or account-only scenario. Switch to **Other Organization** in the header and open **Configuration** to review its organization-scoped pages and personal account pages. Switching back to **Personal** preserves the subscription.
- The checked scenario identifies the starting state loaded for that account, not its current billing status. Use **Reload Scenario** to start over without switching scenarios.
- Compare monthly and yearly pricing in the plan picker. Yearly is the default for free accounts; paid accounts start on their current billing cycle.
- Public paid plans are Plus ($5.81 monthly or $63.91 yearly) and Pro ($24.99 monthly or $274.89 yearly). Yearly saves one month’s fees. Max is hidden from new sales; its existing renewal pricing is unchanged.
- Checkout uses the two-column order confirmation layout and continues to a separate simulated payment page. You can change the plan or billing cycle while reviewing the quote; an order is created only when you continue to payment. If replacing an unpaid order, confirm the replacement before the old payment link expires.
- Review the plan benefits, pretax subtotal, sample tax, tax-inclusive total, and automatic renewal terms before confirming. New subscriptions renew automatically; checkout does not change existing renewal preferences. The express checkout scenario controls the simulated Apple Pay and Google Pay buttons. The static prototype never connects to Stripe or collects card details.
- **Payment Confirmation Delayed · Webhook Not Received** keeps the order unconfirmed across refreshes. **Simulate Background Reconciliation** in Billing Scenarios resolves the same order; no second payment is required. **Payment Page Temporarily Unavailable** leaves the order open for retry.
- Use the monthly or yearly scenarios to compare manual and automatic renewal. Manual renewal is available after expiry; before then, use renewal settings. Scheduled downgrades and same-cycle prorated upgrades remain available.
- **Renewal Settings → Change** opens the simulated card setup page. A confirmed update changes the next renewal card without changing paid orders or charging again. Pending and failed verification can be selected in Billing Scenarios.
- **Recovery Window** scenarios cover expiry, 7 and 1 days remaining, the end of the window, pending activation, and eligibility to switch to Free. In-app deadlines use the browser’s time zone; recovery email previews use UTC. The 30-day window is a sample policy, not a deletion deadline.
- **Restore Backups** opens the Data Protection step-three preview. Select a sample backup source and open **Restore** to choose a recovery method. The follow-on task uses sample data and cannot submit a real restore.
- **Contact Billing Support** provides a separately copyable email address, subject, and message. The sample address cannot receive mail, and the prototype sends no email.
- Exhausted storage and AI quota scenarios link to plan comparison when a higher allowance is available.
- The three Personal Edition entitlements shown are backup storage, public gateway capacity, and monthly AI Tokens. All plans reset AI Token usage at 00:00 UTC on the first of each month regardless of billing cycle. Unused tokens don’t roll over, and same-month plan changes and renewals keep the usage. Use **Advance to Next Month** in Billing Scenarios to see the reset without triggering billing, when the next month begins before any upcoming renewal.
- Use the top-bar language menu to switch between English and Simplified Chinese.
- Click the logo to open the full website homepage. The hero, usage examples, workflow, open-source, blog, contact, and footer are included alongside pricing. The website language menu opens the English, Simplified Chinese, or Spanish static homepage; the subscription console supports English and Simplified Chinese.
- The website always starts signed out. Simulated sign-in opens Overview without creating an order. The compact plan-and-usage summary links to the plan picker or subscription settings and to usage details.

Lucide icon artwork is used under the terms in `assets/lucide-license.txt`.

The organization screens are independently implemented in HTML, CSS, and JavaScript using fictitious read-only data. They do not include the Enterprise plugin, its bundled assets, or calls to product APIs.
