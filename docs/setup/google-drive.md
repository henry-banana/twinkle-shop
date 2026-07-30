# Google Drive setup

Production stores public product images and private payment proofs in two separate Google Drive folders. Never make either folder public; the application grants `anyone: reader` only to individual product-image files.

1. In Google Cloud Console, create or select a project and enable **Google Drive API**.
2. Configure the OAuth consent screen and create a **Web application** OAuth client.
3. Generate a refresh token for the Drive-owning account using the client ID and secret. Keep the token server-only.
4. Create two folders owned by that account:
   - product images;
   - payment proofs.
5. Copy each folder ID from its Drive URL. The IDs must differ. Do not grant `anyone` access to the payment-proof folder.
6. Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_PRODUCT_IMAGE_FOLDER_ID`, and `GOOGLE_PAYMENT_PROOF_FOLDER_ID` in `.env.local` or protected Vercel variables.
7. Set `STORAGE_ADAPTER=google-drive` and run:

   ```powershell
   npm run storage:check
   ```

The check validates OAuth access, folder type, write capability, folder separation, and the absence of a public permission on the proof folder without printing credentials.

To rotate access, create a new refresh token, update protected environment variables, redeploy, verify readiness, then revoke the old token in the Google account. Product images are served publicly through application asset URLs; payment proofs are streamed only after an `ADMIN` authorization check.
