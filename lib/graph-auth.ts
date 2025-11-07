import { ConfidentialClientApplication } from '@azure/msal-node';

let msalInstance: ConfidentialClientApplication | null = null;
let cachedToken: { accessToken: string; expiresAt: number } | null = null;

export function getMsalInstance(): ConfidentialClientApplication {
  if (!msalInstance) {
    const clientId = process.env.AZURE_CLIENT_ID;
    const clientSecret = process.env.AZURE_CLIENT_SECRET;
    const tenantId = process.env.AZURE_TENANT_ID;

    if (!clientId || !clientSecret || !tenantId) {
      throw new Error('Missing Azure credentials. Please check your environment variables.');
    }

    msalInstance = new ConfidentialClientApplication({
      auth: {
        clientId,
        clientSecret,
        authority: `https://login.microsoftonline.com/${tenantId}`,
      },
    });
  }

  return msalInstance;
}

export async function getAccessToken(): Promise<string> {
  // Check if we have a valid cached token
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) {
    // Token is still valid (with 1 minute buffer)
    return cachedToken.accessToken;
  }

  const msal = getMsalInstance();
  
  try {
    const result = await msal.acquireTokenByClientCredential({
      scopes: ['https://graph.microsoft.com/.default'],
    });

    if (!result || !result.accessToken) {
      throw new Error('Failed to acquire access token');
    }

    // Cache the token (expires in ~1 hour, cache for 50 minutes)
    cachedToken = {
      accessToken: result.accessToken,
      expiresAt: Date.now() + (result.expiresOn?.getTime() || Date.now() + 3600000) - Date.now() - 600000,
    };

    return result.accessToken;
  } catch (error) {
    console.error('Error acquiring token:', error);
    throw new Error(`Failed to acquire access token: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

