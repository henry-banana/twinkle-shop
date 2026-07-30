const { google } = require('googleapis');

const CLIENT_ID = env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = env.GOOGLE_CLIENT_SECRET;
const CODE = process.argv[2];

if (!CODE) {
  console.error('Usage: node get-refresh-token.js <AUTH_CODE>');
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, 'urn:ietf:wg:oauth:2.0:oob');

oauth2Client.getToken(CODE).then(({ tokens }) => {
  console.log('\n✅ Refresh token mới:');
  console.log(tokens.refresh_token);
  console.log('\nCập nhật GOOGLE_REFRESH_TOKEN trong Vercel Environment Variables với giá trị trên.');
}).catch(err => {
  console.error('❌ Lỗi:', err.message);
});
