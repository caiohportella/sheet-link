import { Client } from '@microsoft/microsoft-graph-client';
import { getAccessToken } from './graph-auth';

export interface FormData {
  data: string; // dd/mm/yyyy format
  horario: string;
  area: string;
  hostname: string;
  usuario: string;
  descricao: string;
}

/**
 * Converts a OneDrive share link to a drive item ID
 */
function extractDriveItemIdFromShareLink(shareLink: string): string {
  // OneDrive share links can be in various formats
  // Example: https://onedrive.live.com/redir?resid=... or https://1drv.ms/x/...
  // For Graph API, we need the drive item ID
  
  // If it's already a direct link with ID, extract it
  const directLinkMatch = shareLink.match(/\/items\/([^\/\?]+)/);
  if (directLinkMatch) {
    return directLinkMatch[1];
  }

  // If it's a share link, we'll need to resolve it
  // For now, we'll assume the user provides the direct link or we'll use the share link resolution
  throw new Error('Please provide a direct OneDrive link or share link. Share link resolution may require additional setup.');
}

/**
 * Encodes URL to base64url format for Microsoft Graph shares API
 */
function encodeBase64Url(url: string): string {
  // Convert to base64
  const base64 = Buffer.from(url).toString('base64');
  // Convert to base64url (replace + with -, / with _, remove padding)
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

interface DriveItemInfo {
  itemId: string;
  driveId?: string;
  siteId?: string;
}

/**
 * Gets the drive item ID and drive ID from a OneDrive URL
 */
async function getDriveItemIdFromUrl(url: string, accessToken: string): Promise<DriveItemInfo> {
  const client = Client.init({
    authProvider: () => Promise.resolve(accessToken),
  });

  try {
    // Check if it's already a Graph API URL with item ID and drive ID
    const driveItemMatch = url.match(/\/drives\/([^\/]+)\/items\/([^\/\?]+)/);
    if (driveItemMatch && url.includes('graph.microsoft.com')) {
      return {
        itemId: driveItemMatch[2],
        driveId: driveItemMatch[1],
      };
    }

    // Check for site-based URL
    const siteItemMatch = url.match(/\/sites\/([^\/]+)\/drive\/items\/([^\/\?]+)/);
    if (siteItemMatch && url.includes('graph.microsoft.com')) {
      return {
        itemId: siteItemMatch[2],
        siteId: siteItemMatch[1],
      };
    }

    // Check if it's a OneDrive share link (1drv.ms, onedrive.live.com, etc.)
    if (url.includes('1drv.ms') || url.includes('onedrive.live.com') || url.includes('sharepoint.com')) {
      try {
        // Encode URL to base64url format
        const encodedUrl = encodeBase64Url(url);
        const resolved = await client.api(`/shares/${encodedUrl}/driveItem`).get();
        
        // Extract drive ID from parentReference if available
        const driveId = resolved.parentReference?.driveId;
        return {
          itemId: resolved.id,
          driveId: driveId,
        };
      } catch (shareError) {
        console.error('Error resolving share link:', shareError);
        // Try alternative: if URL has a sharing token, extract it
        const sharingTokenMatch = url.match(/[?&]id=([^&]+)/);
        if (sharingTokenMatch) {
          try {
            const encodedToken = encodeBase64Url(sharingTokenMatch[1]);
            const resolved = await client.api(`/shares/${encodedToken}/driveItem`).get();
            const driveId = resolved.parentReference?.driveId;
            return {
              itemId: resolved.id,
              driveId: driveId,
            };
          } catch {
            throw new Error('Could not resolve OneDrive share link. Please provide a direct link or ensure the file is accessible.');
          }
        }
        throw new Error('Could not resolve OneDrive share link. Please provide a direct link to the Excel file.');
      }
    }

    // If URL contains /items/ but not a Graph URL, try to extract ID
    const itemsMatch = url.match(/\/items\/([^\/\?]+)/);
    if (itemsMatch) {
      return {
        itemId: itemsMatch[1],
      };
    }

    // Last resort: try to resolve as share link
    try {
      const encodedUrl = encodeBase64Url(url);
      const resolved = await client.api(`/shares/${encodedUrl}/driveItem`).get();
      const driveId = resolved.parentReference?.driveId;
      return {
        itemId: resolved.id,
        driveId: driveId,
      };
    } catch {
      throw new Error('Could not resolve OneDrive URL. Please provide a direct link to the Excel file or a valid share link.');
    }
  } catch (error) {
    console.error('Error resolving OneDrive URL:', error);
    throw new Error(`Failed to resolve OneDrive URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Gets the API path for accessing a drive item
 */
function getDriveItemPath(itemInfo: DriveItemInfo): string {
  if (itemInfo.driveId) {
    return `/drives/${itemInfo.driveId}/items/${itemInfo.itemId}`;
  } else if (itemInfo.siteId) {
    return `/sites/${itemInfo.siteId}/drive/items/${itemInfo.itemId}`;
  } else {
    // Fallback to /me/drive (may not work for service accounts, but worth trying)
    return `/me/drive/items/${itemInfo.itemId}`;
  }
}

/**
 * Appends a row to an Excel sheet in OneDrive
 */
export async function appendRowToSheet(formData: FormData): Promise<void> {
  const accessToken = await getAccessToken();
  const sheetUrl = process.env.ONEDRIVE_SHEET_URL;

  if (!sheetUrl) {
    throw new Error('ONEDRIVE_SHEET_URL environment variable is not set');
  }

  const client = Client.init({
    authProvider: () => Promise.resolve(accessToken),
  });

  try {
    // Get the drive item info from the URL
    const itemInfo = await getDriveItemIdFromUrl(sheetUrl, accessToken);
    const itemPath = getDriveItemPath(itemInfo);
    
    // Get the workbook to find the worksheet
    const workbook = await client.api(`${itemPath}/workbook`).get();
    
    // Get the first worksheet (or you can specify by name)
    const worksheets = await client.api(`${itemPath}/workbook/worksheets`).get();
    const worksheet = worksheets.value[0]; // Use first worksheet
    
    if (!worksheet) {
      throw new Error('No worksheets found in the Excel file');
    }

    // Get the table in the worksheet (assuming data is in a table)
    const tables = await client.api(`${itemPath}/workbook/worksheets/${worksheet.id}/tables`).get();
    
    let tableId: string;
    if (tables.value && tables.value.length > 0) {
      // Use existing table
      tableId = tables.value[0].id;
    } else {
      // Create a table if it doesn't exist
      // First, we need to add a header row and then create the table
      // For now, we'll assume the table exists with headers
      throw new Error('No table found in the worksheet. Please ensure your Excel file has a table with headers: Data, Horário, Área, Hostname, Usuário, Descrição dos Serviços Prestados');
    }

    // Add row to the table
    const rowData = [
      formData.data,      // Data
      formData.horario,   // Horário
      formData.area,      // Área
      formData.hostname,  // Hostname
      formData.usuario,   // Usuário
      formData.descricao  // Descrição dos Serviços Prestados
    ];

    await client
      .api(`${itemPath}/workbook/worksheets/${worksheet.id}/tables/${tableId}/rows/add`)
      .post({
        values: [rowData],
        index: null, // Append to end
      });

  } catch (error) {
    console.error('Error appending row to sheet:', error);
    throw new Error(`Failed to append row to sheet: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Alternative method: Add row directly to worksheet range (if table doesn't exist)
 */
export async function appendRowToWorksheet(formData: FormData): Promise<void> {
  const accessToken = await getAccessToken();
  const sheetUrl = process.env.ONEDRIVE_SHEET_URL;

  if (!sheetUrl) {
    throw new Error('ONEDRIVE_SHEET_URL environment variable is not set');
  }

  const client = Client.init({
    authProvider: () => Promise.resolve(accessToken),
  });

  try {
    // Get the drive item info from the URL
    const itemInfo = await getDriveItemIdFromUrl(sheetUrl, accessToken);
    const itemPath = getDriveItemPath(itemInfo);
    
    // Get worksheets
    const worksheets = await client.api(`${itemPath}/workbook/worksheets`).get();
    const worksheet = worksheets.value[0];
    
    if (!worksheet) {
      throw new Error('No worksheets found in the Excel file');
    }

    // Get used range to find the next row
    let nextRow = 1;
    try {
      const usedRange = await client
        .api(`${itemPath}/workbook/worksheets/${worksheet.id}/usedRange`)
        .get();
      
      if (usedRange && usedRange.address) {
        // Extract row number from address (e.g., "A1:F10" -> 10, next row is 11)
        const match = usedRange.address.match(/\$(\d+)/g);
        if (match && match.length > 0) {
          const lastRow = parseInt(match[match.length - 1].replace('$', ''), 10);
          nextRow = lastRow + 1;
        }
      }
    } catch (rangeError) {
      // If usedRange fails, assume we start at row 2 (row 1 is headers)
      nextRow = 2;
    }

    // Add row data
    const rowData = [
      formData.data,
      formData.horario,
      formData.area,
      formData.hostname,
      formData.usuario,
      formData.descricao
    ];

    // Update the range with new row
    await client
      .api(`${itemPath}/workbook/worksheets/${worksheet.id}/range(address='A${nextRow}:F${nextRow}')`)
      .patch({
        values: [rowData],
      });

  } catch (error) {
    console.error('Error appending row to worksheet:', error);
    throw new Error(`Failed to append row to worksheet: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

