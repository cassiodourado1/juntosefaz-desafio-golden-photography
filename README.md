# Golden Photography

Golden Photography é uma loja virtual de fotografias autorais,
desenvolvida para permitir a aquisição de imagens digitais em
alta resolução, com pagamento via Pix.

Todas as fotografias utilizadas neste projeto foram capturadas
por mim. Parte do meu acervo também está disponível no
[Unsplash](https://unsplash.com/@cassiodourado).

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

## Backend

Para o backend, optei por utilizar o NestJS com TypeScript e o Prisma
para fazer a comunicação com o PostgreSQL. Como vou trabalhar com
fotografias, pedidos e pagamentos, faz sentido usar um banco relacional
para manter o vínculo entre esses dados.

Para facilitar a vida de quem for rodar o projeto, configurei o PostgreSQL
com Docker Compose. Assim, você consegue subir o banco sem precisar
instalar o PostgreSQL na sua máquina.

### Como rodar o backend

Utilizei o Node.js 22.22 e o Yarn 4.19. Com o Docker em execução,
rode os comandos abaixo na raiz do projeto.

```bash
yarn install
cp -n backend/.env.example backend/.env
docker compose up -d --wait postgres
yarn workspace backend exec prisma migrate deploy
yarn workspace backend db:seed
yarn workspace backend dev
```

Só é preciso copiar o arquivo `.env.example` na primeira execução.
O banco fica disponível em `127.0.0.1:5434` e as credenciais do Compose
são apenas para uso local. Se o Vite estiver rodando em outra porta,
ajuste a variável `FRONTEND_URL` no arquivo `backend/.env`.

### Catálogo de fotografias

Para popular o banco com minhas fotografias e coleções, criei um seed
que identifica os registros pelo slug. Você pode rodar
`yarn workspace backend db:seed` novamente sem duplicar as fotos
ou alterar os preços já cadastrados. Os valores são ilustrativos.

Deixei apenas as prévias em WebP na pasta `frontend/public/images/catalog`.
Os originais ficam em `backend/storage/originals/<slug>.jpg` no ambiente
local e estão fora do Git. Para visualizar o catálogo, bastam as prévias.

Para testar o catálogo, usei estas rotas no [Swagger](http://localhost:3000/docs).

- [GET /api/products](http://localhost:3000/api/products) lista as fotografias ativas com os destaques primeiro.
- [GET /api/products/branco-sobre-azul](http://localhost:3000/api/products/branco-sobre-azul) busca uma fotografia pelo slug. Se ela estiver inativa ou não existir, a API retorna 404.
- [GET /api/collections](http://localhost:3000/api/collections) lista as coleções ativas em ordem alfabética.

O campo `price` traz o valor em reais como texto, por exemplo `"49.90"`.
O caminho em `previewUrl` é relativo ao endereço do frontend.

### Como verificar se está tudo funcionando

Criei o endpoint [`/api/health`](http://localhost:3000/api/health)
para verificar se a API consegue se comunicar com o banco. Ele executa
um `SELECT 1` e, se a consulta funcionar, retorna HTTP 200 com
`{"status":"ok"}`. Se o banco estiver indisponível, retorna HTTP 503.

Também configurei o [Swagger](http://localhost:3000/docs) para que você
possa consultar e testar os endpoints direto pelo navegador. A especificação
[OpenAPI](http://localhost:3000/docs-json) também está disponível em JSON.

### Como testar o Pix

Usei o [gateway de testes da Juntos Se Faz](https://www.juntosefaz.com.br/gateway/docs).
No `backend/.env`, preencha `GATEWAY_API_URL` com
`https://www.juntosefaz.com.br/gateway/api/v1` e `GATEWAY_API_TOKEN` com o token de staging.

Adicione uma fotografia ao carrinho e confirme o pedido com dados fictícios.
O QR Code é de teste e não gera cobrança. Com a página aberta, copie o ID
que aparece depois de `/pagamento/` e substitua `ID_DO_PEDIDO` no comando abaixo.

```bash
yarn workspace backend pix:simulate ID_DO_PEDIDO approve
```

Para testar recusa, cancelamento ou expiração, troque `approve` por
`decline`, `cancel` ou `expire`. Cada comando atua no Pix pendente do pedido.
Se quiser testar vários resultados no mesmo pedido, gere um novo Pix a cada
tentativa e deixe a aprovação por último.

Como o gateway não guarda as transações, salvo o resultado no PostgreSQL.
Enquanto o Pix estiver pendente, a página consulta a API a cada cinco segundos.

### Testes e build

Para validar o schema do Prisma, rodar os testes unitários e gerar o build,
execute os comandos abaixo na raiz do projeto.

```bash
yarn workspace backend db:validate
yarn workspace backend test
yarn workspace backend build
```

Nos testes do catálogo, faço requisições HTTP à API com o Prisma simulado.
Assim, dá para rodar os testes mesmo com o PostgreSQL desligado.

Os comandos de desenvolvimento, teste e build já geram o Prisma Client.
Para encerrar o PostgreSQL e manter os dados no volume local, execute
`docker compose down`.
