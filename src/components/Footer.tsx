import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#050507] py-12 text-sm text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="mb-3 font-serif text-lg font-black tracking-tight text-white flex items-center">
            <span>NOIR</span>
            <span className="ml-1 rounded bg-[#ff9000] px-1 py-0.5 text-xs font-black text-black leading-none">
              VÉ
            </span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-500">
            Plataforma premium de produções adultas e cinema em 4K. Estritamente restrita a maiores de 18 anos
            com registros de idade e licenciamento verificados.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-zinc-200 uppercase">
            Explorar
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/catalog" className="hover:text-[#ff9000] transition">
                Catálogo de Vídeos
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-[#ff9000] transition">
                Diretório de Categorias
              </Link>
            </li>
            <li>
              <Link href="/#planos" className="hover:text-[#ff9000] transition">
                Planos &amp; Preços
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-[#ff9000] transition">
                Área de Membros
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-zinc-200 uppercase">
            Legal &amp; Privacidade
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/legal/terms" className="hover:text-[#ff9000] transition">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="hover:text-[#ff9000] transition">
                Política de Privacidade (LGPD)
              </Link>
            </li>
            <li>
              <Link href="/legal/refund" className="hover:text-[#ff9000] transition">
                Cancelamento &amp; Reembolso
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-zinc-200 uppercase">
            Segurança &amp; Conformidade
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/legal/compliance" className="hover:text-[#ff9000] transition">
                Conformidade Legal 18+ (§ 2257)
              </Link>
            </li>
            <li>
              <Link href="/report" className="hover:text-[#ff9000] transition">
                Denúncia &amp; Remoção de Conteúdo
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl border-t border-white/5 px-4 pt-6 text-center text-xs text-zinc-600 sm:px-6">
        © {new Date().getFullYear()} NOIRVÉ. Todos os direitos reservados. Todos os artistas e atores retratados possuem 18 anos ou mais.
      </div>
    </footer>
  );
}
