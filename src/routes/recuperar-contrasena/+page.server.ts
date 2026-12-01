/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load = ({ setHeaders }) => {
    setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    return {};
};
