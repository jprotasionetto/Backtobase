import { Provedores } from '@/components/app/Provedores';

/** Cadastro "Sou pastor": precisa da sessão e dos avisos. */
export default function LayoutPastor({ children }: { children: React.ReactNode }) {
  return <Provedores>{children}</Provedores>;
}
