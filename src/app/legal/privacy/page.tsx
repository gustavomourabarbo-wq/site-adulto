export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-sm leading-relaxed text-zinc-300 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-white">
        Política de Privacidade &amp; LGPD
      </h1>
      <p>
        1. <strong>Dados Coletados:</strong> Coletamos apenas o mínimo necessário para
        autenticação e controle de assinatura (e-mail, nome de exibição, hash de senha e
        registros de sessão/auditoria).
      </p>
      <p>
        2. <strong>Dados de Pagamento:</strong> Nunca armazenamos números completos de
        cartão de crédito. Todo o processamento ocorre diretamente nos gateways
        certificados (CCBill, Segpay ou Verotel).
      </p>
      <p>
        3. <strong>Direitos do Titular (LGPD):</strong> Você pode solicitar a exclusão e
        anonimização imediata dos seus dados diretamente na página Minha Conta.
      </p>
    </div>
  );
}
