import { OAuth2Client } from 'google-auth-library';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, mimeType, size, pin } = body;

    // 1. PIN Validation
    if (!pin || pin !== process.env.UPLOAD_PIN) {
      return Response.json({ error: 'Unauthorized: Invalid PIN' }, { status: 401 });
    }

    // 2. Metadata Validation
    if (!name || !mimeType || typeof size !== 'number') {
      return Response.json({ error: 'Bad Request: Missing or invalid file metadata' }, { status: 400 });
    }

    // 3. Authenticate with Google OAuth 2.0
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

    if (!clientId || !clientSecret || !refreshToken) {
      console.error('OAuth 2.0 credentials missing in environment variables');
      return Response.json({ error: 'Internal Server Error: OAuth credentials not configured' }, { status: 500 });
    }

    const oauth2Client = new OAuth2Client(clientId, clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const tokenResponse = await oauth2Client.getAccessToken();
    const accessToken = tokenResponse?.token;

    if (!accessToken) {
      throw new Error('Failed to retrieve access token from Google Auth library');
    }

    // 4. Retrieve Origin to set CORS on Google side
    const origin = request.headers.get('origin') || request.headers.get('referer') || '';

    // 5. Initiate Resumable Upload Session with Google Drive v3
    const folderId = process.env.DRIVE_FOLDER_ID;
    const googleMetadata = {
      name: name,
    };
    if (folderId) {
      googleMetadata.parents = [folderId];
    }

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': size.toString(),
        'Origin': origin,
      },
      body: JSON.stringify(googleMetadata),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Drive API Error:', errorText);
      return Response.json({ error: 'Failed to initiate resumable upload session' }, { status: response.status });
    }

    const uploadUrl = response.headers.get('location');
    if (!uploadUrl) {
      throw new Error('Google Drive API response did not include a Location header');
    }

    // 6. Return ONLY the upload URL session URI to the client
    return Response.json({ uploadUrl });
  } catch (error) {
    console.error('API /upload error:', error);
    return Response.json({ error: 'Internal Server Error: ' + error.message }, { status: 500 });
  }
}
