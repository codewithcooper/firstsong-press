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
