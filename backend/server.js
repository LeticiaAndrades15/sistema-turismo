// Servidor da API do sistema Viagens & Turismo.
//
// Como rodar:
//   npm install   (só na primeira vez, instala as dependências)
//   npm start     (sobe o servidor em http://localhost:3000)

const express = require('express');
const cors = require('cors');

const clientesRouter = require('./src/routes/clientes');
const pacotesRouter = require('./src/routes/pacotes');
const reservasRouter = require('./src/routes/reservas');
const relatorioRouter = require('./src/routes/relatorio');

const app = express();

// CORS liberado: permite que o front-end (rodando em outro endereço,
// como o da Vercel ou o StackBlitz) chame esta API pelo navegador.
app.use(cors());

// Faz o Express entender o corpo das requisições em JSON.
app.use(express.json());

// Rota inicial, só para conferir se a API está no ar.
app.get('/', (req, res) => {
  res.json({
    mensagem: 'API Viagens & Turismo funcionando!',
    rotas: [
      'GET    /api/clientes',
      'GET    /api/clientes/:id',
      'POST   /api/clientes',
      'PUT    /api/clientes/:id',
      'DELETE /api/clientes/:id',
      'GET    /api/pacotes',
      'GET    /api/pacotes/:id',
      'POST   /api/pacotes',
      'PUT    /api/pacotes/:id',
      'DELETE /api/pacotes/:id',
      'GET    /api/reservas',
      'GET    /api/reservas/:id',
      'POST   /api/reservas',
      'PUT    /api/reservas/:id',
      'DELETE /api/reservas/:id',
      'GET    /api/relatorio/reservas-por-destino',
    ],
  });
});

// Rotas dos CRUDs e do relatório.
app.use('/api/clientes', clientesRouter);
app.use('/api/pacotes', pacotesRouter);
app.use('/api/reservas', reservasRouter);
app.use('/api/relatorio', relatorioRouter);

// Qualquer rota que não existe cai aqui.
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

// Tratamento de erros inesperados (ex.: JSON malformado no corpo da requisição).
app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'O corpo da requisição não é um JSON válido.' });
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const PORTA = process.env.PORT || 3000;

// Primeiro abre o banco de dados (cria as tabelas e o seed, se precisar),
// depois começa a responder requisições.
const db = require('./src/database');
db.init()
  .then(() => {
    app.listen(PORTA, () => {
      console.log(`Servidor rodando em http://localhost:${PORTA}`);
    });
  })
  .catch((erro) => {
    console.error('Erro ao abrir o banco de dados:', erro);
    process.exit(1);
  });
