# FV Vidros — Check-list digital (v2)

Check-list de entrada de veículos com **fluxo em 3 etapas**, fotos das avarias e assinatura do cliente pelo WhatsApp.
Funciona no celular, tablet e computador, **sem internet** depois de aberto a primeira vez (só o envio pelo WhatsApp precisa de internet).

## Como funciona (3 etapas)
1. **A loja faz a vistoria** — escolhe Vidros ou Mecânica, preenche veículo e cliente, marca cada item
   (OK / Avaria / Não tem) tocando no desenho do carro ou na lista. Em "Avaria" escolhe o tipo de dano e **tira a foto**.
   Depois: fotos gerais, pertences, orçamento, venda e garantia.
2. **Envia ao cliente pelo WhatsApp** — no fim toque em **Finalizar e enviar**:
   - **Abrir WhatsApp do cliente**: mensagem com o link para conferir e assinar;
   - **Enviar PDF**: o PDF com fotos, avarias, pertences e orçamento (o PDF também tem um botão verde que abre a assinatura).
   O cliente abre o link no celular, vê **preço, avarias e pertences**, aceita o termo e assina com o dedo.
3. **Volta para a loja** — o cliente toca em **Enviar confirmação para a loja** e a mensagem chega no WhatsApp da loja
   (cadastrado em Ajustes). A loja toca no link da mensagem e a assinatura entra no check-list, que fica como
   **Aceito pelo cliente**. Aí é só baixar ou compartilhar o **PDF assinado**.

Se o cliente estiver na loja, escolha **Aqui na loja** no último passo e ele assina no próprio aparelho.

## O que mais tem
- Desenho do carro clicável; itens do papel (antena, documentos, calotas, tapetes, rádio, macaco, extintor, triângulo, pneus, estepe),
  combustível, km de entrada/saída, luz no painel, sensor de chuva, veículo sujo/guincho.
- CPF/CNPJ, CEP com busca de endereço, sugestão automática quando a placa já veio antes.
- Orçamento com desconto, pagamento, previsão e validade; vendedor, nº da venda, peça instalada e garantia.
- Situação da OS (Em vistoria → Aguardando o cliente → Aceito → Aguardando peça → Em serviço → Pronto → Entregue).
- Aviso se o check-list for alterado depois de enviado ao cliente.
- Histórico com busca e filtros, resumo do dia/mês, backup (.json) e planilha (.csv).
- Os check-lists da versão anterior são trazidos automaticamente na primeira abertura.

## Ajustes importantes (engrenagem)
- **WhatsApp da loja**: é para onde o cliente devolve a confirmação. Confira o número.
- **Endereço do app**: o link que o cliente recebe. Em branco usa o endereço onde o app está aberto
  (ou https://prosperagitvpt.github.io/FV_Vidros/checklist/).
- **Numeração das OS**: informe o próximo número para continuar a numeração do papel.
- Termo de entrada de cada serviço pode ser editado.

## Privacidade
Os dados do check-list vão **dentro do próprio link** (depois do `#`, compactados), sem passar por servidor.
As fotos vão só no PDF. Quem tiver o link consegue ver o check-list, então envie só para o cliente.

## Testar no computador
```
python -m http.server 8080
```
e abra http://localhost:8080

## Instalar no celular / gerar .apk
1. Abra o endereço do app no Chrome do Android → menu ⋮ → **Instalar aplicativo**.
2. Para .apk: https://www.pwabuilder.com → cole o endereço → **Android → Generate**.

## Arquivos
- `index.html`, `style.css`, `app.js` — o app
- `pdf.js` — gerador de PDF (sem bibliotecas, funciona offline)
- `sw.js`, `manifest.webmanifest` — modo offline / instalação
- `versao-antiga/` — cópia da versão 1, caso precise voltar
- `exemplo/` — o modelo usado como base
