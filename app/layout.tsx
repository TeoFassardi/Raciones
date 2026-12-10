import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = {
  title: 'Raciones',
  description: 'Pedidos de alimentos y aportes de comercios para comedores.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body>{children}</body></html>;
}
