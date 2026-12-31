# Golden Photography

Golden Photography é uma loja virtual de fotografias autorais,
desenvolvida para permitir a aquisição de imagens digitais em
alta resolução, com pagamento via Pix.

Todas as fotografias utilizadas neste projeto foram capturadas
por mim. Parte do meu acervo também está disponível no
[Unsplash](https://unsplash.com/@cassiodourado).

![Página inicial da Golden Photography, com a obra Florada da Caatinga em destaque](docs/imagens/galeria.jpg)

| Detalhes da fotografia | Versão mobile |
| --- | --- |
| ![Página de detalhes da fotografia, com descrição, dimensões e preço](docs/imagens/detalhes.jpg) | ![Página inicial em tela de celular](docs/imagens/galeria-mobile.jpg) |

O fluxo de compra inteiro fica no navegador, do carrinho ao download:

| Carrinho | Checkout |
| --- | --- |
| ![Carrinho com a fotografia escolhida e o total](docs/imagens/carrinho.jpg) | ![Checkout com o resumo do pedido e o formulário de nome e e-mail](docs/imagens/checkout.jpg) |

| Pagamento via Pix | Download após a aprovação |
| --- | --- |
| ![Tela de pagamento via Pix em ambiente de testes, com QR Code, copia e cola e o botão Simular pagamento](docs/imagens/pix.jpg) | ![Pagamento confirmado, com a opção Baixar fotografia liberada](docs/imagens/download.jpg) |

## Sobre o desafio

Este projeto foi desenvolvido como parte do processo seletivo
para a vaga de **Desenvolvedor Fullstack Pleno** da empresa
[Juntos Se Faz](https://www.juntosefaz.com.br/).

O desafio consiste em desenvolver uma aplicação web completa,
contemplando frontend, backend, persistência de dados e integração
com uma plataforma de pagamentos em ambiente de testes.

A escolha de uma loja de fotografias autorais surgiu da
oportunidade de unir duas das minhas paixões: o desenvolvimento
de software e a fotografia.

- [Descrição da vaga](https://www.juntosefaz.com.br/vagapleno)
- [Enunciado do desafio técnico](https://www.juntosefaz.com.br/testevagapleno)

## Como organizei o projeto

Separei o frontend e o backend em dois workspaces do Yarn. Os dois usam TypeScript.

- **Frontend** — usei Vue 3 com Vite, Vue Router para a navegação e Pinia para manter o carrinho entre as páginas. Organizei os estilos em arquivos SCSS por página e componente, com Tailwind CSS 4, BEM e `@apply`.
- **Backend** — usei NestJS e Prisma com PostgreSQL. Separei a API em módulos de catálogo, pedidos, pagamentos e downloads. O frontend envia os IDs das fotos e a API consulta os preços no banco. Guardo o valor de cada foto no pedido para que uma mudança no catálogo não altere uma compra já iniciada.

## Guia de estilos

Antes das telas da loja, montei um guia de estilos próprio, que fica
na rota `/style-guide` da aplicação. Nele estão as cores, a
tipografia, o espaçamento, os botões, os campos de formulário e os
estados de feedback que uso no projeto inteiro. Os tokens ficam em
`frontend/src/assets/styles/theme.css` e as primitivas globais em
`frontend/src/assets/styles/`, então qualquer tela nova reaproveita a
mesma base visual em vez de inventar padrão novo.

![Guia de estilos da Golden Photography, com a paleta de cores do projeto](docs/imagens/style-guide.jpg)

## Como rodar localmente

Usei Node.js 22.22.0, Yarn 4.19.0 e Docker Compose com PostgreSQL 16.
Com o Docker em execução, rode os comandos abaixo na raiz do projeto.

```bash
corepack enable
yarn install --immutable
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env
docker compose up -d --wait postgres
yarn workspace backend exec prisma migrate deploy
yarn workspace backend db:seed
```

O seed cadastra 12 fotografias e 3 coleções. Pode rodar novamente sem duplicar
os registros ou alterar os preços cadastrados. Para parar o banco sem apagar
os dados, use `docker compose down`.

### Variáveis de ambiente

Para testar o Pix, acesse o [gateway da Juntos Se Faz](https://www.juntosefaz.com.br/gateway),
copie o token de staging em **Credenciais API** e preencha os dois campos
`GATEWAY_API_*` no `backend/.env` antes de iniciar a API.

| Arquivo | Variável | Para que serve |
| --- | --- | --- |
| `backend/.env` | `PORT` | Porta da API. Usei `3000`. |
| `backend/.env` | `FRONTEND_URL` | Origem permitida pelo backend. Usei `http://localhost:5173`. |
| `backend/.env` | `DATABASE_URL` | Conexão com o PostgreSQL do Compose na porta `5434`. O exemplo já vem configurado para uso local. |
| `backend/.env` | `GATEWAY_API_URL` | Endereço da API de staging. Preencha com `https://www.juntosefaz.com.br/gateway/api/v1`. |
| `backend/.env` | `GATEWAY_API_TOKEN` | Token privado de staging. Fica apenas no backend. |
| `backend/.env` | `PIX_SIMULATION_ENABLED` | Use `true` para habilitar a simulação pela tela em localhost, fora de produção. |
| `frontend/.env` | `VITE_API_URL` | Endereço da API da loja. Se ficar vazio, o frontend usa `http://localhost:3000/api`. |

Se mudar a porta do Vite, ajuste `FRONTEND_URL`. Se mudar a porta da API, ajuste
`VITE_API_URL`. Reinicie os serviços depois de alterar os arquivos.

### Backend

Inicie a API no primeiro terminal.

```bash
yarn workspace backend dev
```

Abra o [health check](http://localhost:3000/api/health). A API consulta o banco
e retorna `{"status":"ok"}` se a conexão estiver funcionando.

### Frontend

Inicie o Vite em outro terminal, também na raiz do projeto.

```bash
yarn workspace frontend dev
```

Acesse a [loja](http://localhost:5173/) ou o [guia de estilos](http://localhost:5173/style-guide).

## Como testar a compra e o download

### Fotografias de demonstração

Para facilitar o teste, deixei uma versão em JPEG de cada foto em
`backend/storage/samples`. São cópias com a mesma resolução das prévias.
Depois de rodar o seed, você já consegue testar a compra e o download de
qualquer uma das 12 fotos sem configurar um serviço de armazenamento.

Fora de produção, o seed copia apenas os arquivos que faltam em
`backend/storage/originals`. Se quiser testar com um original em alta resolução,
substitua o JPEG pelo arquivo de mesmo nome nessa pasta. O seed preserva
os arquivos existentes e a pasta de originais fica fora do Git.

### Pagar pelo navegador

1. Escolha uma fotografia, adicione ao carrinho e clique em **Finalizar compra**.
2. Informe um nome e um e-mail fictícios e clique em **Confirmar pedido**.
3. Na tela do Pix, clique em **Simular pagamento**. Não precisa copiar o código nem abrir o aplicativo do banco. Não há cobrança.
4. Quando aparecer **Pagamento confirmado**, clique em **Baixar fotografia**.

Usei o [gateway de staging da Juntos Se Faz](https://www.juntosefaz.com.br/gateway/docs).
A API da loja envia o pedido de aprovação ao gateway e confere a resposta antes
de marcar o pedido como pago. Como o gateway não guarda as transações, salvo
cada tentativa no PostgreSQL. Enquanto o Pix está pendente, a tela consulta
a API da loja a cada cinco segundos.

A chave de acesso ao pedido fica no `sessionStorage`. Para retomar um Pix pendente,
atualize a mesma aba. A API confere a chave, o pagamento e se a foto faz parte
do pedido antes de liberar o arquivo.

### Outros cenários pelo terminal

Para testar recusa, cancelamento ou expiração, deixe o Pix pendente e copie
o ID que aparece depois de `/pagamento/`. Substitua `ID_DO_PEDIDO` no comando.

```bash
yarn workspace backend pix:simulate ID_DO_PEDIDO decline
```

Use `cancel` para cancelar, `expire` para expirar ou `approve` para aprovar.
Depois de cada recusa, cancelamento ou expiração, clique em **Gerar novo Pix**.
Deixe a aprovação por último.

## API

Deixei os endpoints no [Swagger](http://localhost:3000/docs) e a especificação
em [OpenAPI](http://localhost:3000/docs-json).

Para criar um pedido, escolha um ID retornado por
[GET /api/products](http://localhost:3000/api/products) e substitua `ID_DA_FOTO`.

```bash
curl -X POST http://localhost:3000/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"customerName":"Ana Silva","customerEmail":"ana@example.com","productIds":["ID_DA_FOTO"]}'
```

A API retorna HTTP 201. Neste exemplo, omiti a chave do pedido.

```json
{
  "id": "36cd1554-97d4-4ffa-8095-bc10077c5eb4",
  "status": "PENDING",
  "total": "89.90",
  "createdAt": "2026-12-30T12:00:00.000Z",
  "accessToken": "<chave do pedido>"
}
```

Para gerar o Pix pela API, envie um `POST` sem corpo para
`/api/orders/ID_DO_PEDIDO/payments/pix` com o mesmo cabeçalho de autorização
da consulta abaixo. Use o ID e o `accessToken` do pedido. O token privado do gateway fica no servidor.

```bash
curl http://localhost:3000/api/orders/ID_DO_PEDIDO/payments/latest \
  -H 'Authorization: Bearer CHAVE_DO_PEDIDO'
```

Após a aprovação, a consulta retorna HTTP 200 e o código Pix fica vazio.

```json
{
  "id": "da3700a2-b9e2-496a-9aa1-f5b13ce34675",
  "amount": "89.90",
  "status": "APPROVED",
  "pixCode": null
}
```

## Testes e build

Na raiz do projeto, rode os comandos abaixo. A instalação do Chromium
só é necessária na primeira execução ou após atualizar o Playwright.

```bash
yarn workspace backend db:validate
yarn workspace backend test
yarn workspace backend build
yarn workspace frontend exec tsc --noEmit -p e2e/tsconfig.json
yarn workspace frontend test:unit --run
yarn workspace frontend build
yarn workspace frontend exec playwright install chromium
yarn workspace frontend test:e2e --project=chromium --workers=1 --reporter=list
```

Nos testes automatizados, simulei as respostas do Prisma, da API e do gateway
para reproduzir cenários como foto indisponível e pagamento recusado sem
depender de serviços externos. Para conferir a integração com o gateway de
staging, use o fluxo de compra pelo navegador.

Configurei o GitHub Actions para rodar os testes e os builds nos pull requests
para a `main` e a cada atualização dessa branch.

## Uso de inteligência artificial

Escolhi trabalhar com minhas próprias fotografias, defini o estilo da loja
e desenhei o fluxo de compra, da escolha da foto até o download. Organizei
o desenvolvimento em pequenas entregas e usei cada ferramenta com uma
função específica.

- **ChatGPT — produto e planejamento.** Pedi que atuasse como Product Owner
  (PO) para discutir comigo o escopo do desafio, as prioridades e os cenários
  de teste de cada entrega.
- **Codex — design e desenvolvimento.** Usei como apoio na escolha da paleta
  de cores, no protótipo em HTML e na estruturação do Design System. Também
  contei com ele na implementação de partes da integração com o Pix, na
  revisão das telas e na criação de testes automatizados.
- **Muse — testes e qualidade (QA).** Pedi que abrisse a loja no navegador
  em diferentes resoluções e testasse a navegação pela galeria e o uso do
  carrinho, principalmente em telas menores.

A cada entrega, revisei o código e conferi os resultados dos testes. Foi
testando o checkout que percebi que a pessoa precisava recorrer ao terminal
para concluir a compra. Por isso, decidi incluir a opção de simular o Pix
na própria tela de pagamento.
