import { Client } from '@microsoft/microsoft-graph-client';
import { getAccessToken } from './graph-auth';
import ExcelJS from 'exceljs';
import { FormData } from './onedrive';

/**
 * Creates an Excel file buffer from form data
 */
async function createExcelFile(formData: FormData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Serviços');

  // Add headers
  worksheet.columns = [
    { header: 'Data', key: 'data', width: 12 },
    { header: 'Horário', key: 'horario', width: 10 },
    { header: 'Área', key: 'area', width: 20 },
    { header: 'Hostname', key: 'hostname', width: 20 },
    { header: 'Usuário', key: 'usuario', width: 20 },
    { header: 'Descrição dos Serviços Prestados', key: 'descricao', width: 50 },
  ];

  // Style headers
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' },
  };

  // Add data row
  worksheet.addRow({
    data: formData.data,
    horario: formData.horario,
    area: formData.area,
    hostname: formData.hostname,
    usuario: formData.usuario,
    descricao: formData.descricao,
  });

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/**
 * Sends an email via Outlook with Excel attachment
 */
export async function sendEmailWithAttachment(
  formData: FormData,
  recipientEmail?: string
): Promise<void> {
  const accessToken = await getAccessToken();
  const client = Client.init({
    authProvider: () => Promise.resolve(accessToken),
  });

  try {
    // Create Excel file
    const excelBuffer = await createExcelFile(formData);
    const base64Content = excelBuffer.toString('base64');

    // Get recipient email from environment or use parameter
    const toEmail = recipientEmail || process.env.OUTLOOK_RECIPIENT_EMAIL;
    
    if (!toEmail) {
      throw new Error('Recipient email not specified. Set OUTLOOK_RECIPIENT_EMAIL or provide recipientEmail parameter.');
    }

    // Create email message
    const message = {
      message: {
        subject: `Serviços Prestados - ${formData.data}`,
        body: {
          contentType: 'HTML',
          content: `
            <p>Prezado(a),</p>
            <p>Segue em anexo os dados dos serviços prestados.</p>
            <p><strong>Data:</strong> ${formData.data}</p>
            <p><strong>Horário:</strong> ${formData.horario}</p>
            <p><strong>Área:</strong> ${formData.area}</p>
            <p><strong>Hostname:</strong> ${formData.hostname}</p>
            <p><strong>Usuário:</strong> ${formData.usuario}</p>
            <p><strong>Descrição:</strong> ${formData.descricao}</p>
            <p>Atenciosamente,</p>
          `,
        },
        toRecipients: [
          {
            emailAddress: {
              address: toEmail,
            },
          },
        ],
        attachments: [
          {
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: `Servicos_${formData.data.replace(/\//g, '-')}_${formData.horario.replace(/:/g, '-')}.xlsx`,
            contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            contentBytes: base64Content,
          },
        ],
      },
      saveToSentItems: true,
    };

    // Send email
    await client.api('/me/sendMail').post(message);

  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error(`Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

