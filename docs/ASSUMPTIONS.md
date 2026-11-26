# Assumptions & Architectural Decisions

Where the PRD was silent or left implementation choices open, the following documented decisions were made:

1. **Currency & Tax Defaults:** Default currency is `INR` (`₹`) with `18%` `GST / VAT` displayed inclusively with an explicit tax breakdown, matching the `digitalheroes.co.in` domain in the PRD. Both currency and tax rate are editable at runtime in `/admin/settings`.
2. **Volume Discount Tiers:** Implemented configurable tiers (`1–49: 0%`, `50–99: 5%`, `100–249: 10%`, `250–499: 15%`, `500+: 20%`) stored in `business_settings`.
3. **Color Space Limitation:** Server-side PDF (`pdf-lib`) and PNG (`sharp`) generation renders in sRGB. True CMYK ICC profile conversion (e.g., Ghostscript/LittleCMS) is documented as a future dedicated worker enhancement since serverless Vercel functions do not ship Ghostscript binaries.
4. **AI File Handling:** Adobe Illustrator (`.ai`) files are validated via `%PDF-` / `%!PS-Adobe` magic bytes and stored as original source assets in private storage without pretending to rasterize proprietary Illustrator-only streams.
5. **Development Test Payment Mode:** When Stripe credentials are not yet configured locally, setting `ALLOW_DEV_TEST_PAYMENT=true` enables an explicit `dev_test` checkout path that marks orders as `is_test_mode=true` so developers can test the full proof & production pipeline end-to-end.
6. **CSV Batch Limit:** Synchronous serverless CSV variable-data merge is capped at `500` rows / `2 MB` per upload to stay within serverless execution timeouts.
