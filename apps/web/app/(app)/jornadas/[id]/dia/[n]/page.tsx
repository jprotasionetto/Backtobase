import { notFound } from 'next/navigation';
import { DiaDaJornada } from '@/components/app/DiaDaJornada';
import { emBreve, JORNADAS, jornadaPorId } from '@/lib/jornadas';

export const dynamicParams = false;
export function generateStaticParams() {
  return JORNADAS.filter((j) => !emBreve(j)).flatMap((j) =>
    j.dias.map((d) => ({ id: j.id, n: String(d.dia) })),
  );
}

export default async function PaginaDia({
  params,
}: {
  params: Promise<{ id: string; n: string }>;
}) {
  const { id, n } = await params;
  const j = jornadaPorId(id);
  if (!j || emBreve(j) || !j.dias[Number(n) - 1]) notFound();
  return <DiaDaJornada id={id} n={Number(n)} />;
}
