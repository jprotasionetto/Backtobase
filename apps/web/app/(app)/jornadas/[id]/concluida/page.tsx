import { notFound } from 'next/navigation';
import { ConclusaoJornada } from '@/components/app/ConclusaoJornada';
import { emBreve, JORNADAS, jornadaPorId } from '@/lib/jornadas';

export const dynamicParams = false;
export function generateStaticParams() {
  return JORNADAS.filter((j) => !emBreve(j)).map((j) => ({ id: j.id }));
}

export default async function PaginaConclusao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!jornadaPorId(id)) notFound();
  return <ConclusaoJornada id={id} />;
}
