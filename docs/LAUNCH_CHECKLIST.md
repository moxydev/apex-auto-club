# APEX AUTO CLUB — Launch checklist (legal & business approvals)

This list is a practical starting point, **not legal advice**. Have a solicitor experienced in UK prize promotions, gambling, consumer and data-protection law review your whole model before you accept a single paid entry. Context as at December 2026:

- In **Great Britain** (England, Wales, Scotland) a paid prize draw stays outside the Gambling Act 2005 (and needs no Gambling Commission licence) only if it is a genuine skill competition, or if it offers a genuine free entry route meeting Schedule 2 of the Act.
- DCMS published a **Voluntary Code of Good Practice for Prize Draw Operators** (Nov 2025, updated Apr 2026). It expects a prominent, genuinely equivalent free route shown before purchase, published rules and odds, age checks, spending limits, fair winner selection and complaints handling. The government has said it may legislate if the Code doesn't work.
- **Northern Ireland** runs under a separate regime (the Betting, Gaming, Lotteries and Amusements (NI) Order 1985, as amended in 2022). Get specific advice before allowing NI entrants. The site defaults to **England and Wales only**.

## A. Legal structure (blocks launch)
- [ ] Solicitor confirms the model: **free-draw route** *or* **genuine skill competition**. A simple multiple-choice question is unlikely to be enough on its own.
- [ ] If using a free route: postal method, timing, and per-entry equivalence confirmed. Bulk-entry pricing must not make free entry comparatively worse.
- [ ] Geographic scope confirmed for England, Wales, Scotland and NI. Set allowed regions in Admin → Settings.
- [ ] Decide whether to sign up to the DCMS Voluntary Code, and map its requirements to your processes.
- [ ] Record the review in **Admin → Settings & legal → Independent legal review**.
- [ ] Never describe the business as licensed or approved by the Gambling Commission unless that is true.

## B. Documents (all pages are labelled DRAFT templates)
- [ ] Competition terms & conditions: all `[placeholders]`, closing-date changes, cancellation and minimum-entry rules, winner contact and redraw rules, cash alternatives, prize inclusions.
- [ ] Privacy policy: ICO registration number, processors list, retention periods, international transfers.
- [ ] Cookie policy: update if you add analytics or pixels.
- [ ] Refund policy checked against the Consumer Contracts Regulations 2013.
- [ ] Free entry page wording.
- [ ] Responsible participation page and helpline details.
- [ ] Advertising (social posts, banners) checked against the CAP Code. Prize descriptions must be accurate and not misleading.

## C. Company & admin
- [ ] Limited company registered. Real company name, number and registered address entered in Admin → Settings.
- [ ] **ICO data protection fee** paid.
- [ ] Business bank account, accountant, VAT position on entry fees and prizes, corporation tax treatment.
- [ ] Insurance: public liability, prize/vehicle cover in transit, cyber.
- [ ] Postal entry address (PO box or registered office) set up and a process to log entries daily.
- [ ] Complaints procedure published, plus a target response time.

## D. Payments
- [ ] **Written approval** from Stripe (or your chosen provider) for prize competitions. Many providers restrict this category.
- [ ] Live keys installed. Live webhook endpoint created and its secret set.
- [ ] In Admin → Settings, tick *Paid entries enabled* and *Payment provider approved*.
- [ ] Chargeback and refund handling process agreed.

## E. Prizes & draws
- [ ] Each car legally owned or contracted before it is advertised. V5C, HPI check, inspection and an accurate spec on file.
- [ ] Cash alternative amounts agreed and funded.
- [ ] Winner selection method approved by your solicitor, e.g. an independent adjudicator or a certified RNG. Live stream if desired. Method text entered on every competition.
- [ ] Winner verification steps defined: ID, age, address, eligibility, contact deadline, redraw rule.
- [ ] Written publicity-consent form for winners. Nothing is published without it (the database enforces this).

## F. Responsible participation & safeguards
- [ ] Age verification approach decided. Self-declaration plus DOB is built in. Consider an ID/age-verification provider for winners or high spenders.
- [ ] Spending limits and self-exclusion. The current build handles these on request via Contact. Consider adding automated monthly caps, especially if signing the DCMS Code.
- [ ] Per-person entry caps set on every competition.

## G. Technical go-live
- [ ] Demo competitions and the two example winner cards deleted.
- [ ] Promo banner text changed from the demo notice.
- [ ] Real photography uploaded, using images you own or are licensed to use.
- [ ] Supabase: custom SMTP, email confirmations on, auth redirect URLs set to the live domain, daily backups (paid plan / PITR).
- [ ] `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` set in production.
- [ ] Owner account uses a strong password. Staff roles reviewed.
- [ ] End-to-end test in Stripe test mode: register → buy → webhook → entry numbers → refund → draw workflow → publish.
- [ ] Accessibility and mobile check on real devices.
