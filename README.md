# Pannay.in — 100% Cloudflare Native Stack

## Features Included
- **Cloudflare Workers (`@opennextjs/cloudflare`)**: Fast Next.js hosting.
- **Cloudflare D1 (`pannay-db`)**: Custom Auth (Signup/Login/Cookies), Notes, Orders, Wallet & ₹10 Referral System.
- **Cloudflare R2 (`pannay-notes`)**: Secure private PDF storage.
- **Dynamic Diagonal PDF Watermarking (`pdf-lib`)**: Stamps buyer email & `PANNAY.IN` diagonally on every downloaded PDF.

## 3-Step Deploy on Cloudflare
1. The `pannay-db` Database ID is configured in `wrangler.jsonc`.
2. Push this code to your GitHub repo (`KRISHMPH/pannay-IN`).
3. In Cloudflare Workers & Pages -> Create Application -> Connect Git:
   - **Build command:** `npx @opennextjs/cloudflare build`
   - **Deploy command:** `npx wrangler deploy`
   - **Preview command:** `npx wrangler versions upload`
