# Personal Subscription

Open `index.html` to start at the full HyperFileLens homepage. Choose **Pricing** and select a plan to try the website-to-product flow. For repeat reviews, use **Open Subscription Demo** next to the sign-in state selector, or open `index.html#/configuration/account/subscription` directly. The prototype uses native HTML, CSS, and JavaScript and does not require installation, a build, or a backend. Billing, payment, and resource usage are simulated; the page does not collect payment details.

- **Billing Scenarios** switches accounts and demonstrates usage limits, checkout outcomes, scheduled plan changes, and renewal states.
- The checked scenario identifies the starting state loaded for that account, not its current billing status. Use **Reload Scenario** to start over without switching scenarios.
- Compare monthly and yearly pricing in the plan picker. Yearly is the default for free accounts; paid accounts start on their current billing cycle.
- Public paid plans are Plus ($5.81 monthly or $63.91 yearly) and Pro ($24.99 monthly or $274.89 yearly). Yearly saves one month’s fees. Max is hidden from new sales; its existing renewal pricing is unchanged.
- Checkout defaults to **Inline Stripe**. Use **Billing Scenarios → Checkout Layout** to compare it with the two versions that continue to a standalone payment page. Switching layouts preserves the current order and billing cycle.
- Review the plan benefits, pretax subtotal, sample tax, tax-inclusive total, and automatic renewal terms before confirming. New subscriptions renew automatically; checkout does not change existing renewal preferences. The express checkout scenario controls the simulated Apple Pay and Google Pay buttons. The static prototype never connects to Stripe or collects card details.
- **Payment Confirmation Delayed · Webhook Not Received** keeps the order unconfirmed across refreshes. **Simulate Background Reconciliation** in Billing Scenarios resolves the same order; no second payment is required. **Payment Page Temporarily Unavailable** leaves the order open for retry.
- Use the monthly or yearly scenarios to compare manual and automatic renewal. Manual renewal is available after expiry; before then, use renewal settings. Scheduled downgrades and same-cycle prorated upgrades remain available.
- **Renewal Settings → Change** opens the simulated card setup page. A confirmed update changes the next renewal card without changing paid orders or charging again. Pending and failed verification can be selected in Billing Scenarios.
- **Recovery Window** scenarios cover expiry, 7 and 1 days remaining, the end of the window, pending activation, and eligibility to switch to Free. In-app deadlines use the browser’s time zone; recovery email previews use UTC. The 30-day window is a sample policy, not a deletion deadline.
- **Restore Backups** opens a static recreation of Data Protection. Review a sample source and snapshot, choose a target and scope, and review the request. No real restore task is submitted.
- **Contact Billing Support** provides a separately copyable email address, subject, and message. The sample address cannot receive mail, and the prototype sends no email.
- Exhausted storage and AI quota scenarios link to plan comparison when a higher allowance is available.
- **Simulate AI Token Quota Reset** moves the preview to the next reset date and opens Resource Usage with the new cycle's available allowance.
- Use the top-bar language menu to switch between English and Simplified Chinese.
- Click the logo to open the full website homepage. The hero, usage examples, workflow, open-source, blog, contact, and footer are included alongside pricing. The website language menu opens the English, Simplified Chinese, or Spanish static homepage; the subscription console supports English and Simplified Chinese.
- Switch sign-in states above the pricing cards: a signed-out visitor goes through simulated sign-in, a Free user selecting Free opens Overview, and a Plus monthly subscriber selecting the matching plan opens Current Plan without creating an order.

Lucide icon artwork is used under the terms in `assets/lucide-license.txt`.
