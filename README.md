# Firstsong

Publishing ideas that would have stayed silent.

Live site: https://firstsong-press.vercel.app/

Firstsong is a publishing house under Convergent Consulting Group, LLC. This repository contains the public website: a static site on Vercel with one serverless contact endpoint (`api/contact.js`) that delivers inquiry-form messages by email through Resend.

## Packages

- First Light — $999
- - Sunrise — $1,999
  - - Full Dawn — $3,499
    - - From the Pulpit — $4,999 ($2,499 for pastors in The Wesleyan Church)
     
      - Publish-and-hand-off model: the author owns the rights, ISBN, Amazon KDP account, and royalties. Firstsong does not guarantee sales or marketing results.
     
      - ## Configuration
     
      - Required Vercel environment variable: `RESEND_API_KEY` (provided by the Resend integration; never commit it). Optional overrides: `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`. Defaults deliver inquiries to brian@swingarmstudios.com from firstsong@swingarmstudios.com, with the sender as reply-to.
