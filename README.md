# NOIRVÉ — Plataforma Global de Streaming Adulto Premium (18+)

Plataforma completa de streaming por assinatura voltada ao mercado adulto internacional, desenvolvida com **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM** (SQLite local / PostgreSQL em produção), autenticação própria por sessão HTTP-only, camada intercambiável de gateways de pagamento adult-friendly, streaming protegido por URLs temporárias assinadas e módulo **CONTENT IMPORTER** com auditoria de licenças e conformidade **18 U.S.C. § 2257 / LGPD**.

---

## 1. Arquitetura & Tecnologias (Compatíveis com Conteúdo Adulto)

| Camada | Tecnologia / Provedor | Política Adulto & Motivo |
| :--- | :--- | :--- |
| **Frontend / API** | Next.js 15 + TypeScript + Tailwind v4 | Código próprio, sem lock-in |
| **Banco de Dados** | PostgreSQL 15+ (prod) / SQLite (dev) | Schema em `sql/001_init_postgres.sql` e `prisma/schema.prisma` |
| **Autenticação** | Sessões HTTP-only + `scrypt` + AES-256-GCM | Zero dependência de provedores SaaS restritivos |
| **Streaming HLS** | **Bunny.net Stream** (prod) / HMAC local (dev) | Aceita conteúdo adulto legal; Token Authentication nativo; US$ 0,01/GB |
| **Hospedagem App** | **VPS Adult-Friendly** (Hetzner ou Offshore NL/CH) | **Vercel, Railway e Render proíbem** mídia adulta explícita em seus termos |

---

## 2. Comparativo Real de Gateways de Pagamento (Segmento Adulto)

> **Importante:** Stripe, PayPal, Mercado Pago e PagSeguro proíbem conteúdo adulto explícito. A plataforma utiliza uma camada abstrata (`src/lib/payments/`) que permite trocar de provedor apenas alterando `PAYMENT_GATEWAY_PROVIDER` no `.env`.

| Critério | **CCBill** | **Segpay** | **Verotel** | **Epoch** |
| :--- | :--- | :--- | :--- | :--- |
| **Aceita conteúdo adulto?** | Sim (explícito) | Sim (explícito) | Sim (explícito) | Sim (explícito) |
| **Setup inicial** | **US$ 0** | **US$ 0** | € 500/ano (Basic, isento se > €100/sem) | US$ 0 (sob análise) |
| **Taxa média por transação** | ~10,8% a 14,5% + taxa fixa | ~10% a 15% (sob proposta) | **15,5%** (Basic) / **13%–14%** (Premium) + 1,5% recorrente | ~12% a 15% |
| **Reserva financeira (Rolling Reserve)** | 5% a 10% (90–180 dias) | Variável (conforme risco/KYC) | **10% retidos por 26 semanas** | Variável |
| **Chargeback / Reembolso** | US$ 15–25+ por disputa | Taxas padrão high-risk | **€ 0** (Basic/Premium) | Taxas padrão |
| **Moedas** | USD, EUR, BRL (cartão int.) | USD, EUR, multi-moeda | EUR, USD, GBP | USD, EUR |
| **Empresa Brasileira** | Aceita **Ltda. / S.A.** (MEI raramente aceito); exige CNPJ, Contrato Social, conta PJ para remessa internacional e site 100% no ar com políticas 2257 | Aceita via KYC/KYB rigoroso + conta corporativa | Foco forte em EU/internacional; exige verificação de tráfego e entidade | Foco histórico US/EU; análise mais restrita para LatAm |

### Como obter credenciais reais:
1. Publique o site em domínio próprio com HTTPS, Age Gate 18+, Termos, Privacidade, Reembolso e Declaração § 2257 ativos.
2. Abra empresa **Ltda.** (CNAE compatível com produção/distribuição audiovisual digital).
3. Aplique na **CCBill** ou **Segpay** (setup US$ 0, ideal para o orçamento de US$ 50).
4. Após aprovação do MID, preencha as variáveis no `.env` e configure a URL de webhook:
   `https://seudominio.com/api/webhooks/payments/ccbill` (ou `segpay` / `verotel`).

---

## 3. Orçamento Inicial (Limite de US$ 50)

### Gratuito (US$ 0):
- Código-fonte, Next.js, Node.js, Prisma, PostgreSQL (self-hosted na VPS).
- Cloudflare DNS & Proxy/WAF (Plano Free).
- SSL/TLS automático via Let's Encrypt / Certbot.
- Cadastro de conta na CCBill ou Segpay (US$ 0 setup).

### Custos Inevitáveis (~US$ 25–30 no lançamento):
1. **Domínio `.com`** (Cloudflare Registrar / Porkbun): **~US$ 10,50 / ano**.
2. **VPS Ubuntu 24.04** (ex.: Hetzner CX22 ~€ 4,35/mês ou VPS Offshore NL ~US$ 5–7/mês): **~US$ 5,00–7,00 / mês**.
3. **Bunny.net Stream** (depósito mínimo inicial): **US$ 10,00** (cobre ~1 TB de armazenamento/tráfego inicial; mínimo mensal US$ 1).
- **Total inicial:** ~US$ 25,50 a US$ 27,50 (sobra ~US$ 22 de reserva).

---

## 4. Instalação e Execução Local

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Gerar cliente Prisma, criar banco local e popular dados iniciais
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts

# 4. Rodar testes de segurança e servidor de desenvolvimento
npm test
npm run dev
```

### Contas de demonstração (ambiente local):
- **Admin:** `admin@noirve.local` / `AdminNoirve!2026`
- **Membro Gratuito:** `membro@noirve.local` / `UserNoirve!2026`
- **Cupom de teste:** `NOIRVE20` (20% de desconto)

---

## 5. Publicação Internacional (VPS + PostgreSQL)

1. Provisione uma VPS Ubuntu 24.04 com Docker/Node 22 + PostgreSQL 15+.
2. Execute `sql/001_init_postgres.sql` no seu banco PostgreSQL de produção.
3. Configure `.env` com `NODE_ENV="production"`, `DATABASE_URL` do PostgreSQL, `APP_SECRET` (64+ chars hex), `VIDEO_STORAGE_PROVIDER="bunny"` e `PAYMENT_GATEWAY_PROVIDER="ccbill"` (ou `segpay`/`verotel`).
4. Execute `npm run build` e inicie com `pm2 start npm --name noirve -- start` atrás de Nginx + Certbot SSL.
