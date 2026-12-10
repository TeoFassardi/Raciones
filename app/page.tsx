import Raciones from './raciones';

export default async function Page({ searchParams }: {
  searchParams: Promise<{ pedido?: string | string[]; demo?: string | string[] }>;
}) {
  const { pedido, demo } = await searchParams;
  return <Raciones requestId={typeof pedido === 'string' ? pedido : null} demo={demo === '1'} />;
}
