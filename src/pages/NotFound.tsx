import { Link } from 'react-router-dom';

/**
 * Página exibida quando nenhuma rota corresponde à URL atual (HTTP 404).
 * Inclui atalhos para a home e para o portal do cliente.
 */
export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4 bg-gray-50">
      <p className="text-8xl font-bold text-iungo-primary/20 select-none" aria-hidden>
        404
      </p>
      <h1 className="text-2xl md:text-3xl font-semibold text-iungo-navy -mt-4">
        Página não encontrada
      </h1>
      <p className="mt-4 max-w-md text-lg text-iungo-gray">
        O endereço que você abriu não existe neste site ou foi movido. Confira o
        link ou volte para a página inicial.
      </p>
      <div className="mt-10 flex flex-col sm:flex-row gap-4">
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-lg bg-iungo-primary px-6 py-3 text-white font-medium hover:opacity-90 transition-opacity"
        >
          Ir para a home
        </Link>
        <Link
          to="/hd"
          className="inline-flex items-center justify-center rounded-lg border-2 border-iungo-navy px-6 py-3 text-iungo-navy font-medium hover:bg-white transition-colors"
        >
          Portal do cliente
        </Link>
      </div>
    </div>
  );
}
