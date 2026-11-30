# FV Vidros — Check-list digital

Versão digital do check-list de entrada de veículos, com os mesmos campos do formulário de papel.
Funciona no celular, tablet e computador, **sem internet** depois de aberto a primeira vez
(só o envio pelo WhatsApp precisa de internet).

## Como funciona (3 etapas)
1. **A loja preenche o check-list** — igual ao papel: dados do cliente e veículo, avarias marcadas no desenho,
   itens (✓ / X / A), pneus, combustível, observações, pertences, serviços, venda e garantia, fotos.
2. **Envia ao cliente pelo WhatsApp** — em "Termo e assinaturas" deixe **Pelo WhatsApp** e toque em
   **Finalizar e enviar ao cliente**. Abre uma janela com:
   - **Abrir WhatsApp do cliente**: mensagem com o link para conferir e assinar;
   - **Enviar PDF**: o check-list em PDF, no mesmo layout do papel (com as fotos e um botão verde que abre a assinatura).
   O cliente abre o link no celular, vê o formulário com as **avarias, os pertences e o valor**,
   aceita o **termo de condição** e assina com o dedo.
3. **Volta para a loja** — o cliente toca em **Enviar confirmação para a loja** e a mensagem chega no WhatsApp da loja.
   Tocando no link da mensagem, a assinatura entra no check-list, que fica **Finalizado · assinado**.
   Depois é só **Baixar PDF** ou **Compartilhar PDF** já assinado.

Cliente na loja? Escolha **Aqui na loja** e ele assina no próprio aparelho, como antes.

## Configurações (engrenagem)
- **WhatsApp da loja**: para onde o cliente devolve a confirmação assinada. Confira o número.
- **Endereço do app**: o link que o cliente recebe (em branco usa https://prosperagitvpt.github.io/FV_Vidros/checklist/).
- **Termo de condição**: o texto que o cliente aceita (pode editar).
- Numeração (próximo código e nº da venda), equipe, contas PIX, backup (.json) e planilha (.csv).

## Privacidade
Os dados do check-list vão **dentro do próprio link** (depois do `#`, compactados), sem passar por servidor.
As fotos vão só no PDF. Quem tiver o link consegue ver o check-list, então envie só para o cliente.

## Endereço do app
https://prosperagitvpt.github.io/FV_Vidros/checklist/

## Aplicativo Android (.apk)
O arquivo `.apk` fica na pasta `apk/`. Para instalar no celular: copie o arquivo para o celular, abra e
permita "instalar apps desconhecidos". Guarde a pasta `apk/` (tem a chave de assinatura, necessária para atualizar o app).

## Testar no computador
```
python -m http.server 8080
```
e abra http://localhost:8080

## Importante
- Cada aparelho guarda os próprios check-lists. Use **Configurações → Exportar backup** com frequência.
