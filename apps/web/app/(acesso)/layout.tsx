import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <Provedores>
      {children}
      <Rodape />
    </Provedores>
  );
}
