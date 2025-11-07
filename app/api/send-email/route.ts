import { NextRequest, NextResponse } from 'next/server';
import { sendEmailWithAttachment } from '@/lib/outlook';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['data', 'horario', 'area', 'hostname', 'usuario', 'descricao'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Campo obrigatório faltando: ${field}` },
          { status: 400 }
        );
      }
    }

    const recipientEmail = body.recipientEmail; // Optional, can use env var

    await sendEmailWithAttachment(body, recipientEmail);

    return NextResponse.json(
      { message: 'Email enviado com sucesso!' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error sending email:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao enviar email',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

