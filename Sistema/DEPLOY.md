# Caverley AutoManager — Primeiro acesso e Deploy

## 1. Primeiro acesso (ambiente local)

1. **Crie a tabela de usuários** no seu banco:
   `psql -U postgres -d SEU_BANCO -f backend/src/database/002_auth.sql`
2. **Atualize o backend**: `cd backend && npm install` (há 2 dependências novas).
3. **Defina o JWT_SECRET** no `backend/.env` (veja o `.env.example`).
   Para gerar um valor seguro: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. **Crie o primeiro usuário (dono):**
   `node src/scripts/criarAdmin.js "Seu Nome" seu@email.com SuaSenhaForte123`
5. `npm run dev` no backend e no frontend, e acesse `http://localhost:5173` (vai para o login).
6. O **portal do cliente** fica em `http://localhost:5173/portal` (sem login).

### Perfis
| Recurso | Dono | Atendente |
|---|---|---|
| OS, Agenda, Clientes, Veículos, Estoque, Histórico | ✅ | ✅ |
| Dashboard financeiro | ✅ | ❌ |
| Gerenciar usuários | ✅ | ❌ |
| Excluir OS, clientes, veículos e peças | ✅ | ❌ |

---

## 2. Deploy em um servidor (VPS Ubuntu) — um único processo

Em produção a API serve também o frontend compilado, então basta um serviço Node + Nginx para HTTPS.

### 2.1 Preparar o servidor
```bash
sudo apt update && sudo apt install -y nginx postgresql git
# Node.js 20 LTS: instale pelo site oficial (nodejs.org) ou NodeSource
sudo npm install -g pm2
```

### 2.2 Banco de dados
```bash
sudo -u postgres psql -c "CREATE USER caverley WITH PASSWORD 'SENHA_FORTE';"
sudo -u postgres psql -c "CREATE DATABASE caverley OWNER caverley;"
psql -h localhost -U caverley -d caverley -f backend/src/database/schema.sql
```
Para migrar o banco que você já tem: `pg_dump` no computador atual e `psql` no servidor.

### 2.3 Código e build
```bash
git clone SEU_REPOSITORIO caverley-automanager && cd caverley-automanager

# Frontend (a API ficará no mesmo domínio, então a URL é relativa)
cd frontend
echo "VITE_API_URL=/api" > .env
npm install && npm run build

# Backend
cd ../backend
npm install --omit=dev
cp .env.example .env   # edite com os dados do servidor
```
No `backend/.env` de produção:
```env
PORT=3333
DB_HOST=localhost
DB_PORT=5432
DB_USER=caverley
DB_PASSWORD=SENHA_FORTE
DB_NAME=caverley
CORS_ORIGIN=https://seudominio.com.br
JWT_SECRET=<valor longo e aleatório>
NODE_ENV=production
TRUST_PROXY=1
```
Crie o dono e suba o serviço:
```bash
node src/scripts/criarAdmin.js "Seu Nome" seu@email.com SuaSenhaForte123
pm2 start src/server.js --name caverley
pm2 save && pm2 startup     # reinicia sozinho após reboot
```

### 2.4 Nginx + HTTPS
`/etc/nginx/sites-available/caverley`:
```nginx
server {
    server_name seudominio.com.br;
    location / {
        proxy_pass http://127.0.0.1:3333;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/caverley /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seudominio.com.br
```

### 2.5 Atualizações futuras
```bash
git pull
cd frontend && npm install && npm run build
cd ../backend && npm install --omit=dev && pm2 restart caverley
```

---

## 3. Alternativa: plataformas de hospedagem gerenciadas
Também funciona em serviços como Render, Railway ou Fly.io (backend + PostgreSQL gerenciado). Configure:
- **Build:** `cd frontend && npm install && npm run build && cd ../backend && npm install`
- **Start:** `cd backend && node src/server.js`
- **Variáveis de ambiente:** as mesmas do `.env` acima (use os dados do PostgreSQL fornecido pela plataforma).
- Rode o `schema.sql` e o `criarAdmin.js` uma vez no banco/serviço criado.
Confira na documentação da plataforma escolhida os detalhes atuais de planos e comandos.

---

## 4. Checklist de segurança e operação
- [ ] `JWT_SECRET` longo e aleatório, **nunca** versionado (o `.env` deve estar no `.gitignore`).
- [ ] Site servido por **HTTPS** (senhas e tokens trafegam nas requisições).
- [ ] Senha forte no banco e no usuário dono; troque a senha inicial.
- [ ] **Backup diário** do banco: `pg_dump -U caverley caverley > backup_$(date +%F).sql` (agende no `cron` e guarde uma cópia fora do servidor).
- [ ] Teste a restauração do backup pelo menos uma vez.
- [ ] Mantenha o sistema operacional e as dependências atualizados (`npm audit`).
- [ ] Defina `CORS_ORIGIN` com o domínio real (não use `*`).

> Observação: o token de login fica no `localStorage` do navegador e expira em 8 horas. Para uso interno de uma oficina isso é adequado; se o sistema for exposto a mais riscos, considere cookies `httpOnly`.
