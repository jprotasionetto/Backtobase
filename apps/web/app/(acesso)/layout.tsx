import { Provedores } from '@/components/app/Provedores';

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return <Provedores>{children}</Provedores>;
}
