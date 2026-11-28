export default function RefundPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-sm leading-relaxed text-zinc-300 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-white">
        Política de Cancelamento e Reembolso
      </h1>
      <p>
        1. <strong>Cancelamento:</strong> O assinante pode cancelar a renovação automática a
        qualquer momento em Minha Conta, mantendo o acesso até o término do ciclo já pago.
      </p>
      <p>
        2. <strong>Reembolsos:</strong> Solicitações de reembolso são analisadas em até 7
        dias da cobrança inicial caso não tenha havido consumo abusivo do catálogo, sendo
        processadas diretamente pelo gateway de pagamento utilizado (CCBill, Segpay ou
        Verotel).
      </p>
    </div>
  );
}
