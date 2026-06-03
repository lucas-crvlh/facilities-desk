# Demo mobile - Elus Facilities

## Pre-requisitos

- Backend com venv ativado.
- Frontend com dependencias ja instaladas.
- Banco e variaveis reais configurados no `backend/.env`.
- `GROQ_API_KEY` configurada para testar transcricao real.
- Celular e computador na mesma rede para teste via LAN.
- HTTPS/tunel para testar microfone no iPhone/Safari.

## Como configurar o backend

Crie ou revise `backend/.env` a partir de `backend/.env.example`.

Variaveis principais para demo:

```env
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
GROQ_API_KEY=
```

Ao usar tunel HTTPS, ajuste:

```env
FRONTEND_URL=https://seu-tunnel-frontend.ngrok-free.app
CORS_ORIGINS=http://localhost:3000,https://seu-tunnel-frontend.ngrok-free.app
```

Depois de alterar `FRONTEND_URL`, regenere os QR Codes pelo painel de Ambientes.

## Como configurar o frontend

Crie ou revise `frontend/.env` a partir de `frontend/.env.example`.

Uso local:

```env
REACT_APP_API_URL=http://localhost:8000/api/v1
```

Uso com tunel HTTPS:

```env
REACT_APP_API_URL=https://seu-tunnel-backend.ngrok-free.app/api/v1
```

Apos alterar, reinicie o frontend com `npm start`.

## Como subir o backend

```powershell
cd "seu-projeto/facilities-desk\produto1-facilities\backend"
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 0.0.0.0
```

## Como subir o frontend

```powershell
cd "seu-projeto/facilities-desk\produto1-facilities\frontend"
$env:HOST="0.0.0.0"
npm start
```

## Como regenerar QR Codes

Quando `FRONTEND_URL` mudar, entre no painel de Ambientes e gere novamente os QR Codes. QR Codes antigos podem continuar apontando para IPs ou dominios anteriores.

## Teste desktop Chrome

1. Abra a URL publica `/chamado/:qr_id`.
2. Confirme que o ambiente carrega.
3. Preencha nome, e-mail, titulo do problema e detalhes.
4. Anexe uma foto.
5. Envie sem usar voz.
6. Confirme que o chamado foi criado.
7. Volte para a tela publica.
8. Clique no botao de microfone.
9. Permita o microfone.
10. Grave uma frase curta.
11. Pare a gravacao.
12. Confirme que a transcricao foi anexada aos detalhes.
13. Envie o chamado.

## Teste Android/Chrome via LAN

1. Confirme o IP local do computador com `ipconfig`.
2. Suba backend com `--host 0.0.0.0`.
3. Suba frontend com `HOST=0.0.0.0`.
4. No celular, acesse `http://IP_LOCAL:3000/chamado/:qr_id`.
5. Teste abertura manual de chamado.
6. Se o microfone falhar por contexto inseguro, use HTTPS/tunel.

## Teste iPhone/Safari

ATENCAO: Safari no iPhone exige HTTPS para microfone fora de `localhost`.

1. Use tunel HTTPS para frontend e backend.
2. Atualize `FRONTEND_URL`, `CORS_ORIGINS` e `REACT_APP_API_URL`.
3. Reinicie backend e frontend.
4. Regenere QR Codes.
5. Leia o QR Code no iPhone.
6. Teste gravacao de voz.

## Como configurar tunel HTTPS com ngrok

Terminal 1:

```powershell
ngrok http 3000
```

Terminal 2:

```powershell
ngrok http 8000
```

Depois:

1. Copie a URL HTTPS do tunel do frontend para `FRONTEND_URL`.
2. Adicione a URL HTTPS do frontend em `CORS_ORIGINS`.
3. Copie a URL HTTPS do tunel do backend para `REACT_APP_API_URL`, terminando com `/api/v1`.
4. Reinicie backend e frontend.
5. Regenere QR Codes.

## Teste com GROQ_API_KEY ausente

1. Remova temporariamente a chave apenas no ambiente local de teste.
2. Reinicie o backend.
3. Tente transcrever audio.
4. Resultado esperado: mensagem amigavel e formulario manual funcionando.

## Teste com GROQ_API_KEY presente

1. Configure `GROQ_API_KEY` no `backend/.env`.
2. Reinicie o backend.
3. Grave uma frase curta.
4. Resultado esperado: texto anexado aos detalhes do chamado.

## Como identificar erro de CORS

No Console do navegador, procure mensagens como:

```text
Access to XMLHttpRequest has been blocked by CORS policy
```

No Network, a requisicao pode aparecer bloqueada antes de chegar ao backend.

Correcoes comuns:

- Adicionar a origem do frontend em `CORS_ORIGINS`.
- Reiniciar o backend.
- Conferir se a URL do frontend e exatamente igual, incluindo `https` e dominio.

## Como identificar problema de contexto inseguro

Sintomas:

- Navegador nao pede permissao de microfone.
- `navigator.mediaDevices` fica indisponivel.
- Gravar falha imediatamente.

Correcoes comuns:

- Usar `localhost` no desktop.
- Usar HTTPS/tunel no celular.
- Evitar abrir por `http://IP_LOCAL` quando for testar microfone no iPhone.

## Checklist final antes da demo

- Backend sobe sem traceback.
- Frontend compila sem erro fatal.
- `FRONTEND_URL` aponta para a URL publica correta.
- `CORS_ORIGINS` contem a URL do frontend.
- `REACT_APP_API_URL` aponta para o backend correto.
- QR Codes foram regenerados apos mudar `FRONTEND_URL`.
- Envio sem detalhes foi testado e bloqueado corretamente.
- Envio sem foto foi testado e bloqueado corretamente.
- Chamado manual funciona sem voz.
- Erro de voz nao bloqueia chamado manual.
- Transcricao funciona com `GROQ_API_KEY`.
- iPhone/Safari foi testado via HTTPS.
- Android/Chrome foi testado via LAN ou HTTPS.
- Nenhum segredo real foi commitado.
