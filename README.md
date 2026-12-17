# Firstsong

Publishing ideas that would have stayed silent.

Live site: https://www.firstsongpress.com/

Firstsong is a publishing house under Convergent Consulting Group, LLC. This repository contains the public website: a static site on Vercel with one serverless contact endpoint (`api/contact.js`) that delivers inquiry-form messages by email through Resend.

## Packages

- First Light — $999 flat package fee; no author website or monthly website maintenance fee.
- Sunrise — $1,999 flat package fee + $29/month author website maintenance and upkeep.
- Full Dawn — $3,499 flat package fee + $29/month author website maintenance and upkeep.
- From the Pulpit — $4,999 flat package fee ($2,499 for pastors in The Wesleyan Church) + $29/month author website maintenance and upkeep at either rate.

The author website is included in Sunrise and above; the $29/month website maintenance and upkeep fee is separate from each flat publishing package fee. Payment details are stated in the written agreement. The author retains the book rights, ISBN, publishing accounts, and royalties. No sales or marketing results are guaranteed.

## Configuration

Required Vercel environment variable: `RESEND_API_KEY` (provided by the Resend integration; never commit it). Optional overrides: `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`. Defaults deliver inquiries to brian@swingarmstudios.com from firstsong@swingarmstudios.com, with the sender as reply-to.


## Milestone log

### 2026-12-17: invisible spam controls and Christian publishing SEO

Added server-enforced silent spam handling for the existing contact form: honeypot, a best-effort three-second minimum fill time, and conservative link/marketing-pitch filtering. The existing five-per-hour per-IP in-memory limit remains best-effort because serverless instances do not share memory. Missing or malformed timestamps do not block submissions.

Updated homepage metadata and existing visible copy to describe Christian book publishing, sermon-to-book projects, and devotional publishing while retaining Firstsong's broader author audience, flat-fee packages, and author ownership model. No new landing page, paid service, account, key, or secret was added.
