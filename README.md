# Formulário de Serviços Prestados

Aplicação Next.js com integração ao OneDrive e Outlook para salvar dados de serviços prestados em uma planilha Excel e enviar por email.

## Funcionalidades

- Formulário com campos: Data, Horário, Área, Hostname, Usuário, Descrição dos Serviços Prestados
- Salvar dados diretamente na planilha OneDrive
- Enviar dados como anexo Excel via Outlook
- Validação de campos obrigatórios
- Interface moderna com Tailwind CSS

## Pré-requisitos

- Node.js 18+ e pnpm instalados
- Conta Microsoft/Azure com acesso ao OneDrive e Outlook
- Planilha Excel criada no OneDrive com as colunas:
  - Data
  - Horário
  - Área
  - Hostname
  - Usuário
  - Descrição dos Serviços Prestados

## Configuração do Azure App Registration

### 1. Criar App Registration no Azure Portal

1. Acesse [Azure Portal](https://portal.azure.com)
2. Vá para **Azure Active Directory** > **App registrations**
3. Clique em **New registration**
4. Preencha:
   - **Name**: Nome da sua aplicação (ex: "Sheet Link App")
   - **Supported account types**: Selecione conforme necessário
   - **Redirect URI**: Deixe em branco (não necessário para service account)
5. Clique em **Register**

### 2. Configurar Permissões da API

1. Na página da sua App Registration, vá para **API permissions**
2. Clique em **Add a permission**
3. Selecione **Microsoft Graph**
4. Selecione **Application permissions** (não Delegated)
5. Adicione as seguintes permissões:
   - `Files.ReadWrite.All` - Para ler e escrever arquivos no OneDrive
   - `Mail.Send` - Para enviar emails via Outlook
6. Clique em **Add permissions**
7. **IMPORTANTE**: Clique em **Grant admin consent** para conceder as permissões

### 3. Criar Client Secret

1. Na página da App Registration, vá para **Certificates & secrets**
2. Clique em **New client secret**
3. Preencha:
   - **Description**: Descrição do secret (ex: "Production Secret")
   - **Expires**: Escolha a validade (recomendado: 24 meses)
4. Clique em **Add**
5. **COPIE O VALOR DO SECRET IMEDIATAMENTE** - ele só será mostrado uma vez!
6. Anote também o **Secret ID** (não é o valor, mas pode ser útil)

### 4. Obter IDs Necessários

Na página Overview da App Registration, copie:
- **Application (client) ID** → `AZURE_CLIENT_ID`
- **Directory (tenant) ID** → `AZURE_TENANT_ID`
- O valor do Client Secret criado → `AZURE_CLIENT_SECRET`

## Obter URL da Planilha OneDrive

### Opção 1: Link Direto (Recomendado)

1. Abra sua planilha no OneDrive
2. Clique em **Compartilhar** ou **Share**
3. Selecione **Obter link** ou **Get link**
4. Copie o link completo
5. Use este link como `ONEDRIVE_SHEET_URL`

### Opção 2: Usar Graph API Explorer

1. Acesse [Graph Explorer](https://developer.microsoft.com/graph/graph-explorer)
2. Faça login e obtenha o token
3. Navegue até sua planilha e obtenha o ID do item
4. Use o formato: `https://graph.microsoft.com/v1.0/me/drive/items/{item-id}`

**Nota**: A planilha deve ter uma tabela com as colunas corretas ou os dados serão adicionados como novas linhas.

## Instalação

1. Clone o repositório ou navegue até a pasta do projeto

2. Instale as dependências:
```bash
pnpm install
```

3. Configure as variáveis de ambiente:
```bash
cp .env.local.example .env.local
```

4. Edite `.env.local` e preencha com suas credenciais:
```env
AZURE_CLIENT_ID=seu-client-id
AZURE_CLIENT_SECRET=seu-client-secret
AZURE_TENANT_ID=seu-tenant-id
ONEDRIVE_SHEET_URL=https://sua-url-da-planilha
OUTLOOK_RECIPIENT_EMAIL=email@exemplo.com
```

## Executar a Aplicação

### Modo Desenvolvimento
```bash
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000)

### Modo Produção
```bash
pnpm build
pnpm start
```

## Estrutura do Projeto

```
sheet-link/
├── app/
│   ├── api/
│   │   ├── save-to-sheet/    # Endpoint para salvar na planilha
│   │   └── send-email/        # Endpoint para enviar email
│   ├── layout.tsx             # Layout principal
│   └── page.tsx               # Página do formulário
├── lib/
│   ├── graph-auth.ts          # Autenticação Microsoft Graph
│   ├── onedrive.ts            # Integração OneDrive
│   └── outlook.ts             # Integração Outlook
└── .env.local                  # Variáveis de ambiente (não commitado)
```

## Uso

1. Preencha todos os campos do formulário
2. Clique em **Salvar na Planilha** para adicionar os dados à planilha OneDrive
3. Clique em **Anexar no Email** para enviar os dados como anexo Excel via Outlook

## Troubleshooting

### Erro: "Failed to acquire access token"
- Verifique se as credenciais do Azure estão corretas no `.env.local`
- Confirme que o Client Secret não expirou
- Verifique se as permissões foram concedidas com admin consent

### Erro: "Could not resolve OneDrive URL"
- Verifique se a URL da planilha está correta
- Certifique-se de que a planilha está acessível pela conta do service account
- Tente usar um link direto ao invés de um link de compartilhamento

### Erro: "No table found in the worksheet"
- Certifique-se de que sua planilha tem uma tabela formatada
- Ou que as colunas estão na primeira linha: Data, Horário, Área, Hostname, Usuário, Descrição dos Serviços Prestados

### Erro ao enviar email
- Verifique se `OUTLOOK_RECIPIENT_EMAIL` está configurado
- Confirme que a permissão `Mail.Send` foi concedida
- Verifique se a conta do service account tem permissão para enviar emails

## Tecnologias Utilizadas

- **Next.js 16** - Framework React
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Estilização
- **Microsoft Graph API** - Integração com OneDrive e Outlook
- **ExcelJS** - Geração de arquivos Excel
- **MSAL Node** - Autenticação Microsoft

## Licença

Este projeto é de uso privado.
