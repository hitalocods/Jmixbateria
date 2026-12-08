import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';
import { allProducts, defaultUsers } from '../lib/db.ts';

function loadEnvFile(filename: string) {
  const filePath = path.join(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const dbUrl = process.env.POSTGRES_URL || process.env.DATABASE_URL;
if (!dbUrl) {
  throw new Error(
    'Variável de ambiente POSTGRES_URL ou DATABASE_URL não encontrada. Configure .env.local ou .env antes de rodar npm run db:setup.'
  );
}

const sql = neon(dbUrl);

async function setup() {
  console.log('Criando tabelas no Neon Postgres (se não existirem)...');

  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id VARCHAR(255) PRIMARY KEY,
      sku VARCHAR(255),
      tipo VARCHAR(50),
      marca VARCHAR(255),
      modelo VARCHAR(255),
      amperagem NUMERIC,
      voltagem VARCHAR(50),
      cca NUMERIC,
      polo VARCHAR(50),
      aplicacao VARCHAR(100),
      tecnologia VARCHAR(50),
      saude_pct NUMERIC,
      garantia_meses NUMERIC,
      preco_custo NUMERIC,
      preco_venda NUMERIC,
      estoque NUMERIC,
      estoque_minimo NUMERIC,
      descricao TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(255) PRIMARY KEY,
      nome VARCHAR(255),
      email VARCHAR(255) UNIQUE,
      matricula VARCHAR(255),
      senha_hash VARCHAR(255),
      role VARCHAR(50),
      ativo BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const userCount = await sql`SELECT COUNT(*) AS count FROM users`;
  if (userCount && Number(userCount[0].count) === 0) {
    console.log(`Populando tabela users (${defaultUsers.length} registros)...`);
    await sql.transaction(
      defaultUsers.map(
        (u) => sql`
          INSERT INTO users (id, nome, email, matricula, senha_hash, role, ativo, created_at)
          VALUES (${u.id}, ${u.nome}, ${u.email}, ${u.matricula}, ${u.senhaHash}, ${u.role}, ${u.ativo}, ${u.createdAt})
          ON CONFLICT (id) DO NOTHING;
        `
      )
    );
  } else {
    console.log(`Tabela users já possui ${userCount[0].count} registro(s); seed ignorado.`);
  }

  const productCount = await sql`SELECT COUNT(*) AS count FROM products`;
  if (productCount && Number(productCount[0].count) === 0) {
    console.log(`Populando tabela products (${allProducts.length} registros)...`);
    await sql.transaction(
      allProducts.map(
        (p) => sql`
          INSERT INTO products (
            id, sku, tipo, marca, modelo, amperagem, voltagem, cca, polo, aplicacao, tecnologia, saude_pct, garantia_meses, preco_custo, preco_venda, estoque, estoque_minimo, descricao, created_at
          ) VALUES (
            ${p.id}, ${p.codigoSKU || ''}, ${p.tipo}, ${p.marca}, ${p.modelo}, ${p.amperagem}, ${p.voltagem}, ${p.cca}, ${p.polo}, ${p.aplicacao}, ${p.tecnologia}, ${p.saudePct}, ${p.garantiaMeses}, ${p.precoCusto}, ${p.precoVenda}, ${p.estoque}, ${p.estoqueMinimo}, ${p.descricao}, ${p.createdAt}
          ) ON CONFLICT (id) DO NOTHING;
        `
      )
    );
  } else {
    console.log(`Tabela products já possui ${productCount[0].count} registro(s); seed ignorado.`);
  }

  console.log('Setup do banco Neon concluído com sucesso.');
}

setup().catch((err) => {
  console.error('Erro no setup do Neon DB:', err);
  process.exit(1);
});
