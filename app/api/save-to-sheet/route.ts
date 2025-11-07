import { NextRequest, NextResponse } from 'next/server';
import { appendRowToSheet, appendRowToWorksheet } from '@/lib/onedrive';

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

    // Try to append to table first, fallback to worksheet
    try {
      await appendRowToSheet(body);
    } catch (tableError) {
      // If table method fails, try worksheet method
      console.warn('Table method failed, trying worksheet method:', tableError);
      await appendRowToWorksheet(body);
    }

    return NextResponse.json(
      { message: 'Dados salvos na planilha com sucesso!' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error saving to sheet:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao salvar na planilha',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

