import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#050507] py-12 text-sm text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="mb-3 font-serif text-lg font-semibold tracking-[0.18em] text-white">
            NOIRVÉ
          </div>
          <p className="text-xs leading-relaxed text-zinc-500">
            Plataforma internacional de streaming adulto premium. Acesso restrito a maiores
            de 18 anos com verificação documental e licenciamento auditável.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            Navegação
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/catalog" className="hover:text-white">
                Catálogo Completo
              </Link>
            </li>
            <li>
              <Link href="/#planos" className="hover:text-white">
                Planos &amp; Assinaturas
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white">
                Área do Assinante
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            Institucional &amp; LGPD
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/legal/terms" className="hover:text-white">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="hover:text-white">
                Política de Privacidade (LGPD)
              </Link>
            </li>
            <li>
              <Link href="/legal/refund" className="hover:text-white">
                Cancelamento e Reembolso
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            Conformidade
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/legal/compliance" className="hover:text-white">
                18 U.S.C. § 2257 &amp; Autorizações
              </Link>
            </li>
            <li>
              <Link href="/report" className="hover:text-white">
                Canal de Denúncia &amp; Remoção (DMCA)
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl border-t border-white/5 px-4 pt-6 text-center text-xs text-zinc-600 sm:px-6">
        © {new Date().getFullYear()} NOIRVÉ. Todos os participantes são maiores de 18 anos.
      </div>
    </footer>
  );
}
