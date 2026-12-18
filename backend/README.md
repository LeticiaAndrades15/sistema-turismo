# Viagens & Turismo — Back-End

API do sistema de gestão de agência de viagens, feita em **Node.js + Express**,
com banco de dados **SQLite** (pacote `sql.js`, que não precisa compilar nada
na instalação e roda também no StackBlitz).

Ela implementa três CRUDs relacionados entre si — **clientes**, **pacotes** e
**reservas** — mais o relatório de reservas por destino.

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) versão 18 ou mais recente.

```bash
npm install   # só na primeira vez: instala as dependências
npm start     # sobe o servidor em http://localhost:3000
```

Para desenvolvimento, `npm run dev` reinicia o servidor sozinho a cada
alteração nos arquivos.

Ao subir pela primeira vez, o servidor cria o arquivo `turismo.db` com as
tabelas e alguns dados de exemplo (seed): 3 clientes, 3 pacotes e 4 reservas.
Nas próximas vezes ele reaproveita o mesmo arquivo, então os dados cadastrados
não se perdem ao reiniciar. Para começar do zero, basta apagar o `turismo.db`
e rodar de novo.

> No StackBlitz: importe a pasta do projeto (ou o repositório do GitHub),
> abra o terminal e rode `npm install` e depois `npm start`. O StackBlitz
> mostra a URL pública da API na aba de preview.

## Modelo de dados

```
clientes 1 ---- N reservas N ---- 1 pacotes
```

| Tabela     | Campos                                                              |
|------------|---------------------------------------------------------------------|
| `clientes` | `id`, `nome`, `email` (único), `telefone`                           |
| `pacotes`  | `id`, `destino`, `preco`, `data_ida`, `data_volta`                  |
| `reservas` | `id`, `cliente_id` (FK), `pacote_id` (FK), `data_reserva`, `valor_pago` |

A tabela `reservas` é quem liga clientes e pacotes: cada reserva guarda o
`cliente_id` e o `pacote_id` (chaves estrangeiras). Se um cliente ou pacote
for excluído, as reservas dele são excluídas junto (`ON DELETE CASCADE`),
para não sobrar reserva apontando para algo que não existe mais.

Datas são textos no formato `AAAA-MM-DD` (ex.: `2027-01-10`).

## Rotas da API

Todas as respostas são em JSON. Erros voltam no formato `{ "erro": "mensagem" }`,
com status 400 (dados inválidos), 404 (não encontrado) ou 409 (e-mail duplicado).

### Clientes

| Método | Rota                  | Descrição                                        |
|--------|-----------------------|--------------------------------------------------|
| GET    | `/api/clientes`       | Lista os clientes, cada um com `pacotes_reservados` |
| GET    | `/api/clientes/:id`   | Um cliente, com os pacotes reservados            |
| POST   | `/api/clientes`       | Cadastra um cliente                              |
| PUT    | `/api/clientes/:id`   | Atualiza um cliente                              |
| DELETE | `/api/clientes/:id`   | Exclui um cliente (e as reservas dele)           |

### Pacotes

| Método | Rota                 | Descrição                                          |
|--------|----------------------|----------------------------------------------------|
| GET    | `/api/pacotes`       | Lista os pacotes, cada um com `clientes` e `total_reservas` |
| GET    | `/api/pacotes/:id`   | Um pacote, com os clientes vinculados              |
| POST   | `/api/pacotes`       | Cadastra um pacote                                 |
| PUT    | `/api/pacotes/:id`   | Atualiza um pacote                                 |
| DELETE | `/api/pacotes/:id`   | Exclui um pacote (e as reservas dele)              |

### Reservas

| Método | Rota                  | Descrição                                          |
|--------|-----------------------|----------------------------------------------------|
| GET    | `/api/reservas`       | Lista as reservas, com `cliente` e `pacote` aninhados |
| GET    | `/api/reservas/:id`   | Uma reserva, com cliente e pacote                  |
| POST   | `/api/reservas`       | Cria uma reserva ligando um cliente a um pacote    |
| PUT    | `/api/reservas/:id`   | Atualiza uma reserva                               |
| DELETE | `/api/reservas/:id`   | Exclui uma reserva                                 |

### Relatório

| Método | Rota                                     | Descrição                              |
|--------|------------------------------------------|----------------------------------------|
| GET    | `/api/relatorio/reservas-por-destino`    | Nº de reservas e total arrecadado por destino |

### Busca

As listas aceitam o parâmetro `?q=` para pesquisar, igual ao campo de busca
das telas do front-end:

```
GET /api/clientes?q=ana
GET /api/pacotes?q=salvador
GET /api/reservas?q=chapada
```

## Exemplos de requisição e resposta

### Cadastrar um cliente

```bash
curl -X POST http://localhost:3000/api/clientes \
  -H "Content-Type: application/json" \
  -d '{"nome":"Diego Ramos","email":"diego@email.com","telefone":"(75) 96666-4444"}'
```

Resposta (201):

```json
{
  "id": 4,
  "nome": "Diego Ramos",
  "email": "diego@email.com",
  "telefone": "(75) 96666-4444",
  "pacotes_reservados": []
}
```

### Cadastrar um pacote

```bash
curl -X POST http://localhost:3000/api/pacotes \
  -H "Content-Type: application/json" \
  -d '{"destino":"Chapada Diamantina - BA","preco":749.9,"data_ida":"2027-04-02","data_volta":"2027-04-06"}'
```

### Criar uma reserva (liga cliente e pacote)

```bash
curl -X POST http://localhost:3000/api/reservas \
  -H "Content-Type: application/json" \
  -d '{"cliente_id":4,"pacote_id":4,"data_reserva":"2026-12-17","valor_pago":749.9}'
```

Resposta (201) — repare que já vem com os dados do cliente e do pacote:

```json
{
  "id": 5,
  "cliente_id": 4,
  "pacote_id": 4,
  "data_reserva": "2026-12-17",
  "valor_pago": 749.9,
  "cliente": { "id": 4, "nome": "Diego Ramos", "email": "diego@email.com", "telefone": "(75) 96666-4444" },
  "pacote": { "id": 4, "destino": "Chapada Diamantina - BA", "preco": 749.9, "data_ida": "2027-04-02", "data_volta": "2027-04-06" }
}
```

### Relatório de reservas por destino

```bash
curl http://localhost:3000/api/relatorio/reservas-por-destino
```

```json
[
  { "destino": "Salvador - BA", "total_reservas": 2, "total_arrecadado": 1749.9 },
  { "destino": "Rio de Janeiro - RJ", "total_reservas": 1, "total_arrecadado": 1499.9 }
]
```

### Atualizar e excluir

```bash
# Atualizar (PUT) — manda o objeto completo com os campos novos
curl -X PUT http://localhost:3000/api/clientes/4 \
  -H "Content-Type: application/json" \
  -d '{"nome":"Diego Ramos Silva","email":"diego@email.com","telefone":"(75) 96666-5555"}'

# Excluir (DELETE)
curl -X DELETE http://localhost:3000/api/reservas/5
```

## Validações

- Campos obrigatórios de cada cadastro (nome, e-mail, telefone etc.).
- E-mail em formato válido e sem repetição (409 se já existir).
- Preço e valor pago não podem ser negativos.
- Datas no formato `AAAA-MM-DD`; a volta do pacote não pode ser antes da ida.
- Na reserva, o cliente e o pacote informados precisam existir.

## Estrutura do projeto

```
sistema-turismo-backend/
├── server.js              # sobe o servidor Express e registra as rotas
├── package.json           # dependências e scripts (start/dev)
├── turismo.db             # banco SQLite (criado ao rodar; fora do Git)
└── src/
    ├── database.js        # conexão, criação das tabelas e seed
    ├── validacao.js       # validações compartilhadas pelas rotas
    └── routes/
        ├── clientes.js    # CRUD de clientes
        ├── pacotes.js     # CRUD de pacotes
        ├── reservas.js    # CRUD de reservas (liga cliente e pacote)
        └── relatorio.js   # relatório de reservas por destino
```

## Como integrar com o front-end depois

A API já está com **CORS liberado**, então o front-end consegue chamá-la de
outro endereço (Vercel, StackBlitz, `localhost` de outra porta etc.).
A integração é trocar o `localStorage` por chamadas `fetch` para a API:

```js
const API = 'http://localhost:3000/api'; // trocar pela URL onde a API estiver publicada

// Listar pacotes (tela Pacotes)
const pacotes = await fetch(`${API}/pacotes`).then(r => r.json());

// Cadastrar um cliente (tela Clientes)
await fetch(`${API}/clientes`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nome, email, telefone }),
});

// Criar uma reserva (tela Reservas): os <select> de cliente e pacote
// podem ser preenchidos com GET /api/clientes e GET /api/pacotes,
// usando o id de cada um como valor da opção.
await fetch(`${API}/reservas`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ cliente_id, pacote_id, data_reserva, valor_pago }),
});

// Relatório (tela Relatório)
const relatorio = await fetch(`${API}/relatorio/reservas-por-destino`).then(r => r.json());
```

Observação: para o front publicado na Vercel enxergar a API, o back-end também
precisa estar publicado em algum lugar (Render, Railway, Fly.io etc.) ou
rodando no StackBlitz com a URL pública aberta. Rodando só no computador
(`localhost`), a integração funciona apenas com o front aberto no mesmo
computador.
