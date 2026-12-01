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

## Vistoria em 7 etapas
1. **Veículo e cliente** — placa (ou "continuar sem placa"); se o carro já passou por vistoria, o app oferece preencher os dados.
   Fabricante → Modelo → Ano pela Tabela FIPE (precisa de internet; sem internet, preencha manualmente).
2. **Mapa de avarias** — toque na parte do carro (para-brisa, portas, faróis, rodas…). Cada avaria tem tipo, descrição e fotos
   (câmera ou galeria, com descrição em cada foto). Dá para editar ou excluir antes de finalizar. Sem avarias? Marque a confirmação.
3. **Checklist de conservação** — os itens do papel em grupos; pneus em Bom / Regular / Danificado / Não se aplica.
4. **Problemas e observações** · 5. **Serviço** · 6. **Venda, garantia e equipe** (vistoriador obrigatório)
7. **Termo e assinaturas** — assinatura do vistoriador e do cliente (na loja ou pelo WhatsApp).

O app só deixa avançar quando a etapa está completa. O botão de disquete salva o rascunho.

## Laudo finalizado
- Não pode ser alterado sem registro: use **Corrigir laudo**, escreva o motivo, e a correção fica no histórico
  (data, motivo e o que mudou) e aparece no PDF.
- Excluir um laudo finalizado pede confirmação digitando EXCLUIR.
- O PDF tem a página 1 igual ao papel e as páginas do laudo: identificação, conservação, avarias com fotos,
  observações, correções e as duas assinaturas.

## Configurações (engrenagem)
- **WhatsApp da loja**: para onde o cliente devolve a confirmação assinada. Confira o número.
- **Endereço do app**: o link que o cliente recebe (em branco usa https://prosperagitvpt.github.io/FV_Vidros/checklist/).
- **Termo de condição**: o texto que o cliente aceita (pode editar).
- **Senha do aplicativo**: senha de 4 a 8 números pedida ao abrir o app (o link do cliente não pede senha).
- Numeração (próximo código e nº da venda), equipe, contas PIX, backup (.json) e planilha (.csv).

## Firebase da empresa (link curto) — configurar uma vez para todos
Abra o arquivo `config-empresa.js`, troque `window.FV_FIREBASE = null;` pelo `firebaseConfig` do projeto Firebase
da empresa e publique. Todos os celulares passam a usar o link curto sem configurar nada.
(Antes, crie o Firestore e publique as regras — o passo a passo está em Configurações → Link curto.)

## Armazenamento protegido
O app pede ao celular para não apagar as vistorias quando faltar espaço. O Android concede isso
quando o app está instalado (tela inicial ou APK). A situação aparece em Configurações → Backup.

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
